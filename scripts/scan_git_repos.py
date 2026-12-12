"""
scan_git_repos.py - Releve Git en lecture seule pour Pilotage Git.

Role :
  Lit projects.json dans --data-dir, inspecte chaque depot en lecture seule
  (git status, branches, ahead/behind, 20 derniers commits, tags), analyse les
  alertes actives de sauvegarde_log.txt, puis ecrit git_snapshot.json de
  facon atomique.

Prerequis :
  Python 3.10+ (stdlib uniquement), git dans le PATH.

Exemple :
  python scripts/scan_git_repos.py --data-dir "<DATA_ROOT>"
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import tempfile
from datetime import datetime, timezone
from pathlib import Path

LOG_LINE_RE = re.compile(
    r"^\[(?P<timestamp>[^\]]+)\]\s+"
    r"(?P<level>SUCCES|INFO|CONFLIT|ERREUR)\s+"
    r"\[(?P<repo>[^\]]+)\]\s*:\s*(?P<message>.+)$",
    re.IGNORECASE,
)

SYNC_REPO_RE = re.compile(r'^\s*call\s+:SYNC_REPO\s+"([^"]+)"', re.IGNORECASE)


def resolve_autosync_bat(log_path: Path, explicit_bat: Path | None = None) -> Path:
    """Resout le chemin d'autosync.bat (~/.gemini/config/autosync.bat par defaut)."""
    if explicit_bat is not None:
        return explicit_bat
    config_bat = log_path.parent / "config" / "autosync.bat"
    if config_bat.exists():
        return config_bat
    return log_path.parent / "autosync.bat"


def read_active_autosync_repos(bat_path: Path) -> set[str] | None:
    """Extrait les noms de depots activement synchronises dans autosync.bat."""
    if not bat_path.exists():
        return None
    repos: set[str] = set()
    for line in bat_path.read_text(encoding="utf-8", errors="replace").splitlines():
        match = SYNC_REPO_RE.match(line)
        if match:
            repos.add(match.group(1).strip())
    return repos or None


def run_git(repo_path: Path, args: list[str]) -> tuple[int, str]:
    """Execute une commande git strictement en lecture seule."""
    try:
        proc = subprocess.run(
            ["git", "-C", str(repo_path), *args],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=15,
            check=False,
        )
        return proc.returncode, proc.stdout.strip()
    except (OSError, subprocess.TimeoutExpired) as exc:
        return 1, str(exc)


def parse_commits(repo_path: Path, branch: str, limit: int = 20) -> list[dict]:
    code, out = run_git(
        repo_path,
        ["log", branch, f"-n{limit}", "--pretty=format:%h|%H|%aI|%s"],
    )
    if code != 0 or not out:
        return []
    commits = []
    for line in out.splitlines():
        parts = line.split("|", 3)
        if len(parts) == 4:
            commits.append(
                {
                    "short_hash": parts[0],
                    "hash": parts[1],
                    "date": parts[2],
                    "message": parts[3],
                }
            )
    return commits


def branch_ahead(repo_path: Path, base: str, head: str) -> int | None:
    code, out = run_git(repo_path, ["rev-list", "--count", f"{base}..{head}"])
    if code != 0 or not out.isdigit():
        return None
    return int(out)


def scan_repo(project: dict) -> dict:
    raw_path = project.get("local_path", "")
    repo_path = Path(os.path.expandvars(os.path.expanduser(raw_path)))

    result: dict = {
        "project_id": project["id"],
        "name": project["name"],
        "type": project.get("type", "mono-branche"),
        "exists": repo_path.exists() and (repo_path / ".git").exists(),
        "current_branch": None,
        "dirty_files": [],
        "latest_tag": None,
        "branches": {},
        "ahead": {},
        "error": None,
    }

    if not result["exists"]:
        result["error"] = f"Depot introuvable ou non initialise : {repo_path}"
        return result

    code, current = run_git(repo_path, ["rev-parse", "--abbrev-ref", "HEAD"])
    if code == 0:
        result["current_branch"] = current

    code, status_out = run_git(repo_path, ["status", "--porcelain"])
    if code == 0 and status_out:
        result["dirty_files"] = [line.strip() for line in status_out.splitlines() if line.strip()]

    branches = project.get("branches", ["master"])
    tag_ref = "master" if "master" in branches else (branches[-1] if branches else "HEAD")
    code, tag_out = run_git(repo_path, ["describe", "--tags", "--abbrev=0", tag_ref])
    if code != 0 or not tag_out:
        code, tag_out = run_git(repo_path, ["describe", "--tags", "--abbrev=0"])
    if code == 0 and tag_out:
        result["latest_tag"] = tag_out

    for br in project.get("branches", ["master"]):
        code_ref, _ = run_git(repo_path, ["show-ref", "--verify", f"refs/heads/{br}"])
        if code_ref == 0:
            commits = parse_commits(repo_path, br, limit=20)
            result["branches"][br] = {
                "exists": True,
                "head": commits[0] if commits else None,
                "recent_commits": commits,
            }
        else:
            result["branches"][br] = {"exists": False, "head": None, "recent_commits": []}

    if project.get("type") == "app-3-branches":
        if result["branches"].get("dev", {}).get("exists") and result["branches"].get("validation", {}).get("exists"):
            result["ahead"]["dev_vs_validation"] = branch_ahead(repo_path, "validation", "dev")
        if result["branches"].get("validation", {}).get("exists") and result["branches"].get("master", {}).get("exists"):
            result["ahead"]["validation_vs_master"] = branch_ahead(repo_path, "master", "validation")

    return result


def read_autosync_alerts(log_path: Path, max_lines: int = 200, active_repos: set[str] | None = None) -> dict:
    """Ne remonte que les CONFLIT/ERREUR non encore resolus par un SUCCES/INFO plus recent."""
    if not log_path.exists():
        return {"log_found": False, "alerts": [], "recent_lines": []}

    lines = log_path.read_text(encoding="utf-8", errors="replace").splitlines()[:max_lines]
    seen_repos: set[str] = set()
    active_alerts: list[dict] = []

    for line in lines:
        match = LOG_LINE_RE.match(line.strip())
        if not match:
            continue
        repo = match.group("repo").strip()
        if active_repos is not None and repo not in active_repos:
            continue
        if repo in seen_repos:
            continue
        seen_repos.add(repo)
        level = match.group("level").upper()
        if level in ("CONFLIT", "ERREUR"):
            active_alerts.append(
                {
                    "repo": repo,
                    "level": level,
                    "timestamp": match.group("timestamp").strip(),
                    "message": match.group("message").strip(),
                    "raw": line.strip(),
                }
            )

    return {"log_found": True, "alerts": active_alerts, "recent_lines": lines[:10]}


def atomic_write_json(target: Path, payload: dict) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=".tmp_snapshot_", suffix=".json", dir=str(target.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(payload, handle, ensure_ascii=False, indent=2)
            handle.write("\n")
        os.replace(tmp_name, target)
    except Exception:
        if os.path.exists(tmp_name):
            os.remove(tmp_name)
        raise


def main() -> int:
    parser = argparse.ArgumentParser(description="Genere git_snapshot.json en lecture seule.")
    parser.add_argument(
        "--data-dir",
        type=Path,
        default=Path(os.environ.get("PILOTAGE_DATA_DIR", ".")),
        help="Dossier contenant projects.json et recevant git_snapshot.json",
    )
    parser.add_argument(
        "--autosync-log",
        type=Path,
        default=Path.home() / ".gemini" / "sauvegarde_log.txt",
        help="Chemin du journal autosync.bat",
    )
    parser.add_argument(
        "--autosync-bat",
        type=Path,
        default=None,
        help="Chemin explicite vers autosync.bat (defaut: config/autosync.bat)",
    )
    args = parser.parse_args()

    projects_file = args.data_dir / "projects.json"
    if not projects_file.exists():
        print(f"[ERREUR] Fichier introuvable : {projects_file}")
        return 1

    data = json.loads(projects_file.read_text(encoding="utf-8-sig"))
    repos = [scan_repo(p) for p in data.get("projects", []) if not p.get("archived", False)]

    bat_path = resolve_autosync_bat(args.autosync_log, args.autosync_bat)
    snapshot = {
        "schema_version": 1,
        "generated_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "autosync": read_autosync_alerts(args.autosync_log, active_repos=read_active_autosync_repos(bat_path)),
        "repositories": repos,
    }

    output_file = args.data_dir / "git_snapshot.json"
    atomic_write_json(output_file, snapshot)

    print(f"[OK] Snapshot genere : {output_file}")
    for r in repos:
        status = "OK" if r["exists"] else "ABSENT"
        dirty = len(r["dirty_files"])
        print(f"  - {r['name']:22s} | {status:6s} | branche={r['current_branch']} | non-commites={dirty}")
    print(f"  - Alertes actives autosync.bat : {len(snapshot['autosync']['alerts'])}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

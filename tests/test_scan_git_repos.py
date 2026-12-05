"""Tests unitaires pour scripts/scan_git_repos.py (100 % stdlib)."""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT_DIR / "scripts"))

import scan_git_repos as sgr  # noqa: E402


class TestScanGitRepos(unittest.TestCase):
    def test_alerts_ignore_resolved_errors_and_keep_active_ones(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            log_file = Path(tmp) / "sauvegarde_log.txt"
            log_file.write_text(
                "\n".join(
                    [
                        "[28/11/2026 23:52:35,66] INFO [PilotageGit] : Depot deja a jour.",
                        "[28/11/2026 23:52:33,99] CONFLIT [ChasseBrumeProjets] : Conflit detecte lors du pull --rebase (master).",
                        "[28/11/2026 23:52:30,56] SUCCES [GeminiConfig] : Synchronisation bidirectionnelle OK (master).",
                        "[27/11/2026 10:00:00,00] ERREUR [GeminiConfig] : Impossible de joindre GitHub (fetch).",
                        "[26/11/2026 09:00:00,00] ERREUR [PilotageGit] : Echec du push.",
                    ]
                ),
                encoding="utf-8",
            )

            res = sgr.read_autosync_alerts(log_file)
            self.assertTrue(res["log_found"])
            self.assertEqual(len(res["alerts"]), 1)
            self.assertEqual(res["alerts"][0]["repo"], "ChasseBrumeProjets")
            self.assertEqual(res["alerts"][0]["level"], "CONFLIT")

    def test_atomic_write_json_leaves_no_temp_files(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "git_snapshot.json"
            payload = {"schema_version": 1, "ok": True}
            sgr.atomic_write_json(target, payload)

            self.assertTrue(target.exists())
            self.assertEqual(json.loads(target.read_text(encoding="utf-8")), payload)
            leftovers = [p for p in Path(tmp).iterdir() if p.name.startswith(".tmp_snapshot_")]
            self.assertEqual(leftovers, [])

    def test_scan_repo_handles_missing_and_real_git_repo(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            missing = sgr.scan_repo({"id": "ghost", "name": "Ghost", "local_path": str(Path(tmp) / "nope")})
            self.assertFalse(missing["exists"])
            self.assertIsNotNone(missing["error"])

            repo_dir = Path(tmp) / "demo_repo"
            repo_dir.mkdir()
            subprocess.run(["git", "-C", str(repo_dir), "init", "-b", "master"], check=True, capture_output=True)
            subprocess.run(["git", "-C", str(repo_dir), "config", "user.email", "test@local"], check=True)
            subprocess.run(["git", "-C", str(repo_dir), "config", "user.name", "Test"], check=True)
            (repo_dir / "README.md").write_text("hello\n", encoding="utf-8")
            subprocess.run(["git", "-C", str(repo_dir), "add", "README.md"], check=True)
            subprocess.run(["git", "-C", str(repo_dir), "commit", "-m", "init"], check=True, capture_output=True)
            (repo_dir / "dirty.txt").write_text("untracked\n", encoding="utf-8")

            scanned = sgr.scan_repo(
                {
                    "id": "demo",
                    "name": "Demo",
                    "type": "mono-branche",
                    "local_path": str(repo_dir),
                    "branches": ["master"],
                }
            )
            self.assertTrue(scanned["exists"])
            self.assertEqual(scanned["current_branch"], "master")
            self.assertEqual(len(scanned["dirty_files"]), 1)
            self.assertEqual(len(scanned["branches"]["master"]["recent_commits"]), 1)

    def test_alerts_ignore_retired_repos_not_in_autosync_bat(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bat_file = Path(tmp) / "autosync.bat"
            bat_file.write_text(
                'call :SYNC_REPO "PilotageGit" "./Pilotage"\nREM call :SYNC_REPO "OldRepo" "./Old"\n',
                encoding="utf-8",
            )
            log_file = Path(tmp) / "sauvegarde_log.txt"
            log_file.write_text(
                "\n".join(
                    [
                        "[28/11/2026 23:52:35,66] INFO [PilotageGit] : Depot deja a jour.",
                        "[28/11/2026 13:01:15,57] ERREUR [OldRepo] : Dossier introuvable.",
                    ]
                ),
                encoding="utf-8",
            )
            active = sgr.read_active_autosync_repos(bat_file)
            self.assertEqual(active, {"PilotageGit"})
            res = sgr.read_autosync_alerts(log_file, active_repos=active)
            self.assertEqual(res["alerts"], [])

    def test_resolve_autosync_bat_prefers_config_subdirectory(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            log_file = root / "sauvegarde_log.txt"
            fallback_bat = root / "autosync.bat"
            fallback_bat.write_text("", encoding="utf-8")

            self.assertEqual(sgr.resolve_autosync_bat(log_file), fallback_bat)

            config_dir = root / "config"
            config_dir.mkdir()
            config_bat = config_dir / "autosync.bat"
            config_bat.write_text("", encoding="utf-8")
            self.assertEqual(sgr.resolve_autosync_bat(log_file), config_bat)

            explicit_bat = root / "custom.bat"
            self.assertEqual(sgr.resolve_autosync_bat(log_file, explicit_bat), explicit_bat)

    def test_main_supports_data_path_archived_filter_and_utc_z_format(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            data_dir = root / "data"
            data_dir.mkdir()
            repo_dir = root / "active_repo"
            repo_dir.mkdir()
            subprocess.run(["git", "-C", str(repo_dir), "init", "-b", "master"], check=True, capture_output=True)
            subprocess.run(["git", "-C", str(repo_dir), "config", "user.email", "test@local"], check=True)
            subprocess.run(["git", "-C", str(repo_dir), "config", "user.name", "Test"], check=True)
            (repo_dir / "README.md").write_text("hello\n", encoding="utf-8")
            subprocess.run(["git", "-C", str(repo_dir), "add", "README.md"], check=True)
            subprocess.run(["git", "-C", str(repo_dir), "commit", "-m", "init"], check=True, capture_output=True)

            config_dir = root / ".gemini" / "config"
            config_dir.mkdir(parents=True)
            (config_dir / "autosync.bat").write_text('call :SYNC_REPO "ActiveRepo" "./Active"\n', encoding="utf-8")
            log_file = root / ".gemini" / "sauvegarde_log.txt"
            log_file.write_text("[28/11/2026 18:00:00,00] INFO [ActiveRepo] : OK\n", encoding="utf-8")

            projects_payload = {
                "schema_version": 1,
                "projects": [
                    {
                        "id": "active-repo",
                        "name": "ActiveRepo",
                        "type": "mono-branche",
                        "local_path": str(repo_dir),
                        "pilotage_path": None,
                        "data_path": str(data_dir),
                        "branches": ["master"],
                        "url_validation": None,
                        "url_prod": None,
                        "autosync": True,
                        "archived": False,
                    },
                    {
                        "id": "archived-repo",
                        "name": "ArchivedRepo",
                        "type": "mono-branche",
                        "local_path": str(root / "deleted_archived_repo"),
                        "pilotage_path": None,
                        "data_path": None,
                        "branches": ["master"],
                        "url_validation": None,
                        "url_prod": None,
                        "autosync": False,
                        "archived": True,
                    },
                ],
            }
            (data_dir / "projects.json").write_text(json.dumps(projects_payload), encoding="utf-8")

            with mock.patch.object(sys, "argv", ["scan_git_repos.py", "--data-dir", str(data_dir), "--autosync-log", str(log_file)]):
                code = sgr.main()

            self.assertEqual(code, 0)
            snapshot = json.loads((data_dir / "git_snapshot.json").read_text(encoding="utf-8"))
            self.assertRegex(snapshot["generated_at"], r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$")
            self.assertEqual([r["project_id"] for r in snapshot["repositories"]], ["active-repo"])


if __name__ == "__main__":
    unittest.main()

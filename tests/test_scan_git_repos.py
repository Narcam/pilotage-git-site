"""Tests unitaires pour scripts/scan_git_repos.py (100 % stdlib)."""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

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
                'call :SYNC_REPO "PilotageGit" "H:\\Pilotage"\nREM call :SYNC_REPO "OldRepo" "H:\\Old"\n',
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

if __name__ == "__main__":
    unittest.main()
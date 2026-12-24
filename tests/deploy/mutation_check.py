#!/usr/bin/env python3
"""
tests/deploy/mutation_check.py

Proves that the scenario tests actually guard deploy.sh. For each safeguard in the
script, it removes that one safeguard in a temporary copy and runs
tests/deploy/run_scenarios.py against the copy. Every removal must make at least one
scenario fail. A removal that no scenario notices is a safeguard with no test.

Run it by hand after ANY change to deploy.sh. It is not part of CI, because it runs the
whole scenario suite once per safeguard and takes a few minutes:

    python3 tests/deploy/mutation_check.py

It exits non-zero if any of these happen:
  - the unmodified script does not pass every scenario
  - a safeguard's text is no longer found exactly once in deploy.sh (update its entry)
  - a removal leaves invalid bash (fix the entry, or it would be "caught" by a syntax error)
  - the suite crashes instead of failing a scenario
  - any removal goes unnoticed

When you add a safeguard to deploy.sh, add an entry to SAFEGUARDS below, and add a
scenario to run_scenarios.py if none catches it yet. Nothing here touches the repository:
every copy lives in a temporary directory.
"""

from __future__ import annotations

import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]

# (what the safeguard does, text in deploy.sh, what that text becomes with it removed)
SAFEGUARDS: list[tuple[str, str, str]] = [
    ("fail() acts only in the main shell (one report, one rollback)",
     "  (( BASH_SUBSHELL == 0 )) || exit 1\n", ""),
    ("preflight: refuses unless on BRANCH",
     '[[ "$current_branch" == "$BRANCH" ]] || fail', "true || fail"),
    ("preflight: refuses a dirty checkout",
     '[[ -z "$local_changes" ]] || fail', "true || fail"),
    ("preflight: a failing `git status` can't pass for a clean tree",
     'local_changes="$(git status --porcelain)"\n[[ -z "$local_changes" ]] || fail',
     '[[ -z "$(git status --porcelain)" ]] || fail'),
    ("preflight: refuses commits that are not on origin",
     'git merge-base --is-ancestor HEAD "$TARGET" || fail', "true || fail"),
    ("gate: refuses when there is no green run",
     '[[ -n "$green" ]] || fail', "true || fail"),
    ("gate: reads only CI_WORKFLOW",
     '--workflow "$CI_WORKFLOW" ', ""),
    ("gate: counts only push runs",
     " --event push", ""),
    ("gate: a rename counts as a deletion plus an addition",
     ' --no-renames "$green"', ' "$green"'),
    ("gate: refuses untested changes",
     "if (( ${#untested[@]} > 0 )); then", "if false; then"),
    ("gate: README.md is exempt, so a README-only commit deploys",
     "CI_EXEMPT_PATHS=(README.md)", "CI_EXEMPT_PATHS=()"),
    ("units: a changed unit file is installed",
     '      sudo install -m 644 "$src" "$dst"\n', ""),
    ("units: daemon-reload runs after a unit file is installed",
     "    sudo systemctl daemon-reload\n", "    :\n"),
    ("restart: every service is restarted, not just the web app",
     '  sudo systemctl restart "${SERVICES[@]}"', '  sudo systemctl restart "${SERVICES[0]}"'),
    ("verify: the health check is polled, not checked once",
     '  (( SECONDS < deadline )) || fail "$HEALTH_URL did not report ${NEW_COMMIT:0:7} within ${HEALTH_TIMEOUT}s"\n  sleep 1\n',
     '  fail "$HEALTH_URL did not report ${NEW_COMMIT:0:7} within ${HEALTH_TIMEOUT}s"\n'),
    ("verify: the web app must serve the new commit",
     ' && [[ "$body" == *"$NEW_COMMIT"* ]]; do', "; do"),
    ("verify: every service must log the new commit",
     ' \\\n        && [[ "$logs" == *"commit=$NEW_COMMIT"* ]]; do', "; do"),
    ("verify: the journal is polled, not read once",
     '    sleep 1\n  done\ndone\nlog "all services',
     '    break\n  done\n  [[ "$logs" == *"commit=$NEW_COMMIT"* ]] || fail "$svc did not log commit="\ndone\nlog "all services'),
    ("verify: a service that restarts within STABLE_SECONDS fails the deploy",
     '[[ "$now" != "0" && "$now" == "${pid[$svc]}" ]] || fail', "true || fail"),
    ("rollback: resets the checkout to the previous commit",
     '  git reset --hard --quiet "$PREV_COMMIT"   # safe: preflight required a clean tree\n', ""),
    ("rollback: reinstalls the previous commit's unit files",
     "    install_units\n    restart_services\n    log \"rolled back", "    restart_services\n    log \"rolled back"),
    ("rollback: restarts the services on the previous commit",
     "    install_units\n    restart_services\n    log \"rolled back", "    install_units\n    log \"rolled back"),
]


def copy_of_repo(script: str) -> Path:
    """A temporary directory holding what the scenario suite reads, with `script` as deploy.sh."""
    root = Path(tempfile.mkdtemp(prefix="deploy-mutation-"))
    (root / "deploy.sh").write_text(script, encoding="utf-8")
    (root / "deploy.sh").chmod(0o755)
    shutil.copy(REPO / ".gitignore", root / ".gitignore")
    shutil.copytree(REPO / "deploy", root / "deploy")
    shutil.copytree(REPO / "tests" / "deploy", root / "tests" / "deploy")
    return root


def run_suite(script: str) -> tuple[int, list[str], str]:
    """Runs the scenarios against `script`: (exit code, names of failed scenarios, output)."""
    root = copy_of_repo(script)
    try:
        proc = subprocess.run([sys.executable, str(root / "tests" / "deploy" / "run_scenarios.py")],
                              capture_output=True, text=True, timeout=900)
    finally:
        shutil.rmtree(root, ignore_errors=True)
    failed = [line[len("FAIL  "):] for line in proc.stdout.splitlines() if line.startswith("FAIL  ")]
    return proc.returncode, failed, proc.stdout + proc.stderr


def is_valid_bash(script: str) -> bool:
    with tempfile.NamedTemporaryFile("w", suffix=".sh", delete=False) as f:
        f.write(script)
    try:
        return subprocess.run(["bash", "-n", f.name], capture_output=True).returncode == 0
    finally:
        Path(f.name).unlink()


def main() -> int:
    script = (REPO / "deploy.sh").read_text(encoding="utf-8")

    print("unmodified deploy.sh ...", flush=True)
    code, failed, output = run_suite(script)
    if code != 0 or failed or not re.search(r"^(\d+) of \1 scenarios passed$", output, re.MULTILINE):
        print("  the unmodified script does not pass every scenario; fix that first:\n" + output)
        return 1
    print("  every scenario passes\n")

    problems = 0
    for name, old, new in SAFEGUARDS:
        count = script.count(old)
        if count != 1:
            print(f"ERROR   {name}\n        its text occurs {count} times in deploy.sh, expected once; update this entry")
            problems += 1
            continue
        mutant = script.replace(old, new)
        if not is_valid_bash(mutant):
            print(f"ERROR   {name}\n        removing it leaves invalid bash; fix this entry")
            problems += 1
            continue
        code, failed, output = run_suite(mutant)
        if failed:
            print(f"CAUGHT  {name}\n        by: {', '.join(failed)}", flush=True)
        elif code != 0:
            print(f"ERROR   {name}\n        the suite crashed instead of failing a scenario:\n{output[-2000:]}")
            problems += 1
        else:
            print(f"MISSED  {name}\n        no scenario fails without it: add one to run_scenarios.py")
            problems += 1

    print(f"\n{len(SAFEGUARDS) - problems} of {len(SAFEGUARDS)} safeguards are caught by a scenario")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())

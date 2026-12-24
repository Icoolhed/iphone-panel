#!/usr/bin/env python3
"""
tests/deploy/run_scenarios.py

Runs the repository's deploy.sh through every situation it is meant to handle, against a
real git origin (a local bare repository) and a real checkout, with the machine around it
stubbed: sudo, systemctl, journalctl, curl, gh and sleep (tests/deploy/stubs/), plus two
pass-through stubs: git (unless a scenario makes `git status` fail) and cmp (which reads
/etc/systemd/system from the scenario's own state, where the sudo stub installs units). Everything
happens in a temporary directory. It needs no root, no network and no GitHub.

For every scenario it asserts:
  - the exit code
  - which commit the checkout ends on
  - how many times the services were restarted
  - how many "[deploy] FAILED" lines were printed
  - why it failed (a phrase from the message)
  - which commit the services end up running
  - which unit files were installed, how many times daemon-reload ran, and which commit's
    unit files are installed at the end
It exits non-zero if any scenario differs from what is expected.

    python3 tests/deploy/run_scenarios.py

The one change made to the script under test is HEALTH_TIMEOUT, from 15 to 2 seconds, so
the timeout scenarios finish quickly. SERVICES, BRANCH and CI_WORKFLOW are read from
deploy.sh. If you adapt build() or add services, adapt the stubs here to match.
"""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
STUBS = HERE / "stubs"
REAL_GIT = shutil.which("git")   # found before the stubs go on PATH; the git stub hands over to it
REAL_CMP = shutil.which("cmp")   # same for the cmp stub
SCRIPT = (REPO / "deploy.sh").read_text(encoding="utf-8")


def _config(pattern: str) -> str:
    match = re.search(pattern, SCRIPT, re.MULTILINE)
    if not match:
        sys.exit(f"could not read {pattern!r} from deploy.sh")
    return match.group(1)


BRANCH = _config(r'^BRANCH="([^"]+)"')
CI_WORKFLOW = _config(r'^CI_WORKFLOW="([^"]+)"')
SERVICES = _config(r"^SERVICES=\(([^)]*)\)").split()
WEB, WORKER = SERVICES[0], SERVICES[-1]
OTHER_WORKFLOW = "lint.yml"   # stands for any workflow that is not CI_WORKFLOW


def git(*args: str, cwd: Path | None = None) -> str:
    result = subprocess.run(
        ["git", "-c", "user.name=test", "-c", "user.email=test@example.com", *args],
        cwd=cwd, check=True, capture_output=True, text=True,
    )
    return result.stdout.strip()


class Sim:
    """One origin, one developer clone ("work") and one VM checkout ("vm"). The VM is
    running `base`, which CI has passed; each scenario then pushes whatever it needs."""

    def __init__(self, root: Path):
        self.origin, self.work, self.vm, self.state = (root / n for n in ("origin.git", "work", "vm", "state"))
        self.state.mkdir()
        git("init", "-q", "--bare", "-b", BRANCH, str(self.origin))
        git("clone", "-q", str(self.origin), str(self.work))

        patched = SCRIPT.replace("HEALTH_TIMEOUT=15 ", "HEALTH_TIMEOUT=2  ", 1)
        if patched == SCRIPT:
            sys.exit("could not shorten HEALTH_TIMEOUT in the copy under test")
        (self.work / "deploy.sh").write_text(patched, encoding="utf-8")
        (self.work / "deploy.sh").chmod(0o755)
        units = self.work / "deploy" / "systemd"
        units.mkdir(parents=True)
        for svc in SERVICES:
            real = REPO / "deploy" / "systemd" / f"{svc}.service"
            shutil.copy(real if real.exists() else real.with_name(f"{svc}.service.example"), units / f"{svc}.service")
        shutil.copy(REPO / ".gitignore", self.work / ".gitignore")
        (self.work / "requirements.txt").write_text("flask==3.0.0\n")
        (self.work / "app.py").write_text("print('app')\n")
        (self.work / "README.md").write_text("# app\n")
        self.base = self.commit("base", change=lambda repo: None)

        git("clone", "-q", str(self.origin), str(self.vm))
        pip = self.vm / "venv" / "bin" / "pip"
        pip.parent.mkdir(parents=True)
        pip.write_text(
            '#!/usr/bin/env bash\necho "pip install @ $(git rev-parse --short HEAD)" >> "$DT_STATE/calls.log"\n'
            'if grep -q BROKEN requirements.txt; then echo "ERROR: no matching distribution for BROKEN" >&2; exit 1; fi\n'
        )
        pip.chmod(0o755)

        # The base commit's unit files, as installed by the deploy that put `base` on the VM.
        (self.state / "etc").mkdir()
        for svc in SERVICES:
            shutil.copy(units / f"{svc}.service", self.state / "etc" / f"{svc}.service")

        self.flag("prev", self.base)
        self.flag("web_service", WEB)
        (self.state / "calls.log").touch()
        for svc in SERVICES:
            self.flag(f"running_{svc}", self.base)
            self.flag(f"pid_{svc}", "100")
            self.flag(f"journal_{svc}", f"{int(time.time()) - 500} commit={self.base}\n")
        self.runs: list[dict] = []
        self.ci(self.base, "success")

    def commit(self, message: str, change: Callable[[Path], None] | None = None, repo: Path | None = None,
               push: bool = True) -> str:
        repo = repo or self.work
        if change is None:
            with open(repo / "app.py", "a") as f:
                f.write(f"# {message}\n")
        else:
            change(repo)
        git("add", "-A", cwd=repo)
        git("commit", "-qm", message, cwd=repo)
        if repo == self.work and push:
            git("push", "-q", "origin", BRANCH, cwd=repo)
        return git("rev-parse", "HEAD", cwd=repo)

    def unit_files_at(self, sha: str) -> dict:
        return {svc: git("show", f"{sha}:deploy/systemd/{svc}.service", cwd=self.work) + "\n" for svc in SERVICES}

    def ci(self, sha: str, result: str, workflow: str = CI_WORKFLOW, event: str = "push") -> None:
        """Record a workflow run on `sha`: result is success, failure or in_progress."""
        done = result != "in_progress"
        self.runs.append({"workflow": workflow, "branch": BRANCH, "event": event, "sha": sha,
                          "status": "completed" if done else "in_progress", "conclusion": result if done else ""})

    def flag(self, name: str, content: str = "") -> None:
        (self.state / name).write_text(content)

    def deploy(self) -> dict:
        (self.state / "runs.json").write_text(json.dumps(self.runs))
        env = {**os.environ, "PATH": f"{STUBS}{os.pathsep}{os.environ['PATH']}",
               "DT_STATE": str(self.state), "DT_VM": str(self.vm), "DT_REAL_GIT": REAL_GIT, "DT_REAL_CMP": REAL_CMP}
        proc = subprocess.run(["bash", str(self.vm / "deploy.sh")], cwd=self.state, env=env,
                              capture_output=True, text=True, timeout=120)
        calls = (self.state / "calls.log").read_text().splitlines()
        return {
            "rc": proc.returncode,
            "head": git("rev-parse", "HEAD", cwd=self.vm),
            "restarts": sum(1 for c in calls if c.startswith("systemctl restart")),
            "failed": sum(1 for line in proc.stderr.splitlines() if line.startswith("[deploy] FAILED")),
            "running": {(self.state / f"running_{svc}").read_text().strip() for svc in SERVICES},
            "gh_calls": [c for c in calls if c.startswith("gh ")],
            "installs": [c.split()[-1].rsplit("/", 1)[-1].removesuffix(".service")
                         for c in calls if c.startswith("sudo install ")],
            "reloads": sum(1 for c in calls if c.startswith("systemctl daemon-reload")),
            "units": {svc: (self.state / "etc" / f"{svc}.service").read_text() for svc in SERVICES},
            "output": proc.stdout + proc.stderr,
        }


# ---------------------------------------------------------------------------
# Scenarios. Each sets up a Sim and returns the commits it made, by name; the
# expectation refers to commits by those names ("base" is always there).
# ---------------------------------------------------------------------------

def _new_green(sim: Sim) -> dict:
    new = sim.commit("new code")
    sim.ci(new, "success")
    return {"new": new}


def happy(sim):
    return _new_green(sim)


def slow_web_start(sim):
    sim.flag("slow_web", "3")
    return _new_green(sim)


def slow_worker(sim):
    sim.flag(f"journal_delay_{WORKER}", "3")
    return _new_green(sim)


def readme_only_commit(sim):
    commits = _new_green(sim)
    sim.ci(commits["new"], "success", workflow=OTHER_WORKFLOW)
    # A commit that changes only README.md and has no CI_WORKFLOW run of its own.
    commits["readme"] = sim.commit("docs: update README",
                                   change=lambda r: (r / "README.md").write_text("# app\n\nOverview.\n"))
    return commits


def readme_plus_code_change(sim):
    commits = _new_green(sim)

    def both(repo):
        (repo / "README.md").write_text("# app\n\nOverview.\n")
        with open(repo / "app.py", "a") as f:
            f.write("# and a code change\n")
    commits["mixed"] = sim.commit("readme and code", change=both)
    return commits


def ci_not_green_yet(sim):
    new = sim.commit("new code")
    sim.ci(new, "in_progress")
    return {"new": new}


def no_green_run(sim):
    sim.runs.clear()
    sim.ci(sim.base, "failure")
    new = sim.commit("new code")
    sim.ci(new, "failure")
    sim.ci(new, "success", workflow=OTHER_WORKFLOW)   # a green run of another workflow does not count
    return {"new": new}


def gh_not_logged_in(sim):
    sim.flag("gh_fails")
    return _new_green(sim)


def local_commit_on_vm(sim):
    commits = _new_green(sim)
    commits["local"] = sim.commit("edited on the VM", repo=sim.vm)
    return commits


def health_on_old_commit(sim):
    sim.flag("health_old")
    return _new_green(sim)


def worker_on_old_commit(sim):
    sim.flag(f"stale_{WORKER}")
    return _new_green(sim)


def crash_loop(sim):
    sim.flag(f"crashloop_{WORKER}")
    return _new_green(sim)


def systemctl_show_failing(sim):
    sim.flag("show_fails")
    return _new_green(sim)


def failed_build(sim):
    new = sim.commit("broken dependency", change=lambda r: open(r / "requirements.txt", "a").write("BROKEN\n"))
    sim.ci(new, "success")
    return {"new": new}


def dirty_tree(sim):
    (sim.vm / "stray-backup.db").write_text("left in the checkout")
    return _new_green(sim)


def wrong_branch(sim):
    git("checkout", "-qb", "other", cwd=sim.vm)
    return _new_green(sim)


def git_status_failing(sim):
    """`git status` errors (a corrupt index, say) while the checkout has an untracked file.
    The preflight must stop, not read the empty output as a clean tree."""
    sim.flag("git_status_fails")
    (sim.vm / "stray-backup.db").write_text("left in the checkout")
    return _new_green(sim)


def pr_run_shadowing_main(sim):
    """A fork opens a pull request from a branch it also calls main. Its commit never reaches
    this repository's main, and its green CI run is newer than main's. Only push runs count,
    so the deploy goes ahead on main's own green commit."""
    commits = _new_green(sim)
    git("checkout", "-qb", "fork-main", cwd=sim.work)
    commits["fork"] = sim.commit("change from a fork", push=False)
    sim.ci(commits["fork"], "success", event="pull_request")
    return commits


def _change_worker_unit(repo):
    with open(repo / "deploy" / "systemd" / f"{WORKER}.service", "a") as f:
        f.write("# changed by this commit\n")


def unit_file_changed(sim):
    """A commit changes one unit file: only that unit is installed, then daemon-reload runs once."""
    new = sim.commit("worker unit changed", change=_change_worker_unit)
    sim.ci(new, "success")
    return {"new": new}


def unit_file_changed_then_rolled_back(sim):
    """The same, but the deploy fails verification: the rollback puts the previous unit back."""
    sim.flag("health_old")
    return unit_file_changed(sim)


def code_renamed_to_readme(sim):
    """The last green commit has no README.md; the next one renames code to README.md. With
    rename detection on, `git diff --name-only` lists only README.md (the new name) and the
    gate would let a deleted app.py through as an exempt README change."""
    new = sim.commit("new code, README removed", change=lambda r: git("rm", "-q", "README.md", cwd=r))
    sim.ci(new, "success")
    renamed = sim.commit("rename", change=lambda r: git("mv", "app.py", "README.md", cwd=r))
    return {"new": new, "renamed": renamed}


@dataclass
class Expect:
    rc: int
    head: str          # name of the commit the checkout ends on
    restarts: int
    failed: int        # number of "[deploy] FAILED" lines
    reason: str        # a phrase that must appear in the output
    running: str       # name of the commit every service ends up running
    installs: tuple = ()   # services whose unit file was installed, in order
    reloads: int = 0       # number of `systemctl daemon-reload` runs
    units: str = "base"    # name of the commit whose unit files are installed at the end


OK_NEW = Expect(0, "new", 1, 0, "deploy complete", "new")
REFUSED = dict(rc=1, head="base", restarts=0, failed=1, running="base")
ROLLED_BACK = dict(rc=1, head="base", restarts=2, failed=1, running="base")

SCENARIOS: list[tuple[str, Callable, Expect]] = [
    ("happy path", happy, OK_NEW),
    ("slow web start", slow_web_start, OK_NEW),
    ("slow worker", slow_worker, OK_NEW),
    ("README-only commit", readme_only_commit, Expect(0, "readme", 1, 0, "deploy complete", "readme")),
    ("README plus code change", readme_plus_code_change, Expect(reason="app.py", **REFUSED)),
    ("CI not green yet", ci_not_green_yet, Expect(reason="CI still running or failed", **REFUSED)),
    ("no green run", no_green_run, Expect(reason=f"no successful {CI_WORKFLOW} run", **REFUSED)),
    ("gh not logged in", gh_not_logged_in, Expect(reason="gh run list", **REFUSED)),
    ("local commit on the VM", local_commit_on_vm,
     Expect(1, "local", 0, 1, f"commits that are not on origin/{BRANCH}", "base")),
    ("health on old commit", health_on_old_commit, Expect(reason="did not report", **ROLLED_BACK)),
    ("worker on old commit", worker_on_old_commit, Expect(reason=f"{WORKER} did not log commit=", **ROLLED_BACK)),
    ("crash loop", crash_loop, Expect(reason=f"{WORKER} stopped or restarted", **ROLLED_BACK)),
    ("systemctl show failing", systemctl_show_failing, Expect(reason="systemctl show", **ROLLED_BACK)),
    ("failed build", failed_build, Expect(reason="pip install", **REFUSED)),
    ("dirty tree", dirty_tree, Expect(reason="local changes", **REFUSED)),
    ("wrong branch", wrong_branch, Expect(reason=f"not on {BRANCH}", **REFUSED)),
    ("code renamed to README.md", code_renamed_to_readme, Expect(reason="app.py", **REFUSED)),
    ("git status failing", git_status_failing, Expect(reason="git status", **REFUSED)),
    ("PR run shadowing main", pr_run_shadowing_main, OK_NEW),
    ("unit file changed", unit_file_changed,
     Expect(0, "new", 1, 0, f"installed updated {WORKER}.service", "new", installs=(WORKER,), reloads=1, units="new")),
    ("unit file changed, then rolled back", unit_file_changed_then_rolled_back,
     Expect(reason="did not report", installs=(WORKER, WORKER), reloads=2, units="base", **ROLLED_BACK)),
]


def check(name: str, setup: Callable, expect: Expect) -> list[str]:
    root = Path(tempfile.mkdtemp(prefix="deploy-test-"))
    try:
        sim = Sim(root)
        commits = {"base": sim.base, **setup(sim)}
        got = sim.deploy()
        expected_units = sim.unit_files_at(commits[expect.units])
    finally:
        shutil.rmtree(root, ignore_errors=True)

    label = {sha: n for n, sha in commits.items()}
    problems = []
    if got["rc"] != expect.rc:
        problems.append(f"exit code {got['rc']}, expected {expect.rc}")
    if got["head"] != commits[expect.head]:
        problems.append(f"checkout on {label.get(got['head'], got['head'][:7])}, expected {expect.head}")
    if got["restarts"] != expect.restarts:
        problems.append(f"{got['restarts']} restarts, expected {expect.restarts}")
    if got["failed"] != expect.failed:
        problems.append(f"{got['failed']} FAILED lines, expected {expect.failed}")
    if expect.reason not in got["output"]:
        problems.append(f"output does not mention {expect.reason!r}")
    if got["running"] != {commits[expect.running]}:
        problems.append(f"services running {sorted(label.get(s, s[:7]) for s in got['running'])}, expected {expect.running}")
    if got["installs"] != list(expect.installs):
        problems.append(f"installed units {got['installs'] or 'none'}, expected {list(expect.installs) or 'none'}")
    if got["reloads"] != expect.reloads:
        problems.append(f"{got['reloads']} daemon-reloads, expected {expect.reloads}")
    if got["units"] != expected_units:
        wrong = sorted(svc for svc in SERVICES if got["units"][svc] != expected_units[svc])
        problems.append(f"installed unit files for {wrong} are not {expect.units}'s")
    for call in got["gh_calls"]:
        if f"--workflow {CI_WORKFLOW}" not in call or "--status success" not in call:
            problems.append(f"the CI gate asked gh something else: {call}")
    if problems:
        problems.append("output:\n" + "\n".join("      " + line for line in got["output"].splitlines()))
    return problems


def main() -> int:
    failures = 0
    for name, setup, expect in SCENARIOS:
        problems = check(name, setup, expect)
        print(f"{'PASS' if not problems else 'FAIL'}  {name}")
        for problem in problems:
            print(f"      {problem}")
        failures += bool(problems)
    print(f"\n{len(SCENARIOS) - failures} of {len(SCENARIOS)} scenarios passed")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())

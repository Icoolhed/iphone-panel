# Deploying with deploy.sh

`deploy.sh` deploys a git checkout on a VM that runs the app as systemd services behind a
Cloudflare Tunnel. You run it by hand on the VM, from the checkout:

```bash
./deploy.sh
```

It is a template. Before the first deploy, edit its CONFIG block and `build()` (install
steps, asset build, migrations) for the project.

## Configuration

| Setting | Default | What it is |
|---|---|---|
| `BRANCH` | `main` | The branch that gets deployed. |
| `SERVICES` | `myapp-web myapp-worker` | Every long-running service of the app, not just the web app. |
| `UNIT_DIR` | `deploy/systemd` | Where the unit files live in the repo. |
| `HEALTH_URL` | `http://127.0.0.1:8001/healthz` | The web app's health endpoint, on loopback. |
| `HEALTH_TIMEOUT` | `15` | Seconds the web app gets to serve the new commit. The services get the same again to log it. |
| `STABLE_SECONDS` | `10` | How long every service must then keep the same process. |
| `REQUIRE_GREEN_CI` | `1` | Refuse to deploy changes CI hasn't passed (needs `gh`). |
| `CI_WORKFLOW` | `ci.yml` | The workflow file that runs the tests. The gate reads only this workflow. |
| `CI_EXEMPT_PATHS` | `README.md` | Files that may change after the last green run without a new one. These are exact paths from the repo root, with no wildcards, so `docs/README.md` is not covered. Anything listed here deploys untested. |

## What it does, in order

1. **Preflight.** Refuses unless the checkout is on `BRANCH` and has no local changes.
   Untracked files count as changes. A backup left in the checkout, `.env`, `venv/` or
   compiled assets would block every deploy unless they are in `.gitignore`. The
   template's `.gitignore` covers `.env`, virtualenvs, Python caches and `node_modules/`;
   add the project's compiled asset output to it too, since `build()` rebuilds it on every
   deploy. If git itself errors here (a corrupt index, say), the deploy stops. The script
   saves git's output before comparing it, so an error can't pass for a clean tree. That
   clean check is what makes the rollback's `git reset --hard` safe.
2. **Local commits.** Fetches `origin/BRANCH` and refuses if the checkout has any commit
   that isn't on it. A commit made on the VM itself can never be deployed, so it can never
   skip CI.
3. **CI gate** (`REQUIRE_GREEN_CI=1`). Finds the newest commit on `BRANCH` for which
   `CI_WORKFLOW` passed. It refuses if anything other than `CI_EXEMPT_PATHS` changed
   between that commit and `origin/BRANCH`, so it refuses while CI is still running or
   after it failed. Renames are counted as a deletion plus an addition, so code renamed to
   an exempt name still counts as a code change. A commit that changes only `README.md`
   passes without a CI run of its own.
   It counts only runs triggered by a push to `BRANCH`, and ignores pull-request runs, for
   two reasons. First, a pull request from a fork can come from a branch that is also
   called `main`, and its commit isn't on this repository's `main`. Second, a
   pull-request run tests the PR merged into the target branch, not a commit that exists
   on `BRANCH`.
4. **Pull.** Fast-forwards the checkout to `origin/BRANCH`.
5. **Build.** Runs `build()`: dependencies, compiled assets, migrations.
6. **Units.** Installs any `deploy/systemd/<service>.service` that differs from the copy in
   `/etc/systemd/system`, then runs `systemctl daemon-reload` if anything changed.
7. **Restart.** Restarts every service in `SERVICES`.
8. **Verify.**
   - It polls `HEALTH_URL` until the web app's response contains the new commit sha.
   - It polls each service's journal until that service has logged `commit=<new sha>`
     since the deploy started. The web poll gets `HEALTH_TIMEOUT` seconds, and the journal
     poll gets another `HEALTH_TIMEOUT`, shared by all services.
   - It checks that every service still has the same main PID `STABLE_SECONDS` later,
     which catches a crash loop.
9. **Rollback.** On any failure after the pull, it resets the checkout to the previous
   commit and runs `build()` again. If services had already been touched, it also
   reinstalls the previous unit files and restarts the services. It does not re-verify the
   rolled-back version; check it yourself before retrying.

## What the app must do

- **Log its commit once at startup**, as `commit=<full 40-character sha>`, in every
  service in `SERVICES`. Read the sha at startup with `git rev-parse HEAD` in the working
  directory, never from a value baked in at build time. Flush it. Python buffers stdout
  under systemd, which is why the example units set `PYTHONUNBUFFERED=1`; `logging` to
  stderr works too. If a service runs as a different user from the checkout's owner, git
  refuses to read the repository ("dubious ownership"); run it as the owner, or add a
  `safe.directory` entry for that user.
- **Serve `GET /healthz`** on the loopback port in `HEALTH_URL`, with no login, answering
  a body that contains the running commit sha and nothing else. "Loopback" is not a
  privacy boundary here: cloudflared on the same machine also connects from 127.0.0.1, so
  anything the tunnel routes to that port is public. Treat `/healthz` as public.
- **Be long-running.** Every service in `SERVICES` must stay up (`Type=simple` or
  similar, never `Type=oneshot`). One-off jobs belong in a timer, not in `SERVICES`.

## VM prerequisites

- **`gh` installed and authenticated** as the deploy user, with read access to the repo's
  Actions runs, and recent enough to have `gh run list --workflow`, `--event` and `--status`
  (check with `gh run list --help`). Without it, set `REQUIRE_GREEN_CI=0` and accept deploying
  untested commits.
- **Journal access.** Put the deploy user in the `systemd-journal` group (or `adm`), then
  log out and back in. Without it `journalctl -u` shows nothing, and every deploy fails
  the commit check and rolls back.
- **sudo** for `install`, `systemctl daemon-reload` and `systemctl restart`. The script
  asks for the password when it needs it.
- **`.env` and any database files `chmod 600`**, owned by the deploy user, and kept out of
  git (`.env` is already in `.gitignore`; add database files if they live in the
  checkout).
- **Unit files.** Copy `deploy/systemd/*.service.example` to `<service>.service` in the
  same folder, rename and edit them, put the same names in `SERVICES`, and commit them.
  The script installs them on each deploy, but it never enables them, so after the first
  deploy run `sudo systemctl enable <service>...` once, or they won't start after a
  reboot.

## CI

The template ships `.github/workflows/ci.yml`, which runs on every push and pull request to
`main`. Out of the box it runs only the tests of `deploy.sh` itself. **Add the project's own
test steps to that same workflow.** The gate only reads `CI_WORKFLOW`, so tests in any other
workflow never hold back a deploy. If you rename the file, change `CI_WORKFLOW` to match.

## Testing deploy.sh itself

`tests/deploy/run_scenarios.py` runs the real `deploy.sh` against a local git origin with
sudo, systemctl, journalctl, curl, gh and sleep stubbed (`tests/deploy/stubs/`). It also
uses two stubs that pass through to the real command: git, except when a scenario makes
`git status` fail, and cmp. The cmp stub reads `/etc/systemd/system` from the
scenario's own state, where the sudo stub installs unit files. It needs no root, network
or GitHub:

```bash
python3 tests/deploy/run_scenarios.py
```

It covers these scenarios:
- success: the happy path, a slow web app, a slow worker, a README-only commit, a
  pull-request run whose branch is also called `main`, a changed unit file
- refused by the CI gate: README plus code, CI not green yet, no green run, `gh` not
  logged in, code renamed to `README.md`
- refused by the preflight: a local commit on the VM, a dirty tree, the wrong branch,
  `git status` failing
- failed build
- rolled back after verification: health on the old commit, a worker on the old commit, a
  crash loop, `systemctl show` failing, a changed unit file whose deploy fails

For each one it checks:
- the exit code
- the commit the checkout ends on
- the restart count
- the FAILED lines
- the reason
- what the services run
- which unit files were installed, and how many daemon-reloads ran
- which commit's unit files are installed at the end

`ci.yml` runs it. When you adapt `build()` or `SERVICES`, adapt the stubs so it keeps
passing, and add a scenario for any new behaviour.

### The mutation check: after every change to deploy.sh

Passing scenarios only prove something if each safeguard has a scenario that fails
without it. `tests/deploy/mutation_check.py` checks exactly that. For each safeguard in
the script (every preflight check, every condition of the CI gate, installing changed
units, restarting every service, every verification step, the rollback), it removes that one safeguard in a temporary copy and runs the
scenarios. Every removal must make at least one scenario fail.

```bash
python3 tests/deploy/mutation_check.py
```

- **Run it by hand after any change to `deploy.sh`.** It is not in CI, because it runs
  the whole scenario suite once per safeguard (a few minutes). A change that keeps the
  scenarios green can still leave a safeguard untested.
- **Extend it when you add a safeguard.** Add an entry to `SAFEGUARDS` in the file: what
  the safeguard does, its exact text in `deploy.sh`, and what that text becomes with the
  safeguard removed. If no scenario then fails, add one to `run_scenarios.py`.

It fails, and says which entry, if any removal goes unnoticed (MISSED). It also fails if
an entry's text no longer appears exactly once in `deploy.sh`, or if a removal leaves
invalid bash (ERROR). So an edit to the script that moves a safeguard's text makes you
update the entry, rather than silently checking nothing.

## Known limits

- **Migrations must be backward compatible with the previous commit.** Rollback resets the
  code but does not reverse a migration, so the previous commit has to run against the new
  schema. Add columns and tables first; drop or rename in a later deploy.
- **Rollback restores dependencies only as well as they are pinned.** `pip install -r`
  does not downgrade `>=` requirements. Pin exact versions (`==`) if rollback must restore
  them.
- **Push access to the deploy branch is effectively root on the VM.** The unit files come
  from the repo and are installed with sudo, and a unit can set `User=root` and run any
  `ExecStart`. Limit who can push to that branch. Branch protection on a private repo
  needs a paid GitHub plan.
- **`CI_EXEMPT_PATHS` deploys untested.** Keep it to files that can't change what runs.
- **A failure during the rollback stops the script, on purpose.** Carrying on past a
  failed step would be worse. If the previous commit's build fails (no network, say), the
  checkout is back on the previous commit, but the services may still be running the new
  code. Check `git log -1` and `systemctl status` by hand.
- **After a rollback, the bad commit is still on `origin/BRANCH`.** The next
  `./deploy.sh` tries it again. Revert or fix it on the branch first.

## Firewall (ufw): the safe order

With a Cloudflare Tunnel, nothing needs to be reachable from outside except SSH, because
cloudflared only makes outbound connections. Enable ufw in this order so you can't lock
yourself out:

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH          # or: sudo ufw allow <port>/tcp if SSH is not on 22
# allow anything else that genuinely must be reachable from outside
sudo ufw enable
sudo ufw status verbose
```

Then, **before closing your current session**, open a **second** SSH session to the VM
and confirm it logs in. If it doesn't, fix the rule from the first session, which is still
open.

## First deploy checklist

- [ ] CONFIG and `build()` edited, unit files renamed and committed, `SERVICES` matches.
- [ ] The app logs `commit=<sha>` in every service and serves `/healthz` with the sha.
- [ ] The project's tests added to `ci.yml`, and `ci.yml` has passed at least once on
      `main` (the gate refuses with "no successful ci.yml run" until it has).
- [ ] `.env` and database files `chmod 600`; compiled asset output added to `.gitignore`.
- [ ] Deploy user in `systemd-journal`, `gh` authenticated, units enabled after the first
      deploy.
- [ ] **Break one deploy on purpose before trusting the script.** Do this after a good
      deploy exists, so there is a working version to roll back to. Push a commit that
      makes `/healthz` return a wrong sha, wait for CI, and run `./deploy.sh`. Watch it
      time out, print "restoring", and restart the services. Then confirm
      `curl -s <HEALTH_URL>` reports the previous sha and `git log -1` shows the previous
      commit. Finally, revert the bad commit on the branch and deploy again.

# Share pinned hook engines offline

**Opt-in preview.** The [default install](README.md) keeps both hooks local. Choose hybrid when several projects
should reuse the same reviewed command guard and session-start code. Each project commits its own exact version,
SHA-256 digest and source payload. A new clone can rebuild the cache offline. Updating one project leaves the
others pinned. There is no automatic upgrade, fallback or install at startup.

```mermaid
flowchart TD
  P["Project lock and bundled code"] --> R["Operator runs restore"]
  R --> C["User cache by version and digest"]
  P --> V["Project verifier"]
  C --> V
  H["Local hook adapters"] --> V
  V -->|Match| E["Run verified code"]
  V -->|Mismatch| S["Deny command or signal STOP"]
```

The local verifier checks both adapters, the pin, the bundled code and the exact cached bytes before use.
The project still owns policy, settings, approvals, registrations, models, roles, skills, plans, dashboard,
CI and memory bindings. [Codex](CODEX_SETUP.md) remains optional. No global host configuration changes are needed.

## Before changing a project

1. Use a disposable installation first. Work in a clean numbered plan worktree on a completed, committed base.
   Close all project clients and workers. Use Git and Node 24 from the project root in Windows PowerShell or
   Linux Bash. Substitute the location of a complete reviewed kit for `engineering_template/` if needed.
2. Verify the real installer event in `docs/gate-reports/authority-setup/setup_log.md`, filled `CLAUDE.md`,
   filled `.claude/settings.json`, original registrations and current stock hooks. Preserve customized hooks
   and stay local if they differ. Resolve any [Codex recovery](CODEX_SETUP.md) first. If active, deactivate
   Codex and commit that change before proceeding.
3. Review the trusted revision, kit, verifier, registrations and dependencies. Arrange host permissions so agents
   cannot replace them, their parent directories, the lock, payload or cache. A digest cannot authenticate a
   rewritten verifier or lock. Repeat this review before reopening clients after **every** change. Live client
   behavior and isolation remain [unqualified](docs/manual_smoke_check.md). Keep operation supervised.

## Activate once

Preview without writes. Check all five paths and hashes. Resolve refusals before continuing. Check for ignored
outputs, existing runtime files, Git environment overrides, hidden changes, submodules or transforming attributes.
Confirm Git tracks the CI workflow, `.gitignore` and all four tools in `scripts/eng/`. Resolve each installer
`.new` file, including ignored sidecars. Review leftover Codex hook markers as a partial installation.
If a Git filter driver is named `unset` or `unspecified`, Git can report the same name for a disabled or absent
attribute. Resolve the ambiguous driver configuration before activation.
Check that the default branch in the settings is an actual branch name accepted by `git check-ref-format --branch`
without expansion. For the five output paths, leave `working-tree-encoding` unspecified. Git prints the same
value for a disabled attribute and the literal encoding named `unset`. If needed, use `!working-tree-encoding`
on those paths in a reviewed attributes change. Recheck the project before retrying.
Keep the eight base roles under `.claude/agents/` and the sixteen base skills under `.claude/skills/` tracked
and filled, with the correct names. Preserve local policy edits and additional skills. Resolve every unfilled
environment value in `.claude/settings.json`, including project-specific keys.

The installer publishes LF bytes. When Git enforces strict `core.safecrlf`, make sure all five outputs can
be staged without a line-ending change. If the project would check them out with CRLF, review a separate
`.gitattributes` change with the following path rules, then retry in a clean fresh checkout. Keep the strict
check enabled. Do not rely on `-text` alone when Git's attribute output is ambiguous.

```gitattributes
.claude/hooks/guard-bash.mjs text eol=lf
.claude/hooks/session-start.mjs text eol=lf
.engineering/runtime.mjs text eol=lf
.engineering/runtime.json text eol=lf
.engineering/runtime-lock.json text eol=lf
```

Never bypass a refusal with force. Older base installers can overwrite adapters with `--force`. The current
`install.mjs` refuses hybrid traces even with that option.

```sh
node engineering_template/enable-hybrid.mjs --dry-run
```

After review, apply and compare the output to the preview. Apply seeds the cache and publishes the lock last.

```sh
node engineering_template/enable-hybrid.mjs --apply
```

Expect exactly two changed adapters in `.claude/hooks/` (`guard-bash.mjs`, `session-start.mjs`) and three new
files in `.engineering/` (`runtime.mjs`, `runtime.json`, `runtime-lock.json`). Inspect the new files too.

### Add required CI steps

Edit the project's `.github/workflows/ci.yml` manually. Insert these unconditional steps after checkout in
**Drift Check** and each job that uses the hooks. Run hook checks under Node 24. Keep the existing project
Node setup immediately afterwards for normal steps. Preserve strict drift, required jobs, the aggregate CI
gate and full dispatch on the exact draft head. Use isolated runners without shared writable caches or secrets.

```yaml
      - uses: actions/setup-node@v4
        with:
          node-version: '24'
      - run: node .engineering/runtime.mjs restore
      - run: node .engineering/runtime.mjs doctor
```

## Verify locally and in each fresh clone

Before launch, review the checkout and run these commands as the client user. Stop on any error.
`restore` creates only a missing cache entry from the bundled payload. `doctor` is read-only and also checks
active Codex hook markers and inventory hashes. Compare both reported versions and digests with the reviewed lock.

```sh
node .engineering/runtime.mjs restore
node .engineering/runtime.mjs doctor
```

Absent Claude memory is allowed. Check both worktree and main memory directories before startup. Each populated
candidate must have a matching `.engineering-binding.json` for the canonical main checkout and common Git directory.
For existing, unbound Claude-only memory, first confirm ownership and obtain consent. From the **main checkout**
once it contains the reviewed hybrid change, run `node .engineering/runtime.mjs bind --consent --existing`.
It creates the binding exclusively. For Codex follow the [shared consent procedure](memory_seed/README.md).
Stop on collisions, links or conflicting bindings. Never overwrite a binding. Use an isolated empty test home for
pre-merge smoke checks if the main checkout still uses local hooks.

```sh
node .claude/hooks/guard-bash.mjs --self-test
echo '{}' | node .claude/hooks/session-start.mjs
node scripts/eng/drift-check.mjs --strict
```

Require all guard cases to pass and one SessionStart object with the correct START HERE context. Inspect the
actual handoff pointers. A STOP can exit zero and is advisory. Stop work on STOP, missing context or absent
enforcement. The Windows fork check with Codex CLI 0.177.4 returned STOP even though the previous context
was still visible. Start a fresh session instead of continuing a fork.
A runtime verification failure should deny guarded commands with exit 2. Run all project gates.

For activation, stage the five reviewed paths and workflow by name. Inspect the staged diff and commit together.
Repeat verification in a fresh clone without the kit. Only then optionally [enable Codex](CODEX_SETUP.md)
with the matching kit, rerun verification and check skill parity. Review trust manually and start fresh sessions.

## Recovery and rollback

- **Missing cache.** Repeat verification. For damaged bytes both commands refuse. Close affected clients across
  projects. Have the operator inspect the path without following links and quarantine only the damaged entry
  under `~/.engineering-runtime/<version>/<sha256>/runtime.json` outside the cache. Preserve other releases.
  Run restore and doctor again, then the remaining checks.
- **Interrupted write or damaged project.** Keep clients closed. Preserve the checkout and inspect unexpected
  changes. Never reset or clean it automatically or run a suspect verifier. Start from the last trusted commit
  in a fresh worktree. Retry activation there for a local base, or verify the complete hybrid revision.
- **Compatible upgrade.** With clients closed, use a numbered change and a reviewed new kit. Generate a candidate
  in a new directory outside the repository. The packer reads only kit sources.

```sh
node engineering_template/hybrid/pack.mjs --out ../reviewed-release
```

Keep a trusted copy of the matching kit for Codex operations, including deactivation. A newer kit that
changes the verifier or adapters cannot perform the transition. The procedure below updates only the two
engine sources. Never run a kit or project verifier whose integrity is in doubt.

Compare both adapters and `runtime.mjs` against the project after normalizing CRLF to LF. Stop on any difference.
Review the engine changes and copy only `.engineering/runtime.json` and `.engineering/runtime-lock.json` together,
lock last. To roll back, take the compatible pair from the previous trusted commit. Repeat all verification,
review and commit the pair, then start fresh. Never resume old sessions across a policy or runtime change.

To return to local hooks, deactivate and commit removal of Codex first if active. In one reviewed change restore
the pre-activation hooks, remove the three managed runtime files and reverse the hybrid CI additions. Preserve
unrelated changes. Repeat base guard, startup, strict drift and project gates before reopening clients.

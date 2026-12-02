# Kiro development record

Signal Stitch used the existing signed-in Kiro CLI (version 3.8.1 at final verification) on December 2, 2026 (Asia/Taipei). Four development chats used `kiro-cli chat --v3 --trust-workspace --no-interactive --model claude-haiku-4.5 --trust-tools=fs_read,fs_write`. Each session worked in this project. Shell tools were outside the grant. The project hook independently invoked npm when Kiro saved a matching file.

| Session | Assignment | Observed output |
|---|---|---|
| 1 · Specify the station | Write requirements, design, implementation tasks, steering and the test hook for a six-field WAV handoff, offline cache, conflicts and atomic backups. | Kiro wrote all five files in `1107d13`. Its initial design misread “shell cache” as a shell script. The shipped service worker caches the browser application. |
| 2 · Test replay | Generate a deterministic property covering exact redelivery and conflicting reports. | Kiro wrote the test in `232d9e9`. It passed even with a concatenating merge. A hook-started npm log recorded exit 0. Review found the assertions allowed duplicates. |
| 3 · Tighten the assertion | Require exact ordered outputs after merging an existing report, its replay and a conflicting report. | Kiro wrote the 150-case test in `6e48dbe`. Its first revision was zero, so the hook exited 1 on validation. Codex corrected the loop bounds in `6bb4734` and ran the suite again. The first valid case now failed its equality assertion, showing an extra “Radio 1 / Dock / ready” record. |
| 4 · Fix replay | Change only merge behavior, preserve both conflicting reports, and align specifications with implementation. | Kiro wrote the canonical-record Map merge in `af9c682` and supplemental design and steering drafts. Its save hook ran npm test and exited 0. Codex consolidated the drafts into the canonical spec files, removed unsupported performance targets and corrected the distinction between integrity and identity. |

**Balance checks.** Three separate read-only `kiro-cli chat --no-interactive '/usage'` invocations reported 1.40, 2.97 and 3.91 of 50 free credits used. The middle reading was taken while session 4 was running. The final estimated balance was **46.09 credits**.

**Hook evidence.** For sessions 2 and 3, `npm_config_logs_dir` pointed to an isolated temporary directory. Its two npm debug logs contain `title npm test` at 03:51:43Z and 03:52:53Z with exit codes 0 and 1. For session 4, a fresh log directory recorded `title npm test` at 03:53:25Z with exit 0. The manually run assertion failure at `6bb4734` is separate from the hook’s invalid-revision failure. A trusted Kiro V3 workspace can reproduce the hook by saving a matching JS or CJS file. [Hook definition](.kiro/hooks/test.json)

## Reproduce the actual replay failure and fix

The following commands create temporary snapshots. Run them from the repository root. Each snapshot contains the real test and implementation at that commit.

```sh
for revision in 6bb4734 af9c682; do
  snapshot=$(mktemp -d)
  git archive "$revision" public/handoff.js test/replay.test.cjs | tar -x -C "$snapshot"
  node --test "$snapshot/test/replay.test.cjs"
done
```

The first snapshot fails on the extra duplicate. The second passes all 150 variations. The final `npm test` also covers malformed backup atomicity, WAV checks, schema limits and deterministic ordering. The channel, Chrome/Firefox and native Safari suites are separate acceptance runs.

Kiro authored the requirements, design drafts, task plans, steering drafts, hook, replay assertions and merge fix. Codex integrated the spike, authored the station, storage, other tests and submission materials, corrected the test’s starting revision, edited the documentation and ran acceptance. [Requirements](.kiro/specs/signal-stitch/requirements.md) · [Design](.kiro/specs/signal-stitch/design.md) · [Tasks](.kiro/specs/signal-stitch/tasks.md) · [Steering](.kiro/steering/handoff.md)

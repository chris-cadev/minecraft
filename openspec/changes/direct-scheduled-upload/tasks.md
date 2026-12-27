# Tasks

## 1. Direct scheduled upload backend

- [x] 1.1 Add `schedule <mp4> [--from-file <meta.toml>]` to `channel/scripts/upload_queue.py` reusing `check_date`, `build_meta_json`, `run_uploader`, and `extract_video_id`; it emits `progreso: N%` and prints the resulting video ID/URL without writing any local state; verify with a stub uploader that the `-metaJSON` sent has `publishAt` resolved from the TOML and `privacyStatus: private`, and that no `.state/queue.sqlite` is created.
- [x] 1.2 Replace queue tests in `channel/scripts/test_queue.py` with stdlib tests for `check-date` and `schedule` using a stub uploader (publishAt/private, progress translation, video ID extraction, past date, missing zone); verify `cd channel && pdm run python scripts/test_queue.py` passes completely and no SQLite file is created during tests.

## 2. Remove SQLite queue and trim config/container

- [x] 2.1 Remove the SQLite lifecycle from `channel/scripts/upload_queue.py` (`SCHEMA`, `connect`, `state_dir`, `db_path`, `log`, `cmd_add`, `cmd_list`, `cmd_status`, `cmd_cancel`, `cmd_tick`, `reconcile`) and reduce `doctor` to binary/token/mp4 checks; verify no `sqlite3`/`queue.sqlite` references remain in the script and `doctor` passes with stub secrets/binary.
- [x] 2.2 Remove `lead_hours` from `channel/queue/config.toml` and `./.state:/state:rw` from `channel/docker-compose.yml`; verify `docker compose -f channel/docker-compose.yml config` succeeds and no `/state` paths remain in compose or the script.

## 3. TUI

- [x] 3.1 Remove queue views and actions from `channel/tui/src/index.tsx` (`QueueList`, `QueueUploadNow`, queue menu and `mode: 'queue'` branch) and add a direct "programar y subir" action that validates with `validatePublish`, confirms local date/offset/`private`, and calls `upload_queue.py schedule` with the shared progress bar; verify `bun build channel/tui/src/index.tsx --target bun --external react-devtools-core --outdir /tmp/opencode/channel-tui-build` succeeds.
- [x] 3.2 Add a warning in the immediate-upload confirmation when `toml.publish_at` is non-empty, stating the scheduled date is ignored and offering to go back or program instead; verify the warning appears only for sidecars with `publish_at` and the immediate path for empty `publish_at` still confirms without it.

## 4. Docs and commands

- [x] 4.1 Update `mise.toml`, `channel/AGENTS.md`, and `channel/README.md` to remove `channel:queue:*` / `channel:scheduler:*` and document direct scheduled upload via `schedule`; verify `mise run --list` shows no `channel:queue:*` tasks and `channel/AGENTS.md` has no stale queue commands.

## 5. Integration check (stubs only)

- [x] 5.1 Run `schedule` with a stub uploader against the real `channel/videos/exports/Minando Hierro 20261226 - Otro Server - Gameplay.meta.toml`; verify it sends `publishAt=2026-12-27T17:15:00-08:00` and `privacyStatus=private`, prints the stub video ID, and leaves `.state/` untouched. No real YouTube upload.

## Workflow follow-up

- Archive `fix-tui-publish-timezone` (its `check-date` / `validatePublish` work stays in use).
- Retire `programar-subidas-youtube` without syncing its SQLite-queue specs to main specs.
- Review the completed work, then ask to archive `direct-scheduled-upload`.

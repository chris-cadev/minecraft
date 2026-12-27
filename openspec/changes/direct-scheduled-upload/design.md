# Design

## Context

See `proposal.md` for motivation. `channel/scripts/upload_queue.py` already contains the pieces that actually schedule a video: `parse_publish` (zoneinfo), `build_meta_json` (`-metaJSON` with `publishAt` + `privacyStatus=private`), and `run_uploader` (pinned `youtubeuploader v1.26.0`, progress translated to `progreso: N%`). Around them sits a SQLite lifecycle (`connect`, `cmd_add`, `cmd_list`, `cmd_status`, `cmd_cancel`, `cmd_tick`, `reconcile`, `state_dir`, `db_path`, `SCHEMA`) whose only job is holding videos until `tick` uploads them. `channel/tui/src/index.tsx` mirrors that lifecycle with `QueueList`, `QueueUploadNow`, and `mode: 'queue'`. `upload.py` uses YouTube Data API v3 `videos.insert`, which has no `publishAt` field.

## Goals / Non-Goals

**Goals:**
- One direct path from a dated `.meta.toml` to a YouTube-scheduled upload, with no local state to keep in sync.
- Make the distinction between immediate and scheduled uploads visible in the TUI.

**Non-Goals:**
- Replacing `youtubeuploader` or changing its pinned version, OAuth token export, or runner (`docker` / `binary`).
- Changing the sidecar fields (`publish_at`, `timezone` under `[video]`) or the `check-date` validation work from `fix-tui-publish-timezone`.
- Adding a local double-upload guard or a local ledger of video IDs.

## Decisions

### 1. Direct `schedule` command replaces the queue lifecycle

Reduce `upload_queue.py` to `check-date`, `schedule`, and `doctor`. `schedule <mp4> [--from-file <meta.toml>]` calls the existing `check_date`, `build_meta_json`, `run_uploader`, and `extract_video_id`, prints `progreso: N%` on stderr and the resulting video ID/URL on stdout, then deletes the temp meta JSON. No SQLite, no `pending`/`uploading`/`uploaded`/`failed` states, no `reconcile`.

Alternatives considered: keeping SQLite as a ledger while uploading directly → still requires state writes and failure handling for no scheduling benefit; rejected per the user's decision.

### 2. No local duplicate guard; confirmation stays in the TUI

By decision, there is no local record of which MP4 was already uploaded and no `video_id` writeback to the TOML. The TUI's existing confirmation screen is the guard against an accidental double upload; YouTube Studio and `manage.py list` are the record of what was published.

### 3. `upload.py` stays for immediate uploads only

Keep `upload.py` and `Subir video de exports/` unchanged for sidecars without `publish_at`. When a sidecar *does* declare `publish_at` and the operator chooses the immediate path, the TUI confirmation warns that the scheduled date will be ignored and offers to go back or use the scheduled action instead. This closes the failure mode that caused two videos to go up without their set dates.

### 4. Trim configuration and container mounts

Remove `lead_hours` from `queue/config.toml` and the `./.state:/state:rw` mount from `channel/docker-compose.yml` (no `/state` files are needed at upload time). Keep runner, pinned image, token mounts, and non-root user as-is. Remove `channel:queue:*` / `channel:scheduler:*` tasks from `mise.toml` and their references in `channel/AGENTS.md`.

## Risks / Trade-offs

- **Double upload on double confirm or retry** → no local guard by decision; `schedule` prints the YouTube ID/URL clearly and the TUI asks for explicit confirmation. If unsure whether an upload succeeded, check YouTube Studio before retrying.
- **OAuth callback timeout with the Docker runner** (`queue.log` shows this on Dec 19 before a successful third attempt) → runner unchanged; `schedule` surfaces the uploader's error verbatim so the operator can retry `schedule`.
- **YouTube rejects a `publishAt` that is too close to now** → `check-date` enforces a future instant; if YouTube still rejects it, the uploader's error is shown and the operator sets a later date in nvim.
- **Superseded in-flight change** → `programar-subidas-youtube` (21/22 tasks) contains SQLite-queue specs that conflict with this design; it should be retired rather than synced to main specs. `fix-tui-publish-timezone` keeps `check-date` and `validatePublish`, so it can be archived independently.

## Migration Plan

1. Archive `fix-tui-publish-timezone` first (its `check-date` work remains in use).
2. Implement `schedule`, remove queue commands/state/TUI screens, trim config/compose/docs.
3. Replace `test_queue.py` coverage with stdlib tests for `schedule` (stubbed uploader: `publishAt`, `private`, progress, video ID, missing zone, past date).
4. Leave existing `.state/queue.sqlite` and `.state/queue.log` untouched by the change; they are historical only and can be removed by the operator once no longer needed.
5. Rollback: revert the commits; the previous queue files remain in `.state/` until manually deleted.

# Proposal

## Why

The SQLite queue was built to hold videos until a future `tick` uploaded them, but YouTube already holds the video with `publishAt` once it receives it. That extra state added `add`/`list`/`status`/`cancel`/`tick`/`reconcile`, a TUI queue screen, and a Docker state volume, while making the flow easy to bypass: uploading a dated `.meta.toml` from `Subir video de exports/` silently ignored `publish_at` because that path uses `upload.py` (Data API v3, no `publishAt`). Uploading directly with `publishAt` removes the queue entirely and makes the two paths explicit.

## What Changes

- **BREAKING** Remove the SQLite queue and its workflow: `add`, `list`, `status`, `cancel`, `tick`, `reconcile`, `lead_hours`, `/state` volume, `.state/queue.sqlite`, and the TUI's `Programar / ver cola` views and actions.
- Scheduled upload becomes one direct action: read `publish_at` + `timezone` from the `.meta.toml`, resolve and validate the future instant with `zoneinfo`, call `youtubeuploader` with `-metaJSON` (`publishAt`, `privacyStatus: private`), and print the resulting video ID. No local ledger or duplicate-upload guard; YouTube Studio and `manage.py list` are the record of what was uploaded.
- Keep `upload.py` and `Subir video de exports/` for **immediate** uploads only (Data API v3, ignores `publish_at`/`timezone`). The TUI labels immediate vs scheduled clearly and warns when an immediate upload uses a sidecar that has a `publish_at`.
- Reduce `doctor` to binary/token/mp4 checks; keep the `check-date` validation helper used by the TUI gate and date prompt.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `channel-upload`: add a direct scheduled upload path that sends `publishAt` + `private` to YouTube via `youtubeuploader` from the sidecar's `publish_at`/`timezone`, with no local state; keep the immediate Data API v3 upload path.
- `channel-pick-tui`: replace the queue views and `tick` actions with a direct "programar y subir" action that confirms the resolved date/offset before uploading, and make the immediate upload path explicit.

## Impact

- `channel/scripts/upload_queue.py`: reduced to `check-date`, `schedule` (direct upload), and `doctor`; `test_queue.py` updated accordingly.
- `channel/queue/config.toml`, `channel/Dockerfile`, `channel/docker-compose.yml`: drop `lead_hours` and `/state` mount.
- `channel/tui/src/index.tsx`, `channel/tui/src/toml.ts`: remove queue screens; add the direct scheduled action and immediate-upload warning.
- `channel/AGENTS.md`, `mise.toml` (`channel:queue:*`, `channel:scheduler:*` tasks): update docs and commands.
- Existing `.state/queue.sqlite` and `.state/queue.log` are historical only and can be removed; no migration needed.
- The in-flight `programar-subidas-youtube` change's SQLite-queue requirements are superseded by this change and should not be synced to main specs.

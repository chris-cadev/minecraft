# Proposal

## Why

The TUI rejects valid future publication dates: `validatePublish` in `channel/tui/src/toml.ts` appends `Z` to a naive `YYYY-MM-DD HH:mm`, treating the TOML's local wall-clock time as UTC and ignoring the `timezone` declared alongside it. For example `publish_at = "2026-12-27 17:15"` with `timezone = "America/Tijuana"` is 7+ hours in the future locally, but the TUI reports `La fecha ya pasó: elige una futura` at 09:42 PST. The queue backend (`upload_queue.py::parse_publish`) resolves the same value with `zoneinfo` and accepts it, so the gate and the scheduler disagree on the same TOML.

## What Changes

- Validate `publish_at` as local time in the `timezone` declared in the TOML (default `America/Tijuana`), using the same `zoneinfo` resolution as `upload_queue.py`.
- Apply that rule to both TUI validation points: the post-editor metadata gate and the `¿Cuándo se publica?` prompt.
- Fix `zoneOffset` so an ISO value with an explicit offset does not build an invalid date and fall back to today's offset.
- Keep the sidecar contract unchanged (`publish_at` empty = immediate private upload; `YYYY-MM-DD HH:mm` is local time in `timezone`), and keep SQLite state and the uploader binary untouched.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `channel-pick-tui`: publish-date validation resolves the instant using the TOML's `timezone`, so a future local date is accepted and a past local date is rejected consistently with the scheduling backend.

## Impact

- `channel/tui/src/toml.ts`: `validatePublish` and `zoneOffset`.
- `channel/tui/src/index.tsx`: date validation at the `when` step passes the TOML timezone (already does; keeps working with the corrected helper).
- `channel/scripts/upload_queue.py`: expose the existing `parse_publish` check for the TUI without duplicating timezone logic.
- `channel/scripts/test_queue.py`: cover the date-check entry point, including winter/summer offsets and past dates.
- No new dependencies, no changes to secrets, SQLite state, or the uploader binary.

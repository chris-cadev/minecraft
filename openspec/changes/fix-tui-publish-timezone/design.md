# Design

## Context

See `proposal.md` for motivation. `channel/tui/src/toml.ts::validatePublish` compares a naive `YYYY-MM-DD HH:mm` against `Date.now()` after appending `Z`, so it silently treats the sidecar's local time as UTC while only checking that `timezone` is a valid IANA name. The same file's `zoneOffset` builds its `Intl` anchor by appending `Z` to the value, which produces `Invalid Date` for an ISO value with an explicit offset and falls back to today's offset. `validateToml` calls `validatePublish` at the metadata gate; `index.tsx` calls it again at the `¿Cuándo se publica?` prompt and uses `zoneOffset` on the confirmation screen.

On the backend, `channel/scripts/upload_queue.py::parse_publish` already resolves naive local time in the IANA `timezone` with `zoneinfo` for the chosen date, and `cmd_add` rejects instants at or before now. The TUI already invokes Python through the shared `runPy` helper, and `programar-subidas-youtube/design.md` decisions 3 and 6 put the timezone rule in Python and keep the TUI a thin client.

## Goals / Non-Goals

**Goals:**
- One timezone-resolution rule for both validation and scheduling, applied to the `timezone` declared in the TOML.
- Gate and `when` step agree with `upload_queue.py add` on every accepted or rejected date.

**Non-Goals:**
- Changing the sidecar format, defaults, SQLite state, or the `youtubeuploader` binary.
- Changing when `publish_at` is validated (still on gate and on submit, not per keystroke).
- Adding a daemon or scheduling new uploads from the TUI.

## Decisions

### 1. Backend owns date resolution; TUI delegates

Add a `check-date` command to `upload_queue.py` that reuses `parse_publish` and compares the resulting aware datetime to `datetime.now().astimezone()`. On success it prints the resolved ISO 8601 instant and offset and exits 0; on failure it prints a clear Spanish message (`La fecha ya pasó: elige una futura`, `Fecha inválida: usa YYYY-MM-DD HH:mm`, `Zona horaria inválida: …`) to stderr and exits 1.

`toml.ts::validatePublish` becomes async and calls `run([QUEUE_PY, 'check-date', publishAt, '--timezone', tz])`, returning `[]` or `[message]` to preserve its existing contract for `validateToml` and `index.tsx`.

Alternatives considered:
- **Compute the offset in TS with `Intl`** — avoids a subprocess but duplicates DST logic already in Python and risks drifting at zone-rule changes; rejected per the existing design decision against duplicating the rule in the TUI.
- **Extend `prefill.py --check` only** — covers the gate, but the `when` step validates a typed date before it is written to the TOML, so it would still need a separate rule or a dummy file; rejected.

### 2. Fix `zoneOffset` anchor without adding form state

`zoneOffset` keeps the confirmation display `27/12 17:15 · America/Tijuana (-08:00)`. For naive values it anchors at `value + 'Z'` as today; for values carrying an explicit `Z` or numeric offset it parses the value as-is instead of appending another `Z`. This keeps `UploadForm` unchanged.

Alternative considered: return the offset from `check-date` and store it in form state — removes TS offset computation entirely but adds state to plumb through `UploadForm`; deferred since the confirmation only needs display.

### 3. No new dependencies or data migration

`check-date` uses the stdlib `zoneinfo` already imported by `upload_queue.py`; `runPy` already runs in the PDM venv. Existing sidecars keep their meaning (`publish_at` empty = immediate private upload; naive value = local time in `timezone`).

## Risks / Trade-offs

- **Extra subprocess per validation** → only on gate and on `when` submit, never per keystroke; Python startup with stdlib-only imports is negligible.
- **`validatePublish` changes from sync to async** → both call sites (`toml.ts:129` inside the already-async `validateToml`, and `index.tsx:255` inside `onSubmit`) must await/handle the promise; verified by type-checking the TUI.
- **Mismatch if `check-date` messages drift from previous TUI copy** → keep the exact Spanish strings `La fecha ya pasó: elige una futura`, `Fecha inválida: usa YYYY-MM-DD HH:mm`, `Zona horaria inválida: …` that the TUI already shows.

## Migration Plan

None: no schema, state file, or sidecar format changes. Deploy by pulling the updated scripts and TUI; rollback by reverting the commits. Until applied, the immediate workaround for a valid local date is writing it with an explicit offset (`2026-12-27T17:15:00-08:00`), which both current parsers accept.

# Tasks

## 1. Backend date check

- [x] 1.1 Add a `check-date <YYYY-MM-DD HH:mm|ISO> --timezone <IANA>` command to `channel/scripts/upload_queue.py` that reuses `parse_publish`, compares the resolved instant to `datetime.now().astimezone()`, prints the resolved ISO instant and numeric offset on success (exit 0) and the Spanish error messages (`La fecha ya pasó: elige una futura`, `Fecha inválida: usa YYYY-MM-DD HH:mm`, `Zona horaria inválida: …`) on failure (exit 1); verify with `python3 channel/scripts/upload_queue.py check-date "2026-12-27 17:15" --timezone America/Tijuana` that a future Tijuana time is accepted at 09:42 PST (17:42 UTC) and `"2026-12-27 09:00"` is rejected.
- [x] 1.2 Extend `channel/scripts/test_queue.py` with stdlib tests for `check-date` covering winter (`-08:00`), summer (`-07:00`), past local date, invalid format, invalid timezone, and ISO value with explicit offset; verify `cd channel && pdm run python scripts/test_queue.py` passes completely.

## 2. TUI validation

- [x] 2.1 Replace the UTC append in `channel/tui/src/toml.ts::validatePublish` with an async call to `check-date` through the existing `RunFn`, preserving its `string[]` problem return and Spanish copy; verify with a stub `RunFn` that `"2026-12-27 17:15"` + `America/Tijuana` yields `[]` and `"2026-12-27 09:00"` yields `La fecha ya pasó: elige una futura`.
- [x] 2.2 Fix `channel/tui/src/toml.ts::zoneOffset` so ISO values with an explicit `Z` or numeric offset are not appended another `Z`; verify that `zoneOffset('2026-07-15T18:00:00-07:00', 'America/Tijuana')` returns `-07:00` and `zoneOffset('2026-12-27 17:15', 'America/Tijuana')` returns `-08:00`.
- [x] 2.3 Update `validateToml` and the `¿Cuándo se publica?` `onSubmit` in `channel/tui/src/index.tsx` to await the async `validatePublish`; verify `bun build channel/tui/src/index.tsx --target bun --external react-devtools-core --outdir /tmp/opencode/channel-tui-build` completes without errors and both paths report the same problem list.

## 3. Integration check

- [x] 3.1 Validate the real sidecar `channel/videos/exports/Minando Hierro 20261226 - Otro Server - Gameplay.meta.toml` through `validateToml` with a stub runner; verify it reports no date problem when the local clock is 09:42 PST and that `check-date` on that same TOML resolves to `2026-12-27T17:15:00-08:00` (`2026-12-28T01:15:00+00:00`), without touching SQLite or uploading anything.

# Spec Delta

## REMOVED Requirements

### Requirement: CLI add reconciles matching requests

**Reason**: Superseded by direct-state — CLI is game-only; SQLite is workflow log written solely by `/admin`+applier.
**Migration**: Approve in `/admin` to write DB rows; CLI `add` only whitelists in-game and never touches `requests`.

### Requirement: CLI remove records a decided state

**Reason**: Superseded by direct-state — CLI revokes in-game only; decided-state transitions belong to `/admin` review.
**Migration**: After a CLI `remove`, close the row manually in `/admin` (reject/reopen) if the panel must reflect the revoke.

### Requirement: DB writes never break the in-game path

**Reason**: No DB step remains on the CLI path, so the guarantee is vacuous.
**Migration**: In-game failures report via console output only; DB health is an `/admin`+applier concern.

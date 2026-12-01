# Design: add-world-backup

## Context

See `proposal.md` for why. Current state: PaperMC 26.3 on labserv001, two instances (`minecraft`, `minecraft-creative`), deploy via `mise run deploy` / `creative:deploy` resolving Modrinth slugs through `modrinth_resolve` in `common.sh`. No backup exists today. `deploy.sh` syncs `server/` to remote excluding `world*`, `logs/`, `whitelist*.json`, and AuthMe db files. Plugin config dirs live only on the remote (repo holds jars + `.version` markers).

## Goals / Non-Goals

Goals:
- Hourly automatic local backups on both instances with skip-if-unchanged and 24-zip retention.
- Backuper delivered through the existing Modrinth-pin + rsync pipeline, no new deploy mechanism.

Non-Goals:
- Off-site / cloud upload (FTP, Google Drive) — local only for now.
- Point-in-time restore automation — restore stays manual (stop, unzip, start).
- Backing up full `plugins/` configs or jars.

## Decisions

1. **Backuper over DriveBackupV2 / cron scripts.** DriveBackupV2 caps at 1.20.x and only skips on player-activity, not on-change. A host cron + rsync cannot quiesce worlds safely and duplicates deploy logic. Backuper supports Paper 26.3, async zip, `skipDuplicateBackup: true`, and loader `paper` on Modrinth so `modrinth_resolve("backuper", pin, MC_VERSION)` works unchanged. MIT, 43k downloads, updated Nov 2026.
2. **Core plugin, not gameplay-only.** `GAMEPLAY_PLUGIN_PAIRS` is skipped with `GAMEPLAY_PLUGINS=false` for creative. Backup must run on creative too, so it joins the core fetch path next to `authme`/`packetevents` (always fetched, always synced), pinned by new `BACKUPER_VERSION` in `.env.example`.
3. **Local zip storage, `autoBackupPeriod: 60`, `maxBackupsNumber: 24`.** Cron expression left empty; period mode is simpler and matches the "1h / 24" decision. `maxBackupsWeight: 0` (count-based only). `zipCompressionLevel: 5` default.
4. **Worlds implicit + explicit state list.** Backuper always covers worlds; `addDirectoryToBackup` carries the state allowlist: `whitelist.json`, AuthMe `*.db/*.sqlite`, LuckPerms data file, BlockProt db, waypoints data file. Jars, `config.yml`s, `logs/`, and `plugins/Backuper/Backups` excluded by default / explicit `excludeDirectoryFromBackup`.
5. **Versioned Backuper config in repo.** Add `server/plugins/Backuper/config.yml` baseline so both instances converge on restart; rsync already syncs `server/plugins/*` minus the AuthMe-db exclusion. First boot generates defaults remotely; the repo file becomes source of truth after the spike confirms exact keys for the pinned version.

Alternatives considered: DriveBackupV2 (rejected: version cap), host-level `tar` cron on labserv001 (rejected: world-save consistency, no skip-if-unchanged, outside repo control).

## Risks / Trade-offs

- [Risk] State file names differ per plugin version → Mitigation: first task SSH-inspects live `plugins/<name>/` on both instances before freezing `addDirectoryToBackup`.
- [Risk] 24 hourly zips exceed labserv001 disk → Mitigation: `maxBackupsWeight` stays available as a second cap; check `du` during verification.
- [Risk] Backuper major requires Java 25 → Mitigation: already satisfied (26.x runs on Java 25); pin documents minimum.
- [Risk] Creative flat world has different chunk churn → Mitigation: same 60/24 policy; skip logic absorbs idle hours.

## Migration Plan

1. `mise run deploy --fetch-only` resolves `backuper` for 26.3.
2. `mise run deploy` + `creative:deploy` push jar; restart both instances to generate `plugins/Backuper/`.
3. Push versioned `config.yml`, restart (or `backuper reload`), verify `/backuper` status and one forced backup.
4. Rollback: remove jar + config, restart; existing worlds untouched (deploy never wipes `world*`).

## Open Questions

- Exact state filenames for LuckPerms / BlockProt / waypoints on the live server — answered by inspection task, does not change specs or approach.

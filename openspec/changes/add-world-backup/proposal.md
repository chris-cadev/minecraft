# Proposal

## Why

The survival and creative PaperMC instances on labserv001 have no automatic backup. A grief, corruption, or bad deploy can lose worlds and plugin state (logins, protections, waypoints, whitelist) with no rollback point.

## What Changes

- Add the Paper plugin **Backuper** (`backuper` on Modrinth) as a core plugin deployed to **both** survival and creative instances.
- Configure automatic backups every **60 minutes** with local zip storage, keeping the latest **24 backups** per instance.
- Enable `skipDuplicateBackup` so scheduled runs produce no new zip when nothing changed since the last backup.
- Back up worlds plus **plugin state only** (whitelist, AuthMe credentials, LuckPerms data, BlockProt data, waypoints), excluding jars, configs, and logs.
- Pin the plugin version via `BACKUPER_VERSION` in `.env.example` following the existing Modrinth resolve pattern.

## Capabilities

### New Capabilities
- `world-backup`: automatic periodic world and plugin-state backups with skip-if-unchanged, per-instance retention, and local restore points.

### Modified Capabilities
- None. No existing spec requirements change.

## Impact

- `server/scripts/deploy.sh` + `server/scripts/common.sh` pattern: new core Modrinth fetch (not in `GAMEPLAY_PLUGIN_PAIRS`, so creative also receives it).
- `.env.example`: new `BACKUPER_VERSION` pin.
- Remote disk on labserv001: up to 24 zips per instance under each `plugins/Backuper/Backups`.
- No player-facing behavior change except optional pre-backup alerts.

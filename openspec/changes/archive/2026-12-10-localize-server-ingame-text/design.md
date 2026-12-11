# Design

## Context

See `proposal.md` for motivation. Relevant facts about how text reaches players today:

- **Three different paths put config on the server.** (1) `server/templates/geyser-config.yml` is rendered by `geyser-config.sh` and pushed — repo-managed. (2) `server/scripts/*.sh` are synced by `deploy.sh` and run remotely. (3) Paper and the plugins **generate** `server.properties`, `spigot.yml`, `bukkit.yml`, `config/paper-global.yml`, AuthMe's `config.yml`/`welcome.txt`/`messages_es.yml`, and Floodgate's `config.yml` on first boot — none of these live in the repo, and `deploy.sh` rsyncs **without `--delete`**, so hand-edits on `labserv001` survive deploys but a fresh `provision` regenerates English.
- **The repo already has an idempotent pattern for generated files.** `run.sh`'s `ensure_property` "only manages keys we own; every other line is left untouched", and `ensure_instance_identity` runs it on every start, pre-seeding files that do not exist yet and patching them after. `geyser-config.sh`'s template is explicitly marked *partial* — "Geyser fills any missing keys with its own defaults."
- **`run.sh` deliberately hands off** config it does not own: a Geyser config containing `transport: nethernet` is treated as template-owned and left alone.
- **AuthMe is already Spanish** (181/181 keys in `messages_es.yml`, `messagesLanguage: es`, `perPlayerLocale: true`, `help_es.yml`), so only its `welcome.txt`, `serverName`, two `dialog.*.canceled` strings, and the `example.com` link in `reg_only` remain English. AuthMe writes these files only when absent, and its config load is a merge (missing keys get defaults), same as Spigot/Paper.
- Both instances (survival, creative) are byte-identical in this respect; `creative:*` mise tasks re-invoke the same scripts with inline env overrides.

## Goals / Non-Goals

**Goals:**

- Every player-visible string listed in the proposal renders in Spanish on both instances, from the very first boot of a fresh instance.
- One home for the Spanish text, so wording can be tweaked without hunting through scripts.
- Application is idempotent and self-healing: it re-runs on every start, so a Paper or plugin upgrade that regenerates a file in English is corrected on the next restart.
- Geyser's config stays template-owned; `ensure_localization` never fights `geyser-config.sh`.

**Non-Goals:**

- Translating config keys, enum values, Paper-generated comments, or `<lang:...>` components (each player's client renders those — see spec).
- Translating Geyser's `primary-motd`/`secondary-motd`: `passthrough-motd: true` means Bedrock players already see the Java `motd`, so those keys are dead text.
- Localizing operator-facing script output, console logs, or the www site (already Spanish).
- A generic i18n framework or per-player language switching UI.

## Decisions

### D1: One sourced script, `server/scripts/localize.sh`, holding every Spanish string

Add `localize.sh` alongside `common.sh`: it defines the Spanish strings as variables and exposes one `ensure_localization <server-dir>` function that patches or pre-seeds each file idempotently (create-if-missing, update-if-present, leave everything else untouched — the `ensure_property` contract). `run.sh` sources it and calls it from the start path right next to `ensure_instance_identity`, and it is reachable on its own for verification.

- **Why one file:** the Spanish wording becomes a single reviewable surface; `run.sh` stays about lifecycle; and `deploy.sh` already syncs `scripts/`, so it arrives on `labserv001` for free.
- **Why at start rather than only at deploy:** the generated files do not exist until the first boot, so a deploy-time-only patch would either run too early (nothing to patch) or be skipped on a fresh instance. Running before launch lets us *pre-seed* partial files (`motd=...`, a `messages:` block, AuthMe's `welcome.txt`) which Paper/Spigot/AuthMe then merge with their defaults — Spanish from boot #1 instead of boot #2.
- **Alternatives rejected:** inline everything in `run.sh` (it is already long and this is content, not lifecycle); a separate `mise run localize` the operator must remember to call (defeats the fresh-provision guarantee); patching only in `deploy.sh` (runs before first boot generates the files).

### D2: Geyser's locale goes in its existing template, not in `localize.sh`

Add `default-locale: es_ES` to `server/templates/geyser-config.yml`. `localize.sh` skips `plugins/Geyser-Spigot/config.yml` entirely, mirroring `ensure_instance_identity`'s "template-managed … hands off" rule.

- **Why:** the file is already repo-managed and pushed with a known shape; patching it from two places would create a race between `geyser-config.sh` (full overwrite) and `localize.sh` (key patch).
- **Floodgate has no template**, so its `default-locale: es_ES` plus the two `disconnect.*` strings are handled by `localize.sh` like any other plugin-generated file.

### D3: Pre-seed partial files, never ship full copies

For each generated file, `ensure_localization` writes only the keys we own when the file is absent, and rewrites only those keys when it is present.

- **Why not full templates (the Geyser model) for `spigot.yml`/`bukkit.yml`/`paper-global.yml`:** these are large, version-specific files whose comments and defaults Paper rewrites on upgrade. Shipping a full copy would go stale against every Paper release and risks suppressing new defaults; patching owned keys cannot.
- **Why partial pre-seed is safe:** Spigot, Bukkit, Paper, AuthMe, and Floodgate all load config through Bukkit's YAML merge — a file containing only our keys gets defaults filled in for everything else. This is the same trust `ensure_property` already places in `server.properties`.

### D4: Keep AuthMe's per-player locale on

`messagesLanguage: es` + `perPlayerLocale: true` stay exactly as they are: Spanish is the server's default, and a client that ships a translation for its own language still gets it (spec'd as the fallback scenarios). Setting `perPlayerLocale: false` was considered and rejected — it would force Spanish onto players who deliberately run another client language, which is not what "fallback" means.

### D5: Placeholders and color codes are preserved verbatim

Spanish strings keep AuthMe's `{PLAYER}`/`{SERVER}`/`{ONLINE}` tokens, Spigot's `{0}` version token, Floodgate's `{}` argument tokens, and the `&`/`§` color codes exactly as the English originals do. YAML strings with embedded apostrophes are single-quoted with `''` escaping; files are written UTF-8 (AuthMe's own `messages_es.yml` header specifies UTF-8 on Linux).

## Risks / Trade-offs

- [Paper or a plugin upgrade rewrites a file and drops our keys] → `ensure_localization` runs on **every** start, so the next restart restores Spanish. Self-healing by construction; no manual re-run.
- [A plugin replaces its config wholesale instead of merging, clobbering a pre-seed] → Mitigated by a first-boot verification task: start a fresh instance, confirm each file still holds the Spanish keys, and if any plugin turns out to overwrite, move that file's patch to a post-start step for that plugin only.
- [Pre-seeding a partial YAML a plugin parses strictly] → AuthMe and Floodgate both use Bukkit YAML (merge semantics). Residual risk is covered by the same first-boot verification; the failure mode is a plugin logging a warning and regenerating, not a crash.
- [`localize.sh` and `geyser-config.sh` both touching Geyser] → Explicitly avoided by D2: `localize.sh` skips that path.
- [Accented characters corrupted in transit] → Files are written UTF-8 locally and pushed via the already-synced `scripts/`; rsync does not transcode. Verified by reading the file back on the remote during the smoke task.
- [Spanish wording not to the owner's taste] → All wording lives in `localize.sh` (D1); changing it is a one-file edit plus redeploy. Draft Spanish is provided at implementation and adjustable.
- [Stop announcement (`say`) lives in `run.sh`, not `localize.sh`] → Accepted split: it is a lifecycle string emitted by lifecycle code, and it is a single line. Not worth indirection.

## Migration Plan

1. Land `localize.sh` + the `run.sh` hook + the Geyser template line.
2. `mise run deploy` (survival) and `creative:deploy`, then restart both instances.
3. Verify: read back each localized file on the remote, then join/ping both instances (Java + Bedrock) and confirm the MOTD, a whitelist kick, AuthMe's welcome, and a Floodgate rejection render in Spanish.
4. Rollback: revert the commit, redeploy, restart — no world, whitelist, or AuthMe database data is touched by this change.

## Open Questions

- Final Spanish wording for the MOTD and the AuthMe welcome (branding/tone). Draft text ships at implementation; the owner can adjust it in `localize.sh` without any structural change.

# Proposal

## Why

The server greets players in English: the server-list MOTD, the whitelist/full/outdated kicks, the shutdown and stop announcements, AuthMe's welcome, and Floodgate's disconnects are all still Mojang/plugin defaults — while AuthMe's 181 chat strings, `/help`, and the whole www site are already Spanish. Worse, `spigot.yml`, `bukkit.yml`, `paper-global.yml`, AuthMe's `config.yml`/`welcome.txt` and Floodgate's `config.yml` are generated on the remote host and never tracked here, so a fresh `provision` (or a plugin regenerating its config) silently puts English back.

## What Changes

- Translate every player-visible English string on **both instances**:
  - `server.properties` `motd` (server list, Java + Bedrock via Geyser passthrough)
  - `spigot.yml` `messages.*` — whitelist, unknown-command, server-full, outdated-client, outdated-server, restart
  - `bukkit.yml` `settings.shutdown-message`
  - `paper-global.yml` `messages.no-permission` and `messages.kick.connection-throttle`
  - `run.sh`'s `say Server stopping in 5s...` broadcast
  - AuthMe `welcome.txt` and `settings.serverName` (feeds `{SERVER}`)
  - Floodgate `disconnect.invalid-key` and `disconnect.invalid-arguments-length`
  - AuthMe `messages_es.yml`: `dialog.login.canceled`, `dialog.register.canceled`, and the dead `http://www.example.com/` link in `reg_only`
- Make Spanish the server's default locale where plugins currently inherit English from the host: Geyser `default-locale` `system` → `es_ES`, Floodgate `default-locale` (commented `en_US`) → `es_ES`. AuthMe keeps `messagesLanguage: es` + `perPlayerLocale: true` unchanged — Spanish is the configured default, and a client that ships its own translation still gets its own language.
- Make the Spanish text **repo-managed** rather than hand-edited on `labserv001`, so `mise run deploy` and a fresh `provision` both produce Spanish instead of English defaults.

Explicitly out of scope: config keys and Paper-generated comments (parsed identifiers, regenerated in English on every upgrade); `<lang:...>` components and vanilla death/item/chat text (already rendered by each player's own game language); Geyser's `primary-motd`/`secondary-motd` (dead text — `passthrough-motd: true` means Bedrock players see the Java `motd`); and operator-facing script/console output.

## Capabilities

### New Capabilities

- `server-localization`: which player-facing strings the server renders in Spanish, the default-locale policy (Spanish default, player's own client language honored where the plugin supports it), and the guarantee that both instances and any fresh provision come up Spanish rather than falling back to English plugin defaults.

### Modified Capabilities

- None — `whitelist`, `whitelist-sqlite`, `www-site`, and `www-whitelist` are unaffected.

## Impact

- `server/scripts/run.sh` — idempotent ensure for `motd` and the message keys inside Paper-generated files.
- `server/templates/` + a render/push script following the existing Geyser-config pattern — AuthMe `welcome.txt`/`serverName`, Floodgate disconnects.
- `server/templates/geyser-config.yml` — add `default-locale: es_ES`.
- `mise.toml` / `server/scripts/deploy.sh` — wire localization into the deploy path so it applies per instance (`creative:*` tasks included).
- Remote files touched on survival **and** creative: `server.properties`, `spigot.yml`, `bukkit.yml`, `config/paper-global.yml`, `plugins/AuthMe/config.yml`, `plugins/AuthMe/welcome.txt`, `plugins/AuthMe/messages/messages_es.yml`, `plugins/Geyser-Spigot/config.yml`, `plugins/floodgate/config.yml`.
- Takes effect on restart of both instances; no world data, whitelist, AuthMe database, applier, or www changes.

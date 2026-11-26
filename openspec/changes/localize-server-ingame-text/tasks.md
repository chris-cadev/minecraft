# Tasks

## 1. Spanish text source (`localize.sh`)

- [x] 1.1 Create `server/scripts/localize.sh` defining every Spanish string from `proposal.md` as variables (MOTD, 6 Spigot `messages.*`, `shutdown-message`, `no-permission`, `connection-throttle`, AuthMe `welcome.txt`/`serverName`/`dialog.*.canceled`/`reg_only` link, Floodgate `default-locale` + 2 `disconnect.*`), preserving `{PLAYER}`/`{SERVER}`/`{0}`/`{}` tokens and `&` color codes — verify with `shellcheck server/scripts/localize.sh` and a grep that no English default (`A Minecraft Server`, `You are not whitelisted`, `Server closed`, `example.com`, `official Geyser`) remains in the file.
- [x] 1.2 Implement `ensure_localization <server-dir>`: create-if-missing / update-if-present for each owned key in `server.properties`, `spigot.yml`, `bukkit.yml`, `config/paper-global.yml`, AuthMe `config.yml`, `welcome.txt`, `messages_es.yml`, and Floodgate `config.yml`, leaving every other line untouched — verify with a dry run against a scratch copy of the real remote files: run it twice, confirm output is byte-identical between runs and that non-owned keys are unchanged (`diff` before/after shows only the owned lines).
- [x] 1.3 Confirm UTF-8 round-trip and YAML validity of the generated lines (accented chars intact, single-quote escaping correct) — verify by `file`/`iconv -f UTF-8` on the scratch output and by loading each patched YAML with a parser.

## 2. Wiring into the deploy/start path

- [x] 2.1 Source `localize.sh` from `server/scripts/run.sh` and call `ensure_localization` in the start path next to `ensure_instance_identity` (real run, not dry-run) — verify `grep -n ensure_localization server/scripts/run.sh` shows the call in `do_start`'s non-dry-run branch, and `bash server/scripts/run.sh start --dry-run` still exits 0.
- [x] 2.2 Add `default-locale: es_ES` to `server/templates/geyser-config.yml`, and make `localize.sh` skip `plugins/Geyser-Spigot/config.yml` (template-owned, per design D2) — verify `bash server/scripts/geyser-config.sh --print` renders `default-locale: es_ES`, and that `ensure_localization` on a scratch dir containing a `transport: nethernet` Geyser config leaves that file byte-identical.
- [x] 2.3 Run `mise run deploy` and confirm `localize.sh` arrives on `labserv001` (`ssh … 'ls -l $REMOTE_DIR/scripts/localize.sh'`) — verify the file exists and is sourced successfully by a start (no shell error in `mise run logs`).

## 3. Apply to both instances and verify in game

- [x] 3.1 Restart survival (`mise run restart`) and read back every localized file on the remote (`motd=`, `spigot.yml` `messages:`, `bukkit.yml` `shutdown-message`, `paper-global.yml` `no-permission`/`connection-throttle`, AuthMe `welcome.txt`/`serverName`/`dialog.*.canceled`/`reg_only`, Floodgate `default-locale`/`disconnect.*`) — verify each shows the Spanish text and `mise run logs` shows the server booted clean.
- [x] 3.2 Restart creative (`mise run creative:restart`) and repeat the same read-back on `/home/chris/services/minecraft-creative` — verify every file shows Spanish and is independent of the survival copy.
- [ ] 3.3 Verify in-game on survival: ping the server list (Spanish MOTD in Java **and** Bedrock via Geyser passthrough), get kicked for not being whitelisted (Spanish reason), register/login (Spanish welcome with real site link, cancel a dialog for the Spanish prompt) — verify each screen shows Spanish, not the English defaults.
- [ ] 3.4 Verify the remaining paths: run a denied command (Spanish `no-permission`), stop the server while online (Spanish `say` announcement, then Spanish shutdown message on disconnect), and reject a Bedrock connection with a bad Floodgate key (Spanish disconnect) — verify all three messages are Spanish.

## 4. Fresh-provision and idempotency checks

- [x] 4.1 Provision a throwaway instance directory, start it once, and confirm Spanish appears without any hand-editing — verify `motd`, `spigot.yml` `messages`, AuthMe `welcome.txt`, and Floodgate `disconnect.*` are Spanish after that single first boot (this is the pre-seed path from design D3).
- [x] 4.2 Run the deploy/start cycle twice more against the same instance and confirm idempotency — verify each localized file holds exactly one value per owned key (no duplicated `motd=`/`messages` lines), the server still boots, and `diff` of the localized files between run 1 and run 2 is empty.
- [x] 4.3 Re-verify AuthMe's Spanish coverage after the change: confirm `messages_es.yml` still has all 181 keys and the two formerly-English `dialog.*.canceled` strings are now Spanish — verify with the key-count/English-value check used during exploration.

## Workflow follow-up

- Review the draft Spanish wording (MOTD, welcome text) with the owner; adjust in `localize.sh` and redeploy if wanted.
- Archive the change once review requirements are satisfied.

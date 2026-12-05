# Proposal

## Why

Players ask how to sort chests ("middle-click the chest or something?"). The `BetterSort` card (`#g-sort`) in `www/src/pages/plugins.astro` already mentions wheel-click, but it doesn't say _where_ to click (inside the open chest) nor the Bedrock limits (`/sort` sorts own inventory; Java chests don't auto-sort). Clarifying this in one edit avoids Discord repeat questions.

## What Changes

- Rewrite the 3 bullets of card `#g-sort` (BetterSort) in `www/src/pages/plugins.astro`:
  - PC Java, chest open: middle-click (wheel) **inside the chest** sorts that chest without touching player inventory; double-click on empty slot also sorts.
  - Everywhere incl. Bedrock: `/sort` sorts your own inventory; on Bedrock chests also auto-sort on open.
  - Locked (BlockProt) chests: denied for non-friends, contents unchanged.
- Keep Spanish tone, keep `<code>/sort</code>` formatting, keep 3 bullets (no layout change).
- Out of scope: server plugin config, permissions, `docs/PLAYER_ACCESS.md`, Bedrock button behavior, any CSS/layout change.

## Capabilities

### New Capabilities

_None — docs/copy only, no new system behavior._

### Modified Capabilities

_None — no existing spec requirement changes (spec `inventory-sort` in `add-death-back-sort` already defines wheel-click + `/sort` + lock-respect; this change only documents it on the www page)._

## Impact

- Affected: `www/src/pages/plugins.astro` only (card `#g-sort` copy).
- No API, plugin, permission, or runtime impact.
- Verification: `npm run build` in `www/` + visual check of `/plugins` card.

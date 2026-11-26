# Proposal

## Why

The survival server has no gameplay layer: players share one world with no
territory, no group identity, and no history beyond chat. The group wants
*reinos* (kingdoms/nations) whose **lore emerges from mechanics** — wars,
diplomacy, land titles — rather than hand-written story. Research (Nov 2026)
selected KingdomsX as the candidate, gated on Bedrock compatibility: the server
is a mixed Java/Bedrock community (Geyser + Floodgate) and anything that fails
Bedrock is disqualified.

## What Changes

- Install **KingdomsX** (Modrinth `1.17.28`, the 26.3 build, released
  2026-11-03) on the **survival instance only** — the creative instance
  shares `deploy.sh` payload and must be scoped out.
- Configure **soft / pacifist-by-default**: no mass-war events, enemies
  cosmetic, wars player-initiated (`/k invade`) so the group can decide the
  tone in-game ("let players decide").
- Run on **resource-points economy only** — defer Vault + economy plugin
  (new infrastructure) to a later decision.
- Decide the enabled feature set (turrets, structures, etc.) **before first
  save**: KingdomsX warns that disabling styles after data exists corrupts
  plugin state.
- Extend the deploy pipeline with a new pinned fetch in `deploy.sh` using
  the existing `.version` marker pattern (same as AuthMe/packetevents).
- **Gate**: a Bedrock smoke test (create kingdom, claim land, open Nexus,
  `/k map`) runs before the group commits; failure → rollback and revisit
  (Towny was the identified fallback).

## Capabilities

### New Capabilities

- `kingdoms`: Player-facing kingdom/nation gameplay on the survival instance
  — forming reinos, claiming land, diplomacy and opt-in conflict, with
  identity and history emerging from mechanics (land titles, invasions,
  audit logs). Owns the Bedrock-compatibility requirement for every
  player-facing flow.

### Modified Capabilities

<!-- none: no existing spec-level behavior changes -->

## Impact

- **Code/config**: `server/scripts/deploy.sh` (new pinned fetch),
  `.env.example` (KingdomsX version pin), possibly `MC_MEMORY_MAX` for the
  survival instance (plugin wants ~3GB heap; current cap 4G, host has ~9.8G
  available), `server/templates/` if a config template is added.
- **Runtime**: new plugin jar + `plugins/KingdomsX/` data on the survival
  instance only; first gameplay plugin on this server (no Vault/LuckPerms/
  PAPI yet — none are required by the soft config).
- **Bedrock**: functional via Geyser chest-GUI translation; native Bedrock
  forms are effectively unshipped upstream (1/100 shipped GUI configs have a
  `forms:` section, disabled by default) — hence the smoke-test gate.
- **Docs**: research evidence trail in `docs/REINOS_RESEARCH.md`;
  player-facing notes may need a follow-up once implemented.
- **Not affected**: existing whitelist/www capabilities, AuthMe, tunnel
  setup, creative instance gameplay.

# Spec Delta

## MODIFIED Requirements

### Requirement: Rule persists across restarts and deploys

The system SHALL apply `players_sleeping_percentage=20` automatically on every survival boot (start, restart, and host `@reboot`, which all flow through the remote `run.sh`) by waiting for the server ready marker and then setting plus query-verifying the gamerule; the rule SHALL survive restarts and redeploys, deploy SHALL never reset it, and the same gamerule step SHALL also be exposed through `live:apply`, with `sleep:apply` kept as a thin manual escape hatch delegating to the shared step. Survival-only gating is explicit via env (unset or empty means skip).

#### Scenario: Start applies the rule automatically

- **WHEN** the survival server boots via start
- **THEN** `players_sleeping_percentage` is 20 on the survival overworld without any manual command

#### Scenario: Restart and host reboot keep the rule

- **WHEN** the survival server restarts, or the host reboots and `run.sh` boots it
- **THEN** `players_sleeping_percentage` is 20 without operator intervention

#### Scenario: Redeploy keeps the rule

- **WHEN** deploy runs and the server restarts
- **THEN** `players_sleeping_percentage` is still 20 on the survival overworld

#### Scenario: World restore recovers via next boot

- **WHEN** the world is restored from an older backup and the server boots
- **THEN** the boot hook re-applies 20 instead of leaving the backed-up value in force

#### Scenario: Creative instance never touched

- **WHEN** any instance boots with the survival-only gate unset or empty
- **THEN** its gamerule is left unchanged from the vanilla default

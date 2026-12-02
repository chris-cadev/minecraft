# Spec Delta

## MODIFIED Requirements

### Requirement: Hot whitelist add and remove per instance

The system SHALL provide per-instance whitelist add and remove that send the Paper console command (`whitelist add/remove` for Java, `fwhitelist add/remove` for Bedrock/Floodgate) to that instance's console without restarting the server, resolving Java vs Bedrock by the same rule in every entry point (explicit flag wins, otherwise strict Java names go vanilla and anything else goes Floodgate with one leading dot stripped and spaces quoted).

#### Scenario: Add player to survival without restart

- **WHEN** the operator runs the survival whitelist-add task with a player name while the survival server is running
- **THEN** the player is whitelisted within seconds and the server keeps running with the same Java process

#### Scenario: Remove player from creative without restart

- **WHEN** the operator runs the creative whitelist-remove task with a player name while the creative server is running
- **THEN** the player is removed and the creative server keeps running with the same Java process

#### Scenario: Instance isolation

- **WHEN** the operator adds a player to creative
- **THEN** the survival whitelist is unchanged, and vice versa

#### Scenario: Bedrock gamertag uses Floodgate list
- **WHEN** the operator adds a Bedrock gamertag (non-Java name, optional leading dot, spaces allowed)
- **THEN** the system sends `fwhitelist add` with the dot stripped and spaces quoted to the target instance console

#### Scenario: Online-mode off keeps Java entries effective
- **WHEN** the server runs with online-mode off and a Java add succeeds
- **THEN** the system rewrites the entry with the offline UUID and reloads the whitelist so the player is actually admitted

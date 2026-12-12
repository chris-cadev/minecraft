# Spec Delta

## MODIFIED Requirements

### Requirement: Server list interactions without leaking addresses
The system SHALL track mundo-tab switches and copy actions using edition/backend identifiers and the name of the copied field only.

#### Scenario: Mundo tab switch tracked
- **WHEN** a visitor switches the `ServerGrid` tab to another mundo with tracking enabled
- **THEN** Umami records `server-tab` with the mundo/backend identifier and never the full `host:puerto`

#### Scenario: Copy address tracked without full IP
- **WHEN** a visitor clicks the IP or the port copy button on a server row and the copy succeeds or falls back to manual select
- **THEN** Umami records `server-copiar` with edition/backend, `campo=ip|puerto` and `result=copiado|manual`, never the host or port values themselves

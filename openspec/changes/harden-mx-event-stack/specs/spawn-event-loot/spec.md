# Spec Delta

## MODIFIED Requirements

### Requirement: D-plus-one repesca

The repesca day SHALL be the last day of the window for the grandes: the same per-player chest at spawn SHALL serve it, giving the same 1x loot to players who missed it, and the day SHALL be announced in chat. It closes with the window.

#### Scenario: Missed player recovers next day
- **WHEN** a player who never claimed enters on the repesca day
- **THEN** they can still claim the event's 1x loot before the window closes

#### Scenario: Repesca day is announced
- **WHEN** the repesca day starts for a grande
- **THEN** players are told it is the last day and that both claim paths (plaza chest or `/reclamo`) remain available

### Requirement: Join and periodic reminders only in window

Players entering during a window SHALL get a short, actionable join reminder of at most two chat lines naming `/reclamo`, the plaza as destination and `/spawn` as how to get there, plus the 1x rule; for grandes it SHALL say the chest adds the pilón. Periodic broadcasts SHALL stay inside the window; no event message SHALL be sent outside any window.

#### Scenario: Join message only when unclaimed
- **WHEN** a player without a claim joins during an active window
- **THEN** they are told where the plaza is and how to claim

#### Scenario: Join reminder is short and actionable
- **WHEN** a player joins during an active window
- **THEN** the reminder fits in at most two lines and names `/reclamo`, `/spawn` to the plaza, and the 1x rule

#### Scenario: Grande mentions the chest-only pilón
- **WHEN** a player joins during a grande window
- **THEN** the reminder says the pilón is only at the plaza chest

#### Scenario: Silence outside windows
- **WHEN** no event window is active
- **THEN** no event broadcast or join message is sent

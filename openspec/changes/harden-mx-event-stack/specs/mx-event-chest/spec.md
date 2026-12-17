# Spec Delta

## MODIFIED Requirements

### Requirement: Fixed claim chest

The claim chest SHALL be the container at plaza coords `3, 47, 0` in the survival overworld, openable by any player during an active event window. An active event pointer whose event is outside its configured window SHALL be treated as no active event.

#### Scenario: Chest opens for anyone in window
- **WHEN** any player opens the chest at `3, 47, 0` during an active event window
- **THEN** they see their own copy of that event's loot

#### Scenario: Chest inert outside windows
- **WHEN** a player opens the chest while no event window is active
- **THEN** no event loot is given and they are told there is no active event

#### Scenario: Stale active pointer after a missed close
- **WHEN** the active event pointer still names an event whose window already ended
- **THEN** no event loot is given, the player is told the event is over, and the stale pointer is cleared and logged

### Requirement: Next-event query

Any player, without operator permission, and console SHALL be able to ask when the next event is, getting its name, date, and a human countdown (minutes/hours/days/weeks/months) computed in `America/Tijuana`.

#### Scenario: Next event with countdown
- **WHEN** anyone runs `/proxevento` with no active window
- **THEN** they are told the next event's name and date plus how long until it starts (e.g. "en 7 días")

#### Scenario: Active event shows its end
- **WHEN** anyone runs `/proxevento` during an active window
- **THEN** they are told the event is underway and when it ends with time remaining

#### Scenario: Calendar exhausted fails closed
- **WHEN** anyone runs `/proxevento` after the last configured window
- **THEN** they are told the calendar needs updating instead of inventing a date

#### Scenario: Player without operator permission
- **WHEN** a non-operator player runs `/proxevento`
- **THEN** they get the next-event answer instead of a permission denial

## ADDED Requirements

### Requirement: Safe active event selection

The active event id SHALL be an existing kit id matching `[a-z0-9-]+`. `/mxevent set` SHALL reject any other id, and a pointer holding any other value SHALL be treated as no active event and cleared.

#### Scenario: Path-like kit id rejected
- **WHEN** an admin runs `/mxevent set ../../plugins/evil`
- **THEN** the command is rejected and the active event does not change

#### Scenario: Pointer to a missing kit
- **WHEN** the active pointer names a kit with no kit file
- **THEN** the chest and `/reclamo` report no active event and the pointer is cleared

### Requirement: Overlapping windows never switch silently

When more than one window covers the current day, no automatic open SHALL change the active event, an expired pointer MAY still be closed, and the conflict SHALL be logged for an admin to resolve.

#### Scenario: Two windows on the same day
- **WHEN** the calendar has two windows covering today
- **THEN** no new event is opened and the conflict is reported

#### Scenario: Expired pointer during overlap
- **WHEN** two windows cover today and the active pointer is expired
- **THEN** the expired pointer is cleared but none of the overlapping events is opened

#### Scenario: Explicit admin choice still wins
- **WHEN** an admin explicitly sets one of the overlapping kits
- **THEN** that kit becomes active and the overlap warning remains

### Requirement: Truthful admin status

`/mxevent status` SHALL distinguish no active event, an active event inside its window, and an active pointer outside its window.

#### Scenario: No active event
- **WHEN** an admin runs `/mxevent status` with no active pointer
- **THEN** it says there is no active event instead of showing a placeholder kit

#### Scenario: Pointer outside window
- **WHEN** an admin runs `/mxevent status` while the pointer is outside its window
- **THEN** it names the kit and says it is outside the window

### Requirement: Claim state fails closed

If a player's claim state cannot be read or written, the claim SHALL be refused with a message and no loot SHALL be given; unreadable state SHALL NOT be treated as unclaimed.

#### Scenario: Corrupted claim file
- **WHEN** a player's claim file is corrupted and they try to claim
- **THEN** no loot is given, they get a configuration message, and the error is logged

#### Scenario: State write failure
- **WHEN** the claim flag cannot be persisted
- **THEN** no loot is given

### Requirement: Leftover delivery is at most once

Items left in the claim view SHALL be handed to the player when it closes, with overflow dropping at their location, and the 1x flag SHALL be consumed at most once across disconnect or restart. A crash between recording the flag and handing over the items MAY lose the loot and SHALL be recoverable by an admin.

#### Scenario: Full inventory
- **WHEN** a player with a full inventory closes the claim view
- **THEN** the leftovers drop at their location and the 1x is consumed

#### Scenario: Disconnect mid-claim
- **WHEN** a player disconnects with the claim view open
- **THEN** no second copy is given on reconnect

#### Scenario: Crash between flag and delivery
- **WHEN** the server stops after the 1x is recorded but before the items are handed over
- **THEN** no duplicate is given on restart and an admin can clear the claim to re-issue it

### Requirement: Admin claim recovery

An admin with `mxevent.admin` SHALL be able to inspect and clear one player's claim for one event, so a lost delivery can be re-issued without editing files by hand.

#### Scenario: Clear a consumed claim
- **WHEN** an admin clears a player's claim for the active kit
- **THEN** the player can claim again exactly once

#### Scenario: Non-admin denied
- **WHEN** a player without `mxevent.admin` runs the recovery command
- **THEN** it is denied and no claim state changes

### Requirement: Missed transitions reconcile

After a missed cron transition, a host reconcile SHALL repair the active pointer and its join-message permission: close an expired pointer, open the single window covering today, revoke the previous event's permission when switching, and open nothing when windows overlap.

#### Scenario: Server was off at open
- **WHEN** the reconcile runs on a day inside exactly one window with no active pointer
- **THEN** that event becomes active and its join-message permission is granted

#### Scenario: Server was off at close
- **WHEN** the reconcile runs with a pointer whose window already ended
- **THEN** the pointer is cleared and its join-message permission is revoked

#### Scenario: Switch to a new window
- **WHEN** the reconcile runs with an expired pointer and exactly one new window covering today
- **THEN** the old event is closed and its permission revoked, and the new event is opened with its permission granted

#### Scenario: Overlapping windows
- **WHEN** the reconcile runs on a day covered by two windows
- **THEN** it opens nothing and logs the conflict

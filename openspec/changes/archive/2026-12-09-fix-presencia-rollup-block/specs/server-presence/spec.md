# Spec Delta

## MODIFIED Requirements

### Requirement: Periodic occupancy sampling
The system SHALL sample how many players are in each configured world on a fixed background interval, independently of page requests, from exactly one writer per deployment. Each world is sampled once and the value attributed to that world's players includes Bedrock players joining through the same backend. The sampling loop SHALL NOT block the server event loop: no single tick SHALL hold it for longer than a fraction of the sampling interval.

#### Scenario: Sampling continues with no traffic
- **WHEN** no visitor requests any page for ten minutes
- **THEN** the system still records a sample for each configured world on the usual interval

#### Scenario: Only one writer runs
- **WHEN** more than one service of the deployment is running the same code
- **THEN** only the designated service records samples, so a period is never counted twice

#### Scenario: World with no configured address
- **WHEN** a configured entry has no host to reach
- **THEN** the system records no sample for it and does not treat it as zero players

#### Scenario: Sampling tick does not stall requests
- **WHEN** page requests arrive while a sampling tick is running
- **THEN** they are served without waiting for the tick to finish (tick holds the loop far below the sampling interval)

### Requirement: Sample retention and hourly rollup
The system SHALL keep raw samples for a short window and retain an hourly rollup per world with average occupancy, peak occupancy, and a coverage fraction of the hour actually measured. Computing the rollup SHALL NOT block the server event loop beyond a fraction of the sampling interval, and the SQLite journal SHALL be bounded so maintenance pauses stay short.

#### Scenario: Rollup after a full hour
- **WHEN** an hour of samples exists with every probe answering
- **THEN** the rollup for that hour reports a coverage fraction near 1 with its average and peak occupancy

#### Scenario: Hour with an outage
- **WHEN** most of an hour produced no successful probe
- **THEN** the rollup for that hour reports a low coverage fraction rather than an occupancy of zero

#### Scenario: Raw window rolls over
- **WHEN** a raw sample falls outside the retention window
- **THEN** the system deletes it while the hourly rollups that were derived from it remain

#### Scenario: Rollup runs while visitors browse
- **WHEN** the hourly rollup recomputes while visitors request pages
- **THEN** page responses stay fast (no multi-second stall) while the rollup still records the same averages, peaks and coverage

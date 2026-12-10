# server-presence Specification

## Purpose

Measures how many players are inside each configured world over time, persists those measurements with an honest coverage signal, and derives a typical weekday-and-hour band, so the site can describe activity without ever identifying a player.

## Requirements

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

### Requirement: Unreachable is not empty
The system SHALL distinguish "nobody is inside" from "we could not look" and record them differently: a reachable world with zero players is a measurement of zero, while a timed-out or failed probe is a coverage gap.

#### Scenario: Quiet world
- **WHEN** a world answers the probe and reports 0 of 20 players
- **THEN** the system stores an occupancy of zero for that moment

#### Scenario: Probe times out
- **WHEN** a world does not answer the probe within its timeout
- **THEN** the system stores no occupancy value for that moment and widens the coverage gap instead of storing zero

#### Scenario: Transient failure during an occupied period
- **WHEN** a probe fails while the previous samples show players inside
- **THEN** the system does not count that interval as empty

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

### Requirement: Typical activity baseline
The system SHALL express "usual" for a given weekday and hour either from a declared schedule or from observed rollups, and SHALL use the observed value for a bucket only once that bucket has been measured enough, falling back to the declared value otherwise.

#### Scenario: Bucket with insufficient history
- **WHEN** a weekday-and-hour bucket has not reached the configured measurement threshold
- **THEN** the system reports the declared baseline for that bucket

#### Scenario: Bucket with enough history
- **WHEN** a weekday-and-hour bucket has been measured across the configured threshold
- **THEN** the system reports the observed band for that bucket instead of the declared baseline

#### Scenario: Local day boundary
- **WHEN** the system assigns a sample to a weekday and hour bucket
- **THEN** it uses the group's configured local timezone, not UTC, so a bucket does not shift across the day boundary

### Requirement: Aggregate-only presence data
The system SHALL store and serve presence as counts and aggregates only, and SHALL NOT record or expose player names, unique IDs, skin data, or per-player session records in the presence dataset.

#### Scenario: Presence requested by the site
- **WHEN** the site asks for presence data for a world
- **THEN** the response contains occupancy counts, timestamps, and baseline bands, and no player-level detail

#### Scenario: Unreachable world in the presence data
- **WHEN** a world cannot be probed
- **THEN** the system records a coverage gap without consulting any source that identifies individual players

### Requirement: Presence read endpoint
The system SHALL expose the current occupancy, the recent curve, and the typical band for each configured world group over a read-only endpoint that returns a usable response even when data is missing or stale.

#### Scenario: Endpoint with no samples yet
- **WHEN** no sample exists for a world group
- **THEN** the endpoint answers successfully with an explicit no-data state instead of an error

#### Scenario: Endpoint with stale samples
- **WHEN** the newest sample for a world is older than the configured freshness limit
- **THEN** the endpoint marks the data as stale alongside the value it holds

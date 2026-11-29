# Spec Delta

## Purpose

Event-level Umami analytics for the public www site: which CTAs, links, videos, and funnel steps visitors use, plus heatmaps/replays where the Umami instance supports them.

## ADDED Requirements

### Requirement: Env-derived tracker scripts
The system SHALL derive all Umami script URLs from `UMAMI_HOST_URL` and send pageviews plus events through that host only.

#### Scenario: Scripts derived from single host env
- **WHEN** `UMAMI_HOST_URL=https://da.chrislabs.net` and `UMAMI_WEBSITE_ID` is set and a visitor opens a public page
- **THEN** the head contains the tracker script sourced from that host and no other analytics host appears in page source

#### Scenario: No tracking without configuration
- **WHEN** either env var is missing or empty and a visitor opens a public page
- **THEN** no Umami script tag renders and no analytics request fires

### Requirement: Declarative click tracking on relevant parts
The system SHALL tag key navigational and outbound clicks with stable `data-umami-event` names.

#### Scenario: Hero and header navigation tracked
- **WHEN** a visitor clicks `Empezar por el paso 1`, `Pedir whitelist`, or a header nav link with tracking enabled
- **THEN** Umami records an event named `<area>-<action>` (e.g. `hero-pedir-whitelist`, `nav-plugins`) with the destination as event data

#### Scenario: Outbound and anchor links tracked
- **WHEN** a visitor clicks Discord join, minecraft.net/Java/launcher downloads, Twitch follow, `/plugins`, or in-page anchors (`#whitelist`, `#paso1`)
- **THEN** Umami records the corresponding event (e.g. `discord-join`, `tutorial-download-minecraft`, `directo-twitch-follow`, `whitelist-goto-form`) without delaying navigation

### Requirement: JS-state event tracking
The system SHALL record events that only client JS can observe via `umami.track()` guarded by tracker presence.

#### Scenario: Video play tracked
- **WHEN** a visitor presses play on the `demo-primer-dia` capture video with tracking enabled
- **THEN** Umami records `video-play` with the video identifier and no error is thrown when the tracker is blocked

#### Scenario: Whitelist funnel tracked
- **WHEN** a visitor views the whitelist section, submits the form, and receives success or an error
- **THEN** Umami records `whitelist-view`, `whitelist-submit`, and either `whitelist-success` or `whitelist-error` with the error reason, never including nick/contact PII

#### Scenario: Directo fallback tracked
- **WHEN** a visitor clicks `Ábrelo en Twitch` because the embed did not render
- **THEN** Umami records `directo-twitch-fallback` with the channel name

### Requirement: Heatmaps and session replays
The system SHALL enable Umami heatmaps and session replays for the site to the extent the configured instance supports them.

#### Scenario: Heatmaps available from default capture
- **WHEN** the Umami instance supports heatmaps and tracking is enabled
- **THEN** page interactions feed heatmap overlays with no extra site code beyond the tracker and event tags

#### Scenario: Replays gracefully degrade
- **WHEN** the Umami instance or plan does not support session replay
- **THEN** pageviews and events still record normally and docs state that replays are unavailable for that instance

### Requirement: Privacy and scope guarantees
The system SHALL keep analytics privacy-friendly, admin-free, and non-blocking.

#### Scenario: Admin stays untracked
- **WHEN** a moderator opens `/admin/` with tracking env configured
- **THEN** no Umami script tag and no event attributes fire requests

#### Scenario: Tracker failure never breaks the page
- **WHEN** the Umami host is unreachable or an ad-blocker drops the script
- **THEN** the page returns 200, renders fully, and clicks do not throw

#### Scenario: No PII in event payloads
- **WHEN** any tracked event fires
- **THEN** its payload contains only area/action/destination identifiers and never nickname, contact, IP, or password values

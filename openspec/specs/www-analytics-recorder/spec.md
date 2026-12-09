# www-analytics-recorder Specification

## Purpose

Adds Umami session-replay recording (the `recorder.js` tracker) to the public www pages, enabled by the same environment configuration as pageview tracking, live on the labserv001 deployment, with matching privacy disclosure and the same untracked surfaces.

## Requirements

### Requirement: Recorder tag on public pages
The system SHALL render an Umami session-recorder script derived from the tracker host in the `<head>` of public pages whenever pageview tracking is enabled.

#### Scenario: Recorder renders with tracking env configured
- **WHEN** `UMAMI_HOST_URL` and `UMAMI_WEBSITE_ID` are set and a visitor opens a public page
- **THEN** the head contains `<script defer src="<HOST>/recorder.js" data-website-id="<ID>">` in addition to the existing `<HOST>/script.js` tag

#### Scenario: Same gate, no new configuration
- **WHEN** only `UMAMI_HOST_URL` or only `UMAMI_WEBSITE_ID` is set (the other missing or empty)
- **THEN** neither the `script.js` nor the `recorder.js` tag is rendered and no request is sent to the analytics host

#### Scenario: Recorder failure never breaks the page
- **WHEN** the recorder script fails to load (path missing, host unreachable, or request blocked)
- **THEN** the page still returns 200, renders fully, and pageview tracking via `script.js` keeps working

### Requirement: Recorder values from environment only
The system SHALL derive the recorder URL from `UMAMI_HOST_URL` (normalized, no trailing slash) and `UMAMI_WEBSITE_ID` only, with no additional environment variable and no hardcoded host or website ID in committed code.

#### Scenario: Committed code stays free of instance values
- **WHEN** the committed source (`www/src/`) and `.env.example` are inspected
- **THEN** no file contains the Umami hostname or the production website UUID outside comments/docs, and both tags reflect only env values at render time

### Requirement: Production Umami enablement on labserv001
The deployed www site SHALL serve both Umami tags in production with the operator's configured instance and website ID.

#### Scenario: Public pages carry both tags in production
- **WHEN** a visitor (or `curl`) fetches a public page on the deployed site
- **THEN** the response head contains both the `script.js` and `recorder.js` tags carrying the configured website ID, and the Umami dashboard realtime view shows incoming pageviews

#### Scenario: Enablement via server env without secret commits
- **WHEN** the deployment env on labserv001 sets the two `UMAMI_*` variables and the `www` container is recreated
- **THEN** tracking activates with no image rebuild and no `UMAMI_*` value is committed to the repository

### Requirement: Session-recording privacy disclosure
The public privacy policy SHALL disclose that, when analytics is configured, the site records anonymous session replays in addition to pageviews, and that no personal data is intentionally collected.

#### Scenario: Privacy policy describes the recorder
- **WHEN** a visitor opens `/privacy-policy`
- **THEN** the Umami sections state that session activity (mouse, scroll, clicks) may be recorded for understanding usage, that recording exists only when the analytics environment is configured, and that form contents such as whitelist nick/contact and credentials are not intentionally captured

### Requirement: Non-public surfaces stay untracked by both scripts
The system SHALL NOT render the pageview tracker or the session recorder on admin pages, JSON API responses, or overlay surfaces. User-facing HTML pages rendered through the public layout (including the 404 catch-all and the whitelist 400 re-render) follow the public-page rules.

#### Scenario: Admin panel serves neither tag
- **WHEN** a moderator opens `/admin/` while production tracking is enabled
- **THEN** the response contains no `script.js` and no `recorder.js` tag referencing the analytics host

#### Scenario: JSON API and overlay responses carry no tags
- **WHEN** a client requests a JSON endpoint (e.g. `/api/presencia`, `/api/overlay/feed`) or `/overlay/chat` on the deployed site
- **THEN** no response body contains Umami tracker or recorder script tags

#### Scenario: HTML error and form-result pages track like public pages
- **WHEN** a visitor receives the 404 catch-all or the whitelist `400` re-render on the deployed site
- **THEN** those pages carry the same `script.js` and `recorder.js` tags as any public page (they are observable user-facing views, and the parallel events work depends on it)

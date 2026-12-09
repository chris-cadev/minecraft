# www-analytics Specification

## Purpose

Privacy-friendly pageview analytics for the public Minecraft site via the operator's Umami instance, with tracker host and website ID supplied only through environment.

## Requirements

### Requirement: Umami tracker on public pages
The system SHALL render the Umami tracker script in the `<head>` of public pages when both tracker env vars are set.

#### Scenario: Tracker present with env configured
- **WHEN** `UMAMI_HOST_URL` and `UMAMI_WEBSITE_ID` are set and a visitor opens a public page
- **THEN** the head contains `<script defer src="<HOST>/script.js" data-website-id="<ID>">`

#### Scenario: Tracker loads without blocking render
- **WHEN** the tracker script is rendered
- **THEN** it carries `defer` and a pageview is sent without delaying first paint

### Requirement: No tracking without configuration
The system SHALL render no analytics tag when either tracker env var is missing or empty.

#### Scenario: Local dev without env stays untracked
- **WHEN** `UMAMI_HOST_URL` or `UMAMI_WEBSITE_ID` is unset or empty and a visitor opens a public page
- **THEN** the head contains no Umami script tag and no request is sent to the analytics host

#### Scenario: Tracker failure never breaks the page
- **WHEN** the Umami host is unreachable or returns an error
- **THEN** the page still returns 200 and renders all sections normally

### Requirement: Tracker values from environment only
The system SHALL source tracker host and website ID only from environment and document them with empty values in `.env.example`.

#### Scenario: No hardcoded host or ID in the repo
- **WHEN** the committed code and `.env.example` are inspected
- **THEN** no file contains `da.chrislabs.net` or a website UUID except docs/comments; the runtime tag reflects only the env values

#### Scenario: Production wiring via compose env
- **WHEN** the site runs on labserv001 with compose env set
- **THEN** the rendered tag uses those compose values with no rebuild required

### Requirement: Admin pages excluded from tracking
The system SHALL NOT render the Umami tracker on admin pages.

#### Scenario: Admin panel stays untracked
- **WHEN** a moderator opens `/admin/` with tracking env configured
- **THEN** the response head contains no Umami script tag

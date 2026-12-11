# www-analytics-events Specification

## Purpose

Event-level Umami analytics for the public www site: which CTAs, links, videos, funnel steps, and error states visitors use, plus heatmaps/replays where the Umami instance supports them.

## Requirements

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
- **WHEN** a visitor clicks `Ver cómo entrar`, `Pedir acceso`, `Apoyar el server`, or a header nav link with tracking enabled
- **THEN** Umami records an event named `<area>-<action>` (e.g. `hero-pedir-acceso`, `nav-plugins`) with the destination as event data

#### Scenario: Outbound and anchor links tracked
- **WHEN** a visitor clicks Discord join, minecraft.net/Java/launcher downloads, free-launcher outbounds (MCOL, Free SM, Millida), Twitch follow, `/plugins`, `/support`, legales, or in-page anchors (`#whitelist`, `#paso1`, `#donar`)
- **THEN** Umami records the corresponding event (e.g. `discord-join`, `tutorial-download-minecraft`, `launchers-mcol`, `directo-twitch-follow`, `whitelist-goto-form`) without delaying navigation

### Requirement: Page-specific coverage for support, plugins, directo, and legales
The system SHALL track the CTAs and states of every current public page, not just the landing.

#### Scenario: Support page tracked
- **WHEN** a visitor opens `/support` and clicks `Guía paso a paso`, `Volver a la guía`, or expands a FAQ `<details>` (e.g. dirección desconocida, comandos, whitelist)
- **THEN** Umami records `support-goto-guia`, `support-volver`, and `support-faq-expand` with the FAQ identifier

#### Scenario: Plugins page tracked
- **WHEN** a visitor opens `/plugins` and clicks `Ver los extras`, `Volver a la guía`, Discord, or the whitelist-form link
- **THEN** Umami records `plugins-ver-extras`, `plugins-volver`, `plugins-discord`, and `plugins-whitelist-form`

#### Scenario: Directo page states tracked
- **WHEN** a visitor opens `/directo` with or without a live channel and clicks `Abrir en Twitch` or `Volver a la guía`
- **THEN** Umami records `directo-view` (with `state=live|offline`), `directo-abrir-twitch`, and `directo-volver`

#### Scenario: Legal pages tracked
- **WHEN** a visitor opens `/terms-of-service` or `/privacy-policy` and clicks `Pedir acceso` or a Discord link
- **THEN** Umami records `legal-pedir-acceso` and `legal-discord` with the page as event data

#### Scenario: Donar section tracked
- **WHEN** the `Donar` section renders and a visitor clicks `Donar con Stripe`
- **THEN** Umami records `donar-view` and `donar-stripe-click` with month/goal metadata and no card or payment data

### Requirement: Server list interactions without leaking addresses
The system SHALL track mundo-tab switches and copy actions using edition/backend identifiers only.

#### Scenario: Mundo tab switch tracked
- **WHEN** a visitor switches the `ServerGrid` tab to another mundo with tracking enabled
- **THEN** Umami records `server-tab` with the mundo/backend identifier and never the full `host:puerto`

#### Scenario: Copy address tracked without full IP
- **WHEN** a visitor clicks `Copiar` on a server row and the copy succeeds or falls back to manual select
- **THEN** Umami records `server-copiar` with edition/backend and `result=copiado|manual`, never the address string itself

### Requirement: JS-state event tracking
The system SHALL record events that only client JS can observe via `umami.track()` guarded by tracker presence.

#### Scenario: Video plays tracked
- **WHEN** a visitor presses play on a capture video (`demo-primer-dia`, `demo-arbol`) or opens/closes the YouTube dialog with tracking enabled
- **THEN** Umami records `video-play` (with the video identifier), `video-youtube-open`, and `video-youtube-close`, and no error is thrown when the tracker is blocked

#### Scenario: Lightbox interactions tracked
- **WHEN** a visitor opens the lightbox on a captura image or navigates to the next/previous image
- **THEN** Umami records `lightbox-open` (with image alt or caption identifier) and `lightbox-nav` (with direction), guarded so missing tracker never throws

#### Scenario: FAQ expands tracked
- **WHEN** a visitor expands a `<details>` in `RulesFaq` or `/support` with tracking enabled
- **THEN** Umami records `faq-expand` with the question identifier

#### Scenario: Whitelist funnel tracked
- **WHEN** a visitor views the whitelist section, submits the form, and receives success or a validation error
- **THEN** Umami records `whitelist-view`, `whitelist-submit`, and either `whitelist-success` or `whitelist-error` with the error reason, never including nick/contacto PII

#### Scenario: Directo fallback tracked
- **WHEN** a visitor clicks `Ábrelo en Twitch` because the embed did not render
- **THEN** Umami records `directo-twitch-fallback` with the channel name

### Requirement: Error-state tracking for 404, whitelist 400, and discord 503
The system SHALL record error views and recovery clicks so broken links and form friction are visible.

#### Scenario: 404 view and recovery tracked
- **WHEN** a visitor lands on the 404 page with tracking enabled
- **THEN** Umami records `error-404-view` with the sanitized failed path (pathname only, no query string or hash) plus `error-404-exit` naming the recovery link clicked (`inicio`, `empezar`, `discord`, `plugins`, `support`, `whitelist`)

#### Scenario: Whitelist validation error tracked
- **WHEN** the whitelist endpoint returns the 400 validation page with tracking enabled
- **THEN** Umami records `whitelist-error-view` with the failing field (`nombre`, `contacto`) and never the submitted values

#### Scenario: Discord shortcut failure tracked
- **WHEN** `/discord` renders its 503 unavailable page (missing or invalid invite) with tracking enabled
- **THEN** Umami records `discord-503-view` with `reason=sin-invite|invalido`

#### Scenario: Discord redirect itself carries no tracker
- **WHEN** `/discord` has a valid invite and returns a 302 redirect
- **THEN** no tracker fires on the redirect response, and attribution comes from origin clicks tagged `discord-join` or `goto-discord`

### Requirement: Heatmaps and session replays
The system SHALL enable Umami heatmaps and session replays for the site to the extent the configured instance supports them.

#### Scenario: Heatmaps available from default capture
- **WHEN** the Umami instance supports heatmaps and tracking is enabled
- **THEN** page interactions (including 404, support accordions, tabs, video, lightbox) feed heatmap overlays with no extra site code beyond the tracker and event tags

#### Scenario: Replays gracefully degrade
- **WHEN** the Umami instance or plan does not support session replay
- **THEN** pageviews and events still record normally and docs state that replays are unavailable for that instance

### Requirement: Privacy and scope guarantees
The system SHALL keep analytics privacy-friendly, admin/overlay/API-free, and non-blocking.

#### Scenario: Admin, API, and overlay stay untracked
- **WHEN** a request targets `/admin/*`, `/api/*`, or `/overlay/*` with tracking env configured
- **THEN** no Umami script tag renders and no event fires by design

#### Scenario: Tracker failure never breaks the page
- **WHEN** the Umami host is unreachable or an ad-blocker drops the script
- **THEN** the page (including 404, 400, and 503 states) returns its status code and renders fully, and clicks do not throw

#### Scenario: No PII in event payloads
- **WHEN** any tracked event fires
- **THEN** its payload contains only area/action/destination identifiers and never nickname, contacto, full server addresses, passwords, tokens, or payment data

# Spec Delta

## ADDED Requirements

### Requirement: Custom 404 page for unknown public routes
The system SHALL serve a Spanish custom 404 page with the reference visual system for unknown public routes, returning HTTP 404 with noindex and links back to real content.

#### Scenario: Unknown path shows the custom 404
- **WHEN** a visitor opens an unknown public path such as `/ruta-que-no-existe`
- **THEN** the system responds with HTTP status 404 and shows a single `h1` "Página no encontrada", a short explanation, and links to `Volver al inicio`, `Cómo empezar`, `Discord`, `Plugins` y `Soporte` inside the standard `Base` + `Header` + `Footer` layout

#### Scenario: Noindex and no-JS rendering
- **WHEN** a visitor or crawler loads the 404 page with JavaScript disabled
- **THEN** the system includes `robots` `noindex, nofollow`, renders all content without JS, and applies the same optional Umami snippet as `Base` (no tracking when env is missing)

#### Scenario: Responsive and accessible baseline
- **WHEN** a visitor opens the 404 page at 390px width or with assistive technology
- **THEN** the system shows the content stacked without horizontal overflow, with skip-link, one top-level heading, and preserved heading order matching the site convention

#### Scenario: Admin and API behavior unchanged
- **WHEN** a request targets `/admin/*` or `/api/*`
- **THEN** the system keeps the current middleware and API behavior (Basic-auth 401, plain 404 for `PUBLIC_ONLY=1`, existing JSON responses) and does NOT render the custom 404 page

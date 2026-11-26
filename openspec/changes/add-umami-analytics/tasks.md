# Tasks

## 1. Tracker injection (env-driven)

- [x] 1.1 Document `UMAMI_HOST_URL` + `UMAMI_WEBSITE_ID` in `www/.env.example` with empty values and comments, and verify no real host/UUID is committed (`grep -r da.chrislabs.net www/src www/.env.example` shows nothing hardcoded).
- [x] 1.2 Render conditional Umami tag in `www/src/layouts/Base.astro` head from env (strip trailing `/`, append `/script.js`, `defer` + `data-website-id`) and verify with env set the built page source contains the tag, and with env unset it contains no `umami`/`da.chrislabs` string.
- [x] 1.3 Keep `AdminBase.astro` tag-free and verify `/admin/` source contains no Umami tag even with tracking env set.

## 2. Docs + deploy wiring and verification

- [x] 2.1 Document the two vars in `www/README.md` env section (canonical host form without trailing slash, where the website ID comes from) and verify the documented variable names match the code.
- [x] 2.2 Wire `UMAMI_HOST_URL` + `UMAMI_WEBSITE_ID` through `www/docker-compose` env (labserv001 override) without values committed, and verify `docker compose config` resolves the variables from environment.
- [ ] 2.3 Integration check: run `astro build` + serve with prod-like env, `curl` a public page and confirm the tag is present with correct host/ID, open in a browser and confirm `script.js` loads 200 and a `collect` request fires; confirm page still returns 200 when the Umami host is unreachable.

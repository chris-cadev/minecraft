# Tasks

## 1. Card copy update

- [x] 1.1 Rewrite the 3 bullets of card `#g-sort` in `www/src/pages/plugins.astro` to state middle-click inside the open chest (Java), `/sort` for own inventory + Bedrock auto-sort on open, and BlockProt lock denial — verify: `grep -A6 'id="g-sort"' www/src/pages/plugins.astro` shows the new copy with `<code>/sort</code>` intact and no layout markup changed.
- [x] 1.2 Build and visually check `/plugins` — verify: `npm run build` passes in `www/` and the built `/plugins` page renders card `#g-sort` with the 3 updated bullets.

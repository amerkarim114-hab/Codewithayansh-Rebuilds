# المعرض المركزي — Central Gallery (preview build)

Built for eng-amer-karim.vercel.app, section 5 of Amer's plan. Not deployed: Vercel is
currently refusing new deployments with a step-up challenge (403, no challenge URL).

## What this is

A static folder. Drop it into the site repo (Codewithayansh-Rebuilds) at `/gallery/`
and it serves at https://eng-amer-karim.vercel.app/gallery/ with no build step and no
change to any existing page.

- `index.html` — the gallery: 8 categories, search, one card per project.
- `project/<slug>.html` — 23 full project pages.
- `data.json` — the machine-readable dataset the pages were generated from.
- `gallery.css`, `gallery.js` — shared style and the filter/search behaviour.

## Where every fact comes from

| Field | Source |
| --- | --- |
| Status (Live · HTTP nnn) | Each URL fetched over HTTP on 2026-12-17 17:46 EET. 543 of 544 returned 200; 4-da100-batch returned 404. |
| Description | The project's own `<meta name="description">` where it has one; otherwise the GitHub repository description. Nothing was written by hand. 3 projects have none and say so. |
| Live link | The project's own page (site folder, its own Vercel domain, or its GitHub Pages URL). |
| Repo link | The dedicated repo when one exists; otherwise the exact folder inside Codewithayansh-Rebuilds that holds that project's source. 18 have no repo on record and say so. |
| Category | Rules by function (see below). Editorial, not invented facts. |

## Category rule

- Physics/maths/chemistry/bio simulations → Physics & Mathematics Labs (chemistry and
  biology labs → Education & Learning).
- Study tools, exam platforms, quizzes → Education & Learning.
- Developer tools, algorithm visualizers, UI components → Software & Developer Tools.
- Planners, timers, trackers, prayer/qibla, personal utilities → Productivity Systems.
- Games, generative art, UI animation pieces → Experiments & Creative Projects.
- Love-themed and personal pieces, hubs, CV pages → Other Projects.
- AI & Automation has no live project on record. AK Cron Studio (a VS Code extension)
  is the closest; it has a repo and no live page, so it is not shown as a card.

## Known data findings (not fixed here)

- 16 GitHub Pages repos serve a different project's page (title/content mismatch), e.g.
  `Amer-Karim-Beam-Calculator` serves "ضوء الشارع". Excluded from the gallery.
- Several Pages repos serve a stale copy of another project's page (same title on more
  than one repo). Excluded.
- `4-da100-batch` has no production deployment at all (404).
- The site's own JSON-LD says 870 public projects; the verifiable live count today is 544.

## Deploying later

```
git checkout -b gallery-preview
mkdir -p gallery && cp -r <this folder>/* gallery/
git add gallery && git commit -m "Central project gallery (preview)"
git push -u origin gallery-preview      # Vercel builds a preview, production untouched
```
Promotion to production is Amer's call, not ours.

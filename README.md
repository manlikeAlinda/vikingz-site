# Vikings Sport Club website

Static Astro site for Vikings Sport Club, Kampala. Content lives in `src/content/` as Markdown and JSON files that club editors change in GitHub's web editor. Every push to `main` is checked, built and published automatically.

Status: Phase 2 (vertical slice: Home and match pages). Values in `[BRACKETS]` are placeholders still to be supplied.

## Editing content (GitHub web editor)

Open the repository on github.com, browse to the file, click the pencil icon, edit, then **Commit changes** to `main`. The site rebuilds in about two minutes. If the change is invalid, the build fails, the live site stays as it was, and the failed run in the **Actions** tab names the file and field to fix.

Dates and times are always in quotes. Kick-offs include the Kampala offset: `"2026-03-15T15:00:00+03:00"`.

### Add a match

1. In `src/content/matches/`, choose **Add file > Create new file**.
2. Name it `YYYY-MM-DD-opponent.md`, for example `2027-01-10-zuluz.md`.
3. Paste and fill in:

   ```yaml
   ---
   kickoff: "2027-01-10T15:00:00+03:00"
   opponent: "Zuluz"
   venue: "[GROUND]"
   side: home            # or away
   competition: league   # an id from src/content/competitions.json
   season: "2026"        # an id from src/content/seasons.json
   status: scheduled
   ---

   Optional preview text.
   ```

### Record a result

Edit the match file:

1. Change `status: scheduled` to `status: played`.
2. Add the score, line-up, goals and man of the match. Player ids are the file names in `src/content/players/` without `.md`.

   ```yaml
   score:
     for: 2
     against: 1
   lineup:
     starters:
       - player-01
       - player-03
     subs:
       - player-07
   goals:
     - scorer: player-03
       minute: 12
       assist: player-01
     - scorer: own-goal
       minute: 70
   motm: player-03
   ```

3. Replace the text under the second `---` with the match report.

The build checks that the number of goals equals `score.for`, and that every scorer, assister and man of the match is in the line-up. A `score` is only allowed when `status` is `played`. Use `postponed`, `abandoned` or `forfeit` for games that did not finish normally; those count towards no statistics.

### Add a player

Create `src/content/players/firstname-lastname.md`:

```yaml
---
name: "Full Name"
nickname: "Optional"
number: 8
position: MID         # GK, DEF, MID or FWD
photoConsent: false   # true only with the player's written consent
active: true
joinedSeason: "2026"
---
```

Shirt numbers must be unique among active players. Do not add dates of birth, phone numbers or addresses; the build rejects unknown fields.

### Add a post

Create `src/content/posts/YYYY-MM-DD-short-title.md` with `title`, `date` (`"2026-11-05"`), `author`, `summary`, and optionally `match` (a match file name without `.md`) and `cover` (`src` and `alt`).

### Update the league table

Edit `src/content/tables/<season>.json`. For each row, `played` must equal `won + drawn + lost`, and `points` must equal `3 x won + 1 x drawn` (set in `src/lib/rules.ts`). Update `updatedOn`.

### Placeholders

Every seed entry has `placeholder: true`. While any entry still has it, every page carries `noindex` so search engines stay away. Remove the flag (or the entry) as real content replaces it.

## Local development

Requires Node 24 (`.nvmrc`; Astro 7 needs 22.23.4 or later, even-numbered majors only).

```sh
npm ci
npm run dev        # http://localhost:4321/
npm run check      # astro check
npm test           # Vitest
npm run build      # static output in dist/
npm run preview    # serve dist/
```

`SITE_URL` sets the absolute URL used for canonical links, the sitemap and share images; it defaults to a placeholder.

## How deployment works

`.github/workflows/build-deploy.yml` runs on every push to `main`, nightly at 02:00 EAT (23:00 UTC), and on demand:

1. `npm ci`, `astro check`, Vitest, `astro build`.
2. Copies `dist/` plus `api/` into a fresh tree and commits it on top of the `deploy` branch.
3. Hostinger's Git auto-deploy pulls `deploy` into `public_html`.

The nightly run keeps "next fixture" and upcoming/played lists current without an edit. CI holds no hosting credentials.

### One-time setup

GitHub:

1. Create the repository and push `main`.
2. **Settings > Secrets and variables > Actions > Variables**: add `SITE_URL` (for example `https://staging.[DOMAIN]` for staging, then `https://[DOMAIN]`).
3. **Settings > Actions > General > Workflow permissions**: allow read and write, so the workflow can push `deploy`.
4. Run the workflow once (**Actions > Build and deploy > Run workflow**) to create the `deploy` branch.

Hostinger hPanel:

1. **Websites > Manage > Advanced > GIT**: connect GitHub (this installs Hostinger's GitHub app; grant it access to this repository only).
2. Choose this repository, branch `deploy`, and leave the directory empty so it deploys to `public_html`.
3. Keep automatic deployments on. Hostinger registers the push webhook itself, so each push to `deploy` (from CI) redeploys.
4. Make sure `public_html` holds nothing else the site needs; deployments overwrite it.

Older sites may still use Hostinger's legacy SSH-key flow (a deploy key plus a webhook URL you add to GitHub by hand); new connections use the app. See [Hostinger: Git](https://docs.hostinger.com/websites/git).

### Rollback

Every deploy is a commit on `deploy`. To restore an earlier build, open the `deploy` branch history on GitHub, find the commit, and either revert the newer commits on `deploy` or, in hPanel's Git panel, deploy that commit. The next push to `main` or nightly run publishes the current `main` again, so also revert the bad change on `main`.

## Dependencies

| Package | Why |
| --- | --- |
| `astro` | Static site generator, content collections, image pipeline and fonts API. |
| `@astrojs/sitemap` | Generates `sitemap-index.xml`, as the brief requires. |
| `satori` | Lays out the per-match Open Graph score cards as SVG with the club fonts at build time. |
| `sharp` | Rasterises those SVG cards to PNG (already used by Astro's image service; pinned to the same version). |
| `@astrojs/check` | Runs `astro check` in CI. |
| `typescript` | Peer of `@astrojs/check`; pinned to 6.x because 0.9.12 does not accept TypeScript 7. |
| `vitest` | Unit tests for the stats, formatting and contrast modules. |

Fonts (Anton and Inter) are vendored with their OFL licences: WOFF2 for the site in `src/assets/fonts/`, WOFF for Satori in `src/assets/og-fonts/`.

## Photos

Raw match photos stay out of git (`Memorial Cup 2026/` is ignored). Curated copies go in `src/assets/`, downscaled to 2000 px on the long edge before committing. Match photos are credited to The Smack League; confirm permission with the league before launch.

The Home hero slider uses cut-out players in `src/assets/photos/hero/` (transparent PNGs, shown in file-name order). Each needs an entry (alt text and match) in `src/lib/hero.ts`, or the build fails. Every slide must be a different player: check faces and shirt numbers before adding one. The slider plays one player every 7 seconds, with a Pause button that also stops the hero's background motion; it pauses on hover and keyboard focus, and starts paused for visitors who prefer reduced motion. They were made offline with the `rembg` tool and its BiRefNet portrait model; neither is a project dependency. To add a player, drop in a transparent PNG and add its entry in `src/lib/hero.ts`.

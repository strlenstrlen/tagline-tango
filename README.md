# Tagline Tango

A small browser game: match the AWS re:Invent booth slogan to the vendor.

- 5 rounds per game, one vendor per round, three slogans to choose from
- 1 point per correct match; the right answer is revealed after each guess
- Score history and an in-progress game are saved in the browser (`localStorage`), so players
  see a scoreboard of past games and can resume after a reload
- Keyboard: press `1`–`3` to pick a slogan
- No build step, no dependencies, no server code. Plain HTML, CSS and JavaScript.

## Deploy

Grab `tagline-tango-<version>.zip` (or `.tar.gz`) from the
[Releases](https://github.com/strlenstrlen/tagline-tango/releases) page and expand it into any
web directory:

```bash
unzip tagline-tango-v1.1.0.zip -d /var/www/html/tagline-tango
```

The files sit at the archive root, so the game is served from wherever you unpack it. It also
works from a subpath, a CDN bucket or GitHub Pages.

To build the archive yourself:

```bash
./build.sh v1.1.0   # writes dist/tagline-tango-v1.1.0.zip and .tar.gz
```

### Social sharing preview

`og-image.png` (1200×630) is the link preview for Slack, LinkedIn, X, Facebook and others.
Most of those crawlers only accept an **absolute** image URL, so when you know where the game
will live, build with `SITE_URL`:

```bash
SITE_URL=https://example.com/tagline-tango/ ./build.sh v1.1.0
```

Without it the tags use relative paths, which some sites ignore. You can also edit the
`og:image`, `og:url` and `twitter:image` tags in `index.html` by hand after unpacking.

The image is rendered from `tools/og-image.html`; after changing it run
`tools/render-og.sh` (needs Google Chrome).

To try it locally:

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

## Editing vendors and slogans

All game data is in [`js/data.js`](js/data.js). Each entry has a name, slogan, logo path and a
`tile` setting (`light` or `dark`) for the background behind the logo. Add the logo file to
`logos/` and a new line to the list; any number of vendors (5 or more) works.

The slogans came from a shared spreadsheet, with obvious typos fixed (Reddis → Redis,
KnowB4 → KnowBe4, "mees" → "meets").

## Scores and privacy

Scores never leave the player's browser. They live in `localStorage` under the key
`taglineTango.v1` (last 25 games plus any unfinished game). This is better suited than a cookie:
nothing is sent to the server with each request, and there's more room. Players can wipe their
history with **Clear history** on the scoreboard.

## Logos

Company names, logos and slogans are trademarks of their respective owners and are used here
only to identify each vendor in a fan-made trivia game. Logos were taken from each company's
website or Wikimedia Commons. The game code is MIT licensed (see `LICENSE`); that license
does not cover the logos.

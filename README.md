# landing-page

The Aknopla landing page: static HTML with a few script and style files, with no build step and no
dependencies to install.

| File | Page |
|---|---|
| `index.html` | Home |
| `technology.html` | Data Provenance |
| `about.html` | About |
| `contact.html` | Contact: a form and nothing else. It shows no email address or phone number on purpose. Every "Talk to us" button leads here |
| `terms.html` | Terms of use (website only, no country named; not reviewed by a lawyer) |
| `privacy.html` | Privacy notice (website only, no country named; not reviewed by a lawyer) |
| `i-know-a-place.html` | Product: I know a place |
| `lantern-rise.html` | Product: Lantern Rise |
| `artificial-intelligence.html`, `consumer-apps.html`, `location-analytics.html`, `cities-urban-planning.html` | The four pages under Solutions, By industry |
| `location-discovery.html`, `place-owners.html` | The two other pages under Solutions: what the users of I know a place and of Lantern Rise gain from each app, and why that builds the data. Written to explain those users to a reader such as an investor, not to sell to them |
| `industry.css`, `industry.js` | Styles and script shared by the four industry pages and the two pages above |
| `media/industry/` | The photo behind each industry page's hero and closing block, from Unsplash under its free licence. Each comes as WebP in three widths (`<page>-hero-900.webp` …), one JPEG for browsers without WebP, and a 1200 × 630 `<page>-og.jpg` for link previews |
| `404.html` | Shown for any address with no page. It is the terms page's frame with one block in it, and sets `<base href="/">` because it is served at any depth |
| `robots.txt`, `sitemap.xml` | For search engines: every page may be crawled, and the list of pages. Add a line to `sitemap.xml` when a page is added. The two product pages are left out on purpose: they are marked `noindex`, so that a search for a product's name does not lead to Aknopla |
| `media/og-default.jpg` | The 1200 × 630 link-preview image for the pages without a photo of their own: the home hero's poster frame, cut to size |
| `stage-timeline.js` | The arithmetic of the home page's pinned sequence (hero, then sections 2 to 4), loaded by `index.html` |
| `favicon.ico`, `icons/`, `site.webmanifest` | Favicons and app icons, exported from the Favicons page of the design file. The SVG and PNG favicons come in a light and a dark (`-dark`) version, picked by the browser's colour scheme |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

The two product pages are one layout with different copy: a hero with the app's name and one
short description. A change to the shared layout of one is made to the other too. What differs
on purpose, besides copy: `i-know-a-place.html` has the wall of questions from
<https://iknowaplace.app/> as its hero, drawn in HTML and CSS, and links to that site twice.
`lantern-rise.html` still has the placeholder canvas and links to no site, because its own is
not ready.

## Preview

```
python3 tools/serve.py
```

Then open <http://localhost:8000/>. Use this and not `python3 -m http.server`: the pages
link to each other without `.html`, and the plain server answers those links with a 404.

## Tests

`stage-timeline.js` holds the part of the pinned sequence that can be checked without a
browser: where a scroll position lands on the sequence, how a half-finished change of
section settles, and how the sheets fall and drop. Its tests need only Node.js (21 or
later), nothing to install:

```
node --test "tests/*.test.js"
```

They run before every push, from the hook in `.githooks/pre-push`; a failing test stops
the push. Turn the hook on once per clone:

```
git config core.hooksPath .githooks
```

The tests do not cover how the sequence looks. Check that in a browser.

## Publishing

GitHub Pages serves the root of `main` (Settings → Pages → Deploy from a
branch → `main`, `/ (root)`), so a push to `main` is a release. The address is
<https://aknopla.github.io/landing-page/>.

The site lives under `/landing-page/`, so links between pages and to assets
must be relative (`technology`, `logos/aws.png`), never `/technology`.

Links between pages leave out `.html` (`technology`, and `./` for the home page), so the
address bar shows `/technology`. GitHub Pages serves `technology.html` for that address.

## Search engines and link previews

Every page's `<head>` names its one address (`rel="canonical"`, without `.html`) and carries
the tags that build a link preview (`og:*`), written with the full `https://aknopla.com/…`
address. `og:title` and `og:description` repeat the title and the description: change both
together. The home page also holds the structured data (`application/ld+json`) that names the
organisation and the site. `404.html` has none of these and is marked `noindex`.

## Placeholders

Search the HTML for `PLACEHOLDER` to find what is still to be replaced: the
footage under the tags in section 3 and the code-drawn visuals.

The privacy notice describes what the site does today: no accounts, cookies or analytics,
one form on the contact page, fonts from Google Fonts, hosting on GitHub Pages, email on
Google Workspace. Update it, and its date, when any of that changes.

## Contact form

GitHub Pages cannot receive a form, so `contact.html` sends it to
[Web3Forms](https://web3forms.com), which passes each message on by email. The form's hidden
`access_key` field says which inbox: Web3Forms issues one key per receiving address. The key is
public by design (it sits in the page), and only lets someone send to that inbox. To send to
another inbox, create a new key at Web3Forms and replace the field's value.

The page's script posts the fields (`first_name`, `last_name`, `email`, `organisation`, `role`,
`topic`, `message`) in the background and shows the thank-you when Web3Forms answers
`"success": true`. Replies to the email go to the sender's `email`. `botcheck` is a trap box
hidden from people: when it is ticked, the page shows the thank-you and sends nothing.

Web3Forms is named in clauses 03 and 06 of the privacy notice. Change both if the service changes.

## Hero video

Export the edit from Resolve as a 4K master (3840×2160, no audio: QuickTime
ProRes 422, or a high-bitrate H.264 MP4) somewhere outside this folder, then run:

```
tools/encode-hero.sh ~/Movies/hero-master.mp4
```

It writes the web versions into `media/`: AV1 and H.264 files for wide and for
upright screens, plus a poster image for each. The script explains the sizes,
the 7.49 fps frame rate and the phone framing. Needs `ffmpeg` (`brew install ffmpeg`).

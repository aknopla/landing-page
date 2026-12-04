# landing-page

The Aknopla landing page: static HTML and one script file, with no build step and no
dependencies to install.

| File | Page |
|---|---|
| `index.html` | Home |
| `technology.html` | Our technology |
| `i-know-a-place.html` | Product: I know a place |
| `lantern-rise.html` | Product: Lantern Rise |
| `stage-timeline.js` | The arithmetic of the home page's pinned sequence (hero, then sections 2 to 4), loaded by `index.html` |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

The two product pages are one layout with different copy: a hero with the app's name and one
short description. A change to the layout of one is made to the other too;
`diff i-know-a-place.html lantern-rise.html` should show copy and nothing else. Neither
links to the app's own site or to a download, because those are not ready.

## Preview

```
python3 -m http.server 8000
```

Then open <http://localhost:8000/>.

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
must be relative (`technology.html`, `logos/aws.svg`), never `/technology.html`.

## Placeholders

Search the HTML for `PLACEHOLDER` to find what is still to be replaced: the
logo, the hero video, the footage under the tags in section 3, the partner
logos and the code-drawn visuals.

# giridhar.pages.dev

Personal site of Giridhar Talla. Built with [Hugo](https://gohugo.io) (extended, v0.163.1), deployed on Cloudflare Pages.

```sh
hugo server -D                # local server at http://localhost:1313
hugo --gc --minify            # build, output in public/
hugo --gc --minify --panicOnWarning --printPathWarnings --destination /tmp/site-check
                              # strict build, fails on any warning
node scripts/og-image.mjs     # regenerate the share image and favicons (needs Google Chrome)
```

## Where things live

| What | Where |
|---|---|
| Opening sentence, links, email, resume | `data/site.yaml` |
| The "Made" list on the home page | `data/products.yaml` |
| Case-study pages | `content/work/<slug>.md` |
| Blog posts | `content/blog/*.md` |
| Portrait | `assets/images/me.png` (drives the halftone: dot sizes and the colors under the cursor) and `assets/images/me-bnw.png` (the plain photo shown if WebGL is off) |
| About page | `content/about/index.md` |
| Page listing articles for other publications | `content/writing/_index.md`, list in `data/writings.yaml` |
| Selected posts from Medium and elsewhere | `data/posts.yaml` |
| Fonts (Instrument Serif, Geist, Geist Mono) | `static/fonts/`, licenses beside them |

## Screenshots

Put `<slug>.png` (16:9, at least 1600 px wide) in `assets/images/products/`, for example `hypr-app.png`. It appears on that project's page and in the hover preview on the home page. Projects without a screenshot get no preview.

## Add a project

1. Add an entry to `data/products.yaml`.
2. Add `content/work/<slug>.md`, using an existing one as the template. Fields other than `title`, `summary`, `year` and `links` are optional.

## Writing

The home page shows the three newest posts. They come from `content/blog/` and from `data/posts.yaml`, where you list selected posts that live elsewhere (title, url, date, source). The blog page shows all of them, then links to the page of articles written in college for other publications.

## Lately on GitHub

The strip under the introduction reads your public repos when the site is built. Forks, archived repos and the names in `lately_exclude` (`data/site.yaml`) are skipped. If GitHub can't be reached, the strip is left out.

## Deploy (Cloudflare Pages)

- Build command: `hugo --gc --minify`
- Output directory: `public`
- Environment variable: `HUGO_VERSION` = `0.163.1`

## JavaScript

The home page loads one module (`assets/js/main.ts`, about 2.9 KB gzipped) for the halftone portrait, the color under the cursor and the project previews. The About page loads the same module for its portrait. Every other page ships only a small inline script for the light and dark theme. The CSP in `layouts/home.headers` allows that inline script by hash.

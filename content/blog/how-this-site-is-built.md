---
title: How this site is built
description: Hugo, three fonts, a halftone portrait that shows its colors under your cursor, and almost no JavaScript.
date: 2026-12-31
tags: [hugo, css, performance]
---
This site is a Hugo project with one small script on the front page and none on the other pages. I wanted it to open with me, so the portrait is the one thing that responds to you.

## The split

The front page and the blog share fonts, colors and spacing, but they ship different amounts of code.

| Page | JavaScript | Why |
| ---- | ---------- | --- |
| `/` and `/about/` | One module, about 2.9 KB gzipped | The portrait, and the project previews on the home page |
| `/work/…` and `/blog/…` | One inline script | The light and dark theme toggle |

Hugo builds the script itself. Its built-in esbuild step compiles the TypeScript, so there is no separate bundler:

```go-html-template
{{ $js := resources.Get "js/home.ts" | js.Build (dict "minify" true "format" "esm") | fingerprint }}
<script type="module" src="{{ $js.RelPermalink }}"></script>
```

## The portrait

The photo is printed as halftone dots, the way a newspaper would. A small fragment shader does it once, when the page loads: it rotates the grid by about 30 degrees, reads the photo's brightness at the center of each cell, and draws a bigger dot where the photo is darker.

```glsl
float cover = mix(1. - l, l * .9, dark);
float r = sqrt(cover) * .66 * cell;
float dotm = 1. - smoothstep(r - .8, r + .8, length(q - center));
```

In the dark theme the ink is light and the paper is dark, so the relationship flips and dots grow where the photo is bright.

### The color under your cursor

The same photo drives the dot sizes and the colors, so nothing can drift out of line. Near the cursor the dots take the photo's real colors, and the effect fades out toward the edge of a circle. A dot sits on paper, and the eye averages the two, so the dots swell a little there and each one is colored to make that average come out as the photo's hue:

```glsl
float cover = mix(rest, min(rest * 1.2, .8), reveal);
vec3 dotc = clamp((seen - (1. - cover) * paper) / max(cover, .3), 0., 1.);
gl_FragColor = vec4(mix(paper, mix(ink, dotc, reveal), dotm), 1.);
```

The picture is drawn once. It is only redrawn while the cursor moves over it or the theme changes.

### Fallbacks

Without WebGL the page shows a plain black and white photo. On touch screens there is no hover, so the color never appears. With reduced motion the colored circle still follows the cursor, but without easing.

## Content

Projects are Markdown files with a few fields of front matter, and they all share one template. Adding a project is adding a file. The writing list on the front page merges posts from this blog with a short list of selected posts from elsewhere.

// Renders static/og-image.png (1200x630), static/apple-touch-icon.png (180x180),
// static/favicon.png (128x128) and static/favicon.ico (32x32) from HTML set in the site's own fonts
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const b64 = (p, type) => `data:${type};base64,${readFileSync(resolve(root, p)).toString('base64')}`;
const site = readFileSync(resolve(root, 'data/site.yaml'), 'utf8');
const headline = site
	.match(/^headline: "(.*)"$/m)[1]
	.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

const css = `
@font-face { font-family: S; src: url(${b64('static/fonts/instrument-serif.woff2', 'font/woff2')}); }
@font-face { font-family: M; src: url(${b64('static/fonts/geist-mono.woff2', 'font/woff2')}); font-weight: 100 900; }
* { margin: 0; box-sizing: border-box; }
html, body { overflow: hidden; }
body { width: 1200px; height: 630px; background: #f7f5f0; color: #161513; font-family: S; position: relative; }
h1 { position: absolute; left: 72px; top: 92px; width: 700px; font-weight: 400; font-size: 82px; line-height: 1.02; letter-spacing: -.012em; }
.me { position: absolute; right: 72px; top: 92px; width: 300px; height: 300px; border-radius: 50%; object-fit: cover; }
.foot { position: absolute; left: 72px; right: 72px; bottom: 56px; display: flex; justify-content: space-between; font-family: M; font-size: 22px; color: #6a655d; }
.rule { position: absolute; left: 72px; right: 72px; bottom: 112px; border-top: 1px solid #161513; }
`;
const og = `<!doctype html><style>${css}</style>
<h1>${headline}</h1>
<img class="me" src="${b64('assets/images/me-bnw.png', 'image/png')}" alt="" />
<div class="rule"></div>
<div class="foot"><span>Giridhar Talla</span><span>giridhar.pages.dev</span></div>`;

// A small mark: three halftone dots on ink.
const mark = (size) => `<!doctype html><style>*{margin:0}html,body{overflow:hidden}body{width:${size}px;height:${size}px;background:#161513;display:grid;place-items:center}</style>
<svg width="${size}" height="${size}" viewBox="0 0 32 32"><circle cx="9" cy="21" r="3" fill="#f7f5f0"/><circle cx="16" cy="16" r="5" fill="#f7f5f0"/><circle cx="23" cy="11" r="7" fill="#c43d24"/></svg>`;

const tmp = mkdtempSync(join(tmpdir(), 'og-'));
const shoot = (html, width, height, out) => {
	const page = join(tmp, 'page.html');
	writeFileSync(page, html);
	execFileSync(chrome, [
		'--headless',
		'--disable-gpu',
		'--hide-scrollbars',
		'--force-device-scale-factor=1',
		`--user-data-dir=${join(tmp, 'profile')}`,
		`--window-size=${width},${height}`,
		// Gives the embedded fonts time to load before the picture is taken.
		'--virtual-time-budget=3000',
		`--screenshot=${out}`,
		`file://${page}`,
	], { stdio: 'ignore' });
};

try {
	shoot(og, 1200, 630, resolve(root, 'static/og-image.png'));
	shoot(mark(180), 180, 180, resolve(root, 'static/apple-touch-icon.png'));
	shoot(mark(128), 128, 128, resolve(root, 'static/favicon.png'));
	shoot(mark(32), 32, 32, join(tmp, 'favicon-32.png'));

	// favicon.ico: one 32x32 PNG inside an ICO container.
	const png = readFileSync(join(tmp, 'favicon-32.png'));
	const head = Buffer.alloc(22);
	head.writeUInt16LE(0, 0);
	head.writeUInt16LE(1, 2);
	head.writeUInt16LE(1, 4);
	head[6] = 32;
	head[7] = 32;
	head.writeUInt16LE(1, 10); // planes
	head.writeUInt16LE(32, 12); // bits per pixel
	head.writeUInt32LE(png.length, 14); // image size
	head.writeUInt32LE(22, 18); // image offset
	writeFileSync(resolve(root, 'static/favicon.ico'), Buffer.concat([head, png]));
} finally {
	rmSync(tmp, { recursive: true, force: true });
}
console.log('Wrote og-image.png, apple-touch-icon.png, favicon.png and favicon.ico');

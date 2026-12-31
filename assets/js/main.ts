// Small interactions for the home page and the About page. All of them are optional: without this
// script the portrait is a plain black and white photo and the projects are plain links.
//
// 1. The portrait is printed as halftone dots by a small WebGL shader. Under the cursor the dots take
//    the photo's real colors, so it stays halftone while it shows color.
// 2. The projects: hovering or focusing a row shows a screenshot of that project beside the cursor.

const fine = matchMedia('(hover: hover) and (pointer: fine)');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---- Halftone ---------------------------------------------------------------
// The photo is printed as ink dots on a rotated grid, sized by tone. Inside the hover circle the dots take
// the photo's real colors. One photo drives both the dot sizes and the colors, so nothing can drift apart.
// Colors of the ink and the paper come from the page's --ink and --paper.

const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';

const FS = `precision mediump float;
varying vec2 v;
uniform sampler2D img;
uniform vec2 res, mouse;
uniform float cell, dark, k;
uniform vec3 ink, paper;
const vec3 W = vec3(.299, .587, .114);
const float SAT = 1.0;
void main(){
	vec2 px = v * res;
	float ca = cos(.52), sa = sin(.52);
	mat2 rot = mat2(ca, -sa, sa, ca);
	mat2 inv = mat2(ca, sa, -sa, ca);
	vec2 q = rot * px;
	vec2 center = (floor(q / cell) + .5) * cell;
	vec2 at = inv * center;
	vec3 tc = texture2D(img, clamp(at / res, 0., 1.)).rgb;
	float g = dot(tc, W);
	float l = clamp((g - .5) * 1.3 + .6, 0., 1.);
	// Light theme: dark ink on paper, so dots grow where the photo is dark.
	// Dark theme: light ink on dark paper, so dots grow where the photo is light.
	float rest = mix(1. - l, l * .9, dark);

	// Under the cursor the dots take the photo's real colors. The eye averages a dot with the paper
	// around it, so the dots swell a little there (less paper in the mix) and each one is colored to
	// make that average come out as the photo's hue at the brightness the resting picture has.
	float R = res.x * .42;
	float reveal = k * (1. - smoothstep(R * .5, R, length(at - mouse * res)));
	float cover = mix(rest, min(rest * 1.2, .8), reveal);
	float r = sqrt(cover) * .66 * cell;
	float dotm = 1. - smoothstep(r - .8, r + .8, length(q - center));

	vec3 hue = mix(vec3(1.), clamp(tc / max(g, .05), 0., 2.5), SAT);
	vec3 seen = clamp(mix(paper, ink, rest) * hue, 0., 1.);
	vec3 dotc = clamp((seen - (1. - cover) * paper) / max(cover, .3), 0., 1.);
	// A dot cannot absorb green and blue completely without turning pure red, so keep part of the hue in every channel.
	dotc = max(dotc, tc / max(max(tc.r, tc.g), tc.b) * max(max(dotc.r, dotc.g), dotc.b) * .55);
	// Very dark spots (hair, eyes) stay ink, because their hue is mostly noise.
	dotc = mix(ink, dotc, smoothstep(.05, .2, g));
	gl_FragColor = vec4(mix(paper, mix(ink, dotc, reveal), dotm), 1.);
}`;

function cssColor(el: Element, name: string): [number, number, number] {
	const c = document.createElement('canvas').getContext('2d')!;
	c.fillStyle = getComputedStyle(el).getPropertyValue(name).trim() || '#000';
	c.fillRect(0, 0, 1, 1);
	const d = c.getImageData(0, 0, 1, 1).data;
	return [d[0] / 255, d[1] / 255, d[2] / 255];
}

async function load(src: string) {
	const image = new Image();
	image.src = src;
	await image.decode();
	return image;
}

async function portrait(fig: HTMLElement) {
	const canvas = fig.querySelector('canvas');
	const src = fig.dataset.texture;
	const gl = canvas?.getContext('webgl', { antialias: false, preserveDrawingBuffer: true });
	if (!canvas || !gl || !src) return;

	const shader = (type: number, code: string) => {
		const s = gl.createShader(type)!;
		gl.shaderSource(s, code);
		gl.compileShader(s);
		return s;
	};
	const prog = gl.createProgram()!;
	gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
	gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
	gl.linkProgram(prog);
	if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
	gl.useProgram(prog);

	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	const loc = gl.getAttribLocation(prog, 'p');
	gl.enableVertexAttribArray(loc);
	gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

	let image: HTMLImageElement;
	try {
		image = await load(src);
	} catch {
		return;
	}
	gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
	gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	const u = (n: string) => gl.getUniformLocation(prog, n);

	const dpr = Math.min(devicePixelRatio || 1, 2);
	// Fine enough to show the eyes and glasses, but never smaller than a few device pixels, or the dots turn to gray.
	const cell = Math.max(Number(fig.dataset.cell || 2) * dpr, 3.4);
	let mx = 0.5, my = 0.5, tx = 0.5, ty = 0.5, k = 0, target = 0, raf = 0, last = 0;

	const draw = () => {
		gl.uniform1f(u('dark'), document.documentElement.dataset.theme === 'dark' ? 1 : 0);
		gl.uniform3fv(u('ink'), cssColor(fig, '--ink'));
		gl.uniform3fv(u('paper'), cssColor(fig, '--paper'));
		gl.uniform2f(u('mouse'), mx, my);
		gl.uniform1f(u('k'), k);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	};
	const size = () => {
		canvas.width = Math.round(canvas.clientWidth * dpr);
		canvas.height = Math.round(canvas.clientHeight * dpr);
		gl.viewport(0, 0, canvas.width, canvas.height);
		gl.uniform2f(u('res'), canvas.width, canvas.height);
		gl.uniform1f(u('cell'), cell);
		draw();
	};
	// Redraw only while something is moving. At rest the picture is drawn once and left alone.
	const frame = (now: number) => {
		const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
		last = now;
		k = still.matches ? target : lerp(k, target, Math.min(dt * 7, 1));
		mx = still.matches ? tx : lerp(mx, tx, Math.min(dt * 12, 1));
		my = still.matches ? ty : lerp(my, ty, Math.min(dt * 12, 1));
		draw();
		raf = target > 0 || k > 0.003 ? requestAnimationFrame(frame) : 0;
		if (!raf) {
			k = 0;
			draw();
			last = 0;
		}
	};
	const kick = () => {
		if (!raf) raf = requestAnimationFrame(frame);
	};

	size();
	fig.classList.add('is-live');
	new ResizeObserver(size).observe(canvas);
	new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
	canvas.addEventListener('webglcontextlost', () => fig.classList.remove('is-live'));

	fig.addEventListener('pointermove', (e) => {
		if (!fine.matches) return;
		const b = canvas.getBoundingClientRect();
		tx = (e.clientX - b.left) / b.width;
		ty = 1 - (e.clientY - b.top) / b.height;
		if (target === 0) {
			mx = tx;
			my = ty;
		}
		target = 1;
		kick();
	});
	fig.addEventListener('pointerleave', () => {
		target = 0;
		kick();
	});
}

// ---- Project previews ------------------------------------------------------

function previews(box: HTMLElement) {
	const img = box.querySelector('img')!;
	let x = 0, y = 0, tx = 0, ty = 0, raf = 0, on = false, shown = '';
	const w = () => box.offsetWidth;
	const h = () => box.offsetHeight;
	const place = () => {
		raf = 0;
		x = still.matches ? tx : lerp(x, tx, 0.2);
		y = still.matches ? ty : lerp(y, ty, 0.2);
		box.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
		if (on && Math.abs(tx - x) + Math.abs(ty - y) > 0.5) raf = requestAnimationFrame(place);
	};
	const aim = (px: number, py: number, jump: boolean) => {
		tx = Math.min(Math.max(px + 28, 12), innerWidth - w() - 12);
		ty = Math.min(Math.max(py - h() / 2, 12), innerHeight - h() - 12);
		if (jump) {
			x = tx;
			y = ty;
		}
		if (!raf) raf = requestAnimationFrame(place);
	};
	const show = (src: string) => {
		if (src !== shown) {
			img.src = src;
			shown = src;
		}
		on = true;
		box.classList.add('is-on');
	};
	const hide = () => {
		on = false;
		box.classList.remove('is-on');
	};

	document.querySelectorAll<HTMLAnchorElement>('a[data-preview-src]').forEach((a) => {
		a.addEventListener('pointerenter', (e) => {
			if (!fine.matches) return;
			show(a.dataset.previewSrc!);
			aim(e.clientX, e.clientY, !box.classList.contains('is-on'));
		});
		a.addEventListener('pointermove', (e) => fine.matches && aim(e.clientX, e.clientY, false));
		a.addEventListener('pointerleave', hide);
		a.addEventListener('focus', () => {
			if (!a.matches(':focus-visible')) return;
			const r = a.getBoundingClientRect();
			show(a.dataset.previewSrc!);
			aim(r.right - w() - 24, r.top + r.height / 2, true);
		});
		a.addEventListener('blur', hide);
	});
}

document.querySelectorAll<HTMLElement>('[data-portrait]').forEach((fig) => void portrait(fig));
const box = document.querySelector<HTMLElement>('[data-preview]');
if (box) previews(box);

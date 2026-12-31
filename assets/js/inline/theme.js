// Runs in <head> before first paint on every page. Sets the theme without a flash,
// flags JS and motion support, and wires the theme toggle with one delegated listener.
(function () {
	var d = document.documentElement;
	var t;
	try {
		t = localStorage.getItem('theme');
	} catch (e) {}
	if (t !== 'light' && t !== 'dark') {
		t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
	}
	d.dataset.theme = t;
	d.classList.add('js');
	if (!matchMedia('(prefers-reduced-motion: reduce)').matches) d.classList.add('motion');

	function sync() {
		var dark = d.dataset.theme === 'dark';
		var b = document.querySelectorAll('[data-theme-toggle]');
		for (var i = 0; i < b.length; i++) b[i].setAttribute('aria-pressed', String(dark));
		var m = document.querySelector('meta[name="theme-color"]');
		if (m) m.setAttribute('content', dark ? '#151412' : '#f7f5f0');
	}

	document.addEventListener('DOMContentLoaded', sync);
	document.addEventListener('click', function (e) {
		var b = e.target.closest && e.target.closest('[data-theme-toggle]');
		if (!b) return;
		var next = d.dataset.theme === 'dark' ? 'light' : 'dark';
		function apply() {
			d.dataset.theme = next;
			try {
				localStorage.setItem('theme', next);
			} catch (e) {}
			sync();
			document.dispatchEvent(new CustomEvent('themechange'));
		}
		// With motion allowed, the new theme grows out of the button as a circle.
		if (!document.startViewTransition || !d.classList.contains('motion')) return apply();
		var r = b.getBoundingClientRect();
		var x = r.left + r.width / 2;
		var y = r.top + r.height / 2;
		var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
		d.classList.add('theme-vt');
		var t = document.startViewTransition(apply);
		t.ready.then(function () {
			d.animate(
				{ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
				{ duration: 560, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
			);
		});
		t.finished.then(function () {
			d.classList.remove('theme-vt');
		});
	});
})();

/* ==========================================================================
   Bilal Ahmed Abbas — site.js
   Canvas art, motion, navigation and the small interactions that make the
   static pages feel alive. No dependencies, no framework.
   ========================================================================== */

(function () {
	'use strict';

	var docEl = document.documentElement;
	var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var finePointer = window.matchMedia('(pointer: fine)').matches;

	var clamp = function (v, min, max) { return v < min ? min : v > max ? max : v; };
	var lerp = function (a, b, t) { return a + (b - a) * t; };
	var TAU = Math.PI * 2;

	var PALETTE = [
		[139, 92, 246],  // violet
		[244, 114, 182], // pink
		[255, 122, 89],  // coral
		[255, 200, 87],  // amber
		[52, 224, 196],  // aqua
		[90, 167, 255]   // blue
	];

	function rgba(c, a) {
		return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
	}

	function mixColor(a, b, t) {
		return [
			Math.round(lerp(a[0], b[0], t)),
			Math.round(lerp(a[1], b[1], t)),
			Math.round(lerp(a[2], b[2], t))
		];
	}

	function roundRect(ctx, x, y, w, h, r) {
		r = Math.min(r, w / 2, h / 2);
		ctx.beginPath();
		ctx.moveTo(x + r, y);
		ctx.arcTo(x + w, y, x + w, y + h, r);
		ctx.arcTo(x + w, y + h, x, y + h, r);
		ctx.arcTo(x, y + h, x, y, r);
		ctx.arcTo(x, y, x + w, y, r);
		ctx.closePath();
	}

	function sizeCanvas(canvas, ctx) {
		var w = canvas.clientWidth;
		var h = canvas.clientHeight;
		var dpr = Math.min(window.devicePixelRatio || 1, 2);
		if (!w || !h) return { w: 0, h: 0, dpr: dpr };
		var pw = Math.round(w * dpr);
		var ph = Math.round(h * dpr);
		if (canvas.width !== pw || canvas.height !== ph) {
			canvas.width = pw;
			canvas.height = ph;
		}
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		return { w: w, h: h, dpr: dpr };
	}

	/* ----------------------------------------------------------------------
	   Scroll progress + nav state
	   ---------------------------------------------------------------------- */

	var progressBar = document.getElementById('scroll-progress');
	var navWrap = document.querySelector('.nav-wrap');
	var navToggle = document.getElementById('nav-toggle');
	var mobileMenu = document.getElementById('mobile-menu');

	function onScroll() {
		var max = docEl.scrollHeight - window.innerHeight;
		var y = window.scrollY || docEl.scrollTop;
		if (progressBar) {
			progressBar.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max, 0, 1) : 0) + ')';
		}
		if (navWrap) {
			navWrap.classList.toggle('is-scrolled', y > 24);
		}
	}

	window.addEventListener('scroll', onScroll, { passive: true });
	onScroll();

	/* Mobile menu */
	function setMenu(open) {
		if (!navToggle || !mobileMenu) return;
		navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
		navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
		mobileMenu.classList.toggle('is-open', open);
		if (open) mobileMenu.removeAttribute('inert'); else mobileMenu.setAttribute('inert', '');
		docEl.classList.toggle('menu-open', open);
		document.body.style.overflow = open ? 'hidden' : '';
	}

	if (navToggle && mobileMenu) {
		navToggle.addEventListener('click', function () {
			setMenu(navToggle.getAttribute('aria-expanded') !== 'true');
		});
		mobileMenu.addEventListener('click', function (e) {
			if (e.target.closest('a')) setMenu(false);
		});
		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape') setMenu(false);
		});
	}

	/* Active section tracking */
	var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-links a[href^="#"]'));
	var sections = navLinks.map(function (link) {
		return document.querySelector(link.getAttribute('href'));
	}).filter(Boolean);

	if (sections.length && 'IntersectionObserver' in window) {
		var navObserver = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (!entry.isIntersecting) return;
				var id = '#' + entry.target.id;
				navLinks.forEach(function (link) {
					link.classList.toggle('is-active', link.getAttribute('href') === id);
				});
			});
		}, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
		sections.forEach(function (section) { navObserver.observe(section); });
	}

	/* ----------------------------------------------------------------------
	   Reveal on scroll
	   ---------------------------------------------------------------------- */

	var revealItems = document.querySelectorAll('[data-reveal]');
	if (reduceMotion || !('IntersectionObserver' in window)) {
		Array.prototype.forEach.call(revealItems, function (el) { el.classList.add('in-view'); });
	} else {
		var revealObserver = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (!entry.isIntersecting) return;
				entry.target.classList.add('in-view');
				revealObserver.unobserve(entry.target);
			});
		}, { rootMargin: '0px 0px -4% 0px', threshold: 0.01 });
		Array.prototype.forEach.call(revealItems, function (el) { revealObserver.observe(el); });
	}

	/* ----------------------------------------------------------------------
	   Pointer glow, magnetic buttons, spotlight & tilt
	   ---------------------------------------------------------------------- */

	var glow = document.getElementById('cursor-glow');
	if (glow && finePointer && !reduceMotion) {
		var gx = window.innerWidth / 2;
		var gy = window.innerHeight / 2;
		var tgx = gx;
		var tgy = gy;
		var glowActive = false;

		window.addEventListener('pointermove', function (e) {
			tgx = e.clientX;
			tgy = e.clientY;
			if (!glowActive) {
				glowActive = true;
				glow.classList.add('is-active');
			}
		}, { passive: true });

		document.addEventListener('pointerleave', function () {
			glowActive = false;
			glow.classList.remove('is-active');
		});

		(function glowLoop() {
			gx = lerp(gx, tgx, 0.085);
			gy = lerp(gy, tgy, 0.085);
			glow.style.transform = 'translate3d(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px,0)';
			window.requestAnimationFrame(glowLoop);
		})();
	}

	if (finePointer && !reduceMotion) {
		/* Spotlight cards */
		Array.prototype.forEach.call(document.querySelectorAll('.spotlight'), function (card) {
			card.addEventListener('pointermove', function (e) {
				var r = card.getBoundingClientRect();
				card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
				card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
			});
		});

		/* Tilt cards */
		Array.prototype.forEach.call(document.querySelectorAll('.tilt'), function (card) {
			var link = card.querySelector('.exhibit-link') || card;
			card.addEventListener('pointermove', function (e) {
				var r = card.getBoundingClientRect();
				var x = (e.clientX - r.left) / r.width - 0.5;
				var y = (e.clientY - r.top) / r.height - 0.5;
				card.style.setProperty('--ry', (x * 5).toFixed(2) + 'deg');
				card.style.setProperty('--rx', (-y * 4).toFixed(2) + 'deg');
			});
			card.addEventListener('pointerleave', function () {
				card.style.setProperty('--ry', '0deg');
				card.style.setProperty('--rx', '0deg');
			});
			void link;
		});

		/* Magnetic buttons */
		Array.prototype.forEach.call(document.querySelectorAll('.magnetic'), function (btn) {
			btn.addEventListener('pointermove', function (e) {
				var r = btn.getBoundingClientRect();
				var x = (e.clientX - r.left - r.width / 2) / r.width;
				var y = (e.clientY - r.top - r.height / 2) / r.height;
				btn.style.transform = 'translate3d(' + (x * 8).toFixed(1) + 'px,' + (y * 5).toFixed(1) + 'px,0) translateY(-2px)';
			});
			btn.addEventListener('pointerleave', function () {
				btn.style.transform = '';
			});
		});
	}

	/* Copy email button */
	Array.prototype.forEach.call(document.querySelectorAll('.copy-btn'), function (btn) {
		var label = btn.querySelector('.btn-label');
		var original = label ? label.textContent : '';
		var timer;
		btn.addEventListener('click', function () {
			var text = btn.getAttribute('data-copy') || '';
			var done = function () {
				btn.classList.add('is-copied');
				if (label) label.textContent = 'Copied ✓';
				window.clearTimeout(timer);
				timer = window.setTimeout(function () {
					btn.classList.remove('is-copied');
					if (label) label.textContent = original;
				}, 1800);
			};
			if (navigator.clipboard && navigator.clipboard.writeText) {
				navigator.clipboard.writeText(text).then(done, done);
			} else {
				done();
			}
		});
	});

	/* Accordion: animate open and close */
	Array.prototype.forEach.call(document.querySelectorAll('.accordion details'), function (details) {
		var summary = details.querySelector('summary');
		var body = details.querySelector('.acc-body');
		if (!summary || !body) return;
		var animating = false;

		summary.addEventListener('click', function (e) {
			if (reduceMotion) return;
			e.preventDefault();
			if (animating) return;
			if (details.open) {
				animating = true;
				var h = body.scrollHeight;
				var closeAnim = body.animate(
					{ height: [h + 'px', '0px'], opacity: [1, 0] },
					{ duration: 300, easing: 'cubic-bezier(0.22,0.9,0.24,1)' }
				);
				closeAnim.onfinish = function () {
					details.open = false;
					animating = false;
				};
			} else {
				details.open = true;
				animating = true;
				var openAnim = body.animate(
					{ height: ['0px', body.scrollHeight + 'px'], opacity: [0, 1] },
					{ duration: 380, easing: 'cubic-bezier(0.22,0.9,0.24,1)' }
				);
				openAnim.onfinish = function () { animating = false; };
			}
		});
	});

	/* Year in footer */
	var yearEl = document.getElementById('year');
	if (yearEl) yearEl.textContent = String(new Date().getFullYear());

	/* ----------------------------------------------------------------------
	   Canvas helpers & scenes
	   ---------------------------------------------------------------------- */

	/* HERO ------------------------------------------------------------------ */

	function HeroScene(canvas) {
		this.canvas = canvas;
		this.ctx = canvas.getContext('2d');
		this.w = 0;
		this.h = 0;
		this.pointer = { x: 0, y: 0, tx: 0, ty: 0 };
		this.visible = true;
		this.points = [];
		this.stars = [];
		this.orbits = [];
		this.build();
		this.bind();
	}

	HeroScene.prototype.build = function () {
		var count = 820;
		var golden = Math.PI * (3 - Math.sqrt(5));
		for (var i = 0; i < count; i++) {
			var y = 1 - (i / (count - 1)) * 2;
			var r = Math.sqrt(Math.max(0, 1 - y * y));
			var theta = i * golden;
			var x = Math.cos(theta) * r;
			var z = Math.sin(theta) * r;
			var wave1 = 1.7 + (i % 7) * 0.23;
			var wave2 = 0.9 + (i % 5) * 0.31;
			var colorT = ((y * 0.5 + 0.5) * 0.75 + (Math.atan2(z, x) / TAU + 0.5) * 0.35) % 1;
			var ci = Math.floor(colorT * 5);
			var color = mixColor(PALETTE[Math.min(ci, 4)], PALETTE[Math.min(ci + 1, 5)], (colorT * 5) % 1);
			this.points.push({
				x: x, y: y, z: z, theta: theta,
				wave1: wave1, wave2: wave2, color: color,
				size: 0.75 + (i % 9) * 0.11
			});
		}
		for (var j = 0; j < 90; j++) {
			this.stars.push({
				x: Math.random(), y: Math.random(),
				size: 0.4 + Math.random() * 1.3,
				alpha: 0.15 + Math.random() * 0.55,
				speed: 0.1 + Math.random() * 0.35,
				phase: Math.random() * TAU,
				color: PALETTE[Math.floor(Math.random() * PALETTE.length)]
			});
		}
		for (var k = 0; k < 16; k++) {
			this.orbits.push({
				radius: 1.12 + Math.random() * 0.34,
				speed: (0.25 + Math.random() * 0.75) * (Math.random() > 0.5 ? 1 : -1),
				offset: Math.random() * TAU,
				tiltX: (Math.random() - 0.5) * 1.8,
				tiltZ: Math.random() * Math.PI,
				color: PALETTE[k % PALETTE.length],
				length: 0.35 + Math.random() * 0.45,
				size: 1 + Math.random() * 1.4
			});
		}
	};

	HeroScene.prototype.bind = function () {
		var self = this;
		var hero = this.canvas.closest('.hero') || this.canvas.parentElement;
		window.addEventListener('pointermove', function (e) {
			var w = window.innerWidth || 1;
			var h = window.innerHeight || 1;
			self.pointer.tx = clamp((e.clientX / w) * 2 - 1, -1, 1);
			self.pointer.ty = clamp((e.clientY / h) * 2 - 1, -1, 1);
		}, { passive: true });
		window.addEventListener('pointerleave', function () {
			self.pointer.tx = 0;
			self.pointer.ty = 0;
		});
		if ('IntersectionObserver' in window && hero) {
			new IntersectionObserver(function (entries) {
				self.visible = entries[0].isIntersecting;
			}, { threshold: 0 }).observe(hero);
		}
	};

	HeroScene.prototype.resize = function () {
		var s = sizeCanvas(this.canvas, this.ctx);
		this.w = s.w;
		this.h = s.h;
	};

	HeroScene.prototype.draw = function (ms) {
		if (!this.w || !this.h) return;
		var ctx = this.ctx;
		var w = this.w;
		var h = this.h;
		var s = ms / 1000;
		var narrow = w < 900;

		this.pointer.x = lerp(this.pointer.x, this.pointer.tx, 0.045);
		this.pointer.y = lerp(this.pointer.y, this.pointer.ty, 0.045);
		var px = this.pointer.x;
		var py = this.pointer.y;

		ctx.clearRect(0, 0, w, h);

		/* Sphere placement */
		var cx = narrow ? w * 0.5 : w * 0.755;
		var cy = narrow ? h * 0.31 : h * 0.5;
		var R = narrow ? Math.min(w * 0.36, h * 0.24) : Math.min(w * 0.205, h * 0.355);
		var dim = narrow ? 0.5 : 1;

		/* Soft glow behind sphere */
		var glowGrad = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 2.5);
		glowGrad.addColorStop(0, 'rgba(139,92,246,0.24)');
		glowGrad.addColorStop(0.35, 'rgba(244,114,182,0.11)');
		glowGrad.addColorStop(0.7, 'rgba(255,122,89,0.05)');
		glowGrad.addColorStop(1, 'rgba(7,6,13,0)');
		ctx.fillStyle = glowGrad;
		ctx.fillRect(0, 0, w, h);

		/* Stars */
		for (var i = 0; i < this.stars.length; i++) {
			var st = this.stars[i];
			var sx = ((st.x + s * 0.004 * st.speed + px * 0.012) % 1 + 1) % 1 * w;
			var sy = ((st.y + s * 0.002 * st.speed + py * 0.01) % 1 + 1) % 1 * h;
			var tw = 0.55 + 0.45 * Math.sin(s * st.speed + st.phase);
			ctx.fillStyle = rgba(st.color, (st.alpha * tw * dim).toFixed(3));
			ctx.beginPath();
			ctx.arc(sx, sy, st.size, 0, TAU);
			ctx.fill();
		}

		/* Wave ribbons near the bottom */
		var ribbonColors = [PALETTE[0], PALETTE[1], PALETTE[2], PALETTE[4]];
		for (var r = 0; r < 4; r++) {
			ctx.beginPath();
			var baseY = h * 0.82 + r * 15;
			for (var wx = 0; wx <= w; wx += 24) {
				var wy = baseY + Math.sin(wx * 0.0042 + s * (0.35 + r * 0.08) + r * 1.3) * (22 + r * 5)
					+ Math.sin(wx * 0.009 - s * 0.22 + r) * 8;
				if (wx === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
			}
			var lineGrad = ctx.createLinearGradient(0, 0, w, 0);
			lineGrad.addColorStop(0, rgba(ribbonColors[r], 0));
			lineGrad.addColorStop(0.35, rgba(ribbonColors[r], 0.22 * dim));
			lineGrad.addColorStop(0.7, rgba(ribbonColors[(r + 1) % 4], 0.16 * dim));
			lineGrad.addColorStop(1, rgba(ribbonColors[r], 0));
			ctx.strokeStyle = lineGrad;
			ctx.lineWidth = 1.1;
			ctx.stroke();
		}

		/* Sphere rotation */
		var rotY = s * 0.19 + px * 0.55;
		var rotX = -0.16 + Math.sin(s * 0.14) * 0.08 + py * 0.32;
		var cosY = Math.cos(rotY), sinY = Math.sin(rotY);
		var cosX = Math.cos(rotX), sinX = Math.sin(rotX);

		function project(x, y, z) {
			/* organic breathing surface */
			var wobble = 1 + 0.045 * Math.sin(y * 5 + s * 1.05 + x * 2.5) + 0.028 * Math.sin(z * 7 - s * 0.8);
			x *= wobble; y *= wobble; z *= wobble;
			/* rotate Y */
			var x1 = x * cosY + z * sinY;
			var z1 = -x * sinY + z * cosY;
			/* rotate X */
			var y2 = y * cosX - z1 * sinX;
			var z2 = y * sinX + z1 * cosX;
			var persp = R * (1 + z2 * 0.13);
			return {
				x: cx + x1 * persp,
				y: cy + y2 * persp,
				z: z2
			};
		}

		/* Orbiting sparks & trail rings */
		ctx.globalCompositeOperation = 'lighter';
		for (var o = 0; o < this.orbits.length; o++) {
			var orb = this.orbits[o];
			var steps = 12;
			var angle = s * orb.speed + orb.offset;
			var prev = null;
			for (var q = 0; q <= steps; q++) {
				var a = angle - (q / steps) * orb.length * orb.speed;
				var ox = Math.cos(a) * orb.radius;
				var oz = Math.sin(a) * orb.radius;
				var oy = Math.sin(a + orb.tiltZ) * 0.22;
				/* apply plane tilt */
				var ty = oy * Math.cos(orb.tiltX) - oz * Math.sin(orb.tiltX) * 0.35;
				var tz = oz + oy * Math.sin(orb.tiltX) * 0.4;
				var p = projectPoint(ox, ty, tz, rotY, rotX, cx, cy, R, s);
				if (prev) {
					ctx.strokeStyle = rgba(orb.color, (0.35 * (1 - q / steps) * dim).toFixed(3));
					ctx.lineWidth = lerp(orb.size, 0.4, q / steps);
					ctx.beginPath();
					ctx.moveTo(prev.x, prev.y);
					ctx.lineTo(p.x, p.y);
					ctx.stroke();
				}
				if (q === 0) {
					ctx.fillStyle = rgba(orb.color, (0.85 * dim).toFixed(3));
					ctx.beginPath();
					ctx.arc(p.x, p.y, orb.size, 0, TAU);
					ctx.fill();
				}
				prev = p;
			}
		}

		/* Sphere particles */
		for (var k = 0; k < this.points.length; k++) {
			var pt = this.points[k];
			var pr = 1 + 0.045 * Math.sin(pt.y * 5 + s * 1.05 + pt.x * 2.5) + 0.028 * Math.sin(pt.z * 7 - s * 0.8);
			var dx = pt.x * pr, dy = pt.y * pr, dz = pt.z * pr;
			var ax = dx * cosY + dz * sinY;
			var az = -dx * sinY + dz * cosY;
			var ay = dy * cosX - az * sinX;
			var az2 = dy * sinX + az * cosX;
			var persp = R * (1 + az2 * 0.13);
			var x = cx + ax * persp;
			var y = cy + ay * persp;
			var depth = (az2 + 1) * 0.5;
			var alpha = (0.14 + depth * 0.72) * dim;
			var size = pt.size * (0.55 + depth * 0.9);
			ctx.fillStyle = rgba(pt.color, alpha.toFixed(3));
			ctx.beginPath();
			ctx.arc(x, y, size, 0, TAU);
			ctx.fill();
			if (depth > 0.86 && k % 6 === 0) {
				ctx.fillStyle = rgba(pt.color, (0.09 * dim).toFixed(3));
				ctx.beginPath();
				ctx.arc(x, y, size * 4.5, 0, TAU);
				ctx.fill();
			}
		}

		/* Fine orbit ring outlines */
		for (var ring = 0; ring < 3; ring++) {
			ctx.beginPath();
			var rr = 1.02 + ring * 0.13;
			var tilt = (ring - 1) * 0.55 + Math.sin(s * 0.25 + ring) * 0.1;
			for (var t = 0; t <= 110; t++) {
				var th = (t / 110) * TAU;
				var rx = Math.cos(th) * rr;
				var rz = Math.sin(th) * rr;
				var ry = Math.sin(th + ring) * 0.14;
				var ry2 = ry * Math.cos(tilt) - rz * Math.sin(tilt);
				var rz2 = rz * Math.cos(tilt) + ry * Math.sin(tilt);
				var pp = projectPoint(rx, ry2, rz2, rotY, rotX, cx, cy, R, s);
				if (t === 0) ctx.moveTo(pp.x, pp.y); else ctx.lineTo(pp.x, pp.y);
			}
			ctx.strokeStyle = rgba([255, 255, 255], (0.07 * dim).toFixed(3));
			ctx.lineWidth = 0.9;
			ctx.stroke();
		}

		ctx.globalCompositeOperation = 'source-over';
	};

	function projectPoint(x, y, z, rotY, rotX, cx, cy, R, s) {
		var wobble = 1 + 0.04 * Math.sin(y * 4 + s * 0.9 + x * 2.3);
		x *= wobble; y *= wobble; z *= wobble;
		var cosY = Math.cos(rotY), sinY = Math.sin(rotY);
		var cosX = Math.cos(rotX), sinX = Math.sin(rotX);
		var x1 = x * cosY + z * sinY;
		var z1 = -x * sinY + z * cosY;
		var y2 = y * cosX - z1 * sinX;
		var z2 = y * sinX + z1 * cosX;
		var persp = R * (1 + z2 * 0.13);
		return { x: cx + x1 * persp, y: cy + y2 * persp, z: z2 };
	}

	var heroCanvas = document.getElementById('hero-canvas');
	var heroScene = null;

	if (heroCanvas) {
		heroScene = new HeroScene(heroCanvas);
		heroScene.resize();
		if (reduceMotion) {
			heroScene.draw(1200);
		}
		window.addEventListener('resize', function () {
			heroScene.resize();
			if (reduceMotion) heroScene.draw(1200);
		});
	}

	/* CARD SCENES ------------------------------------------------------------ */

	function sceneAgv(ctx, w, h, s, hover) {
		var accent = [52, 224, 196];
		var violet = [139, 92, 246];
		var speed = 1 + hover * 1.1;
		var t = s * speed;

		ctx.clearRect(0, 0, w, h);

		/* grid */
		var step = Math.max(34, w / 16);
		var off = (t * 16) % step;
		ctx.strokeStyle = 'rgba(52,224,196,0.075)';
		ctx.lineWidth = 1;
		for (var gx = -step + off; gx < w + step; gx += step) {
			ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
		}
		for (var gy = -step + (t * 9) % step; gy < h + step; gy += step) {
			ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
		}

		/* path waypoints */
		var pts = [
			{ x: w * 0.1, y: h * 0.8 },
			{ x: w * 0.26, y: h * 0.58 },
			{ x: w * 0.16, y: h * 0.36 },
			{ x: w * 0.36, y: h * 0.26 }
		];

		function pathPoint(u) {
			var seg = Math.min(Math.floor(u * (pts.length - 1)), pts.length - 2);
			var local = u * (pts.length - 1) - seg;
			var p0 = pts[Math.max(seg - 1, 0)], p1 = pts[seg], p2 = pts[seg + 1], p3 = pts[Math.min(seg + 2, pts.length - 1)];
			var tt = local, tt2 = tt * tt, tt3 = tt2 * tt;
			var fn = function (a, b, c, d) {
				return 0.5 * ((2 * b) + (-a + c) * tt + (2 * a - 5 * b + 4 * c - d) * tt2 + (-a + 3 * b - 3 * c + d) * tt3);
			};
			return { x: fn(p0.x, p1.x, p2.x, p3.x), y: fn(p0.y, p1.y, p2.y, p3.y) };
		}

		/* full path */
		ctx.beginPath();
		for (var i = 0; i <= 80; i++) {
			var p = pathPoint(i / 80);
			if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
		}
		ctx.strokeStyle = 'rgba(52,224,196,0.19)';
		ctx.lineWidth = 1.6;
		ctx.setLineDash([5, 6]);
		ctx.stroke();
		ctx.setLineDash([]);

		/* waypoint rings */
		for (var wpi = 0; wpi < pts.length; wpi++) {
			var wp = pts[wpi];
			var pulse = 0.5 + 0.5 * Math.sin(t * 2 + wpi);
			ctx.strokeStyle = rgba(accent, 0.3 + pulse * 0.35);
			ctx.lineWidth = 1.2;
			ctx.beginPath();
			ctx.arc(wp.x, wp.y, 4 + pulse * 3, 0, TAU);
			ctx.stroke();
			ctx.fillStyle = rgba(accent, 0.85);
			ctx.beginPath();
			ctx.arc(wp.x, wp.y, 2, 0, TAU);
			ctx.fill();
		}

		/* moving rover along the path */
		var u = (t * 0.09) % 1;
		var cur = pathPoint(u);
		var ahead = pathPoint(Math.min(u + 0.02, 1));
		var ang = Math.atan2(ahead.y - cur.y, ahead.x - cur.x);

		/* trail */
		ctx.globalCompositeOperation = 'lighter';
		for (var tr = 1; tr <= 18; tr++) {
			var tu = u - tr * 0.011;
			if (tu < 0) break;
			var tp = pathPoint(tu);
			ctx.fillStyle = rgba(accent, (0.42 * (1 - tr / 18)).toFixed(3));
			ctx.beginPath();
			ctx.arc(tp.x, tp.y, 3.2 * (1 - tr / 22), 0, TAU);
			ctx.fill();
		}
		var glowGrad = ctx.createRadialGradient(cur.x, cur.y, 0, cur.x, cur.y, 46);
		glowGrad.addColorStop(0, 'rgba(52,224,196,0.38)');
		glowGrad.addColorStop(1, 'rgba(52,224,196,0)');
		ctx.fillStyle = glowGrad;
		ctx.beginPath();
		ctx.arc(cur.x, cur.y, 46, 0, TAU);
		ctx.fill();
		ctx.globalCompositeOperation = 'source-over';

		ctx.save();
		ctx.translate(cur.x, cur.y);
		ctx.rotate(ang);
		/* wheels */
		ctx.fillStyle = 'rgba(7,15,20,0.95)';
		roundRect(ctx, -6, -11, 18, 5, 2); ctx.fill();
		roundRect(ctx, -6, 6, 18, 5, 2); ctx.fill();
		/* body */
		var bodyGrad = ctx.createLinearGradient(-11, -7, 12, 7);
		bodyGrad.addColorStop(0, '#a8fff0');
		bodyGrad.addColorStop(1, '#22c9ae');
		ctx.fillStyle = bodyGrad;
		roundRect(ctx, -12, -7, 25, 14, 4);
		ctx.fill();
		ctx.fillStyle = 'rgba(6,20,22,0.8)';
		roundRect(ctx, 2, -3.5, 7, 7, 2);
		ctx.fill();
		/* headlight */
		ctx.fillStyle = '#ffffff';
		ctx.beginPath();
		ctx.arc(11, 0, 2, 0, TAU);
		ctx.fill();
		ctx.restore();

		/* neural network on the right */
		var netLeft = w * 0.56;
		var netRight = w * 0.92;
		var netTop = h * 0.2;
		var netBottom = h * 0.84;
		if (w < 380) {
			netLeft = w * 0.54;
			netRight = w * 0.94;
		}
		var layers = [2, 5, 5];
		var nodePos = [];
		for (var li = 0; li < layers.length; li++) {
			var lx = lerp(netLeft, netRight, li / (layers.length - 1));
			var n = layers[li];
			var arr = [];
			for (var ni = 0; ni < n; ni++) {
				var ly = n === 1 ? (netTop + netBottom) / 2 : lerp(netTop, netBottom, ni / (n - 1));
				arr.push({ x: lx, y: ly });
			}
			nodePos.push(arr);
		}

		ctx.font = '600 9px ui-monospace, SFMono-Regular, Menlo, monospace';
		ctx.fillStyle = 'rgba(255,255,255,0.34)';
		ctx.fillText('NEURAL NET · 2–5–5', netLeft - 8, netTop - 22);

		/* connections */
		for (var l = 0; l < layers.length - 1; l++) {
			for (var a = 0; a < nodePos[l].length; a++) {
				for (var b = 0; b < nodePos[l + 1].length; b++) {
					var pa = nodePos[l][a], pb = nodePos[l + 1][b];
					var phase = Math.sin(t * 1.9 + l * 1.7 + a * 0.9 + b * 1.3);
					var active = phase > 0.72;
					ctx.strokeStyle = active
						? rgba(mixColor(violet, accent, clamp(phase, 0, 1)), 0.55)
						: 'rgba(167,139,250,0.12)';
					ctx.lineWidth = active ? 1.4 : 0.8;
					ctx.beginPath();
					ctx.moveTo(pa.x, pa.y);
					ctx.lineTo(pb.x, pb.y);
					ctx.stroke();
					if (active) {
						var f = (phase - 0.72) / 0.28;
						var px2 = lerp(pa.x, pb.x, f);
						var py2 = lerp(pa.y, pb.y, f);
						ctx.fillStyle = rgba(accent, 0.95);
						ctx.beginPath();
						ctx.arc(px2, py2, 1.7, 0, TAU);
						ctx.fill();
						ctx.fillStyle = rgba(accent, 0.18);
						ctx.beginPath();
						ctx.arc(px2, py2, 6, 0, TAU);
						ctx.fill();
					}
				}
			}
		}

		/* nodes */
		var layerColors = [accent, violet, [244, 114, 182]];
		for (var ll = 0; ll < nodePos.length; ll++) {
			for (var nn = 0; nn < nodePos[ll].length; nn++) {
				var np = nodePos[ll][nn];
				var activation = 0.5 + 0.5 * Math.sin(t * 2.3 + ll + nn * 1.4);
				var c = layerColors[ll];
				ctx.fillStyle = rgba(c, 0.12 + activation * 0.2);
				ctx.beginPath();
				ctx.arc(np.x, np.y, 9 + activation * 2, 0, TAU);
				ctx.fill();
				ctx.fillStyle = '#0b0d1a';
				ctx.strokeStyle = rgba(c, 0.6 + activation * 0.4);
				ctx.lineWidth = 1.6;
				ctx.beginPath();
				ctx.arc(np.x, np.y, 4.6, 0, TAU);
				ctx.fill();
				ctx.stroke();
				ctx.fillStyle = rgba(c, 0.7 + activation * 0.3);
				ctx.beginPath();
				ctx.arc(np.x, np.y, 1.6, 0, TAU);
				ctx.fill();
			}
		}
	}

	var AI_SCRIPT = [
		{ q: 'what is running here?', a: 'RTX 5070 Ti + RTX 5060 Ti · 16 GB each' },
		{ q: 'how are the models served?', a: 'GGUF quantised · llama.cpp · local inference' },
		{ q: 'what did you train?', a: 'a 2–5–5 neural network, ported from Arduino C++' },
		{ q: 'where does it land at work?', a: 'AI-assisted migration with human review' }
	];

	function sceneAi(ctx, w, h, s, hover) {
		var coral = [255, 122, 89];
		var amber = [255, 200, 87];
		var pink = [244, 114, 182];

		ctx.clearRect(0, 0, w, h);

		/* drifting glow blobs */
		ctx.globalCompositeOperation = 'lighter';
		var blobs = [
			{ x: w * (0.2 + 0.05 * Math.sin(s * 0.3)), y: h * 0.28, r: Math.max(w, h) * 0.5, c: coral, a: 0.22 },
			{ x: w * (0.82 + 0.04 * Math.cos(s * 0.25)), y: h * 0.72, r: Math.max(w, h) * 0.5, c: pink, a: 0.18 },
			{ x: w * 0.52, y: h * (0.92 + 0.03 * Math.sin(s * 0.4)), r: Math.max(w, h) * 0.42, c: amber, a: 0.12 }
		];
		for (var bi = 0; bi < blobs.length; bi++) {
			var b = blobs[bi];
			var g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
			g.addColorStop(0, rgba(b.c, b.a));
			g.addColorStop(1, rgba(b.c, 0));
			ctx.fillStyle = g;
			ctx.beginPath();
			ctx.arc(b.x, b.y, b.r, 0, TAU);
			ctx.fill();
		}
		ctx.globalCompositeOperation = 'source-over';

		/* console panel */
		var pad = Math.max(18, w * 0.055);
		var px = pad, py = h * 0.15, pw = w - pad * 2, ph = h * 0.7;
		ctx.fillStyle = 'rgba(9,7,18,0.72)';
		ctx.strokeStyle = 'rgba(255,255,255,0.14)';
		ctx.lineWidth = 1;
		roundRect(ctx, px, py, pw, ph, 14);
		ctx.fill();
		ctx.stroke();

		/* panel header */
		ctx.fillStyle = 'rgba(255,255,255,0.06)';
		roundRect(ctx, px + 1, py + 1, pw - 2, 30, 13);
		ctx.fill();
		ctx.fillStyle = 'rgba(255,255,255,0.05)';
		ctx.fillRect(px + 1, py + 24, pw - 2, 7);
		ctx.strokeStyle = 'rgba(255,255,255,0.08)';
		ctx.beginPath(); ctx.moveTo(px, py + 31); ctx.lineTo(px + pw, py + 31); ctx.stroke();

		var dotColors = [coral, amber, [52, 224, 196]];
		for (var di = 0; di < 3; di++) {
			ctx.fillStyle = rgba(dotColors[di], 0.9);
			ctx.beginPath();
			ctx.arc(px + 16 + di * 12, py + 16, 3.4, 0, TAU);
			ctx.fill();
		}
		ctx.font = '500 9px ui-monospace, SFMono-Regular, Menlo, monospace';
		ctx.fillStyle = 'rgba(255,255,255,0.38)';
		ctx.fillText('local-llm — console', px + 62, py + 19);

		/* typed exchange */
		var cycle = 4.8;
		var idx = Math.floor(s / cycle) % AI_SCRIPT.length;
		var local = s % cycle;
		var promptText = '$ ' + AI_SCRIPT[idx].q;
		var answerText = '→ ' + AI_SCRIPT[idx].a;
		var promptChars = Math.floor(clamp(local / 0.85, 0, 1) * promptText.length);
		var answerChars = Math.floor(clamp((local - 1.05) / 0.95, 0, 1) * answerText.length);

		var fs = clamp(w * 0.021, 11, 14.5);
		ctx.font = '500 ' + fs.toFixed(1) + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
		var lineX = px + 20;
		var lineY = py + 62;
		var maxW = pw - 40;

		/* prompt line (may wrap) */
		var promptShown = promptText.slice(0, promptChars);
		var pLines = wrapText(ctx, promptShown, maxW);
		ctx.fillStyle = rgba(amber, 0.95);
		for (var pl = 0; pl < pLines.length; pl++) {
			ctx.fillText(pLines[pl], lineX, lineY + pl * (fs * 1.55));
		}
		var afterPrompt = lineY + pLines.length * (fs * 1.55);

		/* answer text */
		var answerShown = answerText.slice(0, answerChars);
		var aLines = wrapText(ctx, answerShown, maxW);
		ctx.fillStyle = 'rgba(246,242,234,0.86)';
		for (var al = 0; al < aLines.length; al++) {
			ctx.fillText(aLines[al], lineX, afterPrompt + 10 + al * (fs * 1.55));
		}

		/* blinking cursor */
		var cursorOn = Math.floor(s * 2.2) % 2 === 0;
		if (cursorOn) {
			var cursorX, cursorY;
			if (promptChars < promptText.length) {
				var lastPromptLine = pLines[pLines.length - 1] || '';
				cursorX = lineX + ctx.measureText(lastPromptLine).width + 3;
				cursorY = lineY + (pLines.length - 1) * (fs * 1.55);
			} else {
				var lastAnsLine = aLines[aLines.length - 1] || '';
				cursorX = lineX + ctx.measureText(lastAnsLine).width + 3;
				cursorY = afterPrompt + 10 + Math.max(0, aLines.length - 1) * (fs * 1.55);
			}
			ctx.fillStyle = rgba(coral, 0.95);
			ctx.fillRect(cursorX, cursorY - fs * 0.82, fs * 0.55, fs * 1.02);
		}

		/* waveform along the bottom */
		var bars = Math.max(16, Math.floor(pw / 18));
		var barAreaX = px + 20;
		var barAreaW = pw - 40;
		var barW = barAreaW / bars;
		var baseY = py + ph - 20;
		for (var bI = 0; bI < bars; bI++) {
			var v = Math.abs(Math.sin(s * (1.6 + hover * 1.5) + bI * 0.55) * Math.cos(s * 0.7 + bI * 0.21));
			var bh = 4 + v * 22;
			var col = mixColor(coral, amber, bI / bars);
			ctx.fillStyle = rgba(col, 0.28 + v * 0.55);
			roundRect(ctx, barAreaX + bI * barW, baseY - bh, Math.max(2.5, barW - 4), bh, 2);
			ctx.fill();
		}
	}

	function wrapText(ctx, text, maxWidth) {
		if (!text) return [''];
		var words = text.split(' ');
		var lines = [];
		var current = '';
		for (var i = 0; i < words.length; i++) {
			var test = current ? current + ' ' + words[i] : words[i];
			if (ctx.measureText(test).width > maxWidth && current) {
				lines.push(current);
				current = words[i];
			} else {
				current = test;
			}
		}
		lines.push(current);
		return lines;
	}

	function sceneInfra(ctx, w, h, s, hover) {
		var lime = [163, 230, 53];
		var aqua = [52, 224, 196];
		var blue = [90, 167, 255];
		var violet = [139, 92, 246];

		ctx.clearRect(0, 0, w, h);

		/* dot matrix background */
		ctx.fillStyle = 'rgba(163,230,53,0.12)';
		for (var dy = 14; dy < h; dy += 22) {
			for (var dx = 14; dx < w; dx += 22) {
				ctx.fillRect(dx, dy, 1.2, 1.2);
			}
		}

		/* rack */
		var rw = Math.min(Math.max(112, w * 0.27), 176);
		var rh = h * 0.8;
		var rx = (w - rw) / 2;
		var ry = h * 0.1;
		ctx.fillStyle = 'rgba(8,11,16,0.7)';
		ctx.strokeStyle = rgba(lime, 0.3);
		ctx.lineWidth = 1.3;
		roundRect(ctx, rx, ry, rw, rh, 10);
		ctx.fill();
		ctx.stroke();

		/* inner rail lines */
		ctx.strokeStyle = 'rgba(255,255,255,0.09)';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(rx + 10, ry + 8); ctx.lineTo(rx + 10, ry + rh - 8);
		ctx.moveTo(rx + rw - 10, ry + 8); ctx.lineTo(rx + rw - 10, ry + rh - 8);
		ctx.stroke();

		var rows = 20;
		var padY = 10;
		var rowH = (rh - padY * 2) / rows;
		var unitX = rx + 15;
		var unitW = rw - 30;

		for (var row = 0; row < rows; row++) {
			var uy = ry + padY + row * rowH;
			var uh = rowH - 2.2;
			if (row < 3) {
				/* networking */
				var ng = ctx.createLinearGradient(unitX, uy, unitX + unitW, uy);
				ng.addColorStop(0, rgba(blue, 0.58));
				ng.addColorStop(1, rgba(aqua, 0.4));
				ctx.fillStyle = ng;
				roundRect(ctx, unitX, uy, unitW, uh, 2.5);
				ctx.fill();
				ctx.fillStyle = 'rgba(5,12,18,0.42)';
				for (var p = 0; p < 5; p++) ctx.fillRect(unitX + 8 + p * 5, uy + uh / 2 - 1, 2.6, Math.max(1.5, uh * 0.36));
				ledDot(ctx, unitX + unitW - 9, uy + uh / 2, s * 2.3 + row, aqua);
				ledDot(ctx, unitX + unitW - 17, uy + uh / 2, s * 1.7 + row + 1, amberColor());
			} else if (row < 8) {
				/* compute / storage / inference */
				var cg = ctx.createLinearGradient(unitX, uy, unitX + unitW, uy);
				cg.addColorStop(0, rgba(violet, 0.58));
				cg.addColorStop(1, rgba(blue, 0.35));
				ctx.fillStyle = cg;
				roundRect(ctx, unitX, uy, unitW, uh, 2.5);
				ctx.fill();
				ctx.strokeStyle = 'rgba(255,255,255,0.15)';
				ctx.lineWidth = 0.8;
				for (var v = 1; v < 6; v++) {
					var vx = unitX + v * (unitW / 6);
					ctx.beginPath(); ctx.moveTo(vx, uy + 3); ctx.lineTo(vx, uy + uh - 3); ctx.stroke();
				}
				ledDot(ctx, unitX + unitW - 9, uy + uh / 2, s * 2 + row * 0.7, aqua);
				ledDot(ctx, unitX + unitW - 17, uy + uh / 2, s * 1.5 + row, lime);
			} else if (row < 16) {
				/* empty rails */
				ctx.strokeStyle = 'rgba(255,255,255,0.08)';
				ctx.setLineDash([3, 4]);
				ctx.lineWidth = 1;
				roundRect(ctx, unitX, uy + 1, unitW, uh - 2, 2);
				ctx.stroke();
				ctx.setLineDash([]);
			} else {
				/* UPS */
				var ug = ctx.createLinearGradient(unitX, uy, unitX + unitW, uy);
				ug.addColorStop(0, rgba(lime, 0.5));
				ug.addColorStop(1, rgba(aqua, 0.32));
				ctx.fillStyle = ug;
				roundRect(ctx, unitX, uy, unitW, uh, 2.5);
				ctx.fill();
				for (var bat = 0; bat < 4; bat++) {
					ctx.fillStyle = 'rgba(5,15,10,0.45)';
					ctx.fillRect(unitX + 9 + bat * 11, uy + uh / 2 - 2.2, 7, Math.max(3, uh * 0.42));
				}
				ledDot(ctx, unitX + unitW - 9, uy + uh / 2, s * 1.2, aqua);
			}
		}

		/* scan line sweeping rack */
		var scanY = ry + ((s * 46) % rh);
		var sg = ctx.createLinearGradient(0, scanY - 18, 0, scanY + 4);
		sg.addColorStop(0, 'rgba(163,230,53,0)');
		sg.addColorStop(1, 'rgba(163,230,53,0.22)');
		ctx.fillStyle = sg;
		ctx.fillRect(rx + 3, scanY - 18, rw - 6, 22);
		ctx.fillStyle = rgba(lime, 0.55);
		ctx.fillRect(rx + 3, scanY + 3, rw - 6, 1.2);

		/* data rails beside the rack */
		var lanes = [
			{ x: rx - 16, color: aqua, off: 0.0 },
			{ x: rx + rw + 16, color: violet, off: 0.45 },
			{ x: rx + rw + 26, color: blue, off: 0.75 }
		];
		for (var l = 0; l < lanes.length; l++) {
			var lane = lanes[l];
			ctx.strokeStyle = rgba(lane.color, 0.16);
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(lane.x, ry + 12);
			ctx.lineTo(lane.x, ry + rh - 12);
			ctx.stroke();
			for (var pk = 0; pk < 3; pk++) {
				var frac = ((s * 0.2 * (1 + hover * 0.8) + lane.off + pk / 3) % 1 + 1) % 1;
				var py = ry + 12 + frac * (rh - 24);
				ctx.fillStyle = rgba(lane.color, 0.95);
				ctx.beginPath();
				ctx.arc(lane.x, py, 2.2, 0, TAU);
				ctx.fill();
				ctx.fillStyle = rgba(lane.color, 0.2);
				ctx.beginPath();
				ctx.arc(lane.x, py, 6, 0, TAU);
				ctx.fill();
			}
		}

		/* side labels (only when there is room) */
		if (w >= 430) {
			var labels = [
				{ text: '6 VLANs', side: 'left', y: ry + rh * 0.2, color: blue },
				{ text: 'IPS firewall', side: 'left', y: ry + rh * 0.5, color: aqua },
				{ text: '50 TB', side: 'right', y: ry + rh * 0.34, color: violet },
				{ text: 'Local LLM', side: 'right', y: ry + rh * 0.66, color: lime }
			];
			ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, monospace';
			for (var li = 0; li < labels.length; li++) {
				var lb = labels[li];
				var tw = ctx.measureText(lb.text).width;
				var pw = tw + 20;
				var lx = lb.side === 'left' ? rx - 64 - pw : rx + rw + 48;
				if (lx < 8) lx = 8;
				if (lx + pw > w - 8) lx = w - 8 - pw;
				var ly = lb.y - 12;
				ctx.fillStyle = 'rgba(9,12,18,0.7)';
				ctx.strokeStyle = rgba(lb.color, 0.38);
				ctx.lineWidth = 1;
				roundRect(ctx, lx, ly, pw, 24, 12);
				ctx.fill();
				ctx.stroke();
				ctx.fillStyle = rgba(lb.color, 0.95);
				ctx.fillText(lb.text, lx + 10, ly + 15.5);

				/* connector line + travelling dot */
				var fromX = lb.side === 'left' ? lx + pw : lx;
				var toX = lb.side === 'left' ? rx : rx + rw;
				ctx.strokeStyle = rgba(lb.color, 0.25);
				ctx.beginPath();
				ctx.moveTo(fromX, lb.y);
				ctx.lineTo(toX, lb.y);
				ctx.stroke();
				var flow = ((s * 0.35 + li * 0.25) % 1 + 1) % 1;
				var fx = lerp(fromX, toX, flow);
				ctx.fillStyle = rgba(lb.color, 0.95);
				ctx.beginPath();
				ctx.arc(fx, lb.y, 2, 0, TAU);
				ctx.fill();
			}
		}
	}

	function amberColor() { return [255, 200, 87]; }

	function ledDot(ctx, x, y, phase, color) {
		var pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(phase * 2.4));
		ctx.fillStyle = rgba(color, 0.25 + pulse * 0.65);
		ctx.beginPath();
		ctx.arc(x, y, 2, 0, TAU);
		ctx.fill();
		if (pulse > 0.72) {
			ctx.fillStyle = rgba(color, 0.16);
			ctx.beginPath();
			ctx.arc(x, y, 5.5, 0, TAU);
			ctx.fill();
		}
	}

	/* Blog preview art */
	function scenePostArduino(ctx, w, h, s) {
		ctx.clearRect(0, 0, w, h);
		var coral = [255, 122, 89];
		var violet = [139, 92, 246];
		var aqua = [52, 224, 196];

		/* glow */
		var g = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, w * 0.6);
		g.addColorStop(0, 'rgba(255,122,89,0.2)');
		g.addColorStop(1, 'rgba(255,122,89,0)');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);

		/* grid */
		ctx.strokeStyle = 'rgba(255,255,255,0.045)';
		ctx.lineWidth = 1;
		for (var x = 0; x <= w; x += 36) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
		for (var y = 0; y <= h; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

		var layers = [2, 5, 5];
		var positions = [];
		var left = w * 0.12, right = w * 0.88;
		for (var l = 0; l < layers.length; l++) {
			var lx = lerp(left, right, l / (layers.length - 1));
			var arr = [];
			for (var n = 0; n < layers[l]; n++) {
				var ly = layers[l] === 1 ? h / 2 : lerp(h * 0.2, h * 0.8, n / (layers[l] - 1));
				arr.push({ x: lx, y: ly });
			}
			positions.push(arr);
		}
		var cols = [aqua, violet, coral];
		for (var i = 0; i < layers.length - 1; i++) {
			for (var a = 0; a < positions[i].length; a++) {
				for (var b = 0; b < positions[i + 1].length; b++) {
					var pa = positions[i][a], pb = positions[i + 1][b];
					ctx.strokeStyle = 'rgba(255,255,255,0.08)';
					ctx.lineWidth = 1;
					ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
					var phase = ((s * 0.55 + i * 0.2 + a * 0.13 + b * 0.07) % 1 + 1) % 1;
					if (phase < 0.22) {
						var p = phase / 0.22;
						var px = lerp(pa.x, pb.x, p), py = lerp(pa.y, pb.y, p);
						ctx.fillStyle = rgba(coral, 0.9);
						ctx.beginPath(); ctx.arc(px, py, 2, 0, TAU); ctx.fill();
					}
				}
			}
		}
		for (var ll = 0; ll < positions.length; ll++) {
			for (var nn = 0; nn < positions[ll].length; nn++) {
				var np = positions[ll][nn];
				var act = 0.5 + 0.5 * Math.sin(s * 1.8 + ll + nn);
				ctx.fillStyle = rgba(cols[ll], 0.16 + act * 0.16);
				ctx.beginPath(); ctx.arc(np.x, np.y, 12, 0, TAU); ctx.fill();
				ctx.fillStyle = '#0b0814';
				ctx.strokeStyle = rgba(cols[ll], 0.65 + act * 0.35);
				ctx.lineWidth = 1.8;
				ctx.beginPath(); ctx.arc(np.x, np.y, 5.5, 0, TAU); ctx.fill(); ctx.stroke();
				ctx.fillStyle = rgba(cols[ll], 0.95);
				ctx.beginPath(); ctx.arc(np.x, np.y, 2, 0, TAU); ctx.fill();
			}
		}
	}

	function scenePostHomelab(ctx, w, h, s) {
		ctx.clearRect(0, 0, w, h);
		var aqua = [52, 224, 196];
		var blue = [90, 167, 255];
		var lime = [163, 230, 53];

		var g = ctx.createRadialGradient(w * 0.5, h * 0.55, 0, w * 0.5, h * 0.55, w * 0.65);
		g.addColorStop(0, 'rgba(52,224,196,0.17)');
		g.addColorStop(1, 'rgba(52,224,196,0)');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);

		/* perspective floor */
		ctx.strokeStyle = 'rgba(52,224,196,0.1)';
		ctx.lineWidth = 1;
		for (var i = -6; i <= 6; i++) {
			ctx.beginPath();
			ctx.moveTo(w * 0.5 + i * 20, h * 0.58);
			ctx.lineTo(w * 0.5 + i * 120, h * 1.1);
			ctx.stroke();
		}
		for (var j = 0; j < 5; j++) {
			var yy = h * 0.58 + Math.pow(j / 4, 1.5) * h * 0.45;
			ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(w, yy); ctx.stroke();
		}

		/* stacked servers */
		var cx = w * 0.5;
		var bw = Math.min(w * 0.36, 180);
		var bh = 15;
		var bx = cx - bw / 2;
		var baseY = h * 0.66;
		for (var row = 0; row < 5; row++) {
			var y = baseY - row * (bh + 5) - bh;
			var shrink = 1 - row * 0.03;
			var rw = bw * shrink;
			var rx = cx - rw / 2;
			var grad = ctx.createLinearGradient(rx, y, rx + rw, y);
			grad.addColorStop(0, rgba(row % 2 ? blue : aqua, 0.46));
			grad.addColorStop(1, rgba(row % 2 ? aqua : blue, 0.24));
			ctx.fillStyle = grad;
			roundRect(ctx, rx, y, rw, bh, 4);
			ctx.fill();
			ctx.strokeStyle = 'rgba(255,255,255,0.15)';
			ctx.lineWidth = 0.8;
			ctx.stroke();
			for (var v = 0; v < 5; v++) {
				ctx.fillStyle = 'rgba(5,12,18,0.4)';
				ctx.fillRect(rx + 10 + v * (rw - 46) / 5, y + bh / 2 - 2, 8, 4);
			}
			ledDot(ctx, rx + rw - 11, y + bh / 2, s * 2 + row, row < 2 ? lime : aqua);
		}

		/* rising data streams */
		for (var k = 0; k < 7; k++) {
			var x = cx - bw * 0.5 + k * (bw / 6);
			for (var p = 0; p < 3; p++) {
				var frac = ((s * 0.35 + k * 0.17 + p / 3) % 1 + 1) % 1;
				var py = baseY - 90 - frac * h * 0.55;
				ctx.fillStyle = rgba(k % 2 ? lime : aqua, 0.5 * (1 - frac));
				ctx.beginPath();
				ctx.arc(x, py, 1.8, 0, TAU);
				ctx.fill();
			}
		}
	}

	var scenes = [];
	var sceneFns = {
		agv: sceneAgv,
		ai: sceneAi,
		infra: sceneInfra,
		'post-arduino': scenePostArduino,
		'post-homelab': scenePostHomelab
	};

	Array.prototype.forEach.call(document.querySelectorAll('canvas[data-scene]'), function (canvas) {
		var type = canvas.getAttribute('data-scene');
		var fn = sceneFns[type];
		if (!fn) return;
		var ctx = canvas.getContext('2d');
		var entry = {
			canvas: canvas, ctx: ctx, type: type, drawFn: fn,
			w: 0, h: 0, visible: true, hover: 0, hoverTarget: 0,
			pointerX: 0, pointerY: 0, pointerTX: 0, pointerTY: 0,
			offset: scenes.length * 1.7
		};
		var card = canvas.closest('.exhibit-card, .post-card, .post-visual');
		if (card) {
			card.addEventListener('pointerenter', function () { entry.hoverTarget = 1; });
			card.addEventListener('pointerleave', function () { entry.hoverTarget = 0; });
			if (finePointer && type !== 'post-arduino' && type !== 'post-homelab') {
				card.addEventListener('pointermove', function (e) {
					var r = card.getBoundingClientRect();
					entry.pointerTX = ((e.clientX - r.left) / r.width - 0.5) * 2;
					entry.pointerTY = ((e.clientY - r.top) / r.height - 0.5) * 2;
				});
			}
		}
		if ('IntersectionObserver' in window) {
			new IntersectionObserver(function (entries) {
				entry.visible = entries[0].isIntersecting;
			}, { rootMargin: '80px 0px', threshold: 0 }).observe(canvas);
		}
		scenes.push(entry);
	});

	function resizeScenes() {
		for (var i = 0; i < scenes.length; i++) {
			var sc = scenes[i];
			var sz = sizeCanvas(sc.canvas, sc.ctx);
			sc.w = sz.w;
			sc.h = sz.h;
			sc.ctx.setTransform(sz.dpr, 0, 0, sz.dpr, 0, 0);
		}
	}

	window.addEventListener('resize', resizeScenes);
	resizeScenes();
	if (document.fonts && document.fonts.ready) {
		document.fonts.ready.then(function () {
			if (reduceMotion || !motionRunning()) {
				drawStaticScenes();
			}
		});
	}

	function drawStaticScenes() {
		resizeScenes();
		for (var i = 0; i < scenes.length; i++) {
			var sc = scenes[i];
			if (sc.w && sc.h) sc.drawFn(sc.ctx, sc.w, sc.h, 1.4 + sc.offset, 0);
		}
	}

	var motionRunning = function () { return !reduceMotion; };

	if (reduceMotion) {
		drawStaticScenes();
	}

	var lastTime = 0;
	var started = 0;

	function frame(ms) {
		if (!lastTime) lastTime = ms;
		var dt = Math.min(50, ms - lastTime);
		lastTime = ms;
		if (!started) started = ms;
		var s = (ms - started) / 1000;

		if (heroScene && heroScene.visible) {
			heroScene.draw(ms);
		}

		if (!document.hidden) {
			for (var i = 0; i < scenes.length; i++) {
				var sc = scenes[i];
				if (!sc.visible || !sc.w || !sc.h) continue;
				sc.hover = lerp(sc.hover, sc.hoverTarget, dt / 160);
				sc.pointerX = lerp(sc.pointerX, sc.pointerTX, dt / 220);
				sc.pointerY = lerp(sc.pointerY, sc.pointerTY, dt / 220);
				sc.ctx.save();
				sc.drawFn(sc.ctx, sc.w, sc.h, s + sc.offset, sc.hover);
				sc.ctx.restore();
			}
		}

		window.requestAnimationFrame(frame);
	}

	if (!reduceMotion) {
		window.requestAnimationFrame(frame);
	}
})();

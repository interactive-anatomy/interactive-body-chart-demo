/*!
 * Interactive Body Chart - viewer v3.3.7
 * Pure Vanilla JS, no dependencies. License: GPLv2 or later.
 * Every chart is an isolated instance with its own tooltip and state, so any number of charts can live on one page.
 */
(function (window, document) {
	'use strict';

	var SVGNS = 'http://www.w3.org/2000/svg';
	var uidCounter = 0;
	var instances = [];
	var VERSION = '3.3.7';
	// Credit link under the chart: 'fixed' (always shown) or 'optin' (shown when the chart config asks for it).
	var CREDIT = 'optin';
	var CREDIT_URL = 'https://www.humananatomyillustrations.com/?utm_source=wp-plugin&utm_medium=credit-link&utm_campaign=free-plugin';
	// Layer images the browser already has (loaded or preloaded), by URL, and preloads still in flight.
	// Only the layers a chart shows (its active layers) are ever requested.
	var imgReady = {};
	var imgPending = {};
	function preloadImage(url) {
		if (!url || imgReady[url] || imgPending[url]) { return; }
		var im = new window.Image();
		imgPending[url] = im;
		im.decoding = 'async';
		im.onload = function () { imgReady[url] = im; delete imgPending[url]; };
		im.onerror = function () { delete imgPending[url]; };
		im.src = url;
	}
	var scriptBase = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^\/?#]*([?#].*)?$/, '') : '';

	var DEFAULT_THEME = {
		fill: '#e53935',
		fillOpacity: 0,
		hover: '#e53935',
		hoverOpacity: 0.45,
		active: '#b71c1c',
		activeOpacity: 0.7,
		stroke: '#e53935',
		strokeWidth: 1.5,
		outlines: false,
		tooltipBg: '#ffffff',
		tooltipText: '#1f2933',
		background: '',
		accent: '#1e6fd9',
		accentText: '#ffffff',
		font: ''
	};

	var I18N = {
		views: 'Chart views',
		credit: 'Body chart by Human Anatomy Illustrations'
	};

	/* ------------------------------------------------------------ helpers */

	// view.parts is in list (display) order. view.paint (when present) is the drawing order: later paths sit on top,
	// so small parts (eyes on the head, breasts on the chest) stay visible and clickable. Parts not named in it go last.
	function paintParts(view) {
		if (!Array.isArray(view.paint)) { return view.parts; }
		var byId = {}, out = [];
		view.parts.forEach(function (p) { byId[p.id] = p; });
		view.paint.forEach(function (id) { if (byId[id]) { out.push(byId[id]); delete byId[id]; } });
		view.parts.forEach(function (p) { if (byId[p.id]) { out.push(p); } });
		return out;
	}

	function h(tag, attrs, children) {
		var node = document.createElement(tag);
		setAttrs(node, attrs);
		(children || []).forEach(function (c) {
			if (c === null || c === undefined) { return; }
			node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
		});
		return node;
	}

	function s(tag, attrs) {
		var node = document.createElementNS(SVGNS, tag);
		setAttrs(node, attrs);
		return node;
	}

	function setAttrs(node, attrs) {
		Object.keys(attrs || {}).forEach(function (k) {
			var v = attrs[k];
			if (v === null || v === undefined || v === false) { return; }
			if (k === 'text') { node.textContent = v; } else if (k === 'class') { node.setAttribute('class', v); } else { node.setAttribute(k, v === true ? '' : v); }
		});
	}

	function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

	function num(v, d) { v = parseFloat(v); return isNaN(v) ? d : v; }

	function safeUrl(u) {
		u = String(u || '').trim();
		if (!u) { return ''; }
		// Browsers ignore tabs, line breaks and other control characters inside a URL scheme ("java\tscript:"), so
		// test the scheme without them, and allow only web, mail and phone links (plus inline images).
		var t = u.replace(/[\u0000-\u0020\u007f]+/g, '');
		if (/^[a-z][a-z0-9+.-]*:/i.test(t) && !/^(https?|mailto|tel|sms):/i.test(t) && !/^data:image\/(png|jpe?g|gif|webp);/i.test(t)) { return ''; }
		return u;
	}

	function isColor(c) { return typeof c === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c); }

	function isTouch(type) { return type === 'touch' || type === 'pen'; }

	function assign(target) {
		for (var i = 1; i < arguments.length; i++) {
			var src = arguments[i] || {};
			for (var k in src) { if (Object.prototype.hasOwnProperty.call(src, k) && src[k] !== undefined) { target[k] = src[k]; } }
		}
		return target;
	}

	function escHtml(t) {
		return String(t === null || t === undefined ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
	}

	function settings() { return window.IBCA_SETTINGS || {}; }

	/* ------------------------------------------------------------ config */

	function normalize(cfg, art) {
		cfg = assign({}, cfg || {});
		var ids = Object.keys(art);
		var views = (Array.isArray(cfg.views) ? cfg.views : []).filter(function (v) { return art[v]; });
		if (!views.length) { views = ids.slice(0, 1); }
		cfg.views = views;
		if (views.indexOf(cfg.defaultView) < 0) { cfg.defaultView = views[0]; }
		cfg.theme = assign({}, DEFAULT_THEME, cfg.theme || {});
		cfg.parts = cfg.parts && typeof cfg.parts === 'object' && !Array.isArray(cfg.parts) ? cfg.parts : {};
		cfg.showSwitcher = cfg.showSwitcher !== false;
		cfg.tooltips = cfg.tooltips !== false;
		cfg.mobileTap = cfg.mobileTap === 'action-first' ? 'action-first' : 'tooltip-first';
		cfg.maxWidth = num(cfg.maxWidth, 560);
		cfg.maxHeight = num(cfg.maxHeight, 0);
		cfg.align = cfg.align || 'center';
		cfg.switcherStyle = cfg.switcherStyle === 'text' ? 'text' : 'icons';
		cfg.lightImages = cfg.lightImages === true; // compressed artwork set (assets/artwork/light/), off = lossless
		cfg.switcherPosition = cfg.switcherPosition === 'bottom' ? 'bottom' : 'top';
		cfg.credit = CREDIT === 'fixed' ? true : cfg.credit === true;
		return cfg;
	}

	/**
	 * Tooltip text for an item: one line of plain text (shown with textContent, never as HTML).
	 * - tooltip === ''      -> no tooltip
	 * - tooltip is a string -> that text
	 * - otherwise           -> the name in capitals
	 */
	function tooltipText(d) {
		if (d.tooltip === '' || d.tooltip === false) { return ''; }
		if (typeof d.tooltip === 'string') { return d.tooltip.replace(/\s+/g, ' ').trim(); }
		var name = d.label || d.name || '';
		return name ? String(name).toUpperCase() : '';
	}

	/* ------------------------------------------------------------ chart */

	function Chart(container, config, options) {
		if (typeof container === 'string') { container = document.querySelector(container); }
		if (!container) { throw new Error('IBCA: container not found'); }
		if (container.__ibca) { container.__ibca.destroy(); }
		this.el = container;
		this.opts = options || {};
		this.art = this.opts.artwork || window.IBCA_ARTWORK || {};
		this.assetsUrl = this.opts.assetsUrl !== undefined ? this.opts.assetsUrl : (settings().assetsUrl || window.IBCA_ASSETS_URL || scriptBase + '../artwork/');
		// "preview" (alias "edit"): behaves like the site, but links never navigate.
		this.mode = (this.opts.mode === 'edit' || this.opts.mode === 'preview') ? 'preview' : 'view';
		this.i18n = assign({}, I18N, settings().i18n, this.opts.i18n);
		this.uid = (container.id ? container.id : 'ibca-' + (++uidCounter)) + '-c';
		this.current = null;
		this.activeKey = null;
		this.armed = null;
		this.tipByTouch = false;
		this.cfg = normalize(config, this.art);
		this._build();
		this.setView(this.cfg.defaultView, true);
		container.__ibca = this;
		instances.push(this);
	}

	var P = Chart.prototype;

	P._build = function () {
		var self = this;
		var root = this.el;
		root.innerHTML = '';
		root.classList.add('ibca');
		root.classList.toggle('ibca--preview', this.mode === 'preview');
		root.classList.toggle('ibca--edit', this.mode === 'preview');
		this.switcher = h('div', { class: 'ibca__switcher', role: 'group', 'aria-label': this.i18n.views });
		this.stage = h('div', { class: 'ibca__stage' });
		this.viewport = h('div', { class: 'ibca__viewport' }, [this.stage]);
		// The tooltip lives in the box, positioned absolutely over the chart.
		this.tip = h('div', { class: 'ibca__tooltip', role: 'tooltip', id: this.uid + '-tip', hidden: true });
		this.box = h('div', { class: 'ibca__box' }, [this.viewport, this.tip]);
		this.swTip = h('div', { class: 'ibca__tooltip ibca__tooltip--switcher', role: 'presentation', hidden: true });
		this.frame = h('div', { class: 'ibca__frame' }, [this.switcher, this.box, this.swTip]);
		this.credit = h('p', { class: 'ibca__credit' }, [h('a', { href: CREDIT_URL, rel: 'noopener', text: this.i18n.credit })]);
		this.frame.appendChild(this.credit);
		root.appendChild(this.frame);

		var vp = this.viewport;
		vp.addEventListener('pointerdown', function (e) {
			self.pointer = e.pointerType;
			// A mouse press focuses the part it lands on; remember it so focusin keeps the hover placement.
			self.pressEvent = e.pointerType === 'mouse' ? e : null;
		}, true);
		vp.addEventListener('pointerover', function (e) {
			if (isTouch(e.pointerType)) { return; }
			var t = self._itemFrom(e.target);
			if (t) { self._enter(t, e); }
		});
		vp.addEventListener('pointerout', function (e) {
			if (isTouch(e.pointerType)) { return; }
			var t = self._itemFrom(e.target), to = self._itemFrom(e.relatedTarget);
			if (t && (!to || to !== t)) { self._leave(); }
		});
		vp.addEventListener('pointermove', function (e) {
			if (!isTouch(e.pointerType) && self.current && !self.tip.hidden) { self._placeAtPointer(e); }
		});
		vp.addEventListener('click', function (e) { self._onClick(e); });
		vp.addEventListener('keydown', function (e) { self._onKey(e); });
		vp.addEventListener('focusin', function (e) {
			var t = self._itemFrom(e.target);
			if (!t) { return; }
			// Focus from a mouse press: the tooltip stays at the pointer, where hover put it (not above the part).
			// Keyboard focus places it beside the part.
			self._enter(t, self.pressEvent || null);
		});
		vp.addEventListener('focusout', function (e) {
			if (!self._itemFrom(e.relatedTarget)) { self._leave(); }
		});
		this._onResize = function () { self._fit(); };
		window.addEventListener('resize', this._onResize);
	};

	P._applyTheme = function () {
		var t = this.cfg.theme, st = this.el.style;
		var map = {
			fill: t.fill, 'fill-o': num(t.fillOpacity, 0), hover: t.hover, 'hover-o': num(t.hoverOpacity, 0.45),
			active: t.active, 'active-o': num(t.activeOpacity, 0.7), stroke: t.stroke, 'stroke-w': num(t.strokeWidth, 1.5),
			'stroke-o': t.outlines ? 1 : 0, 'tip-bg': t.tooltipBg, 'tip-text': t.tooltipText, bg: t.background || 'transparent',
			accent: t.accent, 'accent-text': t.accentText,
			font: t.font || 'inherit'
		};
		Object.keys(map).forEach(function (k) { if (map[k] !== '' && map[k] !== undefined) { st.setProperty('--ibca-' + k, map[k]); } });
		this.el.setAttribute('data-align', this.cfg.align);
		this.el.setAttribute('data-switcher', this.cfg.switcherPosition);
	};

	/* ---------------------------------------------------------- views */

	/**
	 * Switch layer. Always a fresh view: no selected/active part, no tooltip.
	 */
	P.setView = function (id, silent) {
		if (this.cfg.views.indexOf(id) < 0) { id = this.cfg.views[0]; }
		var changed = id !== this.view;
		this.view = id;
		this._leave();
		this.activeKey = null;
		this.armed = null;
		this.render();
		if (!silent) { this._emit('viewchange', { view: id }); }
	};

	P.getView = function () { return this.view; };

	P.update = function (config) {
		this.cfg = normalize(config, this.art);
		if (this.cfg.views.indexOf(this.view) < 0) { this.view = this.cfg.defaultView; this.activeKey = null; }
		this._leave();
		this.render();
	};

	P.partData = function (viewId, part) {
		var o = this.cfg.parts[viewId + '/' + part.id] || {};
		return assign({ enabled: true, action: 'none', url: '', newTab: false }, o, { label: part.label });
	};

	/** URL of a layer's image (the lossless set, or the "Lighter images" set). */
	P._imageUrl = function (viewId) {
		var v = this.art[viewId];
		return v && v.image ? this.assetsUrl + (this.cfg.lightImages ? 'light/' : '') + v.image.src + '?v=' + VERSION : '';
	};

	/**
	 * Once the first layer has loaded, fetch the chart's other ACTIVE layers in the background,
	 * so switching layers is instant. Layers the chart does not show are never requested.
	 */
	P._preloadLayers = function () {
		var self = this;
		var key = (this.cfg.lightImages ? 'light|' : '|') + this.cfg.views.join(',');
		if (this._preloadKey === key) { return; }
		this._preloadKey = key;
		var run = function () {
			if (self._preloadKey !== key) { return; }
			self.cfg.views.forEach(function (id) { if (id !== self.view) { preloadImage(self._imageUrl(id)); } });
		};
		if (window.requestIdleCallback) { window.requestIdleCallback(run, { timeout: 1500 }); } else { window.setTimeout(run, 200); }
	};

	P.render = function () {
		var self = this, cfg = this.cfg, view = this.art[this.view];
		this._applyTheme();
		this._renderSwitcher();
		this.stage.innerHTML = '';
		this.items = {};
		if (!view) { return; }
		var vb = view.viewBox;
		this.stage.style.aspectRatio = vb[2] + ' / ' + vb[3];
		this.ratio = vb[2] / vb[3];

		var svg = s('svg', { class: 'ibca__svg', viewBox: vb.join(' '), xmlns: SVGNS, focusable: 'false', 'aria-label': view.label, role: 'group' });
		if (view.image) {
			var url = this._imageUrl(this.view);
			var box = { x: view.image.x, y: view.image.y, width: view.image.w, height: view.image.h, preserveAspectRatio: 'none' };
			var ready = !!imgReady[url];
			var ph = null;
			if (!ready && view.image.lqip && /^data:image\/(webp|png|jpeg);base64,/.test(view.image.lqip)) {
				// Instant placeholder: a tiny, blurred copy of the layer (inlined, no request) until the full image is ready.
				var fid = this.uid + '-lqip';
				var fdefs = s('defs');
				var flt = s('filter', { id: fid, x: '-5%', y: '-5%', width: '110%', height: '110%', 'color-interpolation-filters': 'sRGB' });
				flt.appendChild(s('feGaussianBlur', { stdDeviation: String(Math.max(4, Math.round(view.image.w / 120))) }));
				fdefs.appendChild(flt);
				svg.appendChild(fdefs);
				ph = s('image', assign({ href: view.image.lqip, class: 'ibca__lqip', filter: 'url(#' + fid + ')', 'aria-hidden': 'true' }, box));
				svg.appendChild(ph);
			}
			var img = s('image', assign({ href: url, class: ready ? 'ibca__img' : 'ibca__img is-loading' }, box));
			if (!ready) {
				var done = function () {
					img.removeEventListener('load', done);
					img.removeEventListener('error', done);
					if (!imgReady[url]) { imgReady[url] = true; }
					img.classList.remove('is-loading');
					// The full image fades in over the placeholder, then the placeholder goes.
					if (ph) { window.setTimeout(function () { if (ph.parentNode) { ph.parentNode.removeChild(ph); } }, 400); }
					self._preloadLayers();
				};
				img.addEventListener('load', done);
				img.addEventListener('error', done);
			}
			svg.appendChild(img);
			if (ready) { this._preloadLayers(); }
		}
		if (view.placeholder) {
			var gid = this.uid + '-grad';
			var defs = s('defs');
			var lg = s('linearGradient', { id: gid, x1: '0', y1: '0', x2: '1', y2: '0' });
			lg.appendChild(s('stop', { offset: '0', 'stop-color': '#d9dde2' }));
			lg.appendChild(s('stop', { offset: '0.5', 'stop-color': '#f1f3f5' }));
			lg.appendChild(s('stop', { offset: '1', 'stop-color': '#d3d8de' }));
			defs.appendChild(lg);
			svg.appendChild(defs);
			var art = s('g', { class: 'ibca__art', 'aria-hidden': 'true' });
			paintParts(view).forEach(function (p) { art.appendChild(s('path', { d: p.d, fill: 'url(#' + gid + ')', stroke: '#aab2bc', 'stroke-width': '1.2', 'vector-effect': 'non-scaling-stroke' })); });
			svg.appendChild(art);
		}

		var g = s('g', { class: 'ibca__parts' });
		paintParts(view).forEach(function (p) {
			var d = self.partData(self.view, p);
			if (d.enabled === false) { return; }
			var path = s('path', { d: p.d, class: 'ibca__part', 'data-part': p.id, 'vector-effect': 'non-scaling-stroke' });
			var item;
			item = { type: 'part', key: p.id, data: d, els: [] };
			self.items['part:' + p.id] = item;
			self._colorVars(path, d);
			path.setAttribute('data-item', item.type + ':' + item.key);
			if (!item.els.length) {
				path.setAttribute('tabindex', '0');
				path.setAttribute('role', 'button');
				path.setAttribute('aria-label', item.data.label);
			} else {
				path.setAttribute('aria-hidden', 'true');
			}
			item.els.push(path);
			g.appendChild(path);
		});
		svg.appendChild(g);
		this.stage.appendChild(svg);
		this.svg = svg;

		this.credit.hidden = !cfg.credit;

		if (this.activeKey && this.items[this.activeKey]) { this._setClass(this.items[this.activeKey], 'is-active', true); }
		this._fit();
	};

	P._colorVars = function (el, d) {
		var st = el.style;
		if (isColor(d.fill)) { st.setProperty('--p-fill', d.fill); }
		if (d.fillOpacity !== undefined && d.fillOpacity !== '' && d.fillOpacity !== null) { st.setProperty('--p-fill-o', num(d.fillOpacity, 0)); }
		if (isColor(d.hover)) { st.setProperty('--p-hover', d.hover); }
		if (isColor(d.active)) { st.setProperty('--p-active', d.active); }
	};

	/**
	 * The switcher is built once for a given configuration and then only updated: a view change moves
	 * aria-pressed from one button to another. The buttons are never rebuilt on click, so the hover and
	 * pressed transitions keep running smoothly (no flicker, no restart, no lost focus).
	 */
	P._renderSwitcher = function () {
		var self = this, views = this.cfg.views;
		var icons = this.cfg.switcherStyle !== 'text';
		var show = this.cfg.showSwitcher && views.length > 1;
		var sig = JSON.stringify([views, this.cfg.viewLabels || {}, icons, show, this.assetsUrl]);
		if (sig === this._swSig) {
			Array.prototype.forEach.call(this.switcher.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-view') === self.view ? 'true' : 'false'); });
			return;
		}
		this._swSig = sig;
		this._hideSwTip();
		this.switcher.innerHTML = '';
		this.switcher.className = 'ibca__switcher' + (icons ? ' ibca__switcher--icons' : '');
		this.switcher.hidden = !show;
		if (!show) { return; }
		views.forEach(function (id) {
			var v = self.art[id];
			var label = (self.cfg.viewLabels && self.cfg.viewLabels[id]) || v.label;
			var b = h('button', { type: 'button', class: 'ibca__tab' + (icons ? ' ibca__tab--icon' : ''), 'aria-pressed': id === self.view ? 'true' : 'false', 'aria-label': label, 'data-view': id, text: icons ? '' : label });
			if (icons) {
				var ic = self.assetsUrl + 'icons/' + id, iv = '.webp?v=' + VERSION;
				// Several widths (lossless, from the 256 px originals): the browser picks the one that matches the screen density, so the picture is never blurred by scaling.
				var img = h('img', { class: 'ibca__tab-img', sizes: '44px', srcset: [44, 55, 66, 88, 132, 176].map(function (w) { return ic + '-' + w + iv + ' ' + w + 'w'; }).join(', '), src: ic + '-88' + iv, alt: '', width: '44', height: '44', draggable: 'false', decoding: 'async' });
				// A missing icon never breaks the switcher: that button falls back to its text label.
				img.addEventListener('error', function () { b.classList.remove('ibca__tab--icon'); b.textContent = label; });
				b.appendChild(img);
				b.addEventListener('pointerenter', function (e) { if (!isTouch(e.pointerType)) { self._showSwTip(b, label); } });
				b.addEventListener('pointerleave', function () { self._hideSwTip(); });
				b.addEventListener('focus', function () { if (b.matches && b.matches(':focus-visible')) { self._showSwTip(b, label); } });
				b.addEventListener('blur', function () { self._hideSwTip(); });
				b.addEventListener('keydown', function (e) { if (e.key === 'Escape') { self._hideSwTip(); } });
			}
			b.addEventListener('click', function () { self._hideSwTip(); if (id !== self.view) { self.setView(id); } });
			self.switcher.appendChild(b);
		});
	};

	/** The layer name for an icon button: same tooltip look as a body part, centered under the icon. */
	P._showSwTip = function (btn, label) {
		var tip = this.swTip;
		if (!tip || !label) { return; }
		tip.textContent = label;
		tip.hidden = false;
		var fr = this.frame.getBoundingClientRect(), br = btn.getBoundingClientRect();
		var w = tip.offsetWidth, left = br.left - fr.left + br.width / 2 - w / 2;
		left = Math.max(0, Math.min(left, fr.width - w));
		tip.style.left = Math.round(left) + 'px';
		tip.style.top = Math.round(this.cfg.switcherPosition === 'bottom' ? br.top - fr.top - tip.offsetHeight - 8 : br.bottom - fr.top + 8) + 'px';
	};

	P._hideSwTip = function () { if (this.swTip) { this.swTip.hidden = true; } };

	/**
	 * Width and height limits apply to the whole chart, layer switcher included:
	 * the width limits the whole wrapper (the switcher wraps inside it); the height
	 * limits switcher + artwork together, so the artwork gets what is left.
	 */
	P._fit = function () {
		var mh = this.cfg.maxHeight, mw = this.cfg.maxWidth;
		this.frame.style.maxWidth = mw > 0 ? mw + 'px' : '';
		this.box.style.maxWidth = '';
		if (mh > 0 && this.ratio) {
			var sh = this.switcher.hidden ? 0 : this.switcher.offsetHeight + 12;
			sh += this.credit.hidden ? 0 : this.credit.offsetHeight + 8;
			this.box.style.maxWidth = Math.round(Math.max(120, mh - sh) * this.ratio) + 'px';
		}
	};

	/* ------------------------------------------------------- interaction */

	P._itemFrom = function (target) {
		var n = target && target.closest ? target.closest('[data-item]') : null;
		if (!n || !this.stage.contains(n)) { return null; }
		return this.items[n.getAttribute('data-item')] || null;
	};

	P._setClass = function (item, cls, on) { item.els.forEach(function (e) { e.classList.toggle(cls, on); }); };

	P._highlight = function (item) {
		Array.prototype.forEach.call(this.stage.querySelectorAll('.is-hover'), function (n) { n.classList.remove('is-hover'); });
		if (item) { this._setClass(item, 'is-hover', true); }
	};

	P._enter = function (item, e) {
		var changed = this.current !== item;
		this.current = item;
		this._highlight(item);
		if (this._showTip(item)) {
			this.tipByTouch = false;
			if (e) { this._placeAtPointer(e); } else { this._placeNear(item); }
		}
		if (changed) { this._emit('hover', { type: item.type, key: item.key, data: item.data }); }
	};

	P._leave = function () {
		this.current = null;
		this.armed = null;
		if (this.stage) { this._highlight(null); }
		this._hideTip();
	};

	P._hasTip = function (item) { return this.cfg.tooltips && !!tooltipText(item.data); };

	P._showTip = function (item) {
		var tip = this.tip;
		var text = this.cfg.tooltips ? tooltipText(item.data) : '';
		if (!text) { this._hideTip(); return false; }
		if (tip.textContent !== text) { tip.textContent = text; }
		tip.hidden = false;
		return true;
	};

	P._hideTip = function () {
		if (this.tip) { this.tip.hidden = true; }
		this.tipByTouch = false;
	};

	P._placeAtPointer = function (e) {
		var r = this.box.getBoundingClientRect();
		this._place(e.clientX - r.left, e.clientY - r.top, 22);
	};

	/** Below and to the right of the pointer; left of it near the right edge; above it only near the window bottom. */
	P._place = function (x, y, gap) {
		var tip = this.tip;
		tip.style.left = '0px';
		var tipW = tip.offsetWidth, tipH = tip.offsetHeight;
		var br = this.box.getBoundingClientRect();
		var limit = (window.innerHeight || document.documentElement.clientHeight) - 4;
		var right = Math.min(this.box.clientWidth, (window.innerWidth || document.documentElement.clientWidth) - 4 - br.left);
		var left = x + 12;
		if (left + tipW > right && x - 8 - tipW >= 0) { left = x - 8 - tipW; }
		var top = y + gap;
		if (br.top + top + tipH > limit && y - tipH - 10 >= 0) { top = y - tipH - 10; }
		this._setTipPos(left, top);
	};

	/** Beside the item (keyboard focus, touch), not under the finger: centered above, or below if no room. */
	P._placeNear = function (item) {
		var el = item.els[0];
		if (!el) { return; }
		var r = this.box.getBoundingClientRect(), b = el.getBoundingClientRect();
		if (item.els.length > 1) {
			var l = Infinity, t = Infinity, rr = -Infinity, bb = -Infinity;
			item.els.forEach(function (n) { var q = n.getBoundingClientRect(); l = Math.min(l, q.left); t = Math.min(t, q.top); rr = Math.max(rr, q.right); bb = Math.max(bb, q.bottom); });
			b = { left: l, top: t, width: rr - l, bottom: bb };
		}
		this.tip.style.left = '0px';
		var tipH = this.tip.offsetHeight, tipW = this.tip.offsetWidth;
		var x = b.left + b.width / 2 - r.left;
		var y = b.top - r.top - tipH - 10;
		if (y < 0) { y = b.bottom - r.top + 10; }
		this._setTipPos(x - tipW / 2, y);
	};

	P._setTipPos = function (left, top) {
		var w = this.box.clientWidth, tipW = this.tip.offsetWidth;
		left = Math.max(0, Math.min(left, w - tipW));
		this.tip.style.left = Math.round(left) + 'px';
		this.tip.style.top = Math.round(top) + 'px';
	};

	P._onKey = function (e) {
		if (e.key === 'Escape') { this.clearActive(); return; }
		var item = this._itemFrom(e.target);
		if (item && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this._activate(item, e, 'key'); }
	};

	P._onClick = function (e) {
		var item = this._itemFrom(e.target);
		if (!item) { if (isTouch(this.pointer)) { this._leave(); } return; }
		this._activate(item, e, this.pointer);
	};

	/**
	 * Desktop: hover shows the tooltip, click acts. Touch: "tooltip-first" shows
	 * the tooltip on the first tap and acts on the second; "action-first" acts at
	 * once. Items without a tooltip act on the first tap. On a desktop click the
	 * tooltip stays where it is unless the click runs a link or popup (modal window).
	 * A click anywhere outside the selected item, or Escape, deselects it.
	 */
	P._activate = function (item, e, type) {
		var key = item.type + ':' + item.key;
		var d = item.data, action = d.action && d.action !== 'none' ? d.action : 'none';
		if (isTouch(type)) {
			var tipFirst = this.cfg.mobileTap !== 'action-first' && this._hasTip(item);
			if ((action === 'none' || tipFirst) && this.armed !== key) {
				if (e.preventDefault) { e.preventDefault(); }
				this.current = item;
				this.armed = key;
				this._highlight(item);
				if (this._showTip(item)) { this.tipByTouch = true; this._placeNear(item); }
				this._markActive(item, key);
				this._emit('hover', { type: item.type, key: item.key, data: d });
				return;
			}
			if (action === 'none') { this._leave(); return; }
		}
		this.armed = null;
		if (isTouch(type)) { this._hideTip(); this._highlight(null); this.current = null; }
		this._markActive(item, key);
		var ok = this._emit('click', { type: item.type, key: item.key, data: d, view: this.view }, true);
		if (!ok || action === 'none') { return; } // nothing to open: the tooltip keeps its place
		this._hideTip();
		this.runAction(d, item.els[0]);
	};

	P._markActive = function (item, key) {
		if (this.activeKey && this.items[this.activeKey]) { this._setClass(this.items[this.activeKey], 'is-active', false); }
		this.activeKey = key;
		this._setClass(item, 'is-active', true);
	};

	/** Clear the selected/active part (also done on every layer switch). */
	P.clearActive = function () {
		if (this.activeKey && this.items[this.activeKey]) { this._setClass(this.items[this.activeKey], 'is-active', false); }
		this.activeKey = null;
		this._leave();
	};

	P.runAction = function (d, opener) {
		if (d.action === 'link') {
			var url = safeUrl(d.url);
			if (!url) { return; }
			if (this.mode === 'preview') { if (this.opts.onLinkBlocked) { this.opts.onLinkBlocked(url); } return; } // never navigate in the editor preview
			if (d.newTab) { window.open(url, '_blank', 'noopener'); } else { window.location.href = url; }
		}
	};

	P._emit = function (name, detail, cancelable) {
		var ev;
		try { ev = new CustomEvent('ibca:' + name, { detail: assign({ chart: this }, detail), bubbles: true, cancelable: !!cancelable }); } catch (err) { return true; }
		return this.el.dispatchEvent(ev);
	};

	P.destroy = function () {
		window.removeEventListener('resize', this._onResize);
		this.el.innerHTML = '';
		this.el.classList.remove('ibca', 'ibca--edit', 'ibca--preview');
		delete this.el.__ibca;
		var i = instances.indexOf(this);
		if (i >= 0) { instances.splice(i, 1); }
	};

	/* ------------------------------------------- page-level tooltip closing */

	// Tap outside a chart closes its tooltip; scrolling closes a tap-opened tooltip.
	var press = null;
	document.addEventListener('pointerdown', function (e) {
		press = { x: e.clientX, y: e.clientY, inModal: !!(e.target && e.target.closest && e.target.closest('.ibca-modal')) };
		instances.forEach(function (c) {
			if ((c.current || c.armed) && c.viewport && !c.viewport.contains(e.target)) { c._leave(); }
		});
	}, true);
	var endPress = function () { instances.forEach(function (c) { c.pressEvent = null; }); };
	document.addEventListener('pointerup', endPress, true);
	document.addEventListener('pointercancel', endPress, true);

	// A click or tap anywhere outside the selected item deselects it (in every chart that has one). Not counted
	// as outside: another item of the same chart (it gets selected instead), the chart's zoom buttons and layer
	// switcher, anything inside a popup (modal window) or a press that started there, and a drag (pan).
	document.addEventListener('click', function (e) {
		var p = press, t = e.target;
		press = null;
		if (!p || p.inModal || !t || Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y) > 6) { return; }
		instances.forEach(function (c) {
			if (!c.activeKey || c.modal) { return; }
			var item = c.items && c.items[c.activeKey];
			if (item && item.els.some(function (n) { return n.contains(t); })) { return; }
			if (c.viewport && c.viewport.contains(t) && (c._itemFrom(t) || (t.closest && t.closest('.ibca__zoom, .ibca__switcher')))) { return; }
			c.clearActive();
		});
	});
	// Escape deselects too (unless it just closed a popup).
	document.addEventListener('keydown', function (e) {
		if (e.key !== 'Escape' || e.defaultPrevented) { return; }
		instances.forEach(function (c) { if (c.activeKey && !c.modal) { c.clearActive(); } });
	});
	window.addEventListener('scroll', function () {
		instances.forEach(function (c) { if (c.tipByTouch) { c._leave(); } });
	}, { passive: true });

	/* ---------------------------------------------------------- public API */

	function init(root) {
		var list = (root || document).querySelectorAll('.ibca-chart:not([data-ibca-ready])');
		Array.prototype.forEach.call(list, function (el) {
			var src = el.querySelector('script.ibca-chart__config');
			if (!src) { return; }
			var cfg;
			try { cfg = JSON.parse(src.textContent); } catch (err) { if (window.console) { window.console.error('IBCA: invalid chart config', err); } return; }
			el.setAttribute('data-ibca-ready', '1');
			new Chart(el, cfg, {});
		});
	}

	var api = {
		version: '3.3.7',
		Chart: Chart,
		defaults: DEFAULT_THEME,
		tooltipText: tooltipText,
		instances: instances,
		create: function (el, config, options) { return new Chart(el, config, options); },
		load: function (el, url, options) {
			return fetch(url, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) { throw new Error('IBCA: ' + r.status); } return r.json(); }).then(function (cfg) { return new Chart(el, cfg, options); });
		},
		init: init,
		get: function (el) { if (typeof el === 'string') { el = document.querySelector(el); } return el ? el.__ibca || null : null; }
	};
	window.IBCA = api;

	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { init(); }); } else { init(); }
})(window, document);

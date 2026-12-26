// Written by "pnpm --dir packages/extensions fixtures:record" from src/test/components.server.tsx
// and the SDK it imports. Never edit it by hand.
(function() {
	// src/api/common.ts
	var SongstressError = class extends Error {
		name = "SongstressError";
		code;
		constructor(code, message) {
			super(message);
			this.code = code;
		}
	};
	// src/ui/caps.ts
	const UI_CAPS = {
		nodes: 1500,
		depth: 16,
		items: 200,
		sections: 30,
		menu: 10,
		fields: 50,
		options: 100,
		buttons: 2,
		status: 24,
		shelf: 30,
		title: 120,
		text: 2e3,
		handlers: 300,
		bytes: 262144,
		tabs: 6,
		columns: 8,
		segments: 5,
		prose: 16,
		lines: 6,
		key: 64,
		canvases: 2,
		canvasSide: 720,
		spriteFrames: 64,
		spriteSide: 256,
		spriteRate: 30,
		spriteFrameMinMs: 16,
		spriteFrameMaxMs: 1e4,
		overlayNodes: 200
	};
	// src/manifest/rules/permissions.ts
	const HOOK_PERMISSIONS = {
		server: {
			onPlay: "listening.read",
			onScrobble: "listening.read",
			onFavorite: "listening.read",
			onPlaylistChange: "library.read",
			onLibraryChange: "library.read",
			onScanComplete: "library.read",
			onRating: "listening.read",
			onAcquired: "library.read",
			onAcquireFailed: "library.read",
			onUserChange: "users.read",
			onJamChange: "users.read",
			onInstall: null,
			onUpdate: null,
			onEnable: null,
			onDisable: null,
			onUninstall: null
		},
		client: {
			onPlay: "listening.read",
			onPause: "listening.read",
			onTrackChange: "listening.read",
			onSeek: "listening.read",
			onVolumeChange: null,
			onMessage: null,
			onQueueChange: "listening.read",
			onProgress: "listening.read",
			onPlaybackState: "listening.read",
			onShuffleChange: "listening.read",
			onRepeatChange: "listening.read",
			onLyricsLine: "listening.read",
			onNavigate: "listening.read",
			onAppearanceChange: null,
			onVisibilityChange: null,
			onConnectionChange: null,
			onFavorite: "listening.read"
		}
	};
	address(10, 0, 0, 0), address(172, 16, 0, 0), address(192, 168, 0, 0), address(127, 0, 0, 0);
	function address(a, b, c, d) {
		return (a << 24 | b << 16 | c << 8 | d) >>> 0;
	}
	// src/ui/protocol.ts
	const MOUNT_PUSH = "$ui.render";
	const UI_RUNTIME = Symbol.for("songstress.ui");
	const uiRuntimes = () => {
		const found = globalThis[UI_RUNTIME];
		return Array.isArray(found) ? found : [];
	};
	const madeBy = (value) => value !== null && typeof value === "object" ? value[UI_RUNTIME] : void 0;
	// src/host.ts
	const HOST_KEY = Symbol.for("songstress.host");
	function bridge() {
		const found = globalThis[HOST_KEY];
		if (found) return found;
		throw new SongstressError("no-host", `songstress: no host. The extension API works only inside Songstress, or in a test that put a mock host in place.`);
	}
	const REGISTER = { register: null };
	const PROVIDER = { register: "providers" };
	const SHARED = {
		hooks: {
			onPlay: HOOK_PERMISSIONS.server.onPlay,
			onFavorite: HOOK_PERMISSIONS.server.onFavorite
		},
		commands: { register: null },
		ui: {
			pages: REGISTER,
			panels: REGISTER,
			status: REGISTER,
			overlays: REGISTER
		},
		settings: {
			get: null,
			onChange: null
		},
		storage: {
			get: "storage",
			read: "storage",
			patch: "storage",
			set: "storage",
			delete: "storage",
			keys: "storage"
		},
		net: { fetch: "network" },
		host: {
			info: null,
			permissions: null
		}
	};
	const UI_TOLD = {
		...SHARED.ui,
		notify: null,
		refresh: null,
		status: {
			register: null,
			set: null
		},
		overlays: {
			register: null,
			show: null,
			hide: null
		},
		sidebar: { setBadge: null },
		context: { set: null }
	};
	const SERVER_UI = {
		...UI_TOLD,
		post: null
	};
	const CLIENT_UI = {
		...UI_TOLD,
		views: { post: null },
		navigate: null
	};
	const LIBRARY_READS = {
		listSongs: "library.read",
		listAlbums: "library.read",
		listArtists: "library.read",
		listGenres: "library.read",
		listPlaylists: "library.read",
		getLyrics: "library.read"
	};
	const LISTENING = {
		history: "listening.history",
		top: "listening.history",
		now: "listening.read"
	};
	const STORAGE = {
		...SHARED.storage,
		files: {
			list: "storage",
			read: "storage",
			write: "storage",
			delete: "storage"
		}
	};
	const SERVER = {
		...SHARED,
		storage: STORAGE,
		hooks: HOOK_PERMISSIONS.server,
		ui: SERVER_UI,
		net: {
			...SHARED.net,
			sha256: null,
			hmacSha256: null
		},
		secrets: {
			get: "secrets",
			set: "secrets",
			delete: "secrets"
		},
		providers: {
			search: PROVIDER,
			lookup: PROVIDER,
			links: PROVIDER,
			lyrics: PROVIDER,
			metadata: PROVIDER,
			artwork: PROVIDER,
			artistInfo: PROVIDER,
			scrobble: PROVIDER,
			recommend: PROVIDER,
			play: PROVIDER,
			download: PROVIDER
		},
		jobs: {
			register: "jobs",
			start: "jobs"
		},
		routes: { register: "routes" },
		signIn: { register: "secrets" },
		library: {
			getSong: "library.read",
			getAlbum: "library.read",
			getArtist: "library.read",
			getPlaylist: "library.read",
			getAlbumSongs: "library.read",
			getPlaylistSongs: "library.read",
			search: "library.read",
			...LIBRARY_READS,
			setFavorite: "library.write",
			setRating: "library.write",
			createPlaylist: "library.write",
			updatePlaylist: "library.write",
			addToPlaylist: "library.write",
			removeFromPlaylist: "library.write",
			movePlaylistSong: "library.write",
			deletePlaylist: "library.write",
			acquire: "library.acquire"
		},
		listening: LISTENING,
		users: {
			get: "users.read",
			list: "users.read"
		}
	};
	const CLIENT = {
		...SHARED,
		storage: {
			...STORAGE,
			onChange: null
		},
		hooks: HOOK_PERMISSIONS.client,
		commands: {
			register: null,
			execute: null
		},
		ui: CLIENT_UI,
		player: {
			getState: "listening.read",
			play: "player.control",
			pause: "player.control",
			next: "player.control",
			previous: "player.control",
			seek: "player.control",
			setVolume: "player.control",
			setShuffle: "player.control",
			setRepeat: "player.control",
			playSongs: "player.control"
		},
		queue: {
			get: "listening.read",
			add: "player.control",
			remove: "player.control",
			move: "player.control",
			clear: "player.control"
		},
		library: LIBRARY_READS,
		listening: LISTENING
	};
	const VIEW = {
		commands: { execute: null },
		settings: { get: null },
		player: { getState: "listening.read" },
		ui: { notify: null },
		host: { info: null }
	};
	const isTable = (entry) => typeof entry === "object" && entry !== null;
	const RENDERS = new Map([
		["ui.pages.register", "page"],
		["ui.panels.register", "panel"],
		["ui.status.register", "status"],
		["ui.overlays.register", "overlay"]
	]);
	const opOf = (session) => session !== null && typeof session === "object" ? session.op : void 0;
	async function dispatched(target, session) {
		let answer = null;
		for (const ui of uiRuntimes()) {
			answer = await ui.dispatch(target, session);
			if (!answer?.gone) return answer;
		}
		return answer;
	}
	function presented(member, side, args) {
		const kind = RENDERS.get(member);
		const [id, render, ...rest] = args;
		if (!kind || typeof render !== "function") return args;
		return [
			id,
			presentedRenderer({
				kind,
				id: String(id),
				side
			}, render),
			...rest
		];
	}
	function presentedRenderer(target, render) {
		return async (context, session) => {
			const op = opOf(session);
			const asked = session !== void 0 && session !== null;
			if (asked && op !== "mount" && op !== "context") return dispatched(target, session);
			const answer = await render(context);
			const ui = madeBy(answer) ?? uiRuntimes().at(-1);
			if (ui?.isElement(answer)) return ui.present(target, answer, context, session);
			if (asked) dispatched(target, {
				mount: session.mount,
				op: "unmount"
			}).catch(() => void 0);
			return answer;
		};
	}
	function build(table, side, path = []) {
		const members = Object.entries(table).map(([name, entry]) => {
			const member = [...path, name];
			const full = member.join(".");
			const call = (...args) => bridge().call(full, presented(full, side, args));
			return [name, isTable(entry) ? build(entry, side, member) : call];
		});
		return Object.freeze(Object.fromEntries(members));
	}
	function flatten(table, path = []) {
		return Object.entries(table).flatMap(([name, entry]) => isTable(entry) ? flatten(entry, [...path, name]) : [[[...path, name].join("."), entry]]);
	}
	const permissions = (table) => Object.freeze(Object.fromEntries(flatten(table)));
	build(SHARED, "shared");
	const serverApi = build(SERVER, "server");
	build(CLIENT, "client");
	build(VIEW, "client");
	Object.freeze({
		shared: permissions(SHARED),
		server: permissions(SERVER),
		client: permissions(CLIENT),
		view: permissions(VIEW)
	});
	// node_modules/preact/dist/preact.mjs
	var n;
	var t$1;
	var r$1;
	var u$1;
	var i$1;
	var f$1;
	var o$1;
	var e$1;
	var l$1;
	var c$1;
	var a$1;
	var h$1 = Symbol.for("pv");
	var p$1 = {};
	var y$1 = [];
	var v$1 = /^m(i|n|o|s|text|space)$/;
	var w$1 = Array.isArray;
	var d$1 = y$1.slice;
	var _$1 = Object.assign;
	function g$1(n) {
		n && n.parentNode && n.remove();
	}
	function k$1(n, t, r) {
		var u, i, f, o = {}, e = arguments.length;
		for (f in t) "key" == f ? u = t[f] : "ref" == f && "function" != typeof n ? i = t[f] : o[f] = t[f];
		return e > 2 && (o.children = e > 3 ? d$1.call(arguments, 2) : r), m$1(n, o, u, i, null);
	}
	function m$1(r, u, i, f, o) {
		var e = {
			type: r,
			props: u,
			key: i,
			ref: f,
			__k: null,
			__: null,
			__b: 0,
			__e: null,
			__c: null,
			constructor: h$1,
			__v: o || ++t$1,
			__i: -1,
			__u: 0
		};
		return !o && n.vnode && n.vnode(e), e;
	}
	function $(n) {
		return n.children;
	}
	function x(n, t) {
		this.props = n, this.context = t, this.__g = 0;
	}
	function S(n, t) {
		if (null == t) return n.__ && S(n.__, n.__i + 1);
		for (var r; t < n.__k.length; t++) if ((r = n.__k[t]) && r.__e) return r.__e;
		return "function" != typeof n.type || n.props.__P ? null : S(n);
	}
	function C$1(t) {
		var r, u = t.__v, i = u.__e, f = [], o = [], e = t.__P;
		e && ((r = _$1({ constructor: h$1 }, u)).__v = u.__v + 1, n.vnode && n.vnode(r), z$1(e, r, u, t.__n, e.namespaceURI, 32 & u.__u ? [i] : null, f, i || S(u), 32 & u.__u, o), r.__v = u.__v, r.__.__k[r.__i] = r, E$1(f, r, o), u.__ = u.__e = null, r.__e != i && j(r));
	}
	function j(n) {
		if ((n = n.__) && n.__c && !n.props.__P) return n.__e = null, n.__k.some(function(t) {
			return t && (n.__e = t.__e);
		}), j(n);
	}
	function L(t) {
		(8 & t.__g || (t.__g |= 8, u$1.push(t), f$1++)) && i$1 == n.debounceRendering || ((i$1 = n.debounceRendering) || queueMicrotask)(H);
	}
	function H() {
		try {
			for (var n, t = 1; u$1.length;) u$1.length > t && u$1.sort(o$1), n = u$1.shift(), t = u$1.length, 8 & n.__g && C$1(n);
		} finally {
			(f$1 = u$1.length) && (i$1 || queueMicrotask)(H);
		}
	}
	function I(n, t, r, u, i, f, o, e, l, c, a) {
		var s, h, v, w, d, _, g = u.__k || y$1, k = t.length;
		for (l = q(r, t, g, l, k), s = 0; s < k; s++) null != (v = r.__k[s]) && (h = ~v.__i && g[v.__i] || p$1, v.__i = s, _ = z$1(n, v, h, i, f, o, e, l, c, a), w = v.__e, (h.ref != v.ref || 8 & h.__u) && (h.ref && G$1(h.ref, null, v, h), v.ref && a.push(v.ref, v.__c || w, v)), d = d || w, 4 & v.__u ? (l = A$1(v, l, n, !h.__v), h.__e && (h.__e = null)) : "function" == typeof v.type && void 0 !== _ ? l = _ : w && (l = w.nextSibling), v.__u &= -21);
		return r.__e = d, l;
	}
	function q(n, t, r, u, i) {
		var f, o, e, l, c, a, s, p, y, v = r.length, d = v, _ = 0, g = 0, k = n.__k = Array(i);
		for (f = 0; f < i; f++) null != (o = t[f]) && "boolean" != typeof o && "function" != typeof o ? ("object" != typeof o || o.constructor === String ? o = k[f] = m$1(null, o) : w$1(o) ? o = k[f] = m$1($, { children: o }) : o.constructor === h$1 && o.__b ? o = k[f] = m$1(o.type, o.props, o.key, o.ref, o.__v) : k[f] = o, l = f + _, o.__ = n, o.__b = n.__b + 1, e = null, ~(c = o.__i = P(o, r, l, d)) && (d--, (e = r[c]) && (e.__u |= 2)), e && e.__v ? (o.__u |= 16, c == l - 1 ? _-- : c == l + 1 ? _++ : c != l && (c > l ? _-- : _++, g = 1)) : (~c || (i > v ? _-- : i < v && _++), "function" != typeof o.type && (o.__u |= 4))) : k[f] = null;
		if (g) {
			for (a = [], s = [], f = 0; f < i; f++) if ((o = k[f]) && 16 & o.__u) {
				for (_ = 0, p = a.length; _ < p;) a[y = _ + p >> 1] < o.__i ? _ = y + 1 : p = y;
				a[_] = o.__i, s[f] = _ + 1;
			}
			for (_ = a.length; f--;) s[f] && (s[f] == _ ? _-- : k[f].__u |= 4);
		}
		if (d) for (f = 0; f < v; f++) !(e = r[f]) || 2 & e.__u || (e.__e == u && (u = S(e)), J(e, e));
		return u;
	}
	function A$1(n, t, r, u) {
		var i, f, o, e;
		if ("function" == typeof n.type) {
			if (n.props.__P) return t;
			if (i = n.__k) for (f = 0; f < i.length; f++) i[f] && (i[f].__ = n, t = A$1(i[f], t, r, !1));
			return t;
		}
		for (t && !t.parentNode && (t = S(n)) && !t.parentNode && (t = null), o = n.__e, e = t; e && 8 == e.nodeType;) e = e.nextSibling;
		for (o != e && (!u && r.moveBefore && o.parentNode ? r.moveBefore(o, t) : r.insertBefore(o, t || null)), t = o; (t = t && t.nextSibling) && 8 == t.nodeType && !t.data.startsWith("$s"););
		return t;
	}
	function P(n, t, r, u) {
		var i, f = n.key, o = n.type, e = t[r], l = e && !(2 & e.__u);
		if (null === e && null == f || l && f == e.key && o == e.type) return r;
		if (u > (l ? 1 : 0)) {
			for (i = r - 1; i >= 0; i--) if ((e = t[i]) && !(2 & e.__u) && f == e.key && o == e.type) return i;
			for (i = r + 1; i < t.length; i++) if ((e = t[i]) && !(2 & e.__u) && f == e.key && o == e.type) return i;
		}
		return -1;
	}
	function T(n, t, r) {
		r ??= "", "-" == t[0] ? n.setProperty(t, r) : n[t] = r;
	}
	function N(n, t, r, u, i) {
		var f, o;
		if ("style" == t) if ("string" == typeof r) n.style.cssText = r;
		else {
			if ("string" == typeof u && (n.style.cssText = u = ""), u) for (t in u) r && t in r || T(n.style, t);
			if (r) for (t in r) u && r[t] == u[t] || T(n.style, t, r[t]);
		}
		else if ("o" == t[0] && "n" == t[1]) "function" != typeof r && (r = null), "function" != typeof u && (u = null), (n.__e || (n.__e = {}))[t] = r, r && u || (o = a$1[t] || (a$1[t] = V(t)), (n.__a || (n.__a = {}))[t] = c$1, f = t != (t = t.replace(l$1, "$1")), (t = t.slice(2))[0] < "a" && (t = t.toLowerCase()), r ? n.addEventListener(t, o, f) : n.removeEventListener(t, o, f));
		else {
			if ("http://www.w3.org/2000/svg" == i) t = t.replace(/xlink(H|:h)/, "h").replace(/sName$/, "s");
			else if ("width" != t && "height" != t && "href" != t && "list" != t && "form" != t && "tabIndex" != t && "download" != t && "rowSpan" != t && "colSpan" != t && "role" != t && "popover" != t && t in n) try {
				n[t] = null == r ? "" : r;
				return;
			} catch (n) {}
			if ("function" == typeof r) return;
			null == r || !1 === r && "-" != t[4] ? n.removeAttribute(t) : n.setAttribute(t, "popover" == t && 1 == r ? "" : r);
		}
	}
	function V(t) {
		return function(r) {
			var u = this.__e;
			if (u) {
				if (u = u[t], null == r[e$1]) r[e$1] = c$1++;
				else if (r[e$1] < this.__a[t]) return;
				return u(n.event ? n.event(r) : r);
			}
		};
	}
	function z$1(t, r, u, i, f, o, e, l, c, a) {
		var s, p, v, d, k, b, m, M, C, j, L, H, q, A, O, P, T, N, V = r.type;
		if (r.constructor !== h$1) return null;
		128 & u.__u && (c = 32 & u.__u, s = u.__c.__z) && (r.__u |= c, p = o = [], 8 == s.nodeType ? l = B$1(s, o) : o.push(s), l = o[0] || l), (s = n.__b) && s(r);
		n: if ("function" == typeof V) {
			v = e.length;
			try {
				if (M = r.props, C = (s = V.prototype) && s.render, j = (s = V.contextType) && i[s.__c], L = s ? j ? j.props.value : s.__ : i, (d = u.__c) ? (r.__c = d, 2 & d.__g && (d.__g |= 1)) : (C ? r.__c = d = new V(M, L) : (r.__c = d = new x(M, L), d.constructor = V, d.render = K), j && j.sub(d), d.state || (d.state = {}), d.__n = i, d.__g |= 8, d.__h = [], d.__k = []), C && (d.__s || (d.__s = d.state), V.getDerivedStateFromProps && (d.__s == d.state && (d.__s = _$1({}, d.__s)), _$1(d.__s, V.getDerivedStateFromProps(M, d.__s)))), k = d.props, b = d.state, d.__v = r, u.__c) {
					if (M !== k && C && !V.getDerivedStateFromProps && d.componentWillReceiveProps && d.componentWillReceiveProps(M, L), r.__v == u.__v && !(8 & d.__g) || !(4 & d.__g) && d.shouldComponentUpdate && !1 === d.shouldComponentUpdate(M, d.__s, L)) {
						r.__v != u.__v && (d.props = M, d.state = d.__s, d.__g &= -9), r.__e = u.__e, r.__k = u.__k, r.__k.some(function(n) {
							n && (n.__ = r);
						}), y$1.push.apply(d.__h, d.__k), d.__k = [], d.__h.length && e.push(d), l = S(u);
						break n;
					}
					d.componentWillUpdate && d.componentWillUpdate(M, d.__s, L), C && d.componentDidUpdate && d.__h.push(function() {
						d.componentDidUpdate(k, b, m);
					});
				} else C && !V.getDerivedStateFromProps && d.componentWillMount && d.componentWillMount(), C && d.componentDidMount && d.__h.push(d.componentDidMount);
				d.context = L, d.props = M, d.__P = t, d.__g &= -5, H = n.__r, q = C ? 25 : 0;
				do
					d.__g &= -9, H && H(r), s = d.render(d.props, d.state = d.__s, d.context);
				while (8 & d.__g && ++q < 25);
				C && (y$1.push.apply(d.__h, d.__k), d.__k = []), d.state = d.__s, d.getChildContext && (i = _$1({}, i, d.getChildContext())), C && u.__c && d.getSnapshotBeforeUpdate && (m = d.getSnapshotBeforeUpdate(k, b)), A = s && s.type === $ && null == s.key ? s.props.children : s, M.__P && (s = l, f = (t = M.__P).namespaceURI, c = o = null, u.props && u.props.__P != t && (u.__k.some(function(n) {
					n && J(n, n);
				}), u.__k = null), l = u.__k ? S(u, 0) : null), l = I(t, w$1(A) ? A : [A], r, u, i, f, o, e, l, c, a), M.__P && (r.__e = null, l = s), r.__u &= -161, p && p.some(g$1), d.__h.length && e.push(d), 1 & d.__g && (d.__g &= -4);
			} catch (t) {
				if (e.length = v, r.__v = null, c || o) if (t && t.then) {
					if (r.__u |= 128 | c, o) {
						for (~(T = o.indexOf(l || void 0)) || (T = o.length); (N = o[T - 1]) && 8 == N.nodeType;) T--;
						for (; T < o.length; T++) if (N = o[T]) if (o[T] = null, O) {
							if (N == P) break;
						} else {
							if (8 != N.nodeType) break;
							N.data.startsWith("$s") && (P = B$1(O = N));
						}
					}
					if (!O) {
						for (; l && 8 == l.nodeType && l.nextSibling;) l = l.nextSibling;
						O = l;
					}
					(s = B$1(O = r.__c.__z || (r.__c.__z = O))) ? (r.__e = O, l = s) : r.__e = l, l = l && l.nextSibling;
				} else o && o.some(g$1);
				else r.__e = u.__e;
				r.__k || (r.__k = u.__k || []), t && t.then || D$1(r), n.__e(t, r, u);
			}
		} else l = r.__e = F(u.__e, r, u, i, f, o, e, c, a, t);
		return (s = n.diffed) && s(r), l;
	}
	function B$1(n, t) {
		if (n && 8 == n.nodeType && n.data.startsWith("$s")) for (var r = 1; n = n.nextSibling;) {
			if (8 == n.nodeType) {
				if (n.data.startsWith("$s")) r++;
				else if (n.data.startsWith("/$s") && !--r) return n;
			}
			t && t.push(n);
		}
	}
	function D$1(n) {
		n && (n.__c && (n.__c.__g |= 4), n.__k && n.__k.some(D$1));
	}
	function E$1(t, r, u) {
		for (var i = 0; i < u.length;) G$1(u[i++], u[i++], u[i++]);
		n.__c && n.__c(r, t), t.some(function(r) {
			try {
				t = r.__h, r.__h = [], t.some(function(n) {
					n.call(r);
				});
			} catch (t) {
				n.__e(t, r.__v);
			}
		});
	}
	function F(t, r, u, i, f, o, e, l, c, a) {
		var s, h, y, _, k, b, m, M, $ = u.props || p$1, x = r.props, C = r.type;
		if ("svg" == C ? f = "http://www.w3.org/2000/svg" : "math" == C ? f = "http://www.w3.org/1998/Math/MathML" : f || (f = "http://www.w3.org/1999/xhtml"), o) {
			for (s = 0; s < o.length; s++) if ((k = o[s]) && (C ? k.localName == C : 3 == k.nodeType)) {
				t = k, o[s] = null;
				break;
			}
		}
		if (!t) {
			if (M = a.ownerDocument || document, !C) return M.createTextNode(x);
			t = M.createElementNS(f, C, x.is ? x : a), l && (n.__m && n.__m(r, o), l = !1), o = null;
		}
		if (C) {
			if (a = "template" == C && t.content || t, o = "textarea" == C && null != x.defaultValue ? null : o && d$1.call(a.childNodes), !l && o) for ($ = {}, s = 0; s < t.attributes.length; s++) $[(k = t.attributes[s]).name] = k.value;
			for (s in $) k = $[s], "dangerouslySetInnerHTML" == s ? y = k : "children" == s || s in x || "value" == s && "defaultValue" in x || "checked" == s && "defaultChecked" in x || N(t, s, null, k, f);
			for (s in x) k = x[s], "children" == s ? _ = k : "dangerouslySetInnerHTML" == s ? h = k : "value" == s ? b = k : "checked" == s ? m = k : l && "function" != typeof k || $[s] === k || N(t, s, k, $[s], f);
			h ? (l || y && (h.__html == y.__html || h.__html == t.innerHTML) || (t.innerHTML = h.__html), r.__k = []) : (y && (t.textContent = ""), ("foreignObject" == C || "http://www.w3.org/1998/Math/MathML" == f && v$1.test(C)) && (f = "http://www.w3.org/1999/xhtml"), I(a, w$1(_) ? _ : [_], r, u, i, f, o, e, o ? o[0] : u.__k && S(u, 0), l, c), o && o.some(g$1)), l && "textarea" != C || (s = "value", "progress" == C && null == b ? t.removeAttribute(s) : null == b || b === t[s] && ("progress" != C || b) || N(t, s, b, $[s], f), s = "checked", null != m && m != t[s] && N(t, s, m, $[s], f));
		} else $ === x || l && t.data == x || (t.data = x);
		return t;
	}
	function G$1(t, r, u, i) {
		try {
			"function" == typeof t ? r ? r.__x = t(r) || 1 : i && (i = i.__c || i.__e) && (r = i.__x) && (i.__x = null, "function" == typeof r ? r() : t(null)) : t.current = r;
		} catch (t) {
			n.__e(t, u);
		}
	}
	function J(t, r, u) {
		var i, f, o, e;
		if (n.unmount && n.unmount(t), !(i = t.ref) || i.current && i.current != t.__e || G$1(i, null, r, t), i = t.__c) {
			if (i.componentWillUnmount) try {
				i.componentWillUnmount();
			} catch (t) {
				n.__e(t, r);
			}
			i.__P = i.__n = null;
		}
		if (i = t.__k) for (e = 0; e < i.length; e++) i[e] && J(i[e], r, "function" != typeof t.type || u && !t.props.__P);
		!u && (i = t.__c) && (i = i.__z) && (f = B$1(i, o = [])) && (i == t.__e && o.some(g$1), g$1(f), g$1(i)), u || g$1(t.__e), t.__e = t.__c = t.__ = null;
	}
	function K(n, t, r) {
		return this.constructor(n, r);
	}
	function Q(t, r) {
		var u, i, f, o;
		n.__ && n.__(t, r), 9 == r.nodeType && (r = r.documentElement), i = (u = t && 32 & t.__u) ? null : r.__k, r.__k = m$1($, { children: [t] }), f = [], o = [], z$1(r, r.__k, i || p$1, p$1, r.namespaceURI, i ? null : r.firstChild ? d$1.call(r.childNodes) : null, f, i ? i.__e : r.firstChild, u, o), E$1(f, r.__k, o), r.__k.props.children = null;
	}
	n = { __e: function(n, t, r, u) {
		for (var i, o, e; t = t.__;) if ((i = t.__c) && !(1 & i.__g)) {
			i.__g |= 4;
			try {
				if ((e = (o = i.constructor) && o.getDerivedStateFromError) && i.setState(o.getDerivedStateFromError(n)), i.componentDidCatch && (i.componentDidCatch(n, u || {}), e = 1), e && 8 & i.__g) return void (i.__g |= 2);
			} catch (t) {
				n = t;
			}
		}
		throw f$1 = 0, n;
	} }, t$1 = 0, r$1 = function(n) {
		return null != n && n.constructor === h$1;
	}, x.prototype.setState = function(n, t) {
		var r = this.__s;
		r && r != this.state || (r = this.__s = _$1({}, this.state)), "function" == typeof n && (n = n(_$1({}, r), this.props)), n && (_$1(r, n), this.__v && (t && this.__k.push(t), L(this)));
	}, x.prototype.forceUpdate = function(n) {
		this.__v && (this.__g |= 4, n && this.__h.push(n), L(this));
	}, x.prototype.render = $, u$1 = [], f$1 = 0, o$1 = function(n, t) {
		return n.__v.__b - t.__v.__b;
	}, e$1 = Symbol(), l$1 = /(PointerCapture)$|Capture$/i, c$1 = 0, a$1 = {};
	// node_modules/preact/hooks/dist/hooks.mjs
	var t;
	var r;
	var u;
	var i;
	var o = Object.is;
	var f = 0;
	var c = [];
	var e = [];
	var a = n;
	var v = a.__b;
	var l = a.__r;
	var m = a.diffed;
	var h = a.__c;
	var s = a.unmount;
	var p = a.__;
	function y(n, t) {
		a.__h && a.__h(r, n, f || t), f = 0;
		var u = r.__H || (r.__H = {
			__: [],
			__h: []
		});
		return n >= u.__.length && u.__.push({}), u.__[n];
	}
	function d(n) {
		return f = 1, _(G, n);
	}
	function _(n, u, i) {
		var f = y(t++, 2);
		if (f.t = n, !f.__c && (f.__ = [i ? i(u) : G(void 0, u), function(n) {
			var t = (f.__N || f.__)[0], r = f.t(t, n);
			o(t, r) || (f.__N = [r, f.__[1]], f.__c.setState({}));
		}], f.__c = r, !r.__f)) {
			r.__f = !0;
			var c = r.shouldComponentUpdate;
			r.shouldComponentUpdate = function(n, t, r) {
				var u = this.__H;
				if (!u) return !0;
				var i = !1, f = this.props != n;
				if (u.__.some(function(n) {
					n.__N && (i = !0, o(n.__[0], n.__N[0]) || (f = !0));
				}), c) {
					var e = c.call(this, n, t, r);
					return i ? e || f : e;
				}
				return !i || f;
			};
		}
		return f.__;
	}
	function A(n, u) {
		var i = y(t++, 3);
		!a.__s && E(i.__H, u) && (i.__P = !0, i.__ = n, i.u = u, r.__H.__h.push(i));
	}
	function w(n, r) {
		var u = y(t++, 7);
		return E(u.__H, r) && (u.__ = n(), u.__H = r), u.__;
	}
	function g() {
		var n;
		do {
			for (; n = e.shift();) try {
				C(n);
			} catch (t) {
				a.__e(t, { __: (n = n.__P) && n.__v });
			}
			for (; n = c.shift();) {
				var t = n.__H;
				if (n.__P && t) try {
					t.__h.some(C), t.__h.some(D), t.__h = [];
				} catch (r) {
					t.__h = [], a.__e(r, n.__v);
				}
			}
		} while (e.length);
	}
	a.__b = function(n) {
		r = null, v && v(n);
	}, a.__ = function(n, t) {
		n && t.__k && t.__k.__m && (n.__m = t.__k.__m), p && p(n, t);
	}, a.__r = function(n) {
		l && l(n), t = 0;
		var i = (r = n.__c).__H;
		i && (u == r ? r.__h = [] : (i.__h.some(C), i.__h.some(D), t = 0), i.__h = [], i.__.some(function(n) {
			n.__N && (n.__ = n.__N), n.u = n.__N = void 0;
		})), u = r;
	}, a.diffed = function(n) {
		m && m(n);
		var t = n.__c;
		t && t.__H && (t.__H.__h.length && B(c.push(t)), t.__H.__.some(function(n) {
			n.u && (n.__H = n.u);
		})), u = r = null;
	}, a.__c = function(n, t) {
		t.some(function(n) {
			try {
				n.__h.some(C), n.__h = n.__h.filter(function(n) {
					return !n.__ || D(n);
				});
			} catch (t) {
				n.__h = [function() {
					throw t;
				}];
			}
		}), h && h(n, t);
	}, a.unmount = function(n) {
		s && s(n);
		var t, r, u = n.__c;
		u && u.__H && (u.__H.__.some(function(u) {
			try {
				if (u.__P && u.__c) {
					if (void 0 === r) {
						for (r = n.__; r && (!r.__c || !r.__c.__P);) r = r.__;
						r = r && r.__c;
					}
					u.__P = r, B(e.push(u));
				} else C(u);
			} catch (n) {
				t = n;
			}
		}), u.__H = void 0, t && a.__e(t, u.__v));
	};
	var k = "function" == typeof requestAnimationFrame;
	function z(n) {
		var t, r = function() {
			clearTimeout(u), k && cancelAnimationFrame(t), setTimeout(n);
		}, u = setTimeout(r, 35);
		k && (t = requestAnimationFrame(r));
	}
	function B(n) {
		1 != n && i == a.requestAnimationFrame || ((i = a.requestAnimationFrame) || z)(g);
	}
	function C(n) {
		var t = r, u = n.__c;
		"function" == typeof u && (n.__c = void 0, u()), r = t;
	}
	function D(n) {
		var t = r;
		n.__c = n.__(), r = t;
	}
	function E(n, t) {
		return !n || n.length != t.length || t.some(function(t, r) {
			return !o(t, n[r]);
		});
	}
	function G(n, t) {
		return "function" == typeof t ? t(n) : t;
	}
	// src/ui/runtime/children.ts
	function toChild(value) {
		if (value === null || value === void 0 || typeof value === "boolean") return null;
		if (typeof value === "string" || typeof value === "number") return value;
		if (Array.isArray(value)) return value.map(toChild);
		if (r$1(value)) return value;
		if (typeof value === "object") return k$1("$raw", { p: value });
		return null;
	}
	const OURS = new WeakSet();
	function ours(component) {
		OURS.add(component);
		return component;
	}
	const isOurs = (type) => typeof type === "function" && OURS.has(type);
	const WRAPPERS = new WeakMap();
	function wrapped(component) {
		let wrapper = WRAPPERS.get(component);
		if (!wrapper) {
			const answer = (props) => toChild(component(props));
			Object.defineProperty(answer, "name", { value: component.name });
			WRAPPERS.set(component, answer);
			wrapper = answer;
		}
		return wrapper;
	}
	// src/ui/runtime/bridge.ts
	const HOST = Symbol.for("songstress.host");
	async function callHost(member, args) {
		const host = globalThis[HOST];
		if (!host) throw new Error("songstress: no host to call");
		return host.call(member, args);
	}
	// src/ui/runtime/globals.ts
	const sandbox = globalThis;
	// src/ui/runtime/document.ts
	function unlink(node) {
		const parent = node.parentNode;
		if (!parent) return;
		if (node.previousSibling) node.previousSibling.nextSibling = node.nextSibling;
		else parent.firstChild = node.nextSibling;
		if (node.nextSibling) node.nextSibling.previousSibling = node.previousSibling;
		else parent.lastChild = node.previousSibling;
		node.parentNode = node.previousSibling = node.nextSibling = null;
		node.ownerDocument.dirty = true;
	}
	function link(parent, node, reference) {
		unlink(node);
		node.parentNode = parent;
		if (reference) {
			node.nextSibling = reference;
			node.previousSibling = reference.previousSibling;
			if (reference.previousSibling) reference.previousSibling.nextSibling = node;
			else parent.firstChild = node;
			reference.previousSibling = node;
		} else {
			node.previousSibling = parent.lastChild;
			if (parent.lastChild) parent.lastChild.nextSibling = node;
			else parent.firstChild = node;
			parent.lastChild = node;
		}
		parent.ownerDocument.dirty = true;
		return node;
	}
	function nodeOf(document, nodeType, localName, text = "") {
		let props;
		let data = text;
		const node = {
			ownerDocument: document,
			nodeType,
			localName,
			parentNode: null,
			firstChild: null,
			lastChild: null,
			nextSibling: null,
			previousSibling: null,
			get p() {
				return props;
			},
			set p(value) {
				props = value;
				document.dirty = true;
			},
			get data() {
				return data;
			},
			set data(value) {
				data = String(value);
				document.dirty = true;
			},
			insertBefore: (child, reference) => link(node, child, reference),
			remove: () => unlink(node)
		};
		return node;
	}
	function createDocument() {
		const document = {
			dirty: false,
			root: void 0,
			createElementNS: (_namespace, name) => nodeOf(document, 1, name),
			createElement: (name) => nodeOf(document, 1, name),
			createTextNode: (text) => nodeOf(document, 3, "", text)
		};
		document.root = nodeOf(document, 1, "$root");
		return document;
	}
	function attached(node) {
		let at = node;
		while (at && at !== at.ownerDocument.root) at = at.parentNode;
		return at !== null;
	}
	// src/ui/runtime/readback.ts
	const countsAsNode = (node) => node.nodeType === 3 ? Boolean(node.data) : node.localName !== "$";
	var OverCap = class extends Error {
		cap;
		constructor(cap) {
			super(cap);
			this.cap = cap;
		}
	};
	function ownerOf(node) {
		let owner = "";
		for (; node; node = node.parentNode) {
			const name = node.p?.id ?? node.p?.key;
			owner += typeof name === "string" ? JSON.stringify(name) : "-";
		}
		return owner;
	}
	const newHandlerIds = () => ({
		byNode: new WeakMap(),
		next: 0
	});
	const VOCABULARY_3 = new Set([
		"grid",
		"box",
		"tabs",
		"prose",
		"sprite",
		"cover",
		"empty",
		"skeleton",
		"icon-button",
		"switch",
		"checkbox",
		"slider",
		"select",
		"segmented",
		"text-field",
		"search-field",
		"date-picker",
		"list",
		"table",
		"tree",
		"play-button",
		"card",
		"canvas"
	]);
	const MAX_NESTING = 64;
	var Reader = class {
		ids;
		mode;
		capped;
		nodes = 0;
		handlers = 0;
		canvases = 0;
		result = {
			nodes: [],
			table: new Map(),
			stripped: 0,
			newer: false,
			droppedElement: false
		};
		constructor(ids, mode, capped) {
			this.ids = ids;
			this.mode = mode;
			this.capped = capped;
		}
		spend(cap) {
			this[cap] += 1;
			if (this.capped && this[cap] > UI_CAPS[cap]) throw new OverCap(cap);
		}
		list(parent, level, counted = true) {
			if (this.capped && level > UI_CAPS.depth) throw new OverCap("depth");
			const out = [];
			for (let child = parent.firstChild; child; child = child.nextSibling) {
				const node = this.node(child, level, counted);
				if (node !== void 0) out.push(node);
			}
			return out;
		}
		node(node, level, counted = true) {
			if (counted && countsAsNode(node)) this.spend("nodes");
			if (node.nodeType === 3) return node.data ? {
				type: "text",
				text: node.data
			} : void 0;
			if (node.localName === "$raw") return this.value(node, node.p, [], 0);
			const type = node.localName === "$" ? void 0 : node.localName.slice(2);
			if (type && VOCABULARY_3.has(type)) this.result.newer = true;
			if (type === "canvas" && this.mode === "handle") this.spend("canvases");
			const out = type ? { type } : {};
			this.props(node, out);
			this.children(node, out, level);
			return out;
		}
		props(node, out) {
			const props = node.p ?? {};
			for (const key of Object.keys(props)) {
				const read = this.value(node, props[key], [key], 0);
				if (read !== void 0) out[key] = read;
			}
		}
		children(node, out, level) {
			let children;
			for (let child = node.firstChild; child; child = child.nextSibling) {
				if (child.localName === "$slot") {
					this.slot(child, out, level);
					continue;
				}
				if (this.capped && level + 1 > UI_CAPS.depth) throw new OverCap("depth");
				const read = this.node(child, level + 1);
				if (read !== void 0) (children ??= []).push(read);
			}
			if (children) out.children = children;
		}
		slot(slot, out, level) {
			const { name, one, deeper, uncounted, some } = slot.p ?? {};
			const list = this.list(slot, deeper ? level + 1 : level, !uncounted);
			if (list.length === 0 && (one || some)) return;
			if (one) out[name] = list[0];
			else out[name] = [...out[name] ?? [], ...list];
		}
		value(node, value, path, nesting) {
			if (typeof value === "function") return this.handler(node, path);
			if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
			if (typeof value !== "object") return void 0;
			if (r$1(value)) {
				this.result.droppedElement = true;
				return;
			}
			if (nesting >= MAX_NESTING) throw new OverCap("depth");
			const json = value.toJSON;
			if (typeof json === "function") return this.value(node, json.call(value), path, nesting + 1);
			if (Array.isArray(value)) return this.items(node, value, path, nesting);
			const out = {};
			for (const key of Object.keys(value)) {
				const read = this.value(node, value[key], [...path, key], nesting + 1);
				if (read !== void 0) out[key] = read;
			}
			return out;
		}
		items(node, list, path, nesting) {
			const ids = list.map((item) => item && typeof item === "object" && typeof item.id === "string" ? item.id : null);
			const seen = new Map();
			for (const id of ids) if (id !== null) seen.set(id, (seen.get(id) ?? 0) + 1);
			const out = [];
			list.forEach((item, at) => {
				const id = ids[at] ?? null;
				const read = this.value(node, item, [...path, id !== null && seen.get(id) === 1 ? `#${id}` : String(at)], nesting + 1);
				if (read !== void 0) out.push(read);
			});
			return out;
		}
		handler(node, path) {
			if (this.mode === "strip") {
				this.result.stripped += 1;
				return;
			}
			this.spend("handlers");
			const owner = ownerOf(node);
			let known = this.ids.byNode.get(node);
			if (known?.owner !== owner) this.ids.byNode.set(node, known = {
				owner,
				ids: new Map()
			});
			const named = JSON.stringify(path);
			let id = known.ids.get(named);
			if (id === void 0) {
				id = ++this.ids.next;
				known.ids.set(named, id);
			}
			this.result.table.set(id, {
				node,
				path,
				owner
			});
			return { $handler: id };
		}
	};
	function readDocument(document, ids, mode, capped) {
		const reader = new Reader(ids, mode, capped);
		reader.result.nodes = reader.list(document.root, 1);
		return reader.result;
	}
	function handlerAt(table, id) {
		const place = table.get(id);
		if (!place || !attached(place.node) || ownerOf(place.node) !== place.owner) return void 0;
		let value = place.node.p;
		for (const step of place.path) {
			if (value === null || typeof value !== "object") return void 0;
			value = step.startsWith("#") && Array.isArray(value) ? value.find((item) => item?.id === step.slice(1)) : value[step];
		}
		return typeof value === "function" ? value : void 0;
	}
	const SCREENS = new Set([
		"list",
		"grid",
		"tree",
		"detail",
		"form"
	]);
	function rawRoot(document, nodes) {
		const first = document.root.firstChild;
		return first !== null && first.nextSibling === null && first.localName === "$raw" && nodes.length === 1 && nodes[0] && typeof nodes[0] === "object" ? nodes[0] : null;
	}
	function shape(kind, nodes, document) {
		const raw = rawRoot(document, nodes);
		if (kind === "status") return raw;
		if (kind === "page") return raw && SCREENS.has(raw.type) ? raw : {
			type: "detail",
			children: nodes
		};
		if (raw && raw.type === void 0 && Array.isArray(raw.children)) return raw;
		return nodes.length > 0 ? { children: nodes } : null;
	}
	// src/ui/runtime/schedule.ts
	let pending = null;
	let effects = null;
	let timer = null;
	let lastFlush = -Infinity;
	let posts = () => void 0;
	let holding = false;
	n.debounceRendering = (process) => {
		pending = process;
		if (!holding) arm();
	};
	n.requestAnimationFrame = (flush) => {
		effects = flush;
	};
	function onFlush(post) {
		posts = post;
	}
	function arm() {
		if (timer !== null) return;
		timer = sandbox.setTimeout(flush, Math.min(33, Math.max(0, lastFlush + 33 - Date.now())));
	}
	function renderPending() {
		const process = pending;
		pending = null;
		if (!process) return false;
		process();
		return true;
	}
	function runEffects() {
		const run = effects;
		effects = null;
		run?.();
	}
	const effectsWaiting = () => effects !== null;
	function flush() {
		if (timer !== null) sandbox.clearTimeout(timer);
		timer = null;
		lastFlush = Date.now();
		renderPending();
		posts();
		runEffects();
	}
	function flushNow() {
		flush();
	}
	function holdingRenders(pass) {
		const was = holding;
		holding = true;
		try {
			return pass();
		} finally {
			holding = was;
		}
	}
	// src/ui/runtime/unnamed.ts
	const NAMED_AT_MOST = 3;
	const HOLDERS = {
		list: {
			rows: "items",
			called: "list"
		},
		shelf: {
			rows: "items",
			called: "shelf"
		},
		tree: {
			rows: "nodes",
			called: "tree"
		},
		node: {
			rows: "children",
			called: "tree node"
		},
		table: {
			rows: "rows",
			called: "table"
		}
	};
	const OWN = new Set([
		"row",
		"card",
		"node"
	]);
	const isRaw = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
	const textIn = (raw, key) => typeof raw[key] === "string" ? raw[key] : "";
	function listName(called, raw) {
		const title = textIn(raw, "title");
		const key = textIn(raw, "key");
		if (title) return `the ${called} "${title}"`;
		return key ? `the ${called} keyed "${key}"` : `a ${called} with no title`;
	}
	function unnamedRows(rows, table) {
		const places = [];
		let word = table ? "row" : "";
		rows.forEach((row, at) => {
			if (!isRaw(row) || !table && !OWN.has(row.type) || textIn(row, "id") !== "") return;
			word ||= row.type;
			const title = textIn(row, "title");
			places.push(title ? `${at + 1} ("${title}")` : `${at + 1}`);
		});
		return {
			word,
			places
		};
	}
	function joined(places) {
		const shown = places.slice(0, NAMED_AT_MOST);
		const more = places.length - shown.length;
		return more > 0 ? `${shown.join(", ")} and ${more} more` : `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}`;
	}
	function lineFor(list, rows, table) {
		if (!Array.isArray(rows)) return void 0;
		const { word, places } = unnamedRows(rows, table);
		if (places.length === 0) return void 0;
		if (places.length === 1) return `${list}: ${word} ${places[0]} has no id, so no app draws it: give it an id, a text unique in its list`;
		return `${list}: ${word}s ${joined(places)} have no id, so no app draws them: give each an id, a text unique in its list`;
	}
	function linesOf(type, node) {
		const holder = HOLDERS[type];
		const own = holder ? [lineFor(listName(holder.called, node), node[holder.rows], type === "table")] : [];
		const inSections = ((type === "list" || type === "grid") && Array.isArray(node.sections) ? node.sections : []).map((section) => isRaw(section) ? lineFor(listName(`${type}'s section`, section), section.items, false) : void 0);
		return [...own, ...inSections].filter((line) => line !== void 0);
	}
	function linesIn(value, lines) {
		if (Array.isArray(value)) {
			for (const item of value) linesIn(item, lines);
			return;
		}
		if (!isRaw(value)) return;
		lines.push(...linesOf(textIn(value, "type"), value));
		for (const key of Object.keys(value)) linesIn(value[key], lines);
	}
	function unnamedRowLines(nodes) {
		const lines = [];
		linesIn(nodes, lines);
		return lines;
	}
	// src/ui/runtime/mounts.ts
	const SETTLE = 25;
	const ERROR_LENGTH = 2e3;
	const mounts = new Map();
	var Root = class extends x {
		componentDidCatch(error) {
			this.props.holder.failure = error ?? new Error("a render threw");
			this.setState({ failed: true });
		}
		render() {
			return this.state?.failed ? null : this.props.children;
		}
	};
	const rootOf = (holder, answer) => k$1(Root, { holder }, toChild(answer));
	function errorOf(error) {
		const cut = (text) => Array.from(text).slice(0, ERROR_LENGTH).join("");
		const message = cut(error instanceof Error ? error.message : String(error)) || "a render threw";
		const stack = error instanceof Error && typeof error.stack === "string" ? cut(error.stack) : "";
		return stack ? {
			message,
			stack
		} : { message };
	}
	function sayOnce(said, level, id, text) {
		const line = `${id}: ${text}`;
		if (said.has(line)) return;
		said.add(line);
		sandbox.console[level](`${id}: ${text}`);
	}
	const OVER = {
		nodes: `the tree has more than ${UI_CAPS.nodes} nodes`,
		depth: `the tree is more than ${UI_CAPS.depth} lists deep`,
		handlers: `the tree has more than ${UI_CAPS.handlers} functions`,
		bytes: `the tree is more than ${UI_CAPS.bytes} characters of JSON`,
		canvases: `the tree has more than ${UI_CAPS.canvases} canvases`
	};
	function sayWhatIsLeftOut(said, id, read, ui) {
		if (read.newer && ui < 3) sayOnce(said, "info", id, `this app draws vocabulary ${ui}: what is newer shows as "needs a newer app" there`);
		if (read.droppedElement) sayOnce(said, "warn", id, "an element inside a plain object is not drawn: make its parent a component");
		for (const line of unnamedRowLines(read.nodes)) sayOnce(said, "warn", id, line);
	}
	function uiOf(context) {
		const ui = context?.client?.ui;
		return typeof ui === "number" ? ui : 3;
	}
	function settle() {
		for (let pass = 0; pass < SETTLE && renderPending(); pass++);
	}
	function readMount(mount) {
		try {
			const read = readDocument(mount.document, mount.ids, "handle", true);
			const text = JSON.stringify(shape(mount.target.kind, read.nodes, mount.document)) ?? "null";
			if (text.length > UI_CAPS.bytes) return new OverCap("bytes");
			return {
				text,
				read
			};
		} catch (error) {
			if (error instanceof OverCap) return error;
			mount.failure = error;
			return null;
		}
	}
	function push(mount, update) {
		if (mount.pushing) {
			const held = mount.waiting;
			mount.waiting = held && "tree" in held && !("tree" in update) && !("error" in update) ? {
				...held,
				...update
			} : update;
			return;
		}
		mount.pushing = true;
		callHost(MOUNT_PUSH, [{
			$mount: 1,
			mount: mount.id,
			...update
		}]).catch((error) => sandbox.console.warn(`${mount.target.id}: a push did not reach the app: ${errorOf(error).message}`)).finally(() => {
			mount.pushing = false;
			const next = mount.waiting;
			mount.waiting = null;
			if (next && mounts.get(mount.id) === mount) push(mount, next);
		});
	}
	function takeDown(mount) {
		const error = errorOf(mount.failure);
		sandbox.console.error(`${mount.target.id}: ${error.stack ?? error.message}`);
		mount.failure = null;
		mount.failed = true;
		try {
			Q(null, mount.document.root);
		} catch {}
		arm();
		return error;
	}
	function post(mount) {
		if (mount.failed) return;
		if (mount.failure !== null) return push(mount, { error: takeDown(mount) });
		if (mount.document.dirty) {
			mount.document.dirty = false;
			const read = readMount(mount);
			if (read === null) return push(mount, { error: takeDown(mount) });
			if (read instanceof OverCap) {
				if (mount.over !== read.cap) sandbox.console.warn(`${mount.target.id}: ${OVER[read.cap]}; the last one stays`);
				mount.over = read.cap;
			} else {
				mount.over = null;
				mount.table = read.read.table;
				sayWhatIsLeftOut(mount.said, mount.target.id, read.read, mount.ui);
				if (read.text !== mount.sent.text) {
					mount.n += 1;
					mount.sent = {
						text: read.text,
						ack: mount.ack
					};
					return push(mount, {
						n: mount.n,
						ack: mount.ack,
						tree: read.text
					});
				}
			}
		}
		if (mount.ack > mount.sent.ack) {
			mount.sent = {
				...mount.sent,
				ack: mount.ack
			};
			push(mount, { ack: mount.ack });
		}
	}
	onFlush(() => {
		for (const mount of mounts.values()) post(mount);
	});
	function sessionOf(value) {
		if (value === null || typeof value !== "object") return null;
		const raw = value;
		const mount = raw.mount;
		if (typeof mount !== "string" || mount === "" || mount.length > 80) return null;
		const whole = (part, least) => typeof part === "number" && Number.isSafeInteger(part) && part >= least;
		switch (raw.op) {
			case "mount":
			case "context":
			case "unmount": return {
				mount,
				op: raw.op
			};
			case "event": return whole(raw.handler, 1) && whole(raw.seq, 0) ? {
				mount,
				op: "event",
				handler: raw.handler,
				payload: raw.payload,
				seq: raw.seq
			} : null;
			case "tick": return whole(raw.canvas, 1) && whole(raw.tick, 1) && raw.frame !== null && typeof raw.frame === "object" ? {
				mount,
				op: "tick",
				canvas: raw.canvas,
				tick: raw.tick,
				frame: raw.frame
			} : null;
			default: return null;
		}
	}
	const sameTarget = (mount, target) => mount.target.kind === target.kind && mount.target.id === target.id;
	function newMount(id, target, held) {
		const ids = newHandlerIds();
		ids.next = held?.ids.next ?? 0;
		const ack = held?.ack ?? 0;
		return {
			id,
			target,
			document: createDocument(),
			ids,
			table: new Map(),
			n: held?.n ?? 0,
			ack,
			sent: {
				text: "",
				ack
			},
			failure: null,
			failed: false,
			over: null,
			ui: 3,
			said: new Set(),
			pushing: false,
			waiting: null
		};
	}
	function mountFor(session, target) {
		const held = mounts.get(session.mount);
		if (held && !sameTarget(held, target)) return "that mount is another target’s";
		if (held && !held.failed) return held;
		if (!held && mounts.size >= 16) return `a bundle holds at most 16 mounts: the app stops showing one first`;
		const mount = newMount(session.mount, target, held);
		mounts.set(mount.id, mount);
		return mount;
	}
	function mountAnswer(mount, element, context) {
		mount.ui = uiOf(context);
		try {
			Q(rootOf(mount, element), mount.document.root);
			settle();
		} catch (error) {
			mount.failure = error;
		}
		if (mount.failure !== null) return {
			$mount: 1,
			error: takeDown(mount)
		};
		mount.document.dirty = false;
		const read = readMount(mount);
		if (effectsWaiting()) arm();
		if (read === null) return {
			$mount: 1,
			error: takeDown(mount)
		};
		if (read instanceof OverCap) {
			sandbox.console.warn(`${mount.target.id}: ${OVER[read.cap]}${mount.n === 0 ? "" : "; the last one stays"}`);
			if (mount.n > 0) return {
				$mount: 1,
				ack: mount.ack
			};
			mount.failure = new Error(OVER[read.cap]);
			return {
				$mount: 1,
				error: takeDown(mount)
			};
		}
		mount.over = null;
		mount.table = read.read.table;
		sayWhatIsLeftOut(mount.said, mount.target.id, read.read, mount.ui);
		mount.n += 1;
		mount.sent = {
			text: read.text,
			ack: mount.ack
		};
		return {
			$mount: 1,
			n: mount.n,
			ack: mount.ack,
			tree: read.text
		};
	}
	const SAID_ONCE = new Set();
	async function sideOf(target) {
		if (target.side !== "shared") return target.side;
		return (await callHost("host.info", []))?.side === "server" ? "server" : "client";
	}
	async function once(target, element, context) {
		const document = createDocument();
		const holder = { failure: null };
		let read;
		let tree;
		try {
			holdingRenders(() => {
				Q(rootOf(holder, element), document.root);
				settle();
			});
			if (holder.failure !== null) throw holder.failure;
			read = readDocument(document, newHandlerIds(), "strip", false);
			tree = shape(target.kind, read.nodes, document);
		} finally {
			holdingRenders(() => Q(null, document.root));
			if (effectsWaiting()) {
				if (mounts.size === 0) runEffects();
				else arm();
			}
			if (mounts.size > 0) arm();
		}
		if (read.stripped > 0) {
			if (await sideOf(target) === "server") throw new SongstressError("not-available", "a function runs only in client code: on the server, give each handler (onPress, onChange and the rest) an action");
			sayOnce(SAID_ONCE, "warn", target.id, "a function runs only in a mounted target: this answer leaves it out");
		}
		sayWhatIsLeftOut(SAID_ONCE, target.id, read, uiOf(context));
		return tree;
	}
	async function present(target, element, context, session) {
		if (session === void 0 || session === null) return once(target, element, context);
		const read = sessionOf(session);
		if (!read || read.op !== "mount" && read.op !== "context") return {
			$mount: 1,
			error: { message: "the session is not one this runtime reads" }
		};
		const mount = mountFor(read, target);
		if (typeof mount === "string") return {
			$mount: 1,
			error: { message: mount }
		};
		return mountAnswer(mount, element, context);
	}
	function unmount(mount) {
		mounts.delete(mount.id);
		try {
			if (!mount.failed) Q(null, mount.document.root);
		} catch (error) {
			sandbox.console.error(`${mount.target.id}: a clean-up failed: ${errorOf(error).message}`);
		}
		flushNow();
	}
	async function event(mount, session) {
		const run = mount.failed ? void 0 : handlerAt(mount.table, session.handler);
		try {
			if (!run) return {
				$mount: 1,
				handled: false
			};
			const answer = await run(session.payload);
			return answer !== null && typeof answer === "object" && typeof answer.type === "string" ? {
				$mount: 1,
				handled: true,
				action: answer
			} : {
				$mount: 1,
				handled: true
			};
		} catch (error) {
			const said = errorOf(error);
			sandbox.console.error(`${mount.target.id}: a handler failed: ${said.stack ?? said.message}`);
			return {
				$mount: 1,
				handled: true
			};
		} finally {
			if (session.seq > 0) {
				mount.ack = Math.max(mount.ack, session.seq);
				arm();
			}
		}
	}
	async function dispatch(target, session) {
		const read = sessionOf(session);
		const mount = read ? mounts.get(read.mount) : void 0;
		if (!read || !mount || !sameTarget(mount, target)) return {
			$mount: 1,
			gone: true
		};
		if (read.op === "event") return event(mount, read);
		if (read.op === "tick" && !mount.failed);
		if (read.op === "unmount") unmount(mount);
		return { $mount: 1 };
	}
	function drawCanvas(mountId, canvas, context, frame) {
		const mount = mounts.get(mountId);
		const place = mount?.table.get(canvas);
		const draw = mount && place?.path.join(".") === "draw" ? handlerAt(mount.table, canvas) : void 0;
		if (!draw) return false;
		draw(context, frame);
		return true;
	}
	// src/ui/runtime/element.ts
	const KEY = "$key";
	function host(type, props, children) {
		return stamped(k$1(type === "$" ? "$" : `s-${type}`, { p: props }, toChild(children)));
	}
	function stamped(element) {
		element[UI_RUNTIME] = RUNTIME;
		return element;
	}
	function slot(name, children, options = {}) {
		if (children === void 0 || children === null) return null;
		return k$1("$slot", { p: {
			name,
			one: options.one === true,
			deeper: options.deeper === true,
			uncounted: options.uncounted === true,
			some: options.some === true
		} }, toChild(children));
	}
	const blocks = (children) => slot("children", children ?? [], { deeper: true });
	function own(props, ...left) {
		const out = {};
		for (const [name, value] of Object.entries(props)) if (name !== "children" && name !== KEY && !left.includes(name)) out[name] = value;
		const key = props[KEY];
		if (typeof key === "string") out.key = Array.from(key).slice(0, UI_CAPS.key).join("");
		return out;
	}
	function component(render) {
		return ours(render);
	}
	function jsx(type, props, key) {
		const { children, ...rest } = props ?? {};
		if (key !== void 0) {
			rest.key = key;
			if (isOurs(type)) rest[KEY] = String(key);
		}
		const made = typeof type === "function" && type !== $ && !isOurs(type) ? wrapped(type) : type;
		if (children === void 0) return stamped(k$1(made, rest));
		return stamped(k$1(made, rest, made === $ ? toChild(children) : children));
	}
	const jsxs = jsx;
	const RUNTIME = {
		isElement: r$1,
		present,
		dispatch,
		flush: flushNow,
		draw: drawCanvas
	};
	const global = globalThis;
	if (!Array.isArray(global[UI_RUNTIME])) global[UI_RUNTIME] = [];
	global[UI_RUNTIME].push(RUNTIME);
	// src/ui/components/layout.ts
	const Stack = component((props) => host("stack", own(props), blocks(props.children)));
	const HStack = component((props) => host("stack", {
		...own(props),
		direction: "horizontal"
	}, blocks(props.children)));
	const Box = component((props) => host("box", own(props), blocks(props.children)));
	const Section = component((props) => host("section", own(props), blocks(props.children)));
	// src/ui/components/content.ts
	function wordsOf(children) {
		if (Array.isArray(children)) return children.map(wordsOf).join("");
		return typeof children === "string" || typeof children === "number" ? String(children) : "";
	}
	const said = (props) => props.children === void 0 ? props.text ?? "" : wordsOf(props.children);
	const Text = component((props) => host("text", {
		...own(props, "text"),
		text: said(props)
	}));
	const Badge = component((props) => host("badge", {
		...own(props, "text"),
		text: said(props)
	}));
	const Progress = component((props) => host("progress", own(props)));
	// src/ui/components/controls.ts
	const Button = component((props) => host("button", {
		...own(props, "onPress"),
		action: props.onPress
	}));
	const Switch = component((props) => host("switch", own(props)));
	const Slider = component((props) => host("slider", own(props)));
	const Select = component((props) => host("select", own(props)));
	// src/ui/components/collections.ts
	const ITEM_PARTS = [
		"onPress",
		"leading",
		"trailing",
		"badge",
		"menu"
	];
	function itemParts(props) {
		return [
			slot("leading", props.leading, { one: true }),
			slot("trailing", props.trailing, { one: true }),
			slot("badge", props.badge, {
				one: true,
				uncounted: true
			}),
			slot("menu", props.menu)
		];
	}
	const List = component((props) => {
		const empty = props.emptyTitle ? {
			title: props.emptyTitle,
			text: props.emptyText,
			icon: props.emptyIcon
		} : void 0;
		return host("list", {
			...own(props, "emptyTitle", "emptyText", "emptyIcon"),
			empty
		}, slot("items", props.children ?? [], { deeper: true }));
	});
	const ListItem = component((props) => host("row", {
		...own(props, ...ITEM_PARTS),
		action: props.onPress
	}, itemParts(props)));
	// src/ui/hooks.ts
	const askedBefore = n.__h;
	n.__h = (component, index, type) => {
		if (!component) throw new Error("A hook of songstress/ui ran outside a component this copy of songstress/ui renders: call it in a component’s body. In a test, vi.resetModules makes a second copy, and each renders only its own components: mount what the entry registered (host.mount), not an element of the test’s own around one of the entry’s components.");
		askedBefore?.(component, index, type);
	};
	function useState(initial) {
		return d(initial);
	}
	function useEffect(effect, deps) {
		A(effect, deps);
	}
	function useMemo(make, deps) {
		return w(make, deps);
	}
	// src/test/components.server.tsx
	const PRESETS = [
		15,
		30,
		45,
		60
	];
	const run = (command, input) => input === void 0 ? {
		type: "invoke",
		command
	} : {
		type: "invoke",
		command,
		input
	};
	let effectsRan = 0;
	function SleepTimer({ minutes, left, history }) {
		const [fade] = useState("gentle");
		useEffect(() => {
			effectsRan += 1;
		});
		const total = minutes * 60;
		const label = useMemo(() => left === null ? "Off" : `${Math.ceil(left / 60)} min left`, [left]);
		return jsxs(Stack, {
			gap: "large",
			padding: "medium",
			children: [
				jsxs(HStack, {
					gap: "small",
					align: "center",
					justify: "between",
					children: [jsx(Text, {
						style: "title",
						children: "Sleep timer"
					}), jsx(Badge, {
						tone: left === null ? "muted" : "accent",
						children: label
					})]
				}),
				left !== null && jsx(Progress, {
					value: 1 - left / total,
					label: "Time gone"
				}),
				jsxs(Section, {
					title: "Stop the music in",
					children: [
						jsx(Slider, {
							label: "Minutes",
							value: minutes,
							minimum: 5,
							maximum: 120,
							step: 5,
							onChange: run("minutes")
						}),
						jsx(HStack, {
							gap: "small",
							children: PRESETS.map((preset) => jsx(Button, {
								title: `${preset} min`,
								emphasis: preset === minutes ? "primary" : "secondary",
								onPress: run("minutes", { value: preset })
							}, preset))
						}),
						jsx(Switch, {
							label: "Wait for the song to end",
							value: false,
							onChange: run("end-of-song")
						}),
						jsx(Select, {
							label: "Fade",
							value: fade,
							options: [
								{
									value: "none",
									title: "None"
								},
								{
									value: "gentle",
									title: "Gentle"
								},
								{
									value: "long",
									title: "Long"
								}
							],
							onChange: run("fade")
						})
					]
				}),
				jsx(Box, {
					variant: "inset",
					children: jsx(Button, {
						title: left === null ? "Start" : "Start again",
						icon: "timer",
						emphasis: "primary",
						onPress: run("start")
					})
				}),
				jsx(List, {
					title: "Lately",
					children: history.map((entry) => jsx(ListItem, {
						id: entry.at,
						title: `${entry.minutes} minutes`,
						subtitle: entry.at.slice(0, 10),
						icon: "history",
						onPress: run("minutes", { value: entry.minutes })
					}, entry.at))
				})
			]
		});
	}
	function Nested({ depth }) {
		return depth === 0 ? jsx(Text, { children: "the bottom" }) : jsx(Box, { children: jsx(Nested, { depth: depth - 1 }) });
	}
	serverApi.ui.pages.register("components", async (context) => {
		const info = await serverApi.host.info();
		const history = [{
			minutes: 30,
			at: "2026-11-20T22:00:00Z"
		}, {
			minutes: 45,
			at: "2026-11-21T22:30:00Z"
		}];
		const minutes = Number(context.params.minutes ?? 30);
		const left = context.params.left === void 0 ? null : Number(context.params.left);
		return info.side === "server" ? jsx(SleepTimer, {
			minutes,
			left,
			history
		}) : jsx(Text, { children: "not the server" });
	});
	serverApi.ui.pages.register("effects", () => ({
		type: "detail",
		children: [{
			type: "text",
			text: `effects ${effectsRan}`
		}]
	}));
	serverApi.ui.pages.register("deep", (context) => jsx(Nested, { depth: Number(context.params.depth ?? 1) }));
})();

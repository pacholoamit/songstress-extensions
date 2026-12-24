// Written by "pnpm --dir packages/extensions fixtures:record" from examples/tunelog/src/server.ts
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
	// examples/tunelog/src/server.ts
	const tunelog = {
		nowPlaying: (request) => serverApi.net.fetch("https://api.tunelog.example/v1/now-playing", request),
		listens: (request) => serverApi.net.fetch("https://api.tunelog.example/v1/listens", request),
		profile: (request) => serverApi.net.fetch("https://api.tunelog.example/v1/me", request)
	};
	function signed(token, body) {
		return {
			method: body ? "POST" : "GET",
			headers: {
				authorization: `Bearer ${token}`,
				"content-type": "application/json"
			},
			body: body ? JSON.stringify(body) : void 0
		};
	}
	const named = (song) => ({
		title: song.title,
		artist: song.artist,
		album: song.album
	});
	serverApi.hooks.onPlay(async (song, play) => {
		const member = { userId: play.userId };
		const token = await serverApi.settings.get("token", member);
		const wanted = await serverApi.settings.get("nowPlaying", member);
		if (token && wanted !== false) await tunelog.nowPlaying(signed(token, named(song)));
	});
	serverApi.hooks.onScrobble(async (song, play) => {
		const member = { userId: play.userId };
		const token = await serverApi.settings.get("token", member);
		if (!token) return;
		const listens = [...await serverApi.storage.get("waiting", member) ?? [], {
			...named(song),
			playedAt: play.playedAt
		}];
		const answer = await tunelog.listens(signed(token, { listens })).catch(() => null);
		const sent = answer !== null && answer.status < 300;
		await serverApi.storage.set("waiting", sent ? [] : listens.slice(-500), member);
	});
	serverApi.commands.register("test-connection", async (_input, context) => {
		const token = await serverApi.settings.get("token", { userId: context.userId });
		const connected = (token ? await tunelog.profile(signed(token)).catch(() => null) : null)?.status === 200;
		return { action: {
			type: "toast",
			message: connected ? "Tunelog is connected." : "Tunelog did not accept the token.",
			tone: connected ? "success" : "danger"
		} };
	});
})();

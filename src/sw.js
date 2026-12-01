// Service worker de Bacchus : l'appli fonctionne hors ligne, en soirée sans réseau.
// Les deux valeurs ci-dessous sont remplies à la construction (vite.config.ts).
const VERSION = "__VERSION__";
const FICHIERS = __FICHIERS__;
const CACHE = `bacchus-${VERSION}`;

self.addEventListener("install", (e) => {
	e.waitUntil(
		caches
			.open(CACHE)
			.then((c) => c.addAll(FICHIERS))
			.then(() => self.skipWaiting()),
	);
});

self.addEventListener("activate", (e) => {
	e.waitUntil(
		(async () => {
			for (const cle of await caches.keys()) if (cle.startsWith("bacchus-") && cle !== CACHE) await caches.delete(cle);
			await self.clients.claim();
		})(),
	);
});

self.addEventListener("fetch", (e) => {
	const requete = e.request;
	if (requete.method !== "GET" || new URL(requete.url).origin !== self.location.origin) return;
	e.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);
			if (requete.mode === "navigate") return (await cache.match("./")) || fetch(requete);
			return (await cache.match(requete, { ignoreSearch: true })) || fetch(requete);
		})(),
	);
});

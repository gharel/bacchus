import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

function lister(dossier: string): string[] {
	return readdirSync(dossier).flatMap((nom) => {
		const chemin = join(dossier, nom);
		return statSync(chemin).isDirectory() ? lister(chemin) : [chemin];
	});
}

// Service worker écrit après la construction (comme Horizon) : liste exacte des fichiers à garder
// hors ligne, version tirée de leur contenu. Polices : sous-ensembles latins seulement.
function serviceWorker(): Plugin {
	let sortie = "dist";
	return {
		name: "bacchus-service-worker",
		apply: "build",
		configResolved(config) {
			sortie = resolve(config.root, config.build.outDir);
		},
		closeBundle() {
			const fichiers = lister(sortie)
				.map((f) => relative(sortie, f).replaceAll("\\", "/"))
				.filter((f) => f !== "sw.js" && !f.endsWith(".map") && !/inter-(cyrillic|greek|vietnamese)/.test(f))
				.sort();
			const empreinte = createHash("sha256");
			for (const f of fichiers) empreinte.update(f).update(readFileSync(join(sortie, f)));
			const code = readFileSync(resolve("src/sw.js"), "utf8")
				.replace('"__VERSION__"', JSON.stringify(empreinte.digest("hex").slice(0, 12)))
				.replace("__FICHIERS__", JSON.stringify(["./", ...fichiers.filter((f) => f !== "index.html")]));
			writeFileSync(join(sortie, "sw.js"), code);
		},
	};
}

// https://vite.dev/config/
export default defineConfig({
	plugins: [react(), tailwindcss(), serviceWorker()],
	base: "/bacchus/",
	define: { __APP_VERSION__: JSON.stringify((JSON.parse(readFileSync("package.json", "utf8")) as { version: string }).version) },
	test: { include: ["src/**/*.test.ts"] },
});

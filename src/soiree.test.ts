import { describe, expect, it } from "vitest";
import { fmtDuree, fmtFourchetteTaux, fmtHeure, fmtVerres, lireNombre } from "./format";
import { PRESETS, ajouterBoisson, ecrireMemoire, lireMemoire, nomBoisson, nomCourt } from "./soiree";
import type { Drink } from "./types";

const t0 = new Date(2026, 11, 2, 20, 0).getTime();
const pinte = PRESETS[2];

describe("ajout de boissons", () => {
	it("la même boisson dans les 2 minutes rejoint sa ligne", () => {
		let s: Drink[] = [];
		s = ajouterBoisson(s, pinte, t0).boissons;
		s = ajouterBoisson(s, pinte, t0 + 60_000).boissons;
		expect(s).toHaveLength(1);
		expect(s[0].quantity).toBe(2);
		expect(s[0].time).toBe(t0);
	});
	it("plus tard, ou une autre boisson : une nouvelle ligne", () => {
		let s: Drink[] = [];
		s = ajouterBoisson(s, pinte, t0).boissons;
		s = ajouterBoisson(s, pinte, t0 + 3 * 60_000).boissons;
		s = ajouterBoisson(s, PRESETS[5], t0 + 3 * 60_000).boissons;
		expect(s.map((d) => d.quantity)).toEqual([1, 1, 1]);
	});
	it("le nom suit les valeurs", () => {
		expect(nomBoisson(pinte)).toBe("Bière 50 cL · 5 %");
		expect(nomBoisson({ ...pinte, volumeMl: 330 })).toBe("Bière 33 cL · 5 %");
		expect(nomCourt(PRESETS[8])).toBe("Pastis 2 cL");
		expect(nomBoisson({ kind: "autre", volumeMl: 125, abv: 12.5 })).toBe("Boisson 12,5 cL · 12,5 %");
	});
});

describe("mémoire sur l'appareil", () => {
	const profil = { sex: "female" as const, weight: 60, probatoire: true };
	const boissons: Drink[] = [{ id: "a", kind: "vin", volumeMl: 120, abv: 12, quantity: 2, time: t0 }];

	it("relit ce qui a été écrit", () => {
		expect(lireMemoire(ecrireMemoire({ profil, boissons }), t0 + 3_600_000)).toEqual({ profil, boissons });
	});
	it("efface les boissons 24 h après la dernière, garde le profil", () => {
		expect(lireMemoire(ecrireMemoire({ profil, boissons }), t0 + 25 * 3_600_000)).toEqual({ profil, boissons: [] });
	});
	it("ignore ce qui est abîmé", () => {
		expect(lireMemoire(null, t0)).toBeNull();
		expect(lireMemoire("{", t0)).toBeNull();
		const m = lireMemoire(JSON.stringify({ profil: { sex: "x", weight: 900 }, boissons: [{ id: 1 }, ...boissons] }), t0);
		expect(m).toEqual({ profil: { sex: null, weight: null, probatoire: false }, boissons });
	});
});

describe("mise en forme", () => {
	it("heures, durées, fourchettes, verres", () => {
		expect(fmtHeure(new Date(2026, 11, 3, 0, 5).getTime())).toBe("0 h 05");
		expect(fmtDuree(45 * 60_000)).toBe("45 min");
		expect(fmtDuree(125 * 60_000)).toBe("2 h 05");
		expect(fmtFourchetteTaux(0.72, 0.95)).toBe("0,72 à 0,95 g/L");
		expect(fmtFourchetteTaux(0.391, 0.389)).toBe("0,39 g/L");
		expect(fmtVerres(1.97)).toBe("2,0 verres standard");
		expect(fmtVerres(1.5)).toBe("1,5 verre standard");
	});
	it("nombres saisis avec virgule ou point", () => {
		expect(lireNombre("1,5")).toBe(1.5);
		expect(lireNombre(" 70 ")).toBe(70);
		expect(lireNombre("abc")).toBeNull();
	});
});

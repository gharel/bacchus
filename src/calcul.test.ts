import { describe, expect, it } from "vitest";
import { HEURE, MINUTE, airExpire, arrondi2, courbe, estimer, grammes, lireHeure, niveauDe, tauxA, verresStandard } from "./calcul";
import type { Drink, Profile } from "./types";

// Le 2 décembre 2026, heure locale
const a = (h: number, min = 0, jour = 2) => new Date(2026, 11, jour, h, min).getTime();
let n = 0;
const biere = (time: number, quantity = 1): Drink => ({ id: `b${n++}`, kind: "biere", volumeMl: 500, abv: 5, quantity, time });
const vin = (time: number): Drink => ({ id: `v${n++}`, kind: "vin", volumeMl: 120, abv: 12, quantity: 1, time });
const homme75: Profile = { sex: "male", weight: 75, probatoire: false };
const femme60: Profile = { sex: "female", weight: 60, probatoire: false };

describe("alcool pur", () => {
	it("volume × degré × 0,789, multiplié par la quantité", () => {
		expect(grammes({ volumeMl: 500, abv: 5, quantity: 1 })).toBeCloseTo(19.725, 3);
		expect(grammes({ volumeMl: 500, abv: 5, quantity: 3 })).toBeCloseTo(59.175, 3);
	});
	it("verre standard de 10 g et air expiré à moitié", () => {
		expect(verresStandard(19.725)).toBeCloseTo(1.97, 2);
		expect(airExpire(0.5)).toBe(0.25);
	});
});

describe("taux dans le temps", () => {
	it("une boisson : dose ÷ (poids × r), puis − β par heure", () => {
		const b = [biere(a(20))];
		expect(tauxA(b, a(20), 51, 0.15)).toBeCloseTo(0.3868, 4);
		expect(tauxA(b, a(21), 51, 0.15)).toBeCloseTo(0.2368, 4);
		expect(tauxA(b, a(19), 51, 0.15)).toBe(0);
	});

	it("une pause ne rembourse rien : le taux ne passe pas sous 0 entre deux verres", () => {
		// 1 bière à 18 h, 3 à 23 h, il est 23 h 30 : l'ancien calcul donnait 0,72 g/L
		const soiree = [biere(a(18)), biere(a(23), 3)];
		const e = estimer(soiree, homme75, a(23, 30))!;
		expect(arrondi2(e.rapide.taux)).toBe(1.09);
		expect((e.rapide.sousSeuil - a(23, 30)) / MINUTE).toBeCloseTo(234, 0); // 3 h 54
	});

	it("sans pause, l'heure des verres ne change rien (élimination constante)", () => {
		const etale = estimer([biere(a(20)), biere(a(21)), biere(a(22))], homme75, a(23))!;
		const groupe = estimer([biere(a(20), 3)], homme75, a(23))!;
		expect(etale.rapide.taux).toBeCloseTo(groupe.rapide.taux, 10);
	});

	it("fourchette : élimination de 0,15 (rapide) à 0,10 g/L/h (lente)", () => {
		// Femme de 60 kg, une bière et deux vins, 1 h plus tard
		const e = estimer([biere(a(22)), vin(a(22)), vin(a(22))], femme60, a(23))!;
		expect(arrondi2(e.rapide.taux)).toBe(1.14);
		expect(arrondi2(e.lente.taux)).toBe(1.19);
		expect(Math.round((e.rapide.sousSeuil - a(23)) / MINUTE)).toBe(255); // 4 h 15
		expect(Math.round((e.lente.sousSeuil - a(23)) / MINUTE)).toBe(412); // 6 h 52
		expect(e.lente.aZero).toBeGreaterThan(e.rapide.aZero);
		expect(e.niveau).toBe("delit");
	});

	it("le pic est le plus haut point de la soirée", () => {
		const e = estimer([biere(a(18)), biere(a(23), 3)], homme75, a(23, 30))!;
		expect(e.rapide.picA).toBe(a(23));
		expect(e.rapide.pic).toBeCloseTo(59.175 / 51, 4);
	});

	it("une boisson ajoutée après le dernier rafraîchissement de l'horloge compte", () => {
		const e = estimer([biere(a(23, 0) + 20_000)], homme75, a(23))!;
		expect(e.rapide.taux).toBeGreaterThan(0.38);
	});

	it("rien sans sexe, sans poids ou sans boisson", () => {
		expect(estimer([biere(a(20))], { ...homme75, sex: null }, a(21))).toBeNull();
		expect(estimer([biere(a(20))], { ...homme75, weight: null }, a(21))).toBeNull();
		expect(estimer([], homme75, a(21))).toBeNull();
	});
});

describe("seuils", () => {
	it("jugés sur le taux affiché : 0,496 s'affiche 0,50 et attend au moins une minute", () => {
		// 0,496 g/L pour 51 L : 25,296 g d'alcool pur
		const b: Drink = { id: "x", kind: "autre", volumeMl: 25.296 / 0.789 / 0.05, abv: 5, quantity: 1, time: a(23) };
		const e = estimer([b], homme75, a(23))!;
		expect(e.niveau).toBe("interdit");
		expect(e.rapide.sousSeuil - a(23)).toBe(MINUTE);
	});
	it("déjà sous le seuil : maintenant", () => {
		const e = estimer([biere(a(23))], homme75, a(23))!;
		expect(e.rapide.sousSeuil).toBe(a(23));
		expect(e.niveau).toBe("vigilance");
	});
	it("permis probatoire : seuil de 0,2 g/L", () => {
		const e = estimer([biere(a(23))], { ...homme75, probatoire: true }, a(23))!;
		expect(e.seuil).toBe(0.2);
		expect(e.niveau).toBe("interdit");
		expect(Math.round((e.rapide.sousSeuil - a(23)) / MINUTE)).toBe(75); // 0,3868 → 0,2 en 1 h 15
	});
	it("paliers 0,2, seuil et 0,8", () => {
		expect(niveauDe(0, 0.5)).toBe("aucun");
		expect(niveauDe(0.004, 0.5)).toBe("aucun");
		expect(niveauDe(0.19, 0.5)).toBe("sous");
		expect(niveauDe(0.2, 0.5)).toBe("vigilance");
		expect(niveauDe(0.5, 0.5)).toBe("interdit");
		expect(niveauDe(0.8, 0.5)).toBe("delit");
		expect(niveauDe(0.3, 0.2)).toBe("interdit");
	});
});

describe("courbe", () => {
	it("monte à chaque boisson, descend, reste à 0 pendant la pause", () => {
		const points = courbe([biere(a(18)), biere(a(23), 3)], 51, 0.15, a(23, 30));
		expect(points[0]).toEqual({ t: a(18), v: 0 });
		expect(points[1].v).toBeCloseTo(0.3868, 4);
		const zero = points[2];
		expect(zero.v).toBe(0);
		expect((zero.t - a(18)) / HEURE).toBeCloseTo(0.3868 / 0.15, 3);
		expect(points[3]).toEqual({ t: a(23), v: 0 });
		expect(points[4].v).toBeCloseTo(1.1603, 4);
		expect(points.at(-1)!.t).toBe(a(23, 30));
		expect(points.at(-1)!.v).toBeCloseTo(1.0853, 4);
	});
});

describe("heure saisie", () => {
	it("dernière occurrence passée", () => {
		expect(lireHeure("12:00", a(13))).toBe(a(12));
		expect(lireHeure("23:00", a(0, 30, 3))).toBe(a(23, 0, 2)); // la veille au soir
		expect(lireHeure("9:05", a(13))).toBe(a(9, 5));
	});
	it("jusqu'à une heure d'avance : maintenant", () => {
		expect(lireHeure("23:40", a(23, 30))).toBe(a(23, 30));
		expect(lireHeure("23:40", a(22))).toBe(a(23, 40, 1)); // plus d'une heure d'avance : la veille
	});
	it("refuse ce qui n'est pas une heure", () => {
		expect(lireHeure("", a(13))).toBeNull();
		expect(lireHeure("24:00", a(13))).toBeNull();
		expect(lireHeure("ab:cd", a(13))).toBeNull();
	});
});

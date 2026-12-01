// Calcul du taux d'alcoolémie (formule de Widmark), sans dépendance à l'interface.
// Chaque boisson compte en entier dès son heure ; le taux baisse ensuite d'une vitesse constante,
// sans jamais passer sous 0 (une pause entre deux verres ne « rembourse » donc rien).
import { AVANCE_MAX_MS, BETA, BETA_LENTE, ETHANOL_DENSITY, LEGAL_LIMIT, R_FEMALE, R_MALE, SEUIL_DELIT, SEUIL_PROBATOIRE, VERRE_STANDARD_G } from "./constants";
import type { Drink, Profile, Sex } from "./types";

export const MINUTE = 60_000;
export const HEURE = 3_600_000;

type Dose = Pick<Drink, "volumeMl" | "abv" | "quantity">;
type Prise = Dose & Pick<Drink, "time">;

/** Grammes d'alcool pur d'une ligne : volume × degré × densité, multiplié par la quantité. */
export const grammes = (d: Dose) => d.volumeMl * (d.abv / 100) * ETHANOL_DENSITY * d.quantity;
export const grammesTotal = (boissons: Dose[]) => boissons.reduce((s, d) => s + grammes(d), 0);
export const verresStandard = (g: number) => g / VERRE_STANDARD_G;
/** Équivalent dans l'air expiré : 0,5 g/L de sang = 0,25 mg/L d'air. */
export const airExpire = (gL: number) => gL / 2;
/** Arrondi au centième, celui de l'affichage : les seuils se jugent sur le taux affiché. */
export const arrondi2 = (n: number) => Math.round(n * 100) / 100;
export const coefficient = (sex: Sex) => (sex === "male" ? R_MALE : R_FEMALE);
export const seuilApplicable = (probatoire: boolean) => (probatoire ? SEUIL_PROBATOIRE : LEGAL_LIMIT);

const chronologique = (boissons: Prise[]) => [...boissons].sort((a, b) => a.time - b.time);

/** Taux (g/L) à l'instant t. masseEau = poids × r, en litres. Les boissons après t ne comptent pas. */
export function tauxA(boissons: Prise[], t: number, masseEau: number, beta: number): number {
	let taux = 0;
	let depuis: number | null = null;
	for (const d of chronologique(boissons)) {
		if (d.time > t) break;
		if (depuis !== null) taux = Math.max(0, taux - (beta * (d.time - depuis)) / HEURE);
		taux += grammes(d) / masseEau;
		depuis = d.time;
	}
	return depuis === null ? 0 : Math.max(0, taux - (beta * (t - depuis)) / HEURE);
}

export interface Point {
	t: number;
	v: number; // g/L
}

/** Points exacts de la courbe, du premier verre à fin : montée verticale à chaque boisson, descente en ligne droite, palier à 0. */
export function courbe(boissons: Prise[], masseEau: number, beta: number, fin: number): Point[] {
	const prises = chronologique(boissons);
	if (!prises.length) return [];
	const points: Point[] = [{ t: prises[0].time, v: 0 }];
	let taux = 0;
	let depuis = prises[0].time;
	const descendre = (jusqua: number) => {
		const zero = depuis + (taux / beta) * HEURE;
		if (zero < jusqua) {
			if (taux > 0) points.push({ t: zero, v: 0 });
			taux = 0;
		} else taux -= (beta * (jusqua - depuis)) / HEURE;
		points.push({ t: jusqua, v: taux });
		depuis = jusqua;
	};
	for (const d of prises) {
		if (d.time > depuis) descendre(d.time);
		taux += grammes(d) / masseEau;
		points.push({ t: d.time, v: taux });
	}
	if (fin > depuis) descendre(fin);
	return points;
}

export interface Scenario {
	beta: number; // g/L/h
	taux: number; // g/L maintenant
	sousSeuil: number; // instant où le taux affiché repasse sous le seuil (maintenant s'il y est déjà)
	aZero: number; // instant où le taux affiché vaut 0
	pic: number; // g/L, le plus haut de la soirée
	picA: number;
}

export type Niveau = "aucun" | "sous" | "vigilance" | "interdit" | "delit";

export interface Estimation {
	maintenant: number;
	seuil: number; // g/L
	masseEau: number; // L
	grammes: number;
	rapide: Scenario; // élimination de 0,15 g/L/h : le taux le plus bas
	lente: Scenario; // élimination de 0,10 g/L/h : le taux le plus haut
	niveau: Niveau; // jugé sur le taux le plus haut
}

function scenario(boissons: Prise[], masseEau: number, beta: number, seuil: number, t: number): Scenario {
	const taux = tauxA(boissons, t, masseEau, beta);
	const affiche = arrondi2(taux);
	// Au moins une minute quand le taux affiché atteint le seuil (0,496 s'affiche « 0,50 »)
	const sousSeuil = affiche >= seuil ? t + Math.max(MINUTE, ((taux - seuil) / beta) * HEURE) : t;
	const aZero = affiche > 0 ? t + Math.max(MINUTE, (taux / beta) * HEURE) : t;
	let pic = 0;
	let picA = t;
	for (const p of courbe(boissons, masseEau, beta, t)) {
		if (p.v > pic) {
			pic = p.v;
			picA = p.t;
		}
	}
	return { beta, taux, sousSeuil, aZero, pic, picA };
}

export function niveauDe(tauxHaut: number, seuil: number): Niveau {
	const h = arrondi2(tauxHaut);
	if (h === 0) return "aucun";
	if (h >= SEUIL_DELIT) return "delit";
	if (h >= seuil) return "interdit";
	if (h >= SEUIL_PROBATOIRE) return "vigilance";
	return "sous";
}

/** null tant que le sexe, le poids ou les boissons manquent. */
export function estimer(boissons: Drink[], profil: Profile, maintenant: number): Estimation | null {
	if (!profil.sex || profil.weight === null || !boissons.length) return null;
	// Une boisson ajoutée entre deux rafraîchissements de l'horloge compte quand même
	const t = Math.max(maintenant, ...boissons.map((d) => d.time));
	const masseEau = profil.weight * coefficient(profil.sex);
	const seuil = seuilApplicable(profil.probatoire);
	const rapide = scenario(boissons, masseEau, BETA, seuil, t);
	const lente = scenario(boissons, masseEau, BETA_LENTE, seuil, t);
	return { maintenant: t, seuil, masseEau, grammes: grammesTotal(boissons), rapide, lente, niveau: niveauDe(lente.taux, seuil) };
}

/**
 * Heure « HH:MM » saisie → instant : sa dernière occurrence passée.
 * Une heure à venir de moins d'une heure (un arrondi) vaut maintenant ; plus loin, c'est la veille.
 */
export function lireHeure(hhmm: string, maintenant: number): number | null {
	const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
	if (!m) return null;
	const h = Number(m[1]);
	const min = Number(m[2]);
	if (h > 23 || min > 59) return null;
	const d = new Date(maintenant);
	d.setHours(h, min, 0, 0);
	if (d.getTime() <= maintenant) return d.getTime();
	if (d.getTime() - maintenant <= AVANCE_MAX_MS) return maintenant;
	d.setDate(d.getDate() - 1);
	d.setHours(h, min, 0, 0);
	return d.getTime();
}

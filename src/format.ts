// Mise en forme française : virgule décimale, espaces insécables entre un nombre et son unité.
export const NBSP = " ";

export const fmt = (n: number, d = 2) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: d, minimumFractionDigits: d }).format(n);
export const fmtTaux = (gL: number) => `${fmt(gL, 2)}${NBSP}g/L`;
export const fmtGrammes = (g: number) => `${fmt(g, 1)}${NBSP}g`;
// Pluriel à partir de 2, jugé sur la valeur affichée (1,97 s'affiche « 2,0 verres »)
export const fmtVerres = (v: number) => `${fmt(v, 1)}${NBSP}${Math.round(v * 10) >= 20 ? "verres" : "verre"} standard`;

const deuxChiffres = (n: number) => n.toString().padStart(2, "0");

/** Heure d'horloge : « 23 h 05 », « 0 h 15 ». */
export function fmtHeure(t: number) {
	const d = new Date(t);
	return `${d.getHours()}${NBSP}h${NBSP}${deuxChiffres(d.getMinutes())}`;
}

/** Valeur d'un champ <input type="time"> : « 23:05 ». */
export function valeurHeure(t: number) {
	const d = new Date(t);
	return `${deuxChiffres(d.getHours())}:${deuxChiffres(d.getMinutes())}`;
}

/** Durée arrondie à la minute : « 45 min », « 2 h 05 », « 1 234 h 05 ». */
export function fmtDuree(ms: number) {
	const minutes = Math.max(0, Math.round(ms / 60_000));
	if (minutes < 60) return `${minutes}${NBSP}min`;
	return `${fmt(Math.floor(minutes / 60), 0)}${NBSP}h${NBSP}${deuxChiffres(minutes % 60)}`;
}

/** Deux bornes : une seule valeur si elles s'affichent pareil, sinon « a à b ». */
export function fourchette(a: string, b: string) {
	return a === b ? a : `${a} à ${b}`;
}

/** « 0,72 à 0,95 g/L » : l'unité une seule fois. */
export function fmtFourchetteTaux(bas: number, haut: number) {
	const a = fmt(bas, 2);
	const b = fmt(haut, 2);
	return `${fourchette(a, b)}${NBSP}g/L`;
}

/** Nombres saisis en texte : virgule ou point, espaces ignorés ; null si ce n'est pas un nombre. */
export function lireNombre(texte: string): number | null {
	const t = texte.replace(/\s/g, "").replace(",", ".");
	if (!/^-?\d*\.?\d*$/.test(t) || !/\d/.test(t)) return null;
	return Number(t);
}

export const ecrireNombre = (n: number | null) => (n === null ? "" : new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2, useGrouping: false }).format(n));

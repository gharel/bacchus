// La soirée : boissons proposées, ajout avec regroupement, et mémoire facultative sur l'appareil.
import { FUSION_MS, MEMOIRE_MS, QUANTITE_MAX, WEIGHT_MAX, WEIGHT_MIN } from "./constants";
import { NBSP, fmt } from "./format";
import type { Drink, DrinkKind, Profile } from "./types";

export const NOMS: Record<DrinkKind, string> = {
	biere: "Bière",
	"biere-forte": "Bière forte",
	cidre: "Cidre",
	vin: "Vin",
	champagne: "Champagne",
	cocktail: "Cocktail",
	pastis: "Pastis",
	fort: "Alcool fort",
	autre: "Boisson",
};

export type Modele = Pick<Drink, "kind" | "volumeMl" | "abv">;

export const PRESETS: Modele[] = [
	{ kind: "biere", volumeMl: 250, abv: 5 },
	{ kind: "biere", volumeMl: 330, abv: 5 },
	{ kind: "biere", volumeMl: 500, abv: 5 },
	{ kind: "biere-forte", volumeMl: 330, abv: 8 },
	{ kind: "cidre", volumeMl: 250, abv: 5 },
	{ kind: "vin", volumeMl: 120, abv: 12 },
	{ kind: "champagne", volumeMl: 120, abv: 12 },
	{ kind: "cocktail", volumeMl: 200, abv: 10 },
	{ kind: "pastis", volumeMl: 20, abv: 45 },
	{ kind: "fort", volumeMl: 40, abv: 40 },
];
export const AUTRE: Modele = { kind: "autre", volumeMl: 250, abv: 5 };

const cl = (volumeMl: number) => `${fmt(volumeMl / 10, volumeMl % 10 ? 1 : 0)}${NBSP}cL`;
/** « Bière 50 cL » : le nom d'un bouton d'ajout. */
export const nomCourt = (m: Modele) => `${NOMS[m.kind]} ${cl(m.volumeMl)}`;
/** « Bière 50 cL · 5 % » : le nom d'une ligne, tiré de ses valeurs. */
export const nomBoisson = (m: Modele) => `${nomCourt(m)} · ${fmt(m.abv, m.abv % 1 ? 1 : 0)}${NBSP}%`;

export const memeBoisson = (a: Modele, b: Modele) => a.kind === b.kind && a.volumeMl === b.volumeMl && a.abv === b.abv;

/** Identifiant aléatoire, aussi hors HTTPS (randomUUID n'existe qu'en contexte sécurisé). */
export function uid(): string {
	if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
	const octets = crypto.getRandomValues(new Uint8Array(16));
	return Array.from(octets, (o) => o.toString(16).padStart(2, "0")).join("");
}

/**
 * Ajoute une boisson à l'instant donné. La même boisson ajoutée il y a moins de 2 minutes
 * s'ajoute à sa ligne (on tape trois fois « Bière 50 cL » pour une tournée de trois).
 */
export function ajouterBoisson(boissons: Drink[], modele: Modele, instant: number): { boissons: Drink[]; id: string } {
	const proche = [...boissons].reverse().find((d) => memeBoisson(d, modele) && Math.abs(instant - d.time) < FUSION_MS && d.quantity < QUANTITE_MAX);
	if (proche) return { boissons: boissons.map((d) => (d.id === proche.id ? { ...d, quantity: d.quantity + 1 } : d)), id: proche.id };
	const nouvelle: Drink = { id: uid(), kind: modele.kind, volumeMl: modele.volumeMl, abv: modele.abv, quantity: 1, time: instant };
	return { boissons: [...boissons, nouvelle], id: nouvelle.id };
}

// ---------- Mémoire sur l'appareil (seulement si on la demande) ----------

export const CLE_MEMOIRE = "bacchus:soiree";

export interface Memoire {
	profil: Profile;
	boissons: Drink[];
}

const KINDS = new Set(Object.keys(NOMS));
const nombre = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function boissonValide(d: unknown): d is Drink {
	if (!d || typeof d !== "object") return false;
	const b = d as Record<string, unknown>;
	return typeof b.id === "string" && KINDS.has(b.kind as string) && nombre(b.volumeMl) && nombre(b.abv) && nombre(b.quantity) && b.quantity >= 1 && nombre(b.time);
}

/** Relit la soirée gardée ; null si rien n'est gardé. Les boissons s'effacent 24 h après la dernière. */
export function lireMemoire(texte: string | null, maintenant: number): Memoire | null {
	if (texte === null) return null;
	try {
		const brut = JSON.parse(texte) as { profil?: Record<string, unknown>; boissons?: unknown[] };
		const p = brut.profil ?? {};
		const poids = nombre(p.weight) && p.weight >= WEIGHT_MIN && p.weight <= WEIGHT_MAX ? p.weight : null;
		const profil: Profile = { sex: p.sex === "male" || p.sex === "female" ? p.sex : null, weight: poids, probatoire: p.probatoire === true };
		let boissons = Array.isArray(brut.boissons) ? brut.boissons.filter(boissonValide) : [];
		const derniere = Math.max(...boissons.map((d) => d.time));
		if (maintenant - derniere > MEMOIRE_MS) boissons = [];
		return { profil, boissons };
	} catch {
		return null;
	}
}

export const ecrireMemoire = (m: Memoire) => JSON.stringify({ profil: m.profil, boissons: m.boissons });

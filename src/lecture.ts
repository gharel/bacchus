// Ce que l'estimation veut dire, en mots : titre, ton, explication et heures de retour.
import { arrondi2, type Estimation } from "./calcul";
import { SEUIL_DELIT } from "./constants";
import { NBSP, fmt, fmtDuree, fmtFourchetteTaux, fmtHeure } from "./format";

export type Ton = "danger" | "vigilance" | "neutre";

export const fmtSeuil = (s: number) => `${fmt(s, 1)}${NBSP}g/L`;

export const SOLUTIONS = `Pour rentrer${NBSP}: taxi ou VTC, transports en commun, un conducteur qui n’a pas bu, ou dormir sur place.`;

export interface Lecture {
	taux: string; // « 0,72 à 0,95 g/L »
	air: string; // « 0,36 à 0,48 mg/L d’air expiré »
	ton: Ton;
	titre: string;
	explication: string;
}

export function lire(e: Estimation): Lecture {
	const bas = arrondi2(e.rapide.taux);
	const seuil = fmtSeuil(e.seuil);
	const taux = fmtFourchetteTaux(e.rapide.taux, e.lente.taux);
	const air = `${fmtFourchetteTaux(e.rapide.taux / 2, e.lente.taux / 2).replace("g/L", "mg/L")} d’air expiré`;
	switch (e.niveau) {
		case "delit":
			return { taux, air, ton: "danger", titre: "Ne conduisez pas", explication: bas >= SEUIL_DELIT ? `Taux de délit${NBSP}: ${fmtSeuil(SEUIL_DELIT)} ou plus.` : `Le taux de délit, ${fmtSeuil(SEUIL_DELIT)}, est peut-être atteint.` };
		case "interdit":
			return { taux, air, ton: "danger", titre: "Ne conduisez pas", explication: bas >= e.seuil ? `Seuil de ${seuil} atteint.` : `Seuil de ${seuil} peut-être atteint.` };
		case "vigilance":
			return { taux, air, ton: "vigilance", titre: `Sous ${seuil}`, explication: `Mais au-dessus de 0,2${NBSP}g/L${NBSP}: interdit en permis probatoire, en apprentissage et en transport en commun.` };
		case "sous":
			return { taux, air, ton: "neutre", titre: `Sous ${seuil}`, explication: `Estimation seulement${NBSP}: vérifiez avec un éthylotest avant de conduire.` };
		case "aucun":
			return { taux, air, ton: "neutre", titre: "Taux revenu à 0", explication: `Estimation seulement${NBSP}: vérifiez avec un éthylotest avant de conduire.` };
	}
}

/** Un moment donné par deux bornes : « entre 1 h 45 et 3 h 10 » et « dans 2 h 15 à 3 h 40 ». */
export function moment(a: number, b: number, maintenant: number): { quand: string; dans: string } {
	const passe = (t: number) => t <= maintenant;
	const heure = (t: number) => (passe(t) ? "maintenant" : fmtHeure(t));
	const ha = heure(a);
	const hb = heure(b);
	if (ha === hb) return passe(a) ? { quand: "dès maintenant", dans: "" } : { quand: `vers ${ha}`, dans: `dans ${fmtDuree(a - maintenant)}` };
	const quand = `entre ${ha} et ${hb}`;
	if (passe(a)) return { quand, dans: `d’ici ${fmtDuree(b - maintenant)}` };
	const da = fmtDuree(a - maintenant);
	const db = fmtDuree(b - maintenant);
	return { quand, dans: da === db ? `dans ${da}` : `dans ${da} à ${db}` };
}

// Densité de l'alcool pur : 0,789 g/mL
export const ETHANOL_DENSITY = 0.789; // g/mL
// Coefficient de diffusion (Widmark r)
export const R_MALE = 0.68;
export const R_FEMALE = 0.55;
// Vitesse d'élimination : de 0,10 (lente) à 0,15 g/L/h (rapide), la fourchette citée en prévention
export const BETA = 0.15; // g/L/h, élimination rapide
export const BETA_LENTE = 0.1; // g/L/h, élimination lente
// Seuils (France) : 0,5 g/L, 0,2 g/L en permis probatoire, en apprentissage et en transport en commun, délit dès 0,8 g/L
export const LEGAL_LIMIT = 0.5; // g/L
export const SEUIL_PROBATOIRE = 0.2; // g/L
export const SEUIL_DELIT = 0.8; // g/L
// Un verre standard contient 10 g d'alcool pur
export const VERRE_STANDARD_G = 10;

// Bornes de saisie : hors de 30 à 200 kg, aucun taux n'est calculé
export const WEIGHT_MIN = 30; // kg
export const WEIGHT_MAX = 200; // kg
// Au-delà, la valeur est ramenée à la borne
export const VOLUME_MAX_CL = 300; // cL par boisson (une tour de bière de 3 L)
export const ABV_MAX = 100; // % vol
export const QUANTITE_MAX = 30; // boissons identiques sur une ligne

// Deux ajouts de la même boisson à moins de 2 minutes d'écart vont sur la même ligne
export const FUSION_MS = 2 * 60_000;
// Une heure saisie jusqu'à une heure dans le futur vaut « maintenant » ; au-delà, c'est la veille
export const AVANCE_MAX_MS = 3_600_000;
// La soirée gardée sur l'appareil s'efface 24 h après la dernière boisson
export const MEMOIRE_MS = 24 * 3_600_000;

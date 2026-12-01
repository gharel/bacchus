// Densité de l'alcool pur : 0,789 g/mL
export const ETHANOL_DENSITY = 0.789; // g/mL
// Coefficient de diffusion (Widmark r)
export const R_MALE = 0.68;
export const R_FEMALE = 0.55;
// Vitesse moyenne d'élimination (France) ~0,15 g/L/h
export const BETA = 0.15; // g/L/h
// Seuil légal de référence
export const LEGAL_LIMIT = 0.5; // g/L

// Bornes de saisie : hors de 30 à 200 kg, aucun taux n'est calculé
export const WEIGHT_MIN = 30; // kg
export const WEIGHT_MAX = 200; // kg
// Au-delà, la valeur est ramenée à la borne
export const HOURS_MAX = 48; // h
export const VOLUME_MAX_CL = 300; // cL par boisson (une tour de bière de 3 L)
export const ABV_MAX = 100; // % vol

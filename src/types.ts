export type Sex = "male" | "female";

export type DrinkKind = "biere" | "biere-forte" | "cidre" | "vin" | "champagne" | "cocktail" | "pastis" | "fort" | "autre";

// Une ligne de la soirée : une ou plusieurs boissons identiques bues à la même heure
export interface Drink {
	id: string;
	kind: DrinkKind;
	volumeMl: number; // mL, pour une boisson
	abv: number; // % vol
	quantity: number; // nombre de boissons identiques
	time: number; // instant de la prise, en ms depuis 1970
}

export interface Profile {
	sex: Sex | null;
	weight: number | null; // kg, null si absent ou hors bornes
	probatoire: boolean; // seuil de 0,2 g/L
}

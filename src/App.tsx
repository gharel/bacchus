import React, { useEffect, useMemo, useState } from "react";
import { ABV_MAX, BETA, ETHANOL_DENSITY, HOURS_MAX, LEGAL_LIMIT, R_FEMALE, R_MALE, VOLUME_MAX_CL, WEIGHT_MAX, WEIGHT_MIN } from "./constants";
import type { Drink, Sex } from "./types";

// Utilitaires
const NBSP = " ";
const fmt = (n: number, d = 2) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: d, minimumFractionDigits: d }).format(n);
// Durée en heures et minutes, jamais négative, heures avec le séparateur de milliers français (1 234 h 05)
const fmtHM = (n: number) => {
	const totalMinutes = Math.max(0, Math.round(n * 60)); // convertit en minutes
	const h = Math.floor(totalMinutes / 60);
	const m = totalMinutes % 60;
	return `${fmt(h, 0)}${NBSP}h${NBSP}${m.toString().padStart(2, "0")}`;
};
const uid = () => self.crypto.randomUUID();

// Nombres saisis en texte : virgule ou point, espaces ignorés ; null si ce n'est pas un nombre.
const lireNombre = (texte: string): number | null => {
	const t = texte.replace(/\s/g, "").replace(",", ".");
	if (!/^-?\d*\.?\d*$/.test(t) || !/\d/.test(t)) return null;
	return Number(t);
};
const ecrireNombre = (n: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2, useGrouping: false }).format(n);

// Champ numérique : la saisie reste en texte tant qu'on tape, et n'est remise au propre qu'en quittant le champ.
// - strict : hors bornes ou vide, la valeur est refusée (null) et un message s'affiche en quittant le champ ;
// - sinon : la valeur est ramenée dans les bornes (vide = minimum).
function ChampNombre({
	id,
	label,
	initial,
	min,
	max,
	strict = false,
	messageErreur,
	onValeur,
}: {
	id: string;
	label: React.ReactNode;
	initial: number;
	min: number;
	max: number;
	strict?: boolean;
	messageErreur?: string;
	onValeur: (n: number | null) => void;
}) {
	const [texte, setTexte] = useState(() => ecrireNombre(initial));
	const [erreur, setErreur] = useState(false);
	const interpreter = (t: string) => {
		const n = lireNombre(t);
		if (n === null) return strict ? null : min;
		if (strict) return n >= min && n <= max ? n : null;
		return Math.min(max, Math.max(min, n));
	};
	const idErreur = `${id}-erreur`;
	return (
		<div className="ui-field">
			<label htmlFor={id} className="ui-label">
				{label}
			</label>
			<input
				id={id}
				className="ui-input"
				type="text"
				inputMode="decimal"
				autoComplete="off"
				value={texte}
				aria-invalid={erreur || undefined}
				aria-describedby={erreur ? idErreur : undefined}
				onChange={(e) => {
					const n = interpreter(e.target.value);
					setTexte(e.target.value);
					onValeur(n);
					if (n !== null) setErreur(false);
				}}
				onBlur={() => {
					const n = interpreter(texte);
					if (n === null) setErreur(true);
					else setTexte(ecrireNombre(n));
				}}
			/>
			{erreur && messageErreur && (
				<p id={idErreur} className="ui-field__description text-destructive" role="alert">
					{messageErreur}
				</p>
			)}
		</div>
	);
}

// Icônes Lucide (ISC), décoratives
type IconName = "wine" | "beer" | "martini" | "glass" | "trash" | "plus" | "alert" | "contrast" | "sun" | "moon";
const PATHS: Record<IconName, React.ReactNode> = {
	wine: <path d="M8 22h8M7 10h10M12 15v7M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z" />,
	beer: (
		<>
			<path d="M17 11h1a3 3 0 0 1 0 6h-1M9 12v6M13 12v6" />
			<path d="M14 7.5c-1 0-1.44.5-3 .5s-2-.5-3-.5-1.72.5-2.5.5a2.5 2.5 0 0 1 0-5c.78 0 1.57.5 2.5.5S9.44 2 11 2s2 1.5 3 1.5 1.72-.5 2.5-.5a2.5 2.5 0 0 1 0 5c-.78 0-1.5-.5-2.5-.5Z" />
			<path d="M5 8v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8" />
		</>
	),
	martini: <path d="M8 22h8M12 11v11m7-19-7 8-7-8Z" />,
	glass: <path d="M5.116 4.104A1 1 0 0 1 6.11 3h11.78a1 1 0 0 1 .994 1.105L17.19 20.21A2 2 0 0 1 15.2 22H8.8a2 2 0 0 1-2-1.79zM6 12a5 5 0 0 1 6 0 5 5 0 0 0 6 0" />,
	trash: <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6" />,
	plus: <path d="M5 12h14M12 5v14" />,
	alert: <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01" />,
	contrast: (
		<>
			<circle cx="12" cy="12" r="10" />
			<path d="M12 18a6 6 0 0 0 0-12v12z" />
		</>
	),
	sun: (
		<>
			<circle cx="12" cy="12" r="4" />
			<path d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
		</>
	),
	moon: <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />,
};
function Icon({ name }: { name: IconName }) {
	return (
		<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			{PATHS[name]}
		</svg>
	);
}

// Thème commun aux outils de gharel.github.io : système, clair, sombre
type Theme = "light" | "dark" | null;
const CLE_THEME = "skazy-outils:theme";
const NOMS_THEME = {
	systeme: `Thème${NBSP}: celui du système. Changer de thème`,
	light: `Thème${NBSP}: clair. Changer de thème`,
	dark: `Thème${NBSP}: sombre. Changer de thème`,
};
const lireTheme = (): Theme => {
	try {
		const t = JSON.parse(localStorage.getItem(CLE_THEME) ?? "null");
		return t === "light" || t === "dark" ? t : null;
	} catch {
		return null;
	}
};
function useTheme() {
	const [theme, setTheme] = useState<Theme>(lireTheme);
	useEffect(() => {
		const racine = document.documentElement;
		if (theme) racine.dataset.theme = theme;
		else delete racine.dataset.theme;
		const fond = theme === "dark" ? "#0a0a0a" : theme === "light" ? "#ffffff" : null;
		document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m, i) => {
			m.content = fond ?? (i === 0 ? "#ffffff" : "#0a0a0a");
		});
	}, [theme]);
	useEffect(() => {
		const relire = () => setTheme(lireTheme());
		const surStockage = (e: StorageEvent) => {
			if (e.key === CLE_THEME || e.key === null) relire();
		};
		const surRetour = (e: PageTransitionEvent) => {
			if (e.persisted) relire();
		};
		addEventListener("storage", surStockage);
		addEventListener("pageshow", surRetour);
		return () => {
			removeEventListener("storage", surStockage);
			removeEventListener("pageshow", surRetour);
		};
	}, []);
	const changer = () => {
		const suivant: Theme = theme === null ? "light" : theme === "light" ? "dark" : null;
		try {
			if (suivant) localStorage.setItem(CLE_THEME, JSON.stringify(suivant));
			else localStorage.removeItem(CLE_THEME);
		} catch {
			// Stockage interdit : le thème vaut pour cette visite.
		}
		setTheme(suivant);
	};
	return [theme, changer] as const;
}

const PRESETS: { icon: IconName; label: string; drink: Partial<Drink> }[] = [
	{ icon: "beer", label: "Bière 25 cL", drink: { label: "Bière 25 cL (5 %)", volumeMl: 250, abv: 5 } },
	{ icon: "beer", label: "Bière 33 cL", drink: { label: "Bière 33 cL (5 %)", volumeMl: 330, abv: 5 } },
	{ icon: "beer", label: "Bière 50 cL", drink: { label: "Bière 50 cL (5 %)", volumeMl: 500, abv: 5 } },
	{ icon: "wine", label: "Verre de vin", drink: { label: "Vin 12 cL (12 %)", volumeMl: 120, abv: 12 } },
	{ icon: "glass", label: "Shot 4 cL", drink: { label: "Shot 4 cL (40 %)", volumeMl: 40, abv: 40 } },
	{ icon: "martini", label: "Cocktail", drink: { label: "Cocktail 20 cL (10 %)", volumeMl: 200, abv: 10 } },
];

export default function AlcoholCalculator() {
	const [theme, changerTheme] = useTheme();
	const [sex, setSex] = useState<Sex>("male");
	const [weight, setWeight] = useState<number | null>(75); // kg, null si hors bornes
	const [hoursSinceStart, setHoursSinceStart] = useState<number>(0); // h depuis la première boisson
	const [drinks, setDrinks] = useState<Drink[]>([{ id: uid(), label: "Bière 50 cL (5 %)", volumeMl: 500, abv: 5 }]);

	const r = sex === "male" ? R_MALE : R_FEMALE;

	const gramsPureAlcohol = useMemo(() => {
		// Somme des grammes d'alcool pur: volume(mL) * (%/100) * densité(g/mL)
		return drinks.reduce((sum, d) => sum + d.volumeMl * (d.abv / 100) * ETHANOL_DENSITY, 0);
	}, [drinks]);

	const peakBAC = useMemo(() => {
		// Approximation BAC (g/L) au pic: grammes / (poids* r). Sans poids valable, pas de taux.
		if (weight === null) return null;
		return gramsPureAlcohol / (weight * r);
	}, [gramsPureAlcohol, r, weight]);

	const currentBAC = useMemo(() => {
		// Diminution linéaire avec le temps écoulé depuis le début de consommation
		if (peakBAC === null) return null;
		return Math.max(0, peakBAC - BETA * Math.max(0, hoursSinceStart));
	}, [peakBAC, hoursSinceStart]);

	// Le seuil se juge sur le taux arrondi tel qu'il est affiché (0,496 s'affiche « 0,50 ») :
	// badge, texte et temps d'attente disent la même chose.
	const auDessus = currentBAC !== null && Math.round(currentBAC * 100) / 100 >= LEGAL_LIMIT;

	const hoursToLegal = useMemo(() => {
		if (currentBAC === null || !auDessus) return 0;
		// Au moins une minute quand le taux affiché atteint le seuil
		return Math.max(1 / 60, (currentBAC - LEGAL_LIMIT) / BETA);
	}, [currentBAC, auDessus]);

	const hoursToZero = useMemo(() => (currentBAC === null ? 0 : currentBAC / BETA), [currentBAC]);

	const addDrink = (preset?: Partial<Drink>) => {
		const base: Drink = {
			id: uid(),
			label: preset?.label ?? "Boisson",
			volumeMl: preset?.volumeMl ?? 500,
			abv: preset?.abv ?? 5,
		};
		setDrinks((s) => [...s, base]);
	};

	const updateDrink = (id: string, patch: Partial<Drink>) => {
		setDrinks((s) => s.map((d) => (d.id === id ? { ...d, ...patch } : d)));
	};

	const removeDrink = (id: string) => setDrinks((s) => s.filter((d) => d.id !== id));

	const seuil = `${fmt(LEGAL_LIMIT, 1)}${NBSP}g/L`;
	const poidsAttendu = `Indiquez un poids entre ${WEIGHT_MIN} et ${WEIGHT_MAX}${NBSP}kg.`;
	const SANS = "—";
	const etatTheme = theme ?? "systeme";

	return (
		<div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
			<header className="ui-appbar">
				<h1 className="ui-appbar__brand">
					{/* Icône d'une seule couleur (perso/socle/icones/bacchus.svg) */}
					<svg className="ui-appbar__icon" viewBox="0 0 64 64" aria-hidden="true">
						<defs>
							<clipPath id="c-verre">
								<path d="M15 13H49L32 34Z" />
							</clipPath>
						</defs>
						<rect width="64" height="64" rx="14" fill="var(--primary)" />
						<path d="M15 13H49L32 34Z" fill="var(--primary-foreground)" />
						<path d="M32 34V49M22 51H42" stroke="var(--primary-foreground)" strokeWidth="4" strokeLinecap="round" />
						<path d="M32.4 24.3L46.4 6.4" stroke="var(--primary-foreground)" strokeWidth="1.4" strokeLinecap="round" />
						<path d="M32.4 24.3L46.4 6.4" stroke="var(--primary)" strokeWidth="1.4" clipPath="url(#c-verre)" />
						<ellipse cx="32.4" cy="24.3" rx="4.3" ry="2.8" transform="rotate(-52 32.4 24.3)" fill="var(--primary)" />
					</svg>
					Bacchus
				</h1>
				<div className="ui-appbar__actions">
					<button id="bouton-theme" type="button" className="ui-btn ui-btn--ghost ui-btn--icon" onClick={changerTheme} aria-label={NOMS_THEME[etatTheme]} title={NOMS_THEME[etatTheme]}>
						<Icon name={etatTheme === "systeme" ? "contrast" : etatTheme === "light" ? "sun" : "moon"} />
					</button>
					<a className="ui-btn ui-btn--ghost ui-btn--icon ui-gh" href="https://gharel.github.io/perso/" aria-label="Projets perso de Guillaume Harel" title="Projets perso de Guillaume Harel">
						<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
							<rect className="ui-gh__tuile" width="100" height="100" rx="24" />
							<path className="ui-gh__lettres" d="M29.88 55.24Q25.46 55.24 22.6 54.51Q19.74 53.78 18.37 52.3Q17 50.82 17 48.58Q17 46.5 18.34 44.96Q19.68 43.42 22.52 42.55Q25.37 41.68 29.88 41.68Q30.78 41.68 31.71 41.68Q32.65 41.68 33.55 41.68H45.43V45.6Q43.41 45.69 41.34 45.4Q39.27 45.1 37.53 44.6L37.19 44.14Q38.59 44.57 39.85 45.26Q41.11 45.94 41.89 46.9Q42.66 47.87 42.66 49.21Q42.66 51.14 41.34 52.49Q40.02 53.84 37.21 54.54Q34.39 55.24 29.88 55.24ZM36.51 64.08V63.24Q36.51 62.3 35.68 62.13Q34.86 61.96 33.08 61.96H24.4Q22.2 61.96 20.84 61.65Q19.49 61.34 18.79 60.81Q18.09 60.28 17.86 59.64Q17.62 59.01 17.62 58.38Q17.62 57.05 18.62 56.28Q19.61 55.52 21.67 55.21Q23.72 54.9 26.89 54.9L29.88 55.24Q27.27 55.24 26.24 55.51Q25.21 55.77 25.21 56.55Q25.21 56.98 25.62 57.19Q26.02 57.39 26.71 57.39H35.88Q38.96 57.39 40.74 57.84Q42.51 58.29 43.24 59.36Q43.97 60.44 43.97 62.3V64.08ZM29.88 51.17Q31.93 51.17 33.19 50.84Q34.45 50.51 35.01 49.95Q35.57 49.39 35.57 48.71Q35.57 47.93 35.01 47.37Q34.45 46.81 33.21 46.5Q31.96 46.19 29.88 46.19Q27.83 46.19 26.55 46.5Q25.27 46.81 24.68 47.37Q24.09 47.93 24.09 48.71Q24.09 49.39 24.67 49.95Q25.24 50.51 26.52 50.84Q27.79 51.17 29.88 51.17ZM67.3 57.39V51.73Q67.3 50.33 66.74 49.36Q66.18 48.4 64.77 47.92Q63.35 47.43 60.77 47.43Q59.31 47.43 57.92 47.7Q56.54 47.96 55.43 48.34Q54.33 48.71 53.68 49.08L53.61 47.59Q53.74 47.12 54.47 46.17Q55.2 45.22 56.6 44.18Q58 43.14 60.13 42.41Q62.26 41.68 65.19 41.68Q67.02 41.68 68.73 42.02Q70.44 42.36 71.8 43.16Q73.15 43.95 73.96 45.29Q74.77 46.62 74.77 48.62V57.39ZM46.52 57.39V35.92H53.99V57.39Z" />
							<circle className="ui-gh__point" cx="79.65" cy="54.03" r="3.35" />
						</svg>
					</a>
				</div>
			</header>

			<main>
				<div className="mt-2 grid gap-6 md:grid-cols-3">
					<section className="ui-card md:col-span-1" aria-labelledby="titre-parametres">
						<h2 id="titre-parametres" className="ui-card__title">
							Vos paramètres
						</h2>
						<div className="grid gap-5">
							<div className="ui-field">
								<span className="ui-label" id="libelle-sexe">
									Sexe
								</span>
								<div className="ui-tabs ui-tabs--block" role="group" aria-labelledby="libelle-sexe">
									<button type="button" className="ui-tabs__trigger" aria-pressed={sex === "male"} onClick={() => setSex("male")}>
										Homme
									</button>
									<button type="button" className="ui-tabs__trigger" aria-pressed={sex === "female"} onClick={() => setSex("female")}>
										Femme
									</button>
								</div>
							</div>

							<ChampNombre id="weight-input" label="Poids (kg)" initial={75} min={WEIGHT_MIN} max={WEIGHT_MAX} strict messageErreur={poidsAttendu} onValeur={setWeight} />

							<ChampNombre id="hours-input" label="Heures écoulées depuis la 1ʳᵉ boisson" initial={0} min={0} max={HOURS_MAX} onValeur={(n) => setHoursSinceStart(n ?? 0)} />

							<div className="ui-field">
								<h3 className="ui-label m-0">Préréglages rapides</h3>
								<div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">
									{PRESETS.map((p) => (
										<button key={p.label} type="button" className="ui-btn ui-btn--outline ui-btn--sm justify-start" onClick={() => addDrink(p.drink)}>
											<Icon name={p.icon} />
											{p.label}
										</button>
									))}
								</div>
							</div>
						</div>
					</section>

					<section className="ui-card md:col-span-2" aria-labelledby="titre-consommations">
						<div className="flex flex-wrap items-start justify-between gap-3">
							<h2 id="titre-consommations" className="ui-card__title">
								Vos consommations
							</h2>
							<button type="button" onClick={() => addDrink()} className="ui-btn">
								<Icon name="plus" />
								Ajouter une boisson
							</button>
						</div>

						{drinks.length > 0 ? (
							<ul className="@container m-0 grid list-none gap-3 p-0">
								{drinks.map((d) => (
									<li key={d.id} className="grid grid-cols-2 items-end gap-3 rounded-[var(--radius-lg)] border border-border p-3 @xl:grid-cols-[minmax(0,1fr)_7rem_7rem_8.5rem]">
										<div className="ui-field col-span-2 @xl:col-span-1">
											<label htmlFor={`label-${d.id}`} className="ui-label">
												Nom
											</label>
											<input id={`label-${d.id}`} className="ui-input" type="text" value={d.label} onChange={(e) => updateDrink(d.id, { label: e.target.value })} />
										</div>
										<ChampNombre id={`vol-${d.id}`} label="Volume (cL)" initial={d.volumeMl / 10} min={0} max={VOLUME_MAX_CL} onValeur={(n) => updateDrink(d.id, { volumeMl: (n ?? 0) * 10 })} />
										<ChampNombre id={`abv-${d.id}`} label={`Alcool (%${NBSP}vol)`} initial={d.abv} min={0} max={ABV_MAX} onValeur={(n) => updateDrink(d.id, { abv: n ?? 0 })} />
										<div className="col-span-2 flex items-center justify-between gap-3 @xl:col-span-1 @xl:justify-end">
											<span className="ui-note whitespace-nowrap">≈ {fmt(d.volumeMl * (d.abv / 100) * ETHANOL_DENSITY, 1)}{NBSP}g</span>
											<button type="button" onClick={() => removeDrink(d.id)} aria-label={`Supprimer ${d.label}`} title="Supprimer" className="ui-btn ui-btn--destructive ui-btn--icon">
												<Icon name="trash" />
											</button>
										</div>
									</li>
								))}
							</ul>
						) : (
							<p className="ui-note">Aucune boisson. Ajoutez une consommation ou utilisez un préréglage.</p>
						)}
					</section>
				</div>

				<section className="mt-6 grid gap-6 md:grid-cols-3" aria-label="Résultats">
					<Card title="Alcool pur total" value={`${fmt(gramsPureAlcohol, 1)}${NBSP}g`}>
						Quantité d’alcool pur ingéré.
					</Card>

					<Card
						title="Taux estimé maintenant"
						value={currentBAC === null ? SANS : `${fmt(currentBAC, 2)}${NBSP}g/L`}
						badge={
							currentBAC === null ? undefined : auDessus ? (
								<span className="ui-badge ui-badge--destructive">{seuil} ou plus</span>
							) : (
								<span className="ui-badge ui-badge--secondary">Sous {seuil}</span>
							)
						}
					>
						{currentBAC === null ? (
							poidsAttendu
						) : (
							<>
								D’après la formule de{" "}
								<a className="text-foreground underline underline-offset-4 hover:no-underline" href="https://fr.wikipedia.org/wiki/Alcool%C3%A9mie" target="_blank" rel="noopener noreferrer">
									Widmark
								</a>
								, après {fmtHM(hoursSinceStart)}.
							</>
						)}
					</Card>

					<Card title={`Temps pour descendre à ${seuil}`} value={currentBAC === null ? SANS : fmtHM(Math.max(0, hoursToLegal))}>
						À la vitesse d’élimination moyenne de {fmt(BETA, 2)}
						{NBSP}g/L par heure.
					</Card>
				</section>

				{auDessus && (
					<div className="ui-alert ui-alert--destructive mt-6" role="note">
						<Icon name="alert" />
						<p className="ui-alert__title">Ne conduisez pas{NBSP}: taux estimé de {seuil} ou plus.</p>
						<p className="ui-alert__description text-muted-foreground">
							Comptez au moins {fmtHM(hoursToLegal)} avant de repasser sous {seuil}, et vérifiez avec un éthylotest{NBSP}: ce calcul n’est qu’une estimation.
						</p>
					</div>
				)}

				<section className="mt-6 grid gap-6 md:grid-cols-2" aria-label="Détail">
					<Card title="Temps pour revenir à 0" value={currentBAC === null ? SANS : fmtHM(Math.max(0, hoursToZero))}>
						Estimation. Hydratation et repas peuvent influer.
					</Card>
					<div className="ui-card">
						<h3 className="ui-card__title">Récapitulatif</h3>
						<dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
							<dt className="text-muted-foreground">Sexe</dt>
							<dd className="m-0 font-medium">
								{sex === "male" ? "Homme" : "Femme"} (r{NBSP}={NBSP}
								{fmt(r, 2)})
							</dd>
							<dt className="text-muted-foreground">Pic théorique</dt>
							<dd className="m-0 font-medium">
								{peakBAC === null ? SANS : `${fmt(peakBAC, 2)}${NBSP}g/L`}
							</dd>
							<dt className="text-muted-foreground">Seuil légal en France</dt>
							<dd className="m-0 font-medium">{seuil}</dd>
						</dl>
					</div>
				</section>
			</main>

			<footer className="mt-6 grid gap-4">
				<div className="ui-alert ui-alert--destructive" role="note">
					<Icon name="alert" />
					<p className="ui-alert__title">Ne conduisez pas si vous avez bu.</p>
					<p className="ui-alert__description text-muted-foreground">
						Outil informatif qui ne remplace pas un éthylotest. Les calculs sont des estimations et peuvent varier selon de nombreux facteurs (absorption, métabolisme, médicaments).
					</p>
				</div>
				<p className="ui-note">Calcul fait sur cet appareil{NBSP}: vos saisies ne sont pas enregistrées.</p>
			</footer>
		</div>
	);
}

function Card({ title, value, badge, children }: { title: string; value: string; badge?: React.ReactNode; children: React.ReactNode }) {
	return (
		<div className="ui-card gap-2">
			<h3 className="ui-note font-medium">{title}</h3>
			<div className="flex flex-wrap items-center gap-2">
				<span className="text-2xl font-semibold tracking-tight tabular-nums">{value}</span>
				{badge}
			</div>
			<p className="ui-note">{children}</p>
		</div>
	);
}

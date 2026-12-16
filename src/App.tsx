import { useEffect, useMemo, useRef, useState } from "react";
import { estimer, grammesTotal } from "./calcul";
import { WEIGHT_MAX, WEIGHT_MIN } from "./constants";
import { NBSP } from "./format";
import { useInstallation, useMaintenant, useTheme } from "./hooks";
import { Icon, IconeBoisson } from "./icones";
import { fmtSeuil, lire, moment } from "./lecture";
import { AUTRE, CLE_MEMOIRE, PRESETS, ajouterBoisson, ecrireMemoire, lireMemoire, memeBoisson, nomBoisson, nomCourt, type Modele } from "./soiree";
import type { Drink, Profile } from "./types";
import { ChampNombre } from "./composants/ChampNombre";
import { LigneBoisson } from "./composants/LigneBoisson";
import { BandeauMaj, RechercheMaj } from "./composants/MiseAJour";
import { Resultats } from "./composants/Resultats";

const NOMS_THEME = {
	systeme: `Thème${NBSP}: celui du système. Changer de thème`,
	light: `Thème${NBSP}: clair. Changer de thème`,
	dark: `Thème${NBSP}: sombre. Changer de thème`,
};

const lireMemoireLocale = () => {
	try {
		return lireMemoire(localStorage.getItem(CLE_MEMOIRE), Date.now());
	} catch {
		return null;
	}
};

// Suppression en attente d'annulation : la liste d'avant, et la place de la ligne « Rétablir »
interface Annulation {
	avant: Drink[];
	index: number;
	texte: string;
	bouton: string;
	focus: string; // id de l'élément à reprendre après « Rétablir »
}

export default function App() {
	const [theme, changerTheme] = useTheme();
	const installer = useInstallation();
	const [maintenant, rafraichir] = useMaintenant();
	const [memoire] = useState(lireMemoireLocale);
	const [garder, setGarder] = useState(memoire !== null);
	const [profil, setProfil] = useState<Profile>(memoire?.profil ?? { sex: null, weight: null, probatoire: false });
	const [boissons, setBoissons] = useState<Drink[]>(memoire?.boissons ?? []);
	const [annulation, setAnnulation] = useState<Annulation | null>(null);
	const [aOuvrir, setAOuvrir] = useState<string | null>(null); // « Autre boisson » s'ouvre sur son volume
	const [annonce, setAnnonce] = useState("");
	const [confirmation, setConfirmation] = useState<string | null>(null);
	const [resultatVisible, setResultatVisible] = useState(false);
	const refSexe = useRef<HTMLButtonElement>(null);
	const refPoids = useRef<HTMLInputElement>(null);
	const refTitreTaux = useRef<HTMLHeadingElement>(null);
	const refRetablir = useRef<HTMLButtonElement>(null);
	const aReprendre = useRef<string | null>(null);

	const estimation = useMemo(() => estimer(boissons, profil, maintenant), [boissons, profil, maintenant]);
	const grammes = useMemo(() => grammesTotal(boissons), [boissons]);

	// Mémoire sur l'appareil, seulement si on l'a demandée
	useEffect(() => {
		try {
			if (garder) localStorage.setItem(CLE_MEMOIRE, ecrireMemoire({ profil, boissons }));
			else localStorage.removeItem(CLE_MEMOIRE);
		} catch {
			// Stockage interdit : rien n'est gardé.
		}
	}, [garder, profil, boissons]);

	// « Rétablir » prend le focus à son apparition et disparaît après 10 s, sauf s'il a le focus
	useEffect(() => {
		if (!annulation) return;
		refRetablir.current?.focus();
		const minuterie = setInterval(() => {
			if (!document.activeElement?.closest(".annulation")) setAnnulation(null);
		}, 10_000);
		return () => clearInterval(minuterie);
	}, [annulation]);

	useEffect(() => {
		if (aReprendre.current) document.getElementById(aReprendre.current)?.focus();
		aReprendre.current = null;
	}, [boissons]);

	useEffect(() => {
		if (!confirmation) return;
		const minuterie = setTimeout(() => setConfirmation(null), 3000);
		return () => clearTimeout(minuterie);
	}, [confirmation]);

	// La barre du bas se cache quand la carte du taux est à l'écran
	useEffect(() => {
		const carte = document.getElementById("taux");
		if (!carte) return;
		const obs = new IntersectionObserver(([e]) => setResultatVisible(e.isIntersecting), { threshold: 0.3 });
		obs.observe(carte);
		return () => obs.disconnect();
	}, []);

	const annoncer = (texte: string) => setAnnonce((a) => (a === texte ? `${texte}${NBSP}` : texte));
	const resume = (liste: Drink[], p: Profile) => {
		const e = estimer(liste, p, Date.now());
		if (!e) return "";
		const l = lire(e);
		return `Taux estimé${NBSP}: ${l.taux}. ${l.titre}.`;
	};

	const changerBoissons = (liste: Drink[], message?: string) => {
		setBoissons(liste);
		setAnnulation(null);
		rafraichir();
		if (message) annoncer(`${message} ${resume(liste, profil)}`);
	};

	const changerProfil = (patch: Partial<Profile>) => {
		const p = { ...profil, ...patch };
		setProfil(p);
		annoncer(resume(boissons, p));
	};

	const ajouter = (m: Modele, ouvrir = false) => {
		const r = ajouterBoisson(boissons, m, Date.now());
		const ligne = r.boissons.find((d) => d.id === r.id)!;
		const texte = `Ajout${NBSP}: ${nomCourt(m)}${ligne.quantity > 1 ? ` (${ligne.quantity} sur la ligne)` : ""}.`;
		changerBoissons(r.boissons, texte);
		setConfirmation(texte);
		if (ouvrir) setAOuvrir(r.id);
	};

	const modifier = (id: string, patch: Partial<Drink>) => {
		const liste = boissons.map((d) => (d.id === id ? { ...d, ...patch } : d));
		const d = liste.find((b) => b.id === id)!;
		changerBoissons(liste, patch.quantity !== undefined ? `${nomBoisson(d)}${NBSP}: ${d.quantity}.` : undefined);
	};

	const supprimer = (id: string) => {
		const index = boissons.findIndex((d) => d.id === id);
		const d = boissons[index];
		const liste = boissons.filter((b) => b.id !== id);
		setBoissons(liste);
		rafraichir();
		const texte = `Suppression${NBSP}: ${nomBoisson(d)}${d.quantity > 1 ? ` × ${d.quantity}` : ""}.`;
		setAnnulation({ avant: boissons, index, texte, bouton: "Rétablir la boisson", focus: `suppr-${id}` });
		annoncer(`${texte} ${resume(liste, profil)}`);
	};

	const effacerSoiree = () => {
		setAnnulation({ avant: boissons, index: 0, texte: `Soirée effacée${NBSP}: ${boissons.length} ${boissons.length > 1 ? "lignes" : "ligne"}.`, bouton: "Rétablir la soirée", focus: "effacer-soiree" });
		setBoissons([]);
		rafraichir();
		annoncer("Soirée effacée.");
	};

	const retablir = () => {
		if (!annulation) return;
		aReprendre.current = annulation.focus;
		setBoissons(annulation.avant);
		setAnnulation(null);
		rafraichir();
		annoncer(`Rétabli. ${resume(annulation.avant, profil)}`);
	};

	const completer = () => {
		if (!profil.sex) refSexe.current?.focus();
		else refPoids.current?.focus();
	};

	const voirResultat = () => {
		document.getElementById("taux")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
		refTitreTaux.current?.focus({ preventScroll: true });
	};

	const nombreDe = (m: Modele) => boissons.reduce((n, d) => n + (memeBoisson(d, m) ? d.quantity : 0), 0);
	const etatTheme = theme ?? "systeme";
	const lecture = estimation && lire(estimation);
	const retour = estimation && moment(estimation.rapide.sousSeuil, estimation.lente.sousSeuil, estimation.maintenant);
	const barre = boissons.length > 0 && !resultatVisible;

	const lignes = boissons.map((d) => (
		<LigneBoisson key={d.id} boisson={d} editionOuverte={d.id === aOuvrir} onModifier={(patch) => modifier(d.id, patch)} onSupprimer={() => supprimer(d.id)} />
	));
	if (annulation) {
		lignes.splice(
			annulation.index,
			0,
			<li key="annulation" className="annulation">
				<p>{annulation.texte}</p>
				<button ref={refRetablir} type="button" className="ui-btn ui-btn--outline ui-btn--sm" onClick={retablir}>
					<Icon name="undo" />
					{annulation.bouton}
				</button>
			</li>,
		);
	}

	return (
		<div className={`mx-auto max-w-6xl px-4 sm:px-6 ${barre ? "pb-32 lg:pb-10" : "pb-10"}`}>
			<header>
				<div className="ui-appbar">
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
						{installer && (
							<button type="button" className="ui-btn ui-btn--outline ui-btn--sm" onClick={() => void installer()}>
								Installer
							</button>
						)}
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
				</div>
				<p className="ui-note mb-4">Estimez votre taux d’alcoolémie et l’heure à laquelle il repasse sous le seuil légal.</p>
			</header>

			<BandeauMaj soireePerdue={!garder && boissons.length > 0} />

			<main className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
				<div className="grid grid-cols-[minmax(0,1fr)] gap-6">
					<section className="ui-card" aria-labelledby="titre-parametres">
						<h2 id="titre-parametres" className="ui-card__title">
							Vos paramètres
						</h2>
						<div className="grid gap-5 sm:grid-cols-2">
							<div className="ui-field">
								<span className="ui-label" id="libelle-sexe">
									Sexe
								</span>
								<div className="ui-tabs ui-tabs--block" role="group" aria-labelledby="libelle-sexe">
									<button ref={refSexe} type="button" className="ui-tabs__trigger" aria-pressed={profil.sex === "male"} onClick={() => changerProfil({ sex: "male" })}>
										Homme
									</button>
									<button type="button" className="ui-tabs__trigger" aria-pressed={profil.sex === "female"} onClick={() => changerProfil({ sex: "female" })}>
										Femme
									</button>
								</div>
							</div>
							<ChampNombre
								id="weight-input"
								label="Poids (kg)"
								initial={profil.weight}
								min={WEIGHT_MIN}
								max={WEIGHT_MAX}
								strict
								messageErreur={`Indiquez un poids entre ${WEIGHT_MIN} et ${WEIGHT_MAX}${NBSP}kg.`}
								inputRef={refPoids}
								onValeur={(weight) => setProfil((p) => ({ ...p, weight }))}
							/>
						</div>
						<div className="grid gap-4">
							<Interrupteur id="probatoire" titre="Permis probatoire ou transport en commun" aide={`Seuil de 0,2${NBSP}g/L, aussi en conduite accompagnée.`} coche={profil.probatoire} onChange={(probatoire) => changerProfil({ probatoire })} />
							<Interrupteur id="garder" titre="Garder sur cet appareil" aide="Profil et boissons restent dans ce navigateur, effacés 24 h après la dernière boisson." coche={garder} onChange={setGarder} />
						</div>
					</section>

					<section className="ui-card" aria-labelledby="titre-consommations">
						<div className="flex flex-wrap items-center justify-between gap-3">
							<h2 id="titre-consommations" className="ui-card__title">
								Vos consommations
							</h2>
							{boissons.length > 0 && (
								<button id="effacer-soiree" type="button" className="ui-btn ui-btn--ghost ui-btn--sm ml-auto" onClick={effacerSoiree}>
									<Icon name="trash" />
									Effacer la soirée
								</button>
							)}
						</div>
						<div className="ui-field">
							<h3 className="ui-label m-0" id="titre-ajout">
								Ajouter une boisson, à l’heure actuelle
							</h3>
							<ul className="ajouts" aria-labelledby="titre-ajout">
								{PRESETS.map((m) => {
									const n = nombreDe(m);
									return (
										<li key={nomCourt(m)}>
											<button type="button" className="ui-btn ui-btn--outline ui-btn--sm ajout" onClick={() => ajouter(m)}>
												<IconeBoisson kind={m.kind} />
												<span className="ajout__nom">{nomCourt(m)}</span>
												{n > 0 && (
													<span className="ajout__nombre">
														<span className="sr-only">, déjà </span>
														{n}
													</span>
												)}
											</button>
										</li>
									);
								})}
								<li>
									<button type="button" className="ui-btn ui-btn--outline ui-btn--sm ajout" onClick={() => ajouter(AUTRE, true)}>
										<Icon name="plus" />
										<span className="ajout__nom">Autre boisson</span>
									</button>
								</li>
							</ul>
						</div>
						{lignes.length > 0 ? (
							<ul className="boissons" aria-label="Boissons de la soirée">
								{lignes}
							</ul>
						) : (
							<p className="ui-note">Aucune boisson pour l’instant. Chaque ajout prend l’heure actuelle, modifiable ensuite.</p>
						)}
					</section>
				</div>

				<div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:sticky lg:top-4">
					<Resultats estimation={estimation} boissons={boissons} profil={profil} grammesTotal={grammes} titreRef={refTitreTaux} onCompleter={completer} />
				</div>
			</main>

			<footer className="mt-6 grid gap-1">
				<p className="ui-note flex items-start gap-1.5 text-destructive">
					<Icon name="alert" className="mt-0.5 shrink-0" />
					<span>
						Outil informatif{NBSP}: <strong>si vous buvez, ne conduisez pas{NBSP}!</strong>
					</span>
				</p>
				<p className="ui-note">L’absorption, le métabolisme et les médicaments font varier le taux réel.</p>
				<p className="ui-note">
					Besoin d’en parler{NBSP}: Alcool Info Service, <a href="tel:+33980980930">0{NBSP}980{NBSP}980{NBSP}930</a>, appel anonyme et non surtaxé.
				</p>
				<p className="ui-note">{garder ? "Vos données restent sur cet appareil." : `Calcul fait sur cet appareil${NBSP}: rien n’est enregistré.`}</p>
				<RechercheMaj />
			</footer>

			{barre && (
				<aside className="barre lg:hidden" aria-label="Résumé du taux">
					<div className="barre__texte">
						{lecture ? (
							<p className="barre__taux">
								{lecture.taux}
								<span className={`ui-badge ${lecture.ton === "danger" ? "ui-badge--destructive" : lecture.ton === "vigilance" ? "ui-badge--warning" : "ui-badge--secondary"}`}>{lecture.titre}</span>
							</p>
						) : (
							<p className="barre__taux">{`${boissons.reduce((n, d) => n + d.quantity, 0)} ${boissons.reduce((n, d) => n + d.quantity, 0) > 1 ? "boissons" : "boisson"}`}</p>
						)}
						<p className="ui-note">{confirmation ?? (estimation && retour ? `Sous ${fmtSeuil(estimation.seuil)} ${retour.quand}` : `Indiquez votre sexe et votre poids.`)}</p>
					</div>
					<button type="button" className="ui-btn ui-btn--outline ui-btn--sm" onClick={lecture ? voirResultat : completer}>
						{lecture ? "Voir le détail" : "Compléter"}
					</button>
				</aside>
			)}
			<p className="sr-only" role="status" aria-live="polite">
				{annonce}
			</p>
		</div>
	);
}

function Interrupteur({ id, titre, aide, coche, onChange }: { id: string; titre: string; aide: string; coche: boolean; onChange: (v: boolean) => void }) {
	return (
		<div className="interrupteur">
			<input id={id} type="checkbox" role="switch" className="ui-switch" checked={coche} aria-describedby={`${id}-aide`} onChange={(e) => onChange(e.target.checked)} />
			<div className="grid gap-1">
				<label htmlFor={id} className="ui-label">
					{titre}
				</label>
				<p id={`${id}-aide`} className="ui-note">
					{aide}
				</p>
			</div>
		</div>
	);
}

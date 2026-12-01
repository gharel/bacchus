import type { Ref } from "react";
import { coefficient, verresStandard, type Estimation } from "../calcul";
import { BETA, BETA_LENTE } from "../constants";
import { NBSP, fmt, fmtFourchetteTaux, fmtGrammes, fmtHeure, fmtVerres } from "../format";
import { Icon } from "../icones";
import { SOLUTIONS, fmtSeuil, lire, moment } from "../lecture";
import type { Drink, Profile } from "../types";
import { Courbe } from "./Courbe";

const CLASSE_ALERTE = { danger: "ui-alert ui-alert--destructive", vigilance: "ui-alert alerte--vigilance", neutre: "ui-alert" } as const;

/** Les cartes du résultat : verdict, courbe et détail du calcul. */
export function Resultats({
	estimation,
	boissons,
	profil,
	grammesTotal,
	titreRef,
	onCompleter,
}: {
	estimation: Estimation | null;
	boissons: Drink[];
	profil: Profile;
	grammesTotal: number;
	titreRef: Ref<HTMLHeadingElement>;
	onCompleter: () => void;
}) {
	const profilComplet = profil.sex !== null && profil.weight !== null;
	return (
		<>
			<section id="taux" className="ui-card gap-4" aria-labelledby="titre-taux">
				<div className="flex items-baseline justify-between gap-3">
					<h2 id="titre-taux" ref={titreRef} tabIndex={-1} className="ui-card__title">
						Taux estimé
					</h2>
					{estimation && <span className="ui-note">à {fmtHeure(estimation.maintenant)}</span>}
				</div>
				{estimation ? (
					<Verdict estimation={estimation} />
				) : (
					<div className="grid gap-3">
						<p className="ui-note">{!profilComplet ? (boissons.length ? "Indiquez votre sexe et votre poids pour estimer votre taux." : "Indiquez votre sexe et votre poids, puis ajoutez vos boissons.") : "Ajoutez une boisson pour estimer votre taux."}</p>
						{boissons.length > 0 && (
							<p className="ui-note">
								Déjà {fmtVerres(verresStandard(grammesTotal))}, soit {fmtGrammes(grammesTotal)} d’alcool pur.
							</p>
						)}
						{!profilComplet && (
							<button type="button" className="ui-btn ui-btn--outline justify-self-start" onClick={onCompleter}>
								Compléter mes paramètres
							</button>
						)}
					</div>
				)}
			</section>

			{estimation && (
				<section className="ui-card gap-4" aria-labelledby="titre-courbe">
					<h2 id="titre-courbe" className="ui-card__title">
						Évolution du taux
					</h2>
					<Courbe boissons={boissons} estimation={estimation} />
				</section>
			)}

			{estimation && profil.sex && (
				<section className="ui-card gap-0 py-2" aria-label="Détail du calcul">
					<details className="accordeon">
						<summary>
							<h2 className="ui-card__title">Détail du calcul</h2>
							<Icon name="chevron" className="accordeon__chevron" />
						</summary>
						<ul className="detail">
							<li>
								Alcool pur{NBSP}: {fmtGrammes(estimation.grammes)}, soit {fmtVerres(verresStandard(estimation.grammes))} de 10{NBSP}g. Pour chaque boisson, volume × degré × 0,789, la densité de l’alcool.
							</li>
							<li>
								Diffusion{NBSP}: {fmt(profil.weight ?? 0, 0)}
								{NBSP}kg × {fmt(coefficient(profil.sex), 2)} ({profil.sex === "male" ? "homme" : "femme"}) = {fmt(estimation.masseEau, 1)}
								{NBSP}L. Bu d’un coup, cet alcool donnerait {fmt(estimation.grammes / estimation.masseEau, 2)}
								{NBSP}g/L.
							</li>
							<li>Chaque boisson compte en entier dès son heure. Le taux baisse ensuite à vitesse constante, sans passer sous 0.</li>
							<li>
								Pic de la soirée{NBSP}: {fmtFourchetteTaux(estimation.rapide.pic, estimation.lente.pic)} à {fmtHeure(estimation.lente.picA)}.
							</li>
							<li>
								Formule de{" "}
								<a href="https://fr.wikipedia.org/wiki/Alcool%C3%A9mie" target="_blank" rel="noopener noreferrer">
									Widmark
								</a>
								, seuils du{" "}
								<a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F2881" target="_blank" rel="noopener noreferrer">
									code de la route
								</a>
								.
							</li>
						</ul>
					</details>
				</section>
			)}
		</>
	);
}

function Verdict({ estimation: e }: { estimation: Estimation }) {
	const l = lire(e);
	const sousSeuil = moment(e.rapide.sousSeuil, e.lente.sousSeuil, e.maintenant);
	const aZero = moment(e.rapide.aZero, e.lente.aZero, e.maintenant);
	return (
		<>
			<div className="grid gap-1">
				<p className="verdict__taux">{l.taux}</p>
				<p className="ui-note">soit {l.air}</p>
			</div>
			<div className={CLASSE_ALERTE[l.ton]} role="note">
				<Icon name={l.ton === "neutre" ? "info" : "alert"} />
				<p className="ui-alert__title">{l.titre}</p>
				<p className="ui-alert__description text-muted-foreground">
					{l.explication}
					{l.ton === "danger" && ` ${SOLUTIONS}`}
				</p>
			</div>
			{e.niveau !== "aucun" && (
				<dl className="horaires">
					<div>
						<dt>Sous {fmtSeuil(e.seuil)}</dt>
						<dd>
							<strong>{sousSeuil.quand}</strong>
							{sousSeuil.dans && <span className="ui-note">{sousSeuil.dans}</span>}
						</dd>
					</div>
					<div>
						<dt>Retour à 0</dt>
						<dd>
							<strong>{aZero.quand}</strong>
							{aZero.dans && <span className="ui-note">{aZero.dans}</span>}
						</dd>
					</div>
				</dl>
			)}
			<p className="ui-note">
				La fourchette va d’une élimination rapide ({fmt(BETA, 2)}
				{NBSP}g/L par heure) à lente ({fmt(BETA_LENTE, 2)}).
			</p>
		</>
	);
}

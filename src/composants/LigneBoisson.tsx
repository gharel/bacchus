import { useState } from "react";
import { grammes, lireHeure, verresStandard } from "../calcul";
import { ABV_MAX, QUANTITE_MAX, VOLUME_MAX_CL } from "../constants";
import { NBSP, fmtGrammes, fmtVerres, valeurHeure } from "../format";
import { Icon, IconeBoisson } from "../icones";
import { nomBoisson } from "../soiree";
import type { Drink } from "../types";
import { ChampNombre } from "./ChampNombre";

// Une ligne de la soirée : nom tiré des valeurs, heure, quantité ; volume et degré derrière « Modifier ».
export function LigneBoisson({ boisson, editionOuverte = false, onModifier, onSupprimer }: { boisson: Drink; editionOuverte?: boolean; onModifier: (patch: Partial<Drink>) => void; onSupprimer: () => void }) {
	const [edition, setEdition] = useState(editionOuverte);
	const nom = nomBoisson(boisson);
	const g = grammes(boisson);
	const id = boisson.id;
	return (
		<li>
			<div className="boisson" role="group" aria-labelledby={`titre-${id}`}>
				<span className="boisson__icone">
					<IconeBoisson kind={boisson.kind} />
				</span>
				<div className="boisson__nom">
					<p id={`titre-${id}`} className="boisson__titre">
						{nom}
					</p>
					<p className="ui-note">
						{fmtVerres(verresStandard(g))} · {fmtGrammes(g)}
					</p>
				</div>
				<div className="boisson__heure">
					<label htmlFor={`heure-${id}`} className="ui-note">
						Heure
					</label>
					<input
						id={`heure-${id}`}
						className="ui-input"
						type="time"
						value={valeurHeure(boisson.time)}
						onChange={(e) => {
							const t = lireHeure(e.target.value, Date.now());
							if (t !== null) onModifier({ time: t });
						}}
					/>
				</div>
				<div className="boisson__quantite" role="group" aria-label={`Quantité${NBSP}: ${boisson.quantity}`}>
					<button type="button" className="ui-btn ui-btn--outline ui-btn--icon" aria-label="Une boisson de moins" title="Une boisson de moins" disabled={boisson.quantity <= 1} onClick={() => onModifier({ quantity: boisson.quantity - 1 })}>
						<Icon name="minus" />
					</button>
					<span className="boisson__nombre" aria-hidden="true">
						{boisson.quantity}
					</span>
					<button type="button" className="ui-btn ui-btn--outline ui-btn--icon" aria-label="Une boisson de plus" title="Une boisson de plus" disabled={boisson.quantity >= QUANTITE_MAX} onClick={() => onModifier({ quantity: boisson.quantity + 1 })}>
						<Icon name="plus" />
					</button>
				</div>
				<div className="boisson__actions">
					<button type="button" className="ui-btn ui-btn--ghost ui-btn--icon" aria-expanded={edition} aria-controls={`edition-${id}`} aria-label="Modifier le volume et le degré" title="Modifier le volume et le degré" onClick={() => setEdition((o) => !o)}>
						<Icon name="pencil" />
					</button>
					<button type="button" id={`suppr-${id}`} className="ui-btn ui-btn--ghost ui-btn--icon boisson__supprimer" aria-label={`Supprimer ${nom}`} title="Supprimer" onClick={onSupprimer}>
						<Icon name="trash" />
					</button>
				</div>
				<div id={`edition-${id}`} className="boisson__edition" hidden={!edition}>
					{edition && (
						<>
							<ChampLigne id={`vol-${id}`} label="Volume (cL)" initial={boisson.volumeMl / 10} max={VOLUME_MAX_CL} focus={editionOuverte} onValeur={(n) => onModifier({ volumeMl: n * 10 })} />
							<ChampLigne id={`abv-${id}`} label={`Alcool (%${NBSP}vol)`} initial={boisson.abv} max={ABV_MAX} onValeur={(n) => onModifier({ abv: n })} />
						</>
					)}
				</div>
			</div>
		</li>
	);
}

function ChampLigne({ id, label, initial, max, focus = false, onValeur }: { id: string; label: string; initial: number; max: number; focus?: boolean; onValeur: (n: number) => void }) {
	return <ChampNombre id={id} label={label} initial={initial} min={0} max={max} autoFocus={focus} onValeur={(n) => onValeur(n ?? 0)} />;
}

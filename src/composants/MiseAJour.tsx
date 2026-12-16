// Mises à jour : bouton en bas de page et bandeau.
import { useState, useSyncExternalStore } from 'react';
import { abonnerMaj, appliquerMaj, etatMaj, majOccupee, rechercherMaj, TEXTES_MAJ } from '../maj';

/** Cherche une mise à jour, puis l’applique quand elle est prête. */
export function RechercheMaj() {
	const etat = useSyncExternalStore(abonnerMaj, etatMaj);
	const prete = etat === 'prete';
	return (
		<div className="recherche-maj">
			<button type="button" className={prete ? 'ui-btn' : 'ui-btn ui-btn--outline'} aria-disabled={majOccupee(etat)} onClick={() => void (prete ? appliquerMaj() : rechercherMaj())}>
				{prete ? 'Mettre à jour' : 'Rechercher une mise à jour'}
			</button>
			<p className="ui-note" role="status">{TEXTES_MAJ[etat]}</p>
			<p className="ui-note">Version {__APP_VERSION__}</p>
		</div>
	);
}

/** Bandeau « Nouvelle version prête » : jamais de rechargement sans accord. */
export function BandeauMaj({ soireePerdue }: { soireePerdue: boolean }) {
	const etat = useSyncExternalStore(abonnerMaj, etatMaj);
	const [plusTard, setPlusTard] = useState(false);
	if (etat !== 'prete' || plusTard) return null;
	return (
		<div className="bandeau-maj" role="status">
			<p>{TEXTES_MAJ.prete}{soireePerdue && ' La soirée, non gardée sur cet appareil, sera effacée.'}</p>
			<div className="bandeau-maj__actions">
				<button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setPlusTard(true)}>Plus tard</button>
				<button type="button" className="ui-btn ui-btn--sm" onClick={() => void appliquerMaj()}>Mettre à jour</button>
			</div>
		</div>
	);
}

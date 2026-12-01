import { useState, type ReactNode, type Ref } from "react";
import { ecrireNombre, lireNombre } from "../format";

// Champ numérique : la saisie reste en texte tant qu'on tape, et n'est remise au propre qu'en quittant le champ.
// - strict : hors bornes ou vide, la valeur est refusée (null) et un message s'affiche en quittant le champ ;
// - sinon : la valeur est ramenée dans les bornes (vide = minimum).
export function ChampNombre({
	id,
	label,
	initial,
	min,
	max,
	strict = false,
	messageErreur,
	inputRef,
	autoFocus,
	onValeur,
}: {
	id: string;
	label: ReactNode;
	initial: number | null;
	min: number;
	max: number;
	strict?: boolean;
	messageErreur?: string;
	inputRef?: Ref<HTMLInputElement>;
	autoFocus?: boolean;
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
				ref={inputRef}
				autoFocus={autoFocus}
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

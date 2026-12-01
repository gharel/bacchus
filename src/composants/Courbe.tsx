import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { HEURE, MINUTE, courbe, tauxA, type Estimation, type Point } from "../calcul";
import { NBSP, fmt, fmtFourchetteTaux, fmtHeure } from "../format";
import { Icon } from "../icones";
import type { Drink } from "../types";

const HAUTEUR = 200;
const MARGE = { haut: 20, droite: 12, bas: 26, gauche: 36 };
const PAS_CLAVIER = 15 * MINUTE;

const chemin = (points: Point[], x: (t: number) => number, y: (v: number) => number) => points.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)} ${y(p.v).toFixed(1)}`).join("");

function pasHeures(duree: number, largeur: number) {
	const max = largeur < 420 ? 4 : 7;
	return [1, 2, 3, 4, 6, 12, 24].find((p) => duree / (p * HEURE) <= max) ?? 24;
}

/** Courbe du taux estimé : la bande va de l'élimination rapide (bas) à la lente (haut). */
export function Courbe({ boissons, estimation }: { boissons: Drink[]; estimation: Estimation }) {
	const boite = useRef<HTMLDivElement>(null);
	const [largeur, setLargeur] = useState(320);
	const [curseur, setCurseur] = useState<number | null>(null);

	useLayoutEffect(() => {
		const el = boite.current;
		if (!el) return;
		const mesurer = () => setLargeur(Math.max(240, Math.round(el.getBoundingClientRect().width)));
		mesurer();
		const obs = new ResizeObserver(mesurer);
		obs.observe(el);
		return () => obs.disconnect();
	}, []);

	const { maintenant, masseEau, seuil, rapide, lente } = estimation;
	const debut = Math.min(...boissons.map((d) => d.time));
	const fin = Math.max(Math.max(lente.aZero, maintenant) + 15 * MINUTE, debut + 2 * HEURE);
	const haut = courbe(boissons, masseEau, lente.beta, fin);
	const bas = courbe(boissons, masseEau, rapide.beta, fin);

	const vMax = Math.max(lente.pic, seuil);
	const pasV = vMax <= 1 ? 0.25 : vMax <= 2.5 ? 0.5 : 1;
	const yMax = Math.ceil((vMax * 1.08) / pasV) * pasV;
	const l = largeur - MARGE.gauche - MARGE.droite;
	const h = HAUTEUR - MARGE.haut - MARGE.bas;
	const x = (t: number) => MARGE.gauche + ((t - debut) / (fin - debut)) * l;
	const y = (v: number) => MARGE.haut + (1 - v / yMax) * h;
	const tDe = (px: number) => debut + ((px - MARGE.gauche) / l) * (fin - debut);

	const graduationsV: number[] = [];
	for (let v = 0; v <= yMax + 1e-9; v += pasV) graduationsV.push(v);
	const pasH = pasHeures(fin - debut, largeur);
	const graduationsH: number[] = [];
	const premiere = new Date(debut);
	premiere.setMinutes(0, 0, 0);
	for (let t = premiere.getTime(); t <= fin; t += HEURE) {
		if (t >= debut && new Date(t).getHours() % pasH === 0) graduationsH.push(t);
	}
	const heureCourte = (t: number) => `${new Date(t).getHours()}${NBSP}h`;

	const bande = `${chemin(haut, x, y)}${chemin([...bas].reverse(), x, y).replace("M", "L")}Z`;
	const valeurs = (t: number) => ({ bas: tauxA(boissons, t, masseEau, rapide.beta), haut: tauxA(boissons, t, masseEau, lente.beta) });
	const texteA = (t: number) => {
		const v = valeurs(t);
		return `${t === maintenant ? "Maintenant" : fmtHeure(t)}${NBSP}: ${fmtFourchetteTaux(v.bas, v.haut)}`;
	};

	const placer = (t: number) => setCurseur(Math.min(fin, Math.max(debut, t)));
	const surPointeur = (e: PointerEvent<SVGSVGElement>) => {
		const r = e.currentTarget.getBoundingClientRect();
		const t = tDe(e.clientX - r.left);
		placer(Math.round(t / (5 * MINUTE)) * 5 * MINUTE);
	};
	const surTouche = (e: KeyboardEvent<HTMLDivElement>) => {
		const actuel = curseur ?? maintenant;
		const pas: Record<string, number> = { ArrowLeft: -PAS_CLAVIER, ArrowDown: -PAS_CLAVIER, ArrowRight: PAS_CLAVIER, ArrowUp: PAS_CLAVIER, PageDown: -HEURE, PageUp: HEURE };
		if (e.key in pas) placer(actuel + pas[e.key]);
		else if (e.key === "Home") placer(debut);
		else if (e.key === "End") placer(fin);
		else return;
		e.preventDefault();
	};

	const lignesTableau: number[] = [];
	const heurePleine = new Date(debut);
	heurePleine.setMinutes(0, 0, 0);
	for (let t = heurePleine.getTime() + (heurePleine.getTime() < debut ? HEURE : 0); t <= fin; t += HEURE) lignesTableau.push(t);

	const vCurseur = curseur === null ? null : valeurs(curseur);
	const minutes = (t: number) => Math.round((t - debut) / MINUTE);

	return (
		<>
			<div
				ref={boite}
				className="courbe"
				tabIndex={0}
				role="slider"
				aria-label="Taux estimé selon l’heure"
				aria-valuemin={0}
				aria-valuemax={minutes(fin)}
				aria-valuenow={minutes(curseur ?? maintenant)}
				aria-valuetext={texteA(curseur ?? maintenant)}
				onKeyDown={surTouche}
				onFocus={() => setCurseur((c) => c ?? maintenant)}
				onBlur={() => setCurseur(null)}
			>
				<svg width={largeur} height={HAUTEUR} viewBox={`0 0 ${largeur} ${HAUTEUR}`} aria-hidden="true" focusable="false" onPointerMove={surPointeur} onPointerDown={surPointeur} onPointerLeave={() => setCurseur(null)}>
					{graduationsV.map((v) => (
						<g key={v}>
							<line className="courbe__grille" x1={MARGE.gauche} x2={largeur - MARGE.droite} y1={y(v)} y2={y(v)} />
							<text className="courbe__texte" x={MARGE.gauche - 6} y={y(v)} textAnchor="end" dominantBaseline="middle">
								{v === 0 ? "0" : fmt(v, v % 0.5 ? 2 : 1)}
							</text>
						</g>
					))}
					{graduationsH.map((t) => (
						<text key={t} className="courbe__texte" x={x(t)} y={HAUTEUR - 6} textAnchor="middle">
							{heureCourte(t)}
						</text>
					))}
					<path className="courbe__bande" d={bande} />
					<path className="courbe__ligne" d={chemin(haut, x, y)} />
					<path className="courbe__ligne" d={chemin(bas, x, y)} />
					<line className="courbe__seuil" x1={MARGE.gauche} x2={largeur - MARGE.droite} y1={y(seuil)} y2={y(seuil)} />
					<text className="courbe__texte" x={largeur - MARGE.droite} y={y(seuil) - 5} textAnchor="end">
						{`seuil ${fmt(seuil, 1)}`}
					</text>
					<line className="courbe__maintenant" x1={x(maintenant)} x2={x(maintenant)} y1={MARGE.haut - 4} y2={HAUTEUR - MARGE.bas} />
					{curseur === null && (
						<text className="courbe__texte" x={x(maintenant)} y={MARGE.haut - 8} textAnchor={x(maintenant) > largeur - 60 ? "end" : x(maintenant) < MARGE.gauche + 40 ? "start" : "middle"}>
							maintenant
						</text>
					)}
					{curseur !== null && vCurseur && (
						<g>
							<line className="courbe__curseur" x1={x(curseur)} x2={x(curseur)} y1={MARGE.haut} y2={HAUTEUR - MARGE.bas} />
							<circle className="courbe__point" cx={x(curseur)} cy={y(vCurseur.haut)} r={4} />
							<circle className="courbe__point" cx={x(curseur)} cy={y(vCurseur.bas)} r={4} />
						</g>
					)}
				</svg>
				{curseur !== null && vCurseur && (
					<div className="courbe__bulle" style={{ left: Math.min(Math.max(x(curseur), 70), largeur - 70) }}>
						<strong>{fmtFourchetteTaux(vCurseur.bas, vCurseur.haut)}</strong>
						<span>{curseur === maintenant ? "maintenant" : fmtHeure(curseur)}</span>
					</div>
				)}
			</div>
			<ul className="courbe__legende">
				<li>
					<span className="courbe__cle courbe__cle--bande" aria-hidden="true" />
					Taux estimé, d’une élimination rapide à lente
				</li>
				<li>
					<span className="courbe__cle courbe__cle--seuil" aria-hidden="true" />
					Seuil de {fmt(seuil, 1)}
					{NBSP}g/L
				</li>
			</ul>
			<details className="accordeon">
				<summary>
					Valeurs heure par heure
					<Icon name="chevron" className="accordeon__chevron" />
				</summary>
				<table className="tableau">
					<thead>
						<tr>
							<th scope="col">Heure</th>
							<th scope="col">Taux estimé</th>
						</tr>
					</thead>
					<tbody>
						{lignesTableau.map((t) => {
							const v = valeurs(t);
							return (
								<tr key={t} aria-current={Math.abs(t - maintenant) < 30 * MINUTE ? "time" : undefined}>
									<td>{fmtHeure(t)}</td>
									<td>{fmtFourchetteTaux(v.bas, v.haut)}</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</details>
		</>
	);
}

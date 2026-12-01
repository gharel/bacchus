# Bacchus

Estimer son taux d’alcoolémie avec la formule de Widmark : consommations, poids, temps écoulé. Outil informatif qui ne remplace pas un éthylotest.

En ligne : https://gharel.github.io/bacchus/

## Calcul

- Alcool pur (g) = volume (mL) × degré (% vol) / 100 × 0,789, la densité de l’éthanol en g/mL.
- Taux au pic (g/L) = alcool pur / (poids × r), avec le coefficient de diffusion de Widmark r = 0,68 pour un homme et 0,55 pour une femme.
- Taux maintenant = taux au pic − 0,15 g/L par heure écoulée depuis la première boisson (élimination moyenne), jamais sous 0.
- Seuil de 0,5 g/L (seuil légal en France). Il se juge sur le taux arrondi affiché : dès que « 0,50 » s’affiche, le badge, l’alerte et le temps d’attente (au moins une minute) disent que le seuil est atteint.
- Toutes les consommations sont supposées absorbées dès le début : c’est une estimation, pas une mesure.

Les constantes sont dans `src/constants.ts`.

## Bornes de saisie

| Champ | Bornes | Hors bornes |
| --- | --- | --- |
| Poids | 30 à 200 kg | aucun taux calculé (« — ») et message sous le champ |
| Heures écoulées | 0 à 48 h | ramenées à la borne la plus proche |
| Volume d’une boisson | 0 à 300 cL | ramené à la borne la plus proche |
| Degré | 0 à 100 % vol | ramené à la borne la plus proche |

Les nombres se saisissent avec une virgule ou un point. La saisie reste telle quelle pendant la frappe et se remet au propre en quittant le champ (un champ vide vaut 0, sauf le poids).

## Interface

Socle commun des applis perso (décidé le 1er décembre 2026) : `src/socle-shadcn.css`, copie du maître `perso/socle/socle-shadcn.css` (shadcn/ui en CSS pur : Inter, fond neutre, contrôles de 36 px, 44 px au doigt, rayons 8 et 14 px), branché sur Tailwind par `@theme inline` dans `src/main.css`. Bacchus ne pose que sa couleur de marque (bordeaux, `--marque`). Thème clair, sombre ou système (clé `skazy-outils:theme`, commune aux outils de gharel.github.io). Aucune saisie n’est enregistrée.

## Commandes

- `npm run dev` : développement
- `npm run lint` : vérification ESLint
- `npm run build` : vérification des types et construction dans `dist/`
- `npm run preview` : aperçu de la construction

# Bacchus

Estimer son taux d’alcoolémie et l’heure à laquelle il repasse sous le seuil légal : formule de Widmark, heure de chaque boisson, poids, sexe. Outil informatif qui ne remplace pas un éthylotest.

En ligne : https://gharel.github.io/bacchus/ (installable, utilisable hors ligne)

## Calcul

Le calcul est dans `src/calcul.ts`, testé par `src/calcul.test.ts` ; les constantes sont dans `src/constants.ts`.

- Alcool pur (g) = volume (mL) × degré (% vol) / 100 × 0,789, la densité de l’éthanol en g/mL, multiplié par le nombre de boissons de la ligne. Un verre standard contient 10 g.
- Chaque boisson ajoute alcool pur / (poids × r) au taux, en entier, à son heure (absorption supposée immédiate), avec le coefficient de diffusion de Widmark r = 0,68 pour un homme et 0,55 pour une femme.
- Le taux baisse ensuite à vitesse constante, sans jamais passer sous 0 : une pause entre deux verres ne « rembourse » rien. Une bière à 18 h puis trois à 23 h donnent 1,09 g/L à 23 h 30 (homme de 75 kg), là où un calcul depuis la première boisson donnerait 0,72 g/L.
- La vitesse d’élimination est une fourchette : de 0,15 g/L par heure (élimination rapide, taux le plus bas) à 0,10 g/L par heure (lente, taux le plus haut). Le taux et les heures s’affichent pour les deux.
- Seuils (France) : 0,5 g/L ; 0,2 g/L en permis probatoire, en apprentissage (conduite accompagnée ou supervisée) et pour les conducteurs de transport en commun ; délit dès 0,8 g/L. Équivalent dans l’air expiré : la moitié, en mg/L (0,5 g/L = 0,25 mg/L).
- Le verdict se juge sur le taux le plus haut de la fourchette, arrondi comme à l’affichage : dès que « 0,50 » s’affiche, le seuil est atteint et l’attente dure au moins une minute. Paliers : sous 0,2 g/L ; de 0,2 g/L au seuil (vigilance) ; seuil atteint ; 0,8 g/L et plus.

## Saisie

| Champ | Bornes | Hors bornes |
| --- | --- | --- |
| Sexe et poids | à renseigner, 30 à 200 kg | aucun taux calculé, message sous le champ |
| Heure d’une boisson | les 24 dernières heures | une heure à venir de moins d’une heure vaut maintenant, au-delà c’est la veille |
| Quantité d’une ligne | 1 à 30 | boutons désactivés aux bornes |
| Volume d’une boisson | 0 à 300 cL | ramené à la borne la plus proche |
| Degré | 0 à 100 % vol | ramené à la borne la plus proche |

Chaque ajout prend l’heure actuelle. La même boisson ajoutée moins de 2 minutes après rejoint sa ligne (trois appuis sur « Bière 50 cL » pour une tournée de trois). Les nombres se saisissent avec une virgule ou un point.

## Interface

Socle commun des applis perso (décidé le 1er décembre 2026) : `src/socle-shadcn.css`, copie du maître `perso/socle/socle-shadcn.css` (shadcn/ui en CSS pur : Inter, fond neutre, contrôles de 36 px, 44 px au doigt, rayons 8 et 14 px), branché sur Tailwind par `@theme inline` dans `src/main.css`. Bacchus ne pose que sa couleur de marque (bordeaux, `--marque`) et une couleur de données pour la courbe (`--donnee-taux`, bleu). Thème clair, sombre ou système (clé `skazy-outils:theme`, commune aux outils de gharel.github.io).

- Sur ordinateur, le résultat reste à droite pendant la saisie ; sur téléphone et tablette, une barre en bas donne le taux et l’heure de retour sous le seuil.
- Courbe du taux (bande entre élimination rapide et lente), parcourable au pointeur ou au clavier (flèches), avec ses valeurs heure par heure.
- Une suppression se rétablit pendant 10 secondes ; « Effacer la soirée » aussi.
- Rien n’est enregistré, sauf si l’on coche « Garder sur cet appareil » : profil et boissons restent alors dans le navigateur (clé `bacchus:soiree`), et les boissons s’effacent 24 h après la dernière.
- Hors ligne : `src/sw.js`, complété à la construction par `vite.config.ts` avec la liste des fichiers (polices latines seulement). Une nouvelle version attend l’accord de l’utilisateur : bandeau « Mettre à jour » et bouton « Rechercher une mise à jour » en bas de page (`src/maj.ts`, copie de `perso/socle/maj.ts`). Icônes installables dans `public/icones/`, tirées de `perso/socle/icones/bacchus.svg`.

## Commandes

- `npm run dev` : développement
- `npm test` : tests du calcul (Vitest)
- `npm run lint` : vérification ESLint
- `npm run build` : vérification des types et construction dans `dist/`
- `npm run preview` : aperçu de la construction

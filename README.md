# Bacchus

Estimer son taux d’alcoolémie avec la formule de Widmark : consommations, poids, temps écoulé. Outil informatif qui ne remplace pas un éthylotest.

En ligne : https://gharel.github.io/bacchus/

## Interface

Socle commun des applis perso (décidé le 1er décembre 2026) : `src/socle-shadcn.css`, copie du maître `perso/socle/socle-shadcn.css` (shadcn/ui en CSS pur : Inter, fond neutre, contrôles de 36 px, 44 px au doigt, rayons 8 et 14 px), branché sur Tailwind par `@theme inline` dans `src/main.css`. Bacchus ne pose que sa couleur de marque (bordeaux, `--marque`). Thème clair, sombre ou système (clé `skazy-outils:theme`, commune aux outils de gharel.github.io).

## Commandes

- `npm run dev` : développement
- `npm run build` : construction dans `dist/`

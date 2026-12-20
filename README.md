# Planning des thérapeutes (React + Vite)

    npm install
    npm run dev

## Profils utilisateurs (codes de démonstration)
Connexion par code numérique (8 chiffres maximum), modifiable dans Réglages (Superviseur) :
- 111111 Superviseur (ZEBUTECH) — Admin : tout
- 222222 Responsable Client — voit la colonne du chiffre d'affaires
- 333333 Employé — ne voit pas le chiffre d'affaires
- 444444 Stagiaire — ne voit pas le chiffre d'affaires

## Déploiement Vercel
`npm install` puis `npm run build` (sortie : dist). Ne jamais committer node_modules ni dist (voir .gitignore).

## Responsive et tactile (téléphone Android / iOS, tablette, sans souris)

- Mise en page adaptée : tablette paysage (colonne unique dès 1179 px), tablette portrait (colonne thérapeutes réduite, ≤ 900 px), téléphone (barre de navigation en bas, options repliables, fenêtres en feuille plein écran, ≤ 760 / 640 px).
- Planning : un doigt = défiler ; **appui long puis glisser** = déplacer / changer la durée (bords) ; **pincer** = zoom ; **tap** = sélectionner (barre d'actions en bas : arrivée/partie, modifier, dupliquer, autre jour, annuler) ; **double-tap** sur une réservation = modifier ; **double-tap** sur une case libre = nouvelle réservation.
- Souris et clavier fonctionnent comme avant (survol, glisser immédiat, Ctrl + molette, flèches).
- Champs à 16 px minimum (pas de zoom automatique sur iOS), cibles tactiles ≥ 44 px, zones de sécurité (encoche / barre d'accueil) respectées.

Lancer : `npm install` puis `npm run dev` (ou `npm run build`).

## Devises
Sélecteur en haut (MGA · EUR · USD · CHF · JPY). Les données restent en Ariary ; l'affichage et la saisie des prix sont convertis, sans symbole « Ar ». Les taux (indicatifs) se modifient dans Réglages → « Devises : taux de change » (`src/currency.js`).

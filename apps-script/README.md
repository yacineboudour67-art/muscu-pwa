# Synchronisation Google Sheets — pas à pas

Objectif : enregistrer les séries et le poids dans un Google Sheet, et lire le programme depuis
l'onglet « Entraînement ».

## A. Importer l'Excel dans Google Sheets
1. Va sur https://sheets.google.com → **Vierge** (nouveau classeur).
2. Menu **Fichier → Importer → Importer**.
3. Onglet **Importer**, glisse `Programme_musculation_Yacine.xlsx`.
4. Dans « Emplacement d'importation », choisis **Remplacer la feuille de calcul** → **Importer les données**.
5. Tu dois voir les onglets **« Entraînement »** et **« Plan Alimentaire »** en bas.

## B. Créer l'onglet « Journal »
> Le script le crée automatiquement au premier envoi, mais tu peux le préparer :
1. En bas, clique sur **+** pour ajouter une feuille, renomme-la **Journal**.
2. Ligne 1, colonnes A→J :
   `date | semaine | séance | exercice | série | charge | reps | RIR | douleur genou | note`

## C. Coller le script
1. Dans le Google Sheet : menu **Extensions → Apps Script**.
2. Supprime le contenu de `Code.gs`, colle tout le contenu de **`apps-script/Code.gs`**.
3. **Enregistrer** (icône disquette).

## D. Déployer en application web
1. En haut à droite : **Déployer → Nouveau déploiement**.
2. Roue dentée ⚙ → **Application web**.
3. Réglages :
   - **Description** : `muscu`
   - **Exécuter en tant que** : **Moi**
   - **Qui a accès** : **Tout le monde**
4. **Déployer**. Autorise l'accès (choisis ton compte → « Avancé » → « Accéder à (non sécurisé) » → « Autoriser »).
5. Copie l'**URL de l'application web** (elle finit par **`/exec`**).

## E. Brancher l'app
1. Ouvre l'app → onglet **Réglages**.
2. Colle l'URL dans « URL du script », **Tester** (doit afficher ✅), puis **Enregistrer**.

À partir de là :
- Chaque **série validée** et chaque **entrée de poids** est écrite en local, puis envoyée au Sheet
  dès qu'il y a du réseau (file d'attente hors-ligne, visible dans Réglages).
- Les **séries** vont dans l'onglet **Journal**.
- Le **poids / tour de taille / pas** vont dans **Plan Alimentaire**, sous un bloc « Suivi corporel (app) ».

## Mettre à jour le script plus tard
Après avoir modifié `Code.gs` : **Déployer → Gérer les déploiements → ✏️ (modifier) → Version : Nouvelle version → Déployer**.
L'URL `/exec` reste la même.

## Notes
- `doGet` renvoie le programme en JSON lu depuis « Entraînement » (même structure que `data/programme.json`).
- `doPost` reçoit `{ "type": "set" | "body" | "seance", "row": { … } }`.

# Muscu — Programme Yacine (PWA)

Application mobile (PWA) pour suivre mes séances de musculation, construite à partir de
`Programme_musculation_Yacine.xlsx`. Fonctionne **hors-ligne**, **sans compte ni serveur**,
données stockées **sur le téléphone** (IndexedDB). Synchronisation **optionnelle** vers
Google Sheets.

## Stack
React + Vite + TypeScript · Tailwind · Recharts · Dexie (IndexedDB) · vite-plugin-pwa

## Données
Tout le programme est extrait dans [`data/programme.json`](data/programme.json) et chargé par l'app.
Pour ré-extraire depuis l'Excel : voir `scripts/extract.py` (openpyxl).

---

## 1. Lancer en local

```bash
npm install
npm run dev
```

Ouvre http://localhost:5173

## 2. Ouvrir sur le téléphone (même Wi-Fi)

Le serveur est déjà configuré avec `--host`. Au démarrage, Vite affiche une ligne **Network**,
par ex. `http://192.168.1.23:5173`.

1. Téléphone et ordinateur sur le **même Wi-Fi**.
2. Sur le téléphone, ouvre l'adresse **Network** dans le navigateur.
3. (iPhone/Safari) Partager → « Sur l'écran d'accueil ». (Android/Chrome) menu ⋮ → « Installer l'application ».

> En réseau local (http), le service worker peut ne pas s'activer : l'installation « pour de bon »
> se fait après mise en ligne (étape 3) en **https**.

## 3. Mettre en ligne gratuitement (installation définitive)

```bash
npm run build      # génère le dossier dist/
```

### Option A — Netlify (glisser-déposer, le plus simple)
1. Va sur https://app.netlify.com/drop
2. Glisse le dossier **`dist/`**.
3. Tu obtiens une URL `https://…netlify.app` → ouvre-la sur le téléphone → « Ajouter à l'écran d'accueil ».

### Option B — Vercel
```bash
npm i -g vercel
vercel        # puis: vercel --prod
```
Framework détecté : Vite. Build command `npm run build`, output `dist`.

### Option C — Netlify CLI
```bash
npm i -g netlify-cli
netlify deploy --dir=dist --prod
```

Une fois en https, l'app est **installable** et **utilisable hors-ligne**.

---

## 4. Synchronisation Google Sheets (optionnelle)

Voir [`apps-script/README.md`](apps-script/README.md) pour le pas-à-pas :
importer l'Excel dans Google Sheets, coller le script, le déployer, et coller l'URL
dans l'écran **Réglages** de l'app.

## Écrans
- **Accueil** : semaine en cours (bandeau orange) + prochaine séance + « Commencer ».
- **Séance** : un exercice à la fois, une ligne par série (charge/reps), validation + minuteur de
  repos auto (vibration), rappel de la dernière fois, bouton **Alternative**, curseur **douleur genou**
  (séance Lower + fin de séance, alerte si > 3).
- **Progression** : charge max & volume par semaine, records (PR) par exercice.
- **Corps** : poids du matin, tour de taille, pas + moyenne par semaine.
- **Réglages** : export CSV / Excel, URL du script Google, file d'attente de synchro.

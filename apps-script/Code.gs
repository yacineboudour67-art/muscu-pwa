/**
 * Muscu — Google Apps Script (application web)
 * -------------------------------------------------
 * - doGet  : renvoie le programme en JSON (lu depuis l'onglet "Entraînement")
 * - doPost : ajoute les séries reçues dans l'onglet "Journal"
 *            et le poids / tour de taille / pas dans "Plan Alimentaire"
 *
 * Déploiement : Déployer > Nouveau déploiement > Type "Application web"
 *   - Exécuter en tant que : Moi
 *   - Qui a accès : Tout le monde
 * Copier l'URL ".../exec" dans l'écran Réglages de l'app.
 */

var BLOCK = 12;      // colonnes par semaine dans "Entraînement"
var NWEEKS = 10;

function doGet() {
  var data = lireProgramme();
  return json(data);
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var type = body.type;
    var row = body.row || {};
    if (type === 'set') {
      ajouterJournal(row);
    } else if (type === 'body') {
      ajouterCorporel(row);
    } else if (type === 'seance') {
      // marqueur fin de séance -> ligne dans le Journal
      ajouterJournal({
        date: row.date, semaine: row.semaine, seanceTitre: row.seanceTitre,
        exerciceNom: 'FIN DE SÉANCE', serie: '', charge: '', reps: '', rir: '',
        douleurGenou: row.douleurFin, note: row.note
      });
    }
    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  }
}

/* ---------- utilitaires ---------- */

function json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function ss() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function sheetOuCree(nom, entetes) {
  var s = ss().getSheetByName(nom);
  if (!s) {
    s = ss().insertSheet(nom);
    if (entetes) s.appendRow(entetes);
  }
  return s;
}

/* ---------- JOURNAL (doPost) ---------- */

var JOURNAL_HEADERS = ['date', 'semaine', 'séance', 'exercice', 'série',
  'charge', 'reps', 'RIR', 'douleur genou', 'note'];

function ajouterJournal(r) {
  var s = sheetOuCree('Journal', JOURNAL_HEADERS);
  s.appendRow([
    r.date || '', r.semaine || '', r.seanceTitre || '', r.exerciceNom || '',
    r.serie || '', r.charge == null ? '' : r.charge,
    r.reps == null ? '' : r.reps, r.rir || '',
    r.douleurGenou == null ? '' : r.douleurGenou, r.note || ''
  ]);
}

/* ---------- SUIVI CORPOREL (doPost) ---------- */
/* Ajouté en bas de "Plan Alimentaire", sous un petit en-tête dédié. */

var CORP_HEADERS = ['date', 'semaine', 'poids matin (kg)', 'tour de taille (cm)', 'pas', 'note'];

function ajouterCorporel(r) {
  var s = ss().getSheetByName('Plan Alimentaire');
  if (!s) s = sheetOuCree('Plan Alimentaire');
  // trouver / créer la zone "Suivi corporel (app)"
  var marqueur = 'Suivi corporel (app)';
  var found = -1;
  var vals = s.getRange(1, 1, s.getLastRow() || 1, 1).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (vals[i][0] === marqueur) { found = i + 1; break; }
  }
  if (found === -1) {
    s.appendRow([]);
    s.appendRow([marqueur]);
    s.appendRow(CORP_HEADERS);
  }
  s.appendRow([
    r.date || '', r.semaine || '',
    r.poidsMatin == null ? '' : r.poidsMatin,
    r.tourTaille == null ? '' : r.tourTaille,
    r.pas == null ? '' : r.pas,
    r.note || ''
  ]);
}

/* ---------- LECTURE DU PROGRAMME (doGet) ---------- */

function lireProgramme() {
  var s = ss().getSheetByName('Entraînement');
  if (!s) return { erreur: 'Onglet "Entraînement" introuvable' };
  var grid = s.getDataRange().getValues(); // 2D array
  var norm = function (v) { return v == null ? '' : String(v).trim(); };

  // semaines (ligne 0 = titres, ligne 1 = notes)
  var semaines = [];
  for (var w = 0; w < NWEEKS; w++) {
    var c = w * BLOCK;
    semaines.push({
      numero: w + 1,
      titre: norm(grid[0][c]) || ('Semaine ' + (w + 1)),
      note: grid[1] ? norm(grid[1][c]) : ''
    });
  }

  var STOP = ['Marche & genou', 'Volume hebdomadaire'];
  function sessionKey(cell) {
    if (cell.indexOf('Upper 1') === 0) return ['Upper 1', 'Upper 1'];
    if (cell.indexOf('Lower') === 0) return ['Lower', cell];
    if (cell.indexOf('Upper 2') === 0) return ['Upper 2', 'Upper 2'];
    if (cell.indexOf('Complémentaire') === 0) return ['Complémentaire', cell];
    return null;
  }
  function parseAlt(rem) {
    if (!rem) return null;
    var low = rem.toLowerCase();
    if (low.indexOf('alt.') === 0 || low.indexOf('alt ') === 0)
      return rem.replace(/^alt\.?\s*:?\s*/i, '').trim();
    if (low.indexOf('ou ') === 0) return rem.substring(3).trim();
    if (rem.indexOf(' / ') !== -1) return rem;
    return null;
  }

  var seances = [];
  var cur = null, seenEx = false, exCount = 0;
  for (var r = 2; r < grid.length; r++) {
    var c0 = norm(grid[r][0]);
    var stop = false;
    for (var k = 0; k < STOP.length; k++) if (c0.indexOf(STOP[k]) === 0) stop = true;
    if (stop) break;
    var key = sessionKey(c0);
    if (key) {
      if (cur) seances.push(cur);
      cur = {
        id: key[0].toLowerCase().replace(/ /g, ''),
        cle: key[0], titre: key[1], echauffement: [], exercices: []
      };
      seenEx = false; exCount = 0;
      // ligne suivante = en-têtes
      if (r + 1 < grid.length && norm(grid[r + 1][1]).toLowerCase() === 'mouvement') r++;
      continue;
    }
    if (!cur) continue;
    var label = norm(grid[r][0]), mouv = norm(grid[r][1]);
    if (!label && !mouv) continue;
    var serie = norm(grid[r][2]), reps = norm(grid[r][3]), rir = norm(grid[r][4]);
    var charge = norm(grid[r][5]), rem = norm(grid[r][6]), repos = norm(grid[r][7]);
    var isWarm = label.toLowerCase().indexOf('échauffement') === 0 ||
      (!seenEx && label.indexOf('Exercice') !== 0);
    if (label.indexOf('Exercice') === 0) { seenEx = true; isWarm = false; }
    if (isWarm) {
      cur.echauffement.push({ nom: mouv || label, series: serie, reps: reps, charge: charge, remarque: rem });
    } else {
      if (label.indexOf('Exercice') === 0) exCount++;
      var cl = charge.toLowerCase();
      cur.exercices.push({
        num: exCount, position: label, nom: mouv, mouvement: mouv,
        series: serie, reps: reps, rir: rir,
        chargeDepart: (cl === 'à noter' || cl === 'x' || cl === '') ? '' : charge,
        repos: repos, consignes: rem, alternative: parseAlt(rem),
        superset: label === ''
      });
    }
  }
  if (cur) seances.push(cur);

  return { meta: { source: 'Google Sheets', nbSemaines: NWEEKS }, semaines: semaines, seances: seances };
}

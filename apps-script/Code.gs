/**
 * Portail mike8999 — réglages partagés du mode professeur
 * (rubriques, masquages, modifications, ajouts), valables sur tous les appareils
 * et sur la page élèves.
 *
 * Propriété du script à créer (Paramètres du projet → Propriétés du script) :
 *   PIN = code professeur demandé par le portail
 * Déploiement : application web, exécuter en tant que moi, accès tout le monde.
 */

const MORCEAU = 8000; // une propriété de script = 9 Ko maximum

/** Lecture publique : GET …/exec?action=portail */
function doGet(e) {
  try {
    return json_({ ok: true, reglages: lire_() });
  } catch (err) {
    return json_({ ok: false, erreur: String(err.message || err) });
  }
}

/** Écriture protégée : POST {action:"portail", pin, reglages} */
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    ecrire_(d.pin, d.reglages);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, erreur: String(err.message || err) });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function lire_() {
  const p = PropertiesService.getScriptProperties();
  const n = Number(p.getProperty('REGLAGES_N') || 0);
  if (!n) return null;
  let txt = '';
  for (let i = 0; i < n; i++) txt += p.getProperty('REGLAGES_' + i) || '';
  try { return JSON.parse(txt); } catch (e) { return null; }
}

function ecrire_(pin, reglages) {
  const p = PropertiesService.getScriptProperties();
  const attendu = p.getProperty('PIN');
  if (!attendu) throw new Error('PIN non configuré dans le script');
  if (String(pin || '').trim() !== String(attendu).trim()) throw new Error('Code professeur incorrect');
  if (!reglages || typeof reglages !== 'object') throw new Error('Réglages manquants');
  const txt = JSON.stringify(reglages);
  if (txt.length > 400000) throw new Error('Réglages trop volumineux');

  const verrou = LockService.getScriptLock();
  verrou.waitLock(20000);
  try {
    const ancien = Number(p.getProperty('REGLAGES_N') || 0);
    const morceaux = {};
    let n = 0;
    for (let i = 0; i < txt.length; i += MORCEAU) morceaux['REGLAGES_' + (n++)] = txt.slice(i, i + MORCEAU);
    morceaux.REGLAGES_N = String(n);
    p.setProperties(morceaux);
    for (let i = n; i < ancien; i++) p.deleteProperty('REGLAGES_' + i);
  } finally {
    verrou.releaseLock();
  }
}

/** Facultatif : à exécuter dans l'éditeur pour vérifier ce qui est enregistré. */
function voirReglages() {
  Logger.log(JSON.stringify(lire_(), null, 2) || 'Aucun réglage enregistré pour l’instant.');
}

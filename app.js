/* Petite Fortune : l'appli de budget de Maëva (version 1, 22/12/2026).
   Tout reste sur le téléphone (stockage local du navigateur) : rien n'est envoyé nulle part.
   Montants en centimes (nombres entiers). Dates en texte AAAA-MM-JJ.
   Paramètres d'essai, jamais enregistrés : ?demo (chiffres des maquettes) ou ?demo=vide, &jour=AAAA-MM-JJ, &photo&ecran=… */
(() => {
  'use strict';

  const CLE = 'petite-fortune.v1';
  const P = new URLSearchParams(location.search);
  const PHOTO = P.has('photo');
  const DEMO = P.has('demo') ? (P.get('demo') || 'maquettes') : null;
  const VERSION = '1.13 du 01/01/2027';
  const CLE_GUIDE = 'petite-fortune.guide'; // le guide ouvert sur ce téléphone { code, sceau, contenu } : jamais dans la sauvegarde

  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const SOURCES = [{ v: 'salaire', n: 'Salaire' }, { v: 'prime', n: 'Prime' }, { v: 'remboursement', n: 'Remboursement' }, { v: 'autre', n: 'Autre' }];
  const CATS_DEPART = ['Maison', 'Courses', 'Beauté & soins', 'Cafés & sorties', 'Shopping', 'Cadeaux'];
  /* « Prévoir » devient une rubrique à part, juste après le Budget (Maëva, 22/12/2026 : « une rubrique prévisionnel ») */
  /* Aperçu « plus simple » (avis de Dario, 22/12/2026) : 5 onglets ; le carnet s'ouvre depuis Budget, le plan depuis Épargne */
  const ONGLETS = [['accueil', 'ACCUEIL'], ['budget', 'BUDGET'], ['prevoir', 'PRÉVOIR'], ['epargne', 'ÉPARGNE'], ['bilan', 'BILAN']];
  const PARENT = { carnet: 'budget', plan: 'epargne', guide: 'accueil' };

  /* Les phrases d'inspiration (documents/Projets/Petite Fortune - phrases d'inspiration). Une par jour, dans l'ordre. */
  const PHRASES = [
    { t: "Si tu fais ce que tu as toujours fait, tu obtiendras ce que tu as toujours obtenu." },
    { t: "Le vrai chic, c'est un compte qui respire." },
    { t: "Le luxe, c'est de ne rien devoir à personne." },
    { t: "Tu n'as pas besoin de plus. Tu as besoin d'un plan." },
    { t: "Un rêve devient un plan dès qu'il a une date." },
    { t: "Une envie peut attendre 48 heures. Un rêve mérite une date." },
    { t: "Ta rich girl era commence par une petite habitude." },
    { t: "Le chic ne se compte pas en sacs, mais en mois d'avance." },
    { t: "Ce que tu notes, tu le maîtrises." },
    { t: "L'élégance, c'est choisir. Même ses dépenses." },
    { t: "Méfie-toi des petites dépenses : une petite fuite coule un grand navire.", a: 'Benjamin Franklin' },
    { t: "Dépenser moins, ce n'est pas se priver : c'est choisir mieux." },
    { t: "Paie-toi d'abord, offre-toi ensuite." },
    { t: "Aujourd'hui une décision, dans un an une liberté." },
    { t: "Le calme financier est le plus bel accessoire." },
    { t: "Moins d'achats, plus de choix." },
    { t: "Ce n'est pas celui qui a peu qui est pauvre, mais celui qui désire davantage.", a: 'Sénèque' },
    { t: "Une journée sans dépense, c'est une journée pour ton rêve." },
    { t: "Ton futur toi te dit merci." },
    { t: "Riche en calme, pas en tickets de caisse." },
    { t: "Chaque euro mis de côté est une promesse tenue envers toi." }
  ];
  const DECALAGE = 2; // le 22/12/2026, la phrase du jour est la première de la liste

  const NBSP = ' ', NNBSP = ' ';
  const CROIX = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#8C8183" stroke-width="1.1" stroke-linecap="round"><path d="M1 1l12 12M13 1L1 13"/></svg>';
  const CROIX_P = '<svg width="9" height="9" viewBox="0 0 14 14" fill="none" stroke="#8C8183" stroke-width="1.4" stroke-linecap="round"><path d="M1 1l12 12M13 1L1 13"/></svg>';
  const EFFACER = '<svg width="26" height="18" viewBox="0 0 26 18" fill="none" stroke="#1E1416" stroke-width="1.1" stroke-linejoin="round"><path d="M8.5 1.5h15a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-15L1.5 9z"/><path d="M12.5 6l6 6M18.5 6l-6 6"/></svg>';
  const COCHE = '<svg width="9" height="7" viewBox="0 0 9 7" fill="none" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M1 3.6l2.3 2.2L8 1"/></svg>';

  /* ---------- Petits outils ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const enDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const auj = () => { const j = P.get('jour'); return (j && /^\d{4}-\d{2}-\d{2}$/.test(j)) ? j : iso(new Date()); };
  const moisDe = s => s.slice(0, 7);
  const nbJours = mo => { const [y, m] = mo.split('-').map(Number); return new Date(y, m, 0).getDate(); };
  const decale = (mo, n) => { let [y, m] = mo.split('-').map(Number); m += n; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return y + '-' + pad(m); };
  const rang = mo => Number(mo.slice(0, 4)) * 12 + Number(mo.slice(5, 7));
  const Maj = s => s.charAt(0).toUpperCase() + s.slice(1);
  const nomMois = mo => MOIS[Number(mo.slice(5, 7)) - 1];
  const autreAnnee = s => s.slice(0, 4) !== auj().slice(0, 4);
  const moisTitre = mo => Maj(nomMois(mo)) + (autreAnnee(mo) ? ' ' + mo.slice(0, 4) : '');
  const jourTxt = j => (j === 1 ? '1er' : String(j));
  const dateLongue = s => { const d = enDate(s); return JOURS[d.getDay()] + ' ' + jourTxt(d.getDate()) + ' ' + MOIS[d.getMonth()] + (autreAnnee(s) ? ' ' + s.slice(0, 4) : ''); };
  const dateCourte = s => { const d = enDate(s); return jourTxt(d.getDate()) + ' ' + MOIS[d.getMonth()] + (autreAnnee(s) ? ' ' + s.slice(0, 4) : ''); };
  const typo = s => String(s).replace(/ ([:;!?])/g, NBSP + '$1');
  const ponct = (s, f) => { s = String(s || '').trim(); return /[.,;:!?…]$/.test(s) ? s : s + f; };
  const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  /* Un nom sans majuscules ni accents, pour reconnaître « Vandenborre » comme « vandenborre » */
  const simple = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const parDate = (x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0);

  /* Montants */
  function euros(c, toujours) {
    const neg = c < 0; c = Math.abs(Math.round(c));
    const e = Math.floor(c / 100), ct = c % 100;
    let s = String(e).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
    if (toujours || ct) s += ',' + pad(ct);
    return (neg ? '−' + NNBSP : '') + s;
  }
  /* Montants masqués (Maëva, 22/12/2026 : « si les utilisateurs veulent montrer l'app ») : un toucher sur un grand montant cache TOUS les montants
     de l'appli par 3 symboles chics ; les catégories et les noms restent. Les champs de saisie ne sont jamais masqués (ils passent par euros()). */
  const MASQUES = { '🍸': '🍸🍸🍸', '🥂': '🥂🥂🥂', '*': '***' };
  const masque = () => MASQUES[S.masqueAvec] || MASQUES['🍸'];
  const eur = (c, t) => (S.masque ? masque() : euros(c, t) + NBSP + '€');
  const grand = c => (S.masque ? `<span class="masque${S.masqueAvec === '*' ? ' etoiles' : ''}">${masque()}</span>` : esc(euros(c)) + '<span class="eur">€</span>');
  /* Dépassement (Maëva, 22/12/2026) : le montant en rouge, « au-delà » en gras */
  const depasse = (c, mot) => `<span class="depasse"><span class="chiffre rouge">${esc(eur(c))}</span><b>${esc(mot || 'au-delà')}</b></span>`;
  function centimes(txt) {
    if (txt == null) return null;
    const s = String(txt).replace(/[\s  €]/g, '').replace(',', '.');
    if (s === '') return null;
    const n = Number(s);
    if (!isFinite(n) || n < 0) return null;
    return Math.round(n * 100);
  }
  const versTexte = c => (c == null || c === 0) ? '' : euros(c).replace(/ /g, '');

  /* ---------- Données ---------- */
  function vide() {
    /* prevus[mois] = { revenus, revs, epargne, cats: { idCatégorie: budget de ce mois-là }, pret: date de validation } ; prevues = dépenses prévues en plus { id, mo, nom, montant } (22/12/2026)
       revs = les revenus prévus du mois, un par ligne { id, nom, montant } (1.6) ; revenus = toujours leur total (un ancien mois sans revs = une seule ligne « Revenus »)
       eps = l'épargne prévue du mois, une par ligne { id, nom, montant, pour: 'objectif' | id d'une envie | null } (1.7) ; epargne = toujours leur total
       surAccueil = ce que l'accueil montre : l'id d'une envie, 'objectif' (le grand objectif) ou null (la plus avancée) (22/12/2026)
       Une épargne versée au grand objectif porte obj:true et s'ajoute à objectif.actuel */
    return { v: 1, pret: false, prenom: '', depuis: null, categories: [], operations: [], prelevements: [], payes: {}, envies: [], objectif: null, pas: [], regles: [], epargneVisee: null, points: {}, prevus: {}, prevues: [], surAccueil: null, masque: false, masqueAvec: '🍸',
      guide: { suivi: {}, faits: {} } }; // ce qu'elle coche dans son guide (1.13) ; le tri d'une envie est sur l'envie (tri: 'oui' | 'tard' | 'non')
  }
  function suggestionsPlan(s) {
    s.pas = [
      { id: nouvelId(), texte: 'Programmer un virement automatique vers mon épargne', quand: 'le jour de la paie', fait: false },
      { id: nouvelId(), texte: 'Résilier un abonnement oublié', quand: 'cette semaine', fait: false },
      { id: nouvelId(), texte: 'Une journée sans dépense par semaine', quand: 'chaque mercredi', fait: false }
    ];
    s.regles = [
      { id: nouvelId(), si: 'un achat dépasse 50 €', alors: "j'attends 48 heures" },
      { id: nouvelId(), si: 'je reçois une prime', alors: "j'en mets la moitié de côté" }
    ];
  }
  function demo() {
    const s = vide(); s.pret = true; s.prenom = 'Maëva'; s.depuis = '2026-12-01';
    const cat = (nom, b) => ({ id: nouvelId(), nom, budget: b * 100 });
    s.categories = [cat('Maison', 800), cat('Courses', 300), cat('Beauté & soins', 120), cat('Cafés & sorties', 80), cat('Cadeaux de Noël', 150)];
    const [M, C, B, F, K] = s.categories.map(c => c.id);
    let t = 0;
    const d = (date, e, cid, note) => ({ id: nouvelId(), cree: ++t, type: 'depense', montant: Math.round(e * 100), cat: cid, note, date });
    s.operations = [
      d('2026-12-01', 520, M, 'Loyer'), d('2026-12-05', 58, M, 'Électricité'), d('2026-12-08', 42, M, 'Internet'),
      d('2026-12-03', 61.3, C, 'Courses'), d('2026-12-12', 72.5, C, 'Courses'),
      d('2026-12-09', 28, B, 'Shampoing'), d('2026-12-15', 25, B, 'Soin visage'),
      d('2026-12-02', 4.2, F, 'Café'), d('2026-12-13', 25.5, F, 'Brunch'),
      d('2026-12-14', 61.1, K, 'Écharpe pour maman'),
      d('2026-12-21', 24, K, 'Bougie parfumée'), d('2026-12-21', 14.5, F, 'Déjeuner'),
      d('2026-12-22', 3.8, F, 'Café crème'), d('2026-12-22', 46.2, C, 'Courses de la semaine'),
      d('2026-12-22', 9.9, K, 'Livre de poche'), d('2026-12-22', 12, B, 'Vernis rose poudré'),
      { id: nouvelId(), cree: ++t, type: 'revenu', montant: 182000, source: 'salaire', note: 'Salaire', date: '2026-12-01' },
      { id: nouvelId(), cree: ++t, type: 'revenu', montant: 2000, source: 'remboursement', note: 'Remboursement', date: '2026-12-18' }
    ];
    s.prelevements = [
      { id: nouvelId(), nom: 'Forfait téléphone', montant: 1500, jour: 24, cat: M, depuis: '2026-12-01' },
      { id: nouvelId(), nom: 'Assurance habitation', montant: 1800, jour: 28, cat: M, depuis: '2026-12-01' },
      { id: nouvelId(), nom: 'Salle de sport', montant: 2900, jour: 30, cat: M, depuis: '2026-12-01' }
    ];
    s.envies = [
      { id: nouvelId(), nom: 'Week-end à Positano', cible: 90000, verse: 62000 },
      { id: nouvelId(), nom: 'Parfum de niche', cible: 21000, verse: 14000 },
      { id: nouvelId(), nom: 'Manteau en laine', cible: 45000, verse: 18000 }
    ];
    s.objectif = { titre: 'Sécurité', cible: 300000, actuel: 120000, echeance: '2027-06-30' };
    /* Photos : &suraccueil=objectif ou le rang d'une envie (0, 1, 2) */
    const sa = P.get('suraccueil');
    if (sa === 'objectif') s.surAccueil = 'objectif'; else if (/^\d$/.test(sa || '')) s.surAccueil = (s.envies[Number(sa)] || {}).id || null;
    s.pas = [
      { id: nouvelId(), texte: 'Virement automatique de 300 €', quand: 'le 2 de chaque mois', fait: true },
      { id: nouvelId(), texte: 'Résilier un abonnement oublié', quand: 'avant le 10 janvier', fait: false },
      { id: nouvelId(), texte: 'Une journée sans dépense par semaine', quand: 'chaque mercredi', fait: false }
    ];
    s.regles = [
      { id: nouvelId(), si: 'un achat dépasse 50 €', alors: "j'attends 48 heures" },
      { id: nouvelId(), si: 'je reçois une prime', alors: "j'en mets la moitié de côté" }
    ];
    s.prevues = [
      { id: nouvelId(), mo: '2027-01', nom: "Soldes d'hiver", montant: 15000 },
      { id: nouvelId(), mo: '2027-03', nom: 'Anniversaire de maman', montant: 8000 }
    ];
    /* Essais du prévisionnel (1.5) : &prevu = janvier préparé et validé le 28/12 (Courses 250 au lieu de 300, Cadeaux 0 au lieu de 150, épargne 200) */
    /* Photos des montants masqués : &masque (martinis), &masque=coupes ou &masque=etoiles */
    if (P.has('masque')) { s.masque = true; s.masqueAvec = { coupes: '🥂', etoiles: '*' }[P.get('masque')] || '🍸'; }
    /* Janvier : revenus notés avant la 1.6 (un seul montant), épargne en 2 lignes (1.7) : Épargne du mois 120 + Sécurité 80 */
    if (P.has('prevu')) s.prevus['2027-01'] = { revenus: 184000, epargne: 20000, cats: { [C]: 25000, [K]: 0 }, pret: '2026-12-28',
      eps: [{ id: nouvelId(), nom: 'Épargne du mois', montant: 12000, pour: null }, { id: nouvelId(), nom: 'Sécurité', montant: 8000, pour: 'objectif' }] };
    /* Février noté avant la 1.6, en un seul montant (sans revs) : il doit s'afficher comme une ligne « Revenus » */
    if (P.has('prevu')) s.prevus['2027-02'] = { revenus: 175000 };
    /* Photo du prévisionnel sans aucun revenu (1.6) : &sansrevenus */
    if (P.has('sansrevenus')) s.operations = s.operations.filter(o => o.type !== 'revenu');
    if (DEMO !== 'histoire') s.epargneVisee = 30000;
    if (DEMO === 'depasse') {
      /* Photos d'un mois dépassé : Cafés & sorties au-delà de son budget, Disney sans budget, dépenses au-delà des revenus */
      s.operations.push(d('2026-12-19', 60, F, 'Soirée de Noël'), d('2026-12-20', 780, null, 'Disney'));
    }
    if (DEMO === 'histoire') {
      /* Essais du Bilan : septembre, octobre et novembre 2026 en plus de décembre */
      s.depuis = '2026-09-01';
      const r = (date, e, source, note) => ({ id: nouvelId(), cree: ++t, type: 'revenu', montant: e * 100, source, note, date });
      const mois = {
        '2026-09': [[1820, 'salaire', 'Salaire']], '2026-10': [[1820, 'salaire', 'Salaire'], [300, 'prime', 'Prime']], '2026-11': [[1820, 'salaire', 'Salaire']]
      };
      const dep = {
        '2026-09': [[520, M, 'Loyer'], [56, M, 'Électricité'], [42, M, 'Internet'], [62, M, 'Prélèvements'], [268, C, 'Courses'], [84, B, 'Soins'], [71, F, 'Sorties']],
        '2026-10': [[520, M, 'Loyer'], [61, M, 'Électricité'], [42, M, 'Internet'], [62, M, 'Prélèvements'], [301, C, 'Courses'], [132, B, 'Soins'], [96, F, 'Sorties'], [48, K, "Cadeau d'anniversaire"]],
        '2026-11': [[520, M, 'Loyer'], [64, M, 'Électricité'], [42, M, 'Internet'], [62, M, 'Prélèvements'], [289, C, 'Courses'], [118, B, 'Soins'], [142, F, 'Sorties'], [333, K, 'Premiers cadeaux de Noël']]
      };
      Object.keys(mois).forEach(mo => {
        mois[mo].forEach(([e, so, n], i) => s.operations.push(r(mo + (i ? '-28' : '-01'), e, so, n)));
        dep[mo].forEach(([e, cid, n], i) => s.operations.push(d(mo + '-' + pad(Math.min(28, 1 + i * 3)), e, cid, n)));
      });
      /* L'épargne notée par Maëva elle-même, sur son compte épargne */
      [['2026-09-02', 300], ['2026-10-02', 400], ['2026-11-02', 200], ['2026-12-02', 300]]
        .forEach(([date, e]) => s.operations.push({ id: nouvelId(), cree: ++t, type: 'epargne', montant: e * 100, envie: null, note: 'Compte épargne', date }));
    }
    return s;
  }
  function charger() {
    if (DEMO) return DEMO === 'vide' ? vide() : demo();
    try { const s = JSON.parse(localStorage.getItem(CLE) || 'null'); if (s && s.v === 1) return Object.assign(vide(), s); } catch (e) { /* données illisibles : on repart de zéro */ }
    return vide();
  }
  function sauver() {
    if (DEMO) return;
    try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) { message("Je n'arrive pas à enregistrer sur ce téléphone."); }
  }

  let S = charger();
  const V = { onglet: 'accueil', mois: moisDe(auj()), filtre: 'tout', vue: 'mois', annee: Number(auj().slice(0, 4)), semaine: null, prevoir: null };
  let FS = null;   // la feuille ouverte
  let MR = null;   // la mise en route
  let DLG = null;  // l'action du dialogue

  /* ---------- Calculs ---------- */
  const catDe = cid => S.categories.find(c => c.id === cid);
  const datePrel = (p, mo) => mo + '-' + pad(Math.min(p.jour, nbJours(mo)));
  const somme = arr => arr.reduce((t, o) => t + o.montant, 0);

  /* Un prélèvement dont le jour est passé devient une dépense du carnet (une seule fois par mois). */
  function appliquerPrelevements() {
    const a = auj(), moA = moisDe(a); let change = false;
    S.prelevements.forEach(p => {
      let mo = moisDe(p.depuis), garde = 0;
      while (rang(mo) <= rang(moA) && garde++ < 240) {
        const dt = datePrel(p, mo);
        if (dt >= p.depuis && dt <= a) {
          const payes = S.payes[mo] || (S.payes[mo] = []);
          if (!payes.includes(p.id)) {
            S.operations.push({ id: nouvelId(), cree: Date.now(), type: 'depense', montant: p.montant, cat: p.cat, note: p.nom, date: dt, prel: p.id });
            payes.push(p.id); change = true;
          }
        }
        mo = decale(mo, 1);
      }
    });
    if (change) sauver();
    return change;
  }
  function aVenir(mo) {
    const a = auj();
    if (mo !== moisDe(a)) return [];
    const payes = S.payes[mo] || [];
    return S.prelevements.map(p => ({ p, date: datePrel(p, mo) }))
      .filter(x => x.date > a && x.date >= x.p.depuis && !payes.includes(x.p.id))
      .sort(parDate);
  }

  /* Mes charges (demande de Maëva, 22/12/2026) : une charge se déduit d'un toucher, avant son jour, et jamais deux fois le même mois.
     S.payes[mois] = les charges déjà déduites ce mois-là. Une dépense déduite à la main porte prel (sa charge) et main: true. */
  function chargesAPayer() {
    const mo = moisDe(auj()), payes = S.payes[mo] || [];
    return S.prelevements.filter(p => !payes.includes(p.id)).map(p => ({ p, date: datePrel(p, mo) })).sort(parDate);
  }
  const dueAuto = (p, mo) => { const dt = datePrel(p, mo); return dt <= auj() && dt >= p.depuis; };
  const reservee = (p, mo) => { const dt = datePrel(p, mo); return mo === moisDe(auj()) && dt > auj() && dt >= p.depuis; };
  function marquer(pid, mo, oui) {
    const l = S.payes[mo] || (S.payes[mo] = []);
    if (oui) { if (!l.includes(pid)) l.push(pid); } else S.payes[mo] = l.filter(x => x !== pid);
  }
  function payerCharge(id) {
    const p = S.prelevements.find(x => x.id === id), a = auj(), mo = moisDe(a);
    if (!p || (S.payes[mo] || []).includes(p.id)) return null;
    const reserve = reservee(p, mo);
    const op = { id: nouvelId(), cree: Date.now(), type: 'depense', montant: p.montant, cat: p.cat, note: p.nom, date: a, prel: p.id, main: true };
    S.operations.push(op); marquer(p.id, mo, true); sauver();
    return { p, op, reserve };
  }
  function annulerCharge(op) {
    S.operations = S.operations.filter(x => x !== op);
    const p = S.prelevements.find(x => x.id === op.prel), mo = moisDe(op.date);
    if (p && !dueAuto(p, mo)) marquer(op.prel, mo, false);
    sauver();
  }
  function messageCharge(r) {
    const b = bilan(moisDe(auj())), m = r.op.montant;
    let t = `${r.p.nom} : ${eur(m)} déduits`;
    if (r.reserve && m === r.p.montant) t += ', déjà réservés dans ton reste.';
    else if (moisDe(r.op.date) === moisDe(auj()) && b.revenus) t += b.libre >= 0 ? `. Il te reste ${eur(b.libre)}.` : `. Tu dépasses de ${eur(-b.libre)}.`;
    else t += '.';
    message(t, () => { annulerCharge(r.op); rendre(); if (FS && FS.genre === 'avenir') feuilleAVenir(); message("C'est annulé."); });
  }
  /* Mon prévisionnel (Maëva, 22/12/2026) : le budget d'une catégorie prévu pour un mois précis devient son budget ce mois-là ;
     les autres mois gardent le budget de chaque mois. 0 est un vrai budget (« pas de cadeaux en janvier »). */
  const budgetPerso = (cid, mo) => { const q = mo ? S.prevus[mo] : null; return q && q.cats && q.cats[cid] != null ? q.cats[cid] : null; };
  const budgetDe = (c, mo) => { const b = budgetPerso(c.id, mo); return b != null ? b : (c.budget || 0); };
  const budgetTotalDe = mo => S.categories.reduce((t, c) => t + budgetDe(c, mo), 0);
  const epargnePrevue = mo => { const q = S.prevus[mo]; return q && q.epargne != null ? q.epargne : null; };
  const aPrevu = mo => !!(S.prevus[mo] && Object.keys(S.prevus[mo]).length) || S.prevues.some(x => x.mo === mo);
  function bilan(mo) {
    const budget = budgetTotalDe(mo);
    const dep = S.operations.filter(o => o.type === 'depense' && moisDe(o.date) === mo);
    const depense = somme(dep);
    const venir = aVenir(mo);
    const totalVenir = venir.reduce((t, x) => t + x.p.montant, 0);
    const revenus = somme(S.operations.filter(o => o.type === 'revenu' && moisDe(o.date) === mo));
    const envies = somme(S.operations.filter(o => o.type === 'epargne' && moisDe(o.date) === mo));
    const reste = budget - depense - totalVenir;
    /* Ce que je peux encore dépenser (accueil, demande de Maëva du 22/12/2026) :
       revenus du mois - dépenses du mois - prélèvements encore à venir - ce que j'ai mis de côté pour mes envies */
    const libre = revenus - depense - totalVenir - envies;
    const a = auj();
    const jours = mo === moisDe(a) ? nbJours(mo) - Number(a.slice(8)) + 1 : 1;
    const parJour = libre > 0 ? Math.floor(libre / jours / 100) * 100 : 0;
    const cats = S.categories.map(c => {
      const d = somme(dep.filter(o => o.cat === c.id));
      const v = venir.filter(x => x.p.cat === c.id).reduce((t, x) => t + x.p.montant, 0);
      const b = budgetDe(c, mo), perso = budgetPerso(c.id, mo) != null;
      return { c, b, perso, depense: d, venir: v, reste: b - d - v, part: b ? (d + v) / b : (d + v > 0 ? 1 : 0) };
    });
    /* Les dépenses sans catégorie gardent leur titre (Maëva, 22/12/2026 : « Disney » plutôt que « Autres ») */
    const g = {};
    const ajoute = (nom, k, d, v) => { nom = String(nom || '').trim() || 'Autres'; const c = simple(nom) || 'autres'; const x = g[c] || (g[c] = { nom, dep: 0, venir: 0 }); x.dep += d; x.venir += v; };
    dep.filter(o => !catDe(o.cat)).forEach(o => ajoute(o.note, 0, o.montant, 0));
    venir.filter(x => !catDe(x.p.cat)).forEach(x => ajoute(x.p.nom, 0, 0, x.p.montant));
    const libres = Object.values(g).sort((x, y) => (y.dep + y.venir) - (x.dep + x.venir));
    return { budget, depense, totalVenir, venir, revenus, envies, reste, libre, jours, parJour, cats, libres };
  }
  const pct = e => (e.cible > 0 ? Math.min(1, e.verse / e.cible) : 0);
  const pctTxt = p => Math.round(p * 100) + NBSP + '%';
  function prochaineEnvie() {
    const ouvertes = S.envies.filter(e => e.verse < e.cible);
    if (ouvertes.length) return ouvertes.slice().sort((a, b) => pct(b) - pct(a))[0];
    return S.envies[S.envies.length - 1] || null;
  }
  /* Ce que l'accueil montre (Maëva, 22/12/2026) : l'envie qu'elle a choisie, son grand objectif, ou la plus avancée */
  function surAccueil() {
    const v = S.surAccueil;
    if (v === 'objectif' && S.objectif) return { obj: S.objectif };
    const e = v ? S.envies.find(x => x.id === v) : null;
    if (e) return { e };
    const p = prochaineEnvie();
    return p ? { e: p } : null;
  }
  /* Nom, pourcentage, barre dorée, « X € sur Y € » et ce qui manque : envies et grand objectif */
  function blocCible(nom, a, c, motAtteint) {
    const p = c > 0 ? Math.min(1, a / c) : 0;
    return `<div class="haut"><span class="nom">${esc(nom)}</span><span class="chiffre">${pctTxt(p)}</span></div>
      <div class="barre"><i style="width:${(p * 100).toFixed(1)}%"></i></div>
      <div class="bas"><span class="petit">${eur(a)} sur ${eur(c)}</span><span class="petit">${a >= c ? motAtteint : 'il manque ' + eur(c - a)}</span></div>`;
  }
  /* Une épargne modifiée ou supprimée rend son montant à l'envie ou au grand objectif qui l'avait reçue */
  function retirerEpargne(op) {
    const e = S.envies.find(x => x.id === op.envie);
    if (e) e.verse = Math.max(0, e.verse - op.montant);
    if (op.obj && S.objectif) S.objectif.actuel = Math.max(0, S.objectif.actuel - op.montant);
  }
  function parMois(o) {
    let n = rang(moisDe(o.echeance)) - rang(moisDe(auj()));
    if (n < 1) n = 1;
    return Math.ceil(Math.max(0, o.cible - o.actuel) / n / 100) * 100;
  }
  function phraseDuJour() {
    const [y, m, d] = auj().split('-').map(Number);
    const n = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
    return PHRASES[(n + DECALAGE) % PHRASES.length];
  }

  /* ---------- Les 7 onglets ---------- */
  function rendre() {
    if (!S.pret) { if (MR) rendreMR(); return; }
    montrerOnglets(true);
    const f = { accueil: pageAccueil, budget: pageBudget, prevoir: pagePrevoir, epargne: pageEpargne, carnet: pageCarnet, plan: pagePlan, bilan: pageBilan, guide: pageGuide }[V.onglet] || pageAccueil;
    $('#app').innerHTML = f();
    const actif = PARENT[V.onglet] || V.onglet;
    $('#onglets').innerHTML = ONGLETS.map(([k, n]) => `<button class="tab${actif === k ? ' actif' : ''}" data-a="onglet" data-v="${k}">${n}</button>`).join('');
  }
  const retour = (k, n) => `<button class="retour" data-a="onglet" data-v="${k}">‹ ${n}</button>`;
  const ligneVers = (a, v, n, sous, droite) => `<div class="op vers" data-a="${a}"${v ? ` data-v="${v}"` : ''}><div><div class="n">${esc(n)}</div>${sous ? `<div class="petit">${esc(sous)}</div>` : ''}</div><span class="chiffre bx">${droite || ''}<i class="fleche">›</i></span></div>`;
  function montrerOnglets(oui) { $('#onglets').hidden = !oui; document.body.classList.toggle('sans-onglets', !oui); }

  function pageAccueil() {
    const mo = moisDe(auj()), b = bilan(mo), sa = surAccueil(), ph = phraseDuJour();
    let carte;
    if (!b.revenus) {
      carte = `<div class="carte"><div class="in"><div class="script">${esc(moisTitre(mo))}</div><div class="label">TES REVENUS DU MOIS</div>
        <div class="sous">Note-les pour savoir ce que tu peux dépenser.</div>
        <div class="boutons" style="margin-top:16px"><button class="btn plein" data-a="revenu">+ REVENU</button></div></div></div>`;
    } else if (b.libre >= 0) {
      const sous = b.jours > 1 ? 'soit ' + eur(b.parJour) + ' par jour' : "c'est le dernier jour du mois";
      carte = `<div class="carte" data-a="onglet" data-v="bilan"><div class="in"><div class="script">${esc(moisTitre(mo))}</div><div class="label">TU PEUX ENCORE DÉPENSER</div>
        <div class="montant">${grand(b.libre)}</div><div class="sous">${sous}</div></div></div>`;
    } else {
      carte = `<div class="carte" data-a="onglet" data-v="bilan"><div class="in"><div class="script">${esc(moisTitre(mo))}</div><div class="label gras">AU-DELÀ DE TES REVENUS DE</div>
        <div class="montant rouge">${grand(-b.libre)}</div><div class="sous">pour ${eur(b.revenus)} de revenus ce mois-ci</div></div></div>`;
    }
    /* « CHOISIR » dès qu'il y a au moins 2 choses à montrer (envies et grand objectif) */
    const choisir = (S.envies.length + (S.objectif ? 1 : 0)) >= 2 ? '<button class="choisir" data-a="sur-accueil">CHOISIR</button>' : '';
    const envie = sa && sa.obj
      ? `<div class="envie" data-a="onglet" data-v="epargne">
          <div class="section"><div class="script">Mon grand objectif</div>${choisir}</div>
          ${blocCible(sa.obj.titre, sa.obj.actuel, sa.obj.cible, 'atteint')}
        </div>`
      : sa
      ? `<div class="envie" data-a="onglet" data-v="epargne">
          <div class="section"><div class="script">Ma prochaine envie</div>${choisir}</div>
          ${blocCible(sa.e.nom, sa.e.verse, sa.e.cible, 'atteinte')}
        </div>`
      : `<div class="envie vide-envie"><div class="section"><div class="script">Ma prochaine envie</div>${choisir}</div>
          <div class="boutons"><button class="btn" data-a="envie-nouvelle">+ ENVIE</button></div></div>`;
    /* Le dimanche (et le lundi si c'est oublié) : un rappel pour faire le point de la semaine */
    const jourSem = enDate(auj()).getDay(), lPoint = jourSem === 0 ? lundi(auj()) : jourSem === 1 ? plusJours(lundi(auj()), -7) : null;
    /* Ce jour-là, le rappel prend la place de la devise, juste sous « Bonjour » */
    /* À partir du 25, tant que le prévisionnel du mois suivant n'est pas validé : un rappel pour le préparer (Maëva, 22/12/2026 : « à chaque fois ») */
    const suiv = decale(mo, 1), rappelPrev = Number(auj().slice(8)) >= 25 && !(S.prevus[suiv] || {}).pret;
    const devise = (lPoint && !S.points[lPoint] && plusJours(lPoint, 6) >= (S.depuis || auj()))
      ? `<button class="devise rappel" data-a="point-semaine" data-v="${lPoint}">${esc(typo(jourSem === 0 ? "C'est dimanche : fais le point de ta semaine" : 'Lundi : fais le point de ta semaine passée'))} ›</button>`
      : rappelPrev ? `<button class="devise rappel" data-a="prevoir" data-v="${suiv}">${esc('Prépare ton prévisionnel de ' + nomMois(suiv))} ›</button>`
      : `<div class="devise">Suis le plan, pas l'humeur.</div>`;
    const phrase = `<div class="phrase"><div class="k">LA PHRASE DU JOUR</div><div class="q">«${NBSP}${esc(typo(ph.t))}${NBSP}»</div>${ph.a ? `<div class="auteur">${esc(ph.a)}</div>` : ''}</div>`;
    return `<section class="page accueil">
      <div class="marque-ligne"><div class="marque">PETITE FORTUNE</div><button class="points" data-a="reglages" aria-label="Réglages"><i></i><i></i><i></i></button></div>
      <div class="hello script">${S.prenom ? 'Bonjour ' + esc(S.prenom) : 'Bonjour'}</div>
      ${devise}
      ${carte}
      <div class="boutons accueil"><button class="btn plein" data-a="depense">+ DÉPENSE</button><button class="btn" data-a="revenu">+ REVENU</button><button class="btn" data-a="avenir">À VENIR</button></div>
      ${envie}
      <div class="liste vers-guide">${ligneVers('guide', '', 'Mon guide 2027', '')}</div>
      ${phrase}
    </section>`;
  }

  function pageBudget() {
    const mo = V.mois, b = bilan(mo), courant = mo === moisDe(auj());
    /* Toutes les lignes sont identiques, avec leur barre (Maëva, 22/12/2026). Au-delà d'un budget fixé : rouge, « au-delà » en gras.
       Une ligne sans budget (« Disney », ajoutée en notant une dépense) n'est PAS un dépassement (Maëva, 22/12/2026 à 20 h 30) :
       jamais en rouge, le montant dépensé à droite, une barre vide.
       perso : le budget de ce mois vient du prévisionnel (1.5) ; un budget prévu à 0 compte (dépenser au-delà est un dépassement). */
    const ligneCat = (nom, budget, dep, venir, reste, partV, attrs, perso) => {
      const d = dep + venir, sans = !budget && !perso, hors = !sans && reste < 0, al = !sans && !hors && partV >= 0.75;
      const droite = hors ? depasse(-reste) : sans ? `<span class="chiffre">${esc(eur(d))}</span>` : `<span class="chiffre${al ? ' alerte' : ''}">${esc(eur(reste))}</span>`;
      const sous = hors ? `${eur(d)} sur un budget de ${eur(budget)}` + (perso ? ' prévu pour ' + nomMois(mo) : '')
        : sans ? [dep ? (courant ? 'dépensés ce mois-ci' : 'dépensés ce mois-là') : '', venir ? eur(venir) + ' à venir' : ''].filter(Boolean).join(' · ')
        : perso ? `budget prévu pour ${nomMois(mo)} : ${eur(budget)}` : '';
      return `<div class="ligne${hors ? ' hors' : ''}"${attrs}>
        <div class="haut"><span class="cat">${esc(nom)}${hors ? '<span class="point rouge"></span>' : al ? '<span class="point"></span>' : ''}</span>${droite}</div>
        <div class="barre"><i class="${hors ? 'rouge' : al ? 'alerte' : ''}" style="width:${sans ? 0 : hors ? 100 : Math.min(100, partV * 100).toFixed(1)}%"></i></div>
        ${sous ? `<div class="bas-l petit">${esc(sous)}</div>` : ''}</div>`;
    };
    const lignes = b.cats.map(x => ligneCat(x.c.nom, x.b, x.depense, x.venir, x.reste, x.part, ` data-a="categorie" data-id="${x.c.id}"`, x.perso)).join('');
    /* Une dépense sans catégorie (« Disney ») : même ligne ; un toucher lui donne un budget */
    const autres = b.libres.map(x => ligneCat(x.nom, 0, x.dep, x.venir, -(x.dep + x.venir), 1, ` data-a="categorie-libre" data-v="${esc(x.nom)}"`)).join('');
    const horsBudget = /class="ligne hors"/.test(lignes + autres);
    /* « sur un budget de » = les revenus du mois (Maëva, 22/12/2026) */
    const surQuoi = b.revenus ? 'sur un budget de ' + eur(b.revenus) : (courant ? 'note tes revenus du mois' : 'aucun revenu noté ce mois-là');
    const audessus = b.revenus && b.depense > b.revenus;
    const prevues = S.prevues.filter(x => x.mo === mo);
    return `<section class="page budget">
      <div class="tete"><div class="script">Mon budget</div></div>
      <div class="carte"><div class="in">
        <div class="mois"><button class="fl" data-a="mois" data-v="-1" aria-label="Mois précédent">‹</button><span class="script">${esc(moisTitre(mo))}</span><button class="fl" data-a="mois" data-v="1" aria-label="${courant ? 'Prévoir le mois suivant' : 'Mois suivant'}">›</button></div>
        <div class="label">${courant ? 'DÉPENSÉ CE MOIS-CI' : 'DÉPENSÉ CE MOIS-LÀ'}</div>
        <div class="montant${audessus ? ' rouge' : ''}">${grand(b.depense)}</div>
        <div class="sous">${esc(surQuoi)}</div>
        ${audessus ? `<div class="sous fort">${depasse(b.depense - b.revenus)}</div>` : ''}
      </div></div>
      <div class="liste">
        <div class="entete"><span>CATÉGORIE</span><span>IL RESTE</span></div>
        ${lignes || '<p class="vide">Aucune catégorie pour l\'instant.</p>'}${autres}
      </div>
      ${horsBudget ? '<p class="note toucher">Touche une ligne en rouge pour changer son budget.</p>' : autres ? '<p class="note toucher">Touche une ligne sans budget pour lui en donner un, si tu veux.</p>' : ''}
      <div class="boutons"><button class="btn" data-a="categorie-nouvelle">+ CATÉGORIE</button><button class="btn" data-a="ajuster">AJUSTER</button></div>
      ${prevues.length ? `<div class="liste revenus"><div class="entete"><span>PRÉVU ${courant ? 'CE MOIS-CI' : 'CE MOIS-LÀ'}</span><span></span></div>${prevues.map(x => `<div class="op" data-a="prevue" data-id="${x.id}"><div><div class="n">${esc(x.nom)}</div><div class="petit">noté dans tes prévisions</div></div><span class="chiffre">${esc(eur(x.montant))}</span></div>`).join('')}</div>` : ''}
      ${b.revenus ? `<div class="liste revenus"><div class="op" data-a="voir-revenus"><div><div class="n">Revenus du mois</div><div class="petit">touche pour les voir</div></div><span class="chiffre plus fort">+${NBSP}${esc(eur(b.revenus, true))}</span></div></div>` : ''}
      <div class="liste revenus">${ligneVers('onglet', 'carnet', 'Mon carnet', 'chaque dépense et chaque revenu du mois')}</div>
    </section>`;
  }

  /* ---------- Mon prévisionnel : une rubrique à part (Maëva, 22/12/2026 : « pour faire des prévisions pour le mois d'après à chaque fois ») ----------
     Mois à venir (12 au plus) : revenus prévus (notés par elle ; sinon ceux du mois d'avant) et épargne prévue (la sienne pour chaque mois ;
     sinon l'objectif d'épargne), le budget de chaque catégorie
     POUR CE MOIS-LÀ (changé ou non), les charges sans catégorie et les dépenses prévues en plus. Il te restera = revenus prévus - tout ça - épargne prévue.
     « C'est prêt » valide le mois (pret = date) et fige les revenus et l'épargne prévus, pour comparer ensuite.
     Mois en cours et mois passés : prévu ou réel, si un prévisionnel a été fait. L'appli ne calcule jamais l'épargne à sa place. */
  function prevuRef(mo, k) {
    const cur = moisDe(auj()), futur = rang(mo) > rang(cur);
    let m = mo, n = 0;
    /* Revenus : un mois à venir reprend le dernier montant noté pour un mois à venir avant lui ; un mois en cours ou passé, seulement le sien.
       Épargne (Maëva, 22/12/2026 à 21 h 24 : « si je mets 4 500 en janvier, en février je veux pouvoir mettre un autre montant ») :
       chaque mois a la sienne, jamais reprise du mois d'avant ; un mois vide part de l'objectif d'épargne de chaque mois. */
    do { const p = S.prevus[m]; if (p && p[k] != null) return { montant: p[k], de: m }; m = decale(m, -1); n++; } while (futur && k !== 'epargne' && rang(m) > rang(cur) && n < 30);
    if (k === 'epargne') return S.epargneVisee ? { montant: S.epargneVisee, visee: true } : { montant: 0 };
    m = futur ? cur : decale(mo, -1);
    for (let i = 0; i < 12; i++) { const r = totauxMois(m).revenus; if (r) return { montant: r, de: m, reel: true }; m = decale(m, -1); }
    return { montant: 0 };
  }
  /* Plusieurs revenus prévus par mois (Maëva, 22/12/2026 : « ajouter plusieurs montants de revenus ») : la liste suit la même règle que le total.
     Mois noté : ses lignes ; mois repris d'un mois prévu : les lignes de ce mois-là ; repris d'un mois réel : ses revenus du carnet, regroupés par nom. */
  function lignesRev(mo) {
    const r = prevuRef(mo, 'revenus');
    let lignes = [];
    if (r.reel) {
      const g = new Map();
      S.operations.filter(o => o.type === 'revenu' && moisDe(o.date) === r.de).forEach(o => {
        const n = (o.note || '').trim() || (SOURCES.find(s => s.v === o.source) || {}).n || 'Revenus';
        g.set(n, (g.get(n) || 0) + o.montant);
      });
      lignes = [...g].map(([nom, montant]) => ({ nom, montant }));
    } else if (r.de) {
      const p = S.prevus[r.de];
      lignes = p.revs ? p.revs.map(x => ({ nom: x.nom, montant: x.montant })) : p.revenus ? [{ nom: 'Revenus', montant: p.revenus }] : [];
    }
    return Object.assign({}, r, { lignes });
  }
  /* Avant de changer une ligne d'un mois qui reprend ses revenus d'ailleurs, ce mois reçoit sa propre copie (les autres mois ne bougent pas) */
  function revsDuMois(mo) {
    const L = lignesRev(mo), q = S.prevus[mo] || (S.prevus[mo] = {});
    if (!q.revs) q.revs = L.lignes.map(x => ({ id: nouvelId(), nom: x.nom, montant: x.montant }));
    return q;
  }
  const totalRevs = q => { q.revenus = q.revs.reduce((t, x) => t + x.montant, 0); };
  /* Plusieurs épargnes prévues par mois (Maëva, 22/12/2026 : « un endroit où mettre une épargne prévisionnelle »).
     Mois noté : ses lignes ; sinon l'objectif d'épargne de chaque mois, en 1 ligne « Épargne du mois ». Jamais les lignes d'un autre mois (1.8). */
  function lignesEp(mo) {
    const r = prevuRef(mo, 'epargne');
    let lignes = [];
    if (r.de) {
      const p = S.prevus[r.de];
      lignes = p.eps ? p.eps.map(x => ({ nom: x.nom, montant: x.montant, pour: x.pour || null })) : p.epargne ? [{ nom: 'Épargne du mois', montant: p.epargne, pour: null }] : [];
    } else if (r.montant) lignes = [{ nom: 'Épargne du mois', montant: r.montant, pour: null }];
    return Object.assign({}, r, { lignes });
  }
  function epsDuMois(mo) {
    const L = lignesEp(mo), q = S.prevus[mo] || (S.prevus[mo] = {});
    if (!q.eps) q.eps = L.lignes.map(x => ({ id: nouvelId(), nom: x.nom, montant: x.montant, pour: x.pour }));
    return q;
  }
  const totalEps = q => { q.epargne = q.eps.reduce((t, x) => t + x.montant, 0); };
  /* Une épargne pour une envie existante ne fait pas avancer le grand objectif ; pour le grand objectif ou sans destination, elle compte */
  const pourEnvie = x => !!(x.pour && x.pour !== 'objectif' && S.envies.some(e => e.id === x.pour));
  const nomPour = pour => (pour === 'objectif' ? (S.objectif || {}).titre : pour ? (S.envies.find(e => e.id === pour) || {}).nom : '') || '';
  function prevision(mo) {
    const rev = prevuRef(mo, 'revenus'), ep = prevuRef(mo, 'epargne');
    const charges = S.prelevements.filter(p => !p.depuis || rang(moisDe(p.depuis)) <= rang(mo));
    const cats = S.categories.map(c => {
      const ch = charges.filter(p => p.cat === c.id).reduce((t, p) => t + p.montant, 0), b = budgetDe(c, mo);
      return { c, charges: ch, b, perso: budgetPerso(c.id, mo) != null, prevu: Math.max(b, ch) };
    });
    const libres = charges.filter(p => !catDe(p.cat));
    const enPlus = S.prevues.filter(x => x.mo === mo);
    const budget = cats.reduce((t, x) => t + x.prevu, 0) + libres.reduce((t, p) => t + p.montant, 0);
    const extra = enPlus.reduce((t, x) => t + x.montant, 0);
    const epObj = lignesEp(mo).lignes.filter(x => !pourEnvie(x)).reduce((t, x) => t + x.montant, 0);
    return { mo, rev, ep, revenus: rev.montant, epargne: ep.montant, epObj, cats, libres, enPlus, budget, extra, depenses: budget + extra, reste: rev.montant - budget - extra - ep.montant, pret: (S.prevus[mo] || {}).pret || null };
  }
  /* Le prévisionnel d'un mois en cours ou passé est-il tenu ? (dépenses réelles, plus les charges encore à venir ce mois-ci) */
  function tenue(mo) {
    const courant = mo === moisDe(auj()), p = prevision(mo), t = totauxMois(mo), venir = courant ? bilan(mo).totalVenir : 0;
    const engage = t.depenses + venir, prevu = p.depenses;
    const etat = engage > prevu ? 'non' : courant ? 'cours' : 'ok';
    const sous = etat === 'non' ? depasse(engage - prevu) + (venir ? esc(' avec ' + eur(venir) + ' de charges à venir') : '')
      : etat === 'cours' ? esc(`encore ${eur(prevu - engage)} dans ton prévisionnel`) : esc(`${eur(t.depenses)} dépensés sur ${eur(prevu)} prévus`);
    return { p, t, venir, etat, sous, courant };
  }
  const titrePrev = `<div class="tete"><div class="script">Mon prévisionnel</div></div>`;
  function pagePrevoir() {
    const cur = moisDe(auj()), mo = V.prevoir || decale(cur, 1);
    if (rang(mo) <= rang(cur)) return pageRealise(mo);
    const p = prevision(mo), dernier = rang(mo) >= rang(cur) + 12, nm = nomMois(mo);
    const nav = `<div class="mois"><button class="fl" data-a="mois" data-v="-1" aria-label="Mois précédent">‹</button><span class="script">${esc(moisTitre(mo))}</span><button class="fl${dernier ? ' off' : ''}" data-a="mois" data-v="1" aria-label="Mois suivant">›</button></div>`;
    let carte;
    if (!p.revenus) carte = `<div class="carte"><div class="in">${nav}<div class="label">TES REVENUS PRÉVUS</div><div class="sous">Note-les pour savoir ce qu'il te restera.</div>
        <div class="boutons" style="margin-top:16px"><button class="btn plein" data-a="rev-prevu" data-v="nouveau">+ REVENU PRÉVU</button></div></div></div>`;
    else if (p.reste >= 0) carte = `<div class="carte"><div class="in">${nav}<div class="label">IL TE RESTERA</div><div class="montant">${grand(p.reste)}</div>
        <div class="sous">${esc('sur ' + eur(p.revenus) + ' de revenus prévus')}</div></div></div>`;
    else carte = `<div class="carte"><div class="in">${nav}<div class="label gras">AU-DELÀ DE TES REVENUS DE</div><div class="montant rouge">${grand(-p.reste)}</div>
        <div class="sous">${esc('tu prévois ' + eur(p.depenses + p.epargne) + ' pour ' + eur(p.revenus) + ' de revenus')}</div></div></div>`;
    const lp = (n, v, sous, attrs, cls) => `<div class="op"${attrs || ''}><div><div class="n">${esc(n)}</div>${sous ? `<div class="petit">${esc(sous)}</div>` : ''}</div><span class="chiffre${cls ? ' ' + cls : ''}">${v}</span></div>`;
    const deTxt = r => (r.de === mo ? 'noté pour ' + nm : r.visee ? "ton objectif d'épargne" : r.de ? 'comme en ' + nomMois(r.de) : 'à noter, touche ici');
    /* Couleurs (Maëva, 22/12/2026) : rouge = dépassement ; bleu = argent vraiment ajouté (plus de 0 €) ; un montant prévu ou à 0 reste bordeaux */
    /* Mes revenus prévus, un par ligne (1.6) : un toucher change ou retire une ligne, « + REVENU PRÉVU » en ajoute une */
    const L = lignesRev(mo), sousRev = deTxt(L);
    const revenus = L.lignes.map((x, i) => lp(x.nom, esc(plus(x.montant)), sousRev, ` data-a="rev-prevu" data-v="${i}"`, 'bx fort')).join('');
    /* Aucun revenu : la carte du haut porte déjà le bouton, pas de 2e bouton ici */
    const haut = `<div class="entete"><span>MES REVENUS</span><span>${p.revenus ? esc(eur(p.revenus)) : ''}</span></div>
        ${revenus ? revenus + '<div class="boutons rev-ajout"><button class="btn" data-a="rev-prevu" data-v="nouveau">+ REVENU PRÉVU</button></div>'
          : '<p class="vide">Ton salaire, une prime, un extra : note chacun de tes revenus.</p>'}`;
    /* Mon épargne prévue, une par ligne (1.7) : pour mon grand objectif, une envie, ou simplement de côté */
    const E = lignesEp(mo);
    const sousEp = x => [x.pour === 'objectif' && S.objectif ? 'mon grand objectif' : pourEnvie(x) ? 'mon envie' : '', deTxt(E)].filter(Boolean).join(' · ');
    const epargnes = E.lignes.map((x, i) => lp(x.nom, esc(plus(x.montant)), sousEp(x), ` data-a="ep-prevu" data-v="${i}"`, 'bx fort')).join('');
    const blocEp = `<div class="entete suite"><span>MON ÉPARGNE</span><span>${p.epargne ? esc(eur(p.epargne)) : ''}</span></div>
        ${epargnes || '<p class="vide">Pour ton grand objectif, une envie, ou simplement de côté : note ce que tu veux épargner.</p>'}
        <div class="boutons rev-ajout"><button class="btn" data-a="ep-prevu" data-v="nouveau">+ ÉPARGNE PRÉVUE</button></div>`;
    /* Chaque catégorie, avec son budget pour CE mois-là : un toucher le change pour ce mois seulement */
    const sousCat = x => x.charges > x.b ? 'tes charges de cette catégorie'
      : x.perso ? `changé pour ${nm} · d'habitude ${eur(x.c.budget || 0)}` : x.b ? '' : 'pas de budget · touche pour en prévoir un';
    /* Aperçu plus simple : la liste des catégories est repliée en 1 ligne (le total, et ce qui change ce mois-là) ; un toucher la déplie */
    const changes = p.cats.filter(x => x.perso).map(x => x.c.nom);
    const resumeCats = changes.length ? `${changes.join(', ')} changé pour ${nm}` : `${p.cats.length} catégorie${p.cats.length > 1 ? 's' : ''}, comme chaque mois`;
    /* 1.12 (Maëva, 26/12/2026 : « additionne les catégories et les dépenses non prévues, sinon je dois additionner moi-même le vrai montant de mon budget ») :
       le montant des catégories est sur leur ligne, celui des dépenses en plus sur leur titre, et « Mon budget total » additionne les 2 (= colonne DÉPENSES du tableau).
       Le titre MON BUDGET ne porte plus de montant : à côté de « EN PLUS », il se lisait comme le budget complet. */
    const sousCats = resumeCats + (p.libres.length ? ' · charges comprises' : '');
    const budgetTotal = p.depenses ? lp('Mon budget total', esc(eur(p.depenses)), p.extra && p.budget ? 'catégories et dépenses en plus' : '', '', 'bx fort').replace('class="op"', 'class="op total-b"') : '';
    const budget = p.cats.map(x => lp(x.c.nom, esc(eur(x.prevu)), sousCat(x), ` data-a="budget-mois" data-id="${x.c.id}"`)).join('')
      + p.libres.map(c => lp(c.nom, esc(eur(c.montant)), 'charge', ` data-a="prelevement" data-id="${c.id}"`)).join('');
    const enPlus = p.enPlus.map(x => lp(x.nom, esc(eur(x.montant)), 'en plus ce mois-là', ` data-a="prevue" data-id="${x.id}"`)).join('');
    /* « C'est prêt » : le prévisionnel du mois est validé (le rappel de l'accueil s'arrête) */
    const pret = `<div class="obj-l pret-l" data-a="prevoir-pret"><span class="rond ${p.pret ? 'ok' : 'sans'}">${p.pret ? COCHE : ''}</span>
        <div class="txt"><div class="n">${esc(p.pret ? 'Mon prévisionnel de ' + nm + ' est prêt' : 'Valider mon prévisionnel de ' + nm)}</div>
        <div class="petit">${esc(p.pret ? 'validé le ' + dateCourte(p.pret) : 'touche ici quand tout est noté')}</div></div><span class="etat ${p.pret ? 'ok' : 'sans'}">${p.pret ? 'PRÊT' : 'À FAIRE'}</span></div>`;
    /* Mes prochains mois jusqu'au dernier qu'on peut prévoir (12 : aujourd'hui janvier à décembre 2027), et mon grand objectif avec l'épargne que je prévois.
       1.11 (Maëva, 22/12/2026 à 22 h 26, « ajoute le total des épargnes prévisionnelles à décembre ») : ligne Total sous la colonne Épargne */
    const suite = []; for (let i = 1; i <= 12; i++) suite.push(prevision(decale(cur, i)));
    const lignes = suite.map((x, i) => {
      const sous = [(i === 0 || x.mo.slice(5) === '01') && autreAnnee(x.mo + '-01') ? x.mo.slice(0, 4) : '', x.pret ? 'prêt' : ''].filter(Boolean).join(' · ');
      return `<div class="mm${x.mo === mo ? ' ici' : ''}" data-a="prevoir" data-v="${x.mo}"><span class="nom">${esc(Maj(nomMois(x.mo)))}${sous ? `<i>${esc(sous)}</i>` : ''}</span>
        <span class="c">${esc(eur(x.depenses))}</span><span class="c bx">${x.epargne ? esc(eur(x.epargne)) : '—'}</span><span class="c${x.reste < 0 ? ' rouge' : ''}">${x.revenus ? esc(eur(x.reste)) : '—'}</span></div>`;
    }).join('');
    const totEp = suite.reduce((t, x) => t + x.epargne, 0), o = S.objectif, fin = suite[suite.length - 1].mo;
    /* Montant prévu = bordeaux (règle des couleurs de Maëva), en gras comme le TOTAL du carnet */
    const ligneTotal = `<div class="mm total"><span class="nom">Total${`<i>${esc("d'ici " + nomMois(fin) + ' ' + fin.slice(0, 4))}</i>`}</span>
        <span class="c bx">${totEp ? esc(eur(totEp)) : '—'}</span><span class="c"></span></div>`;
    let note = totEp ? '' : 'Note ton épargne prévue pour voir où tu en seras.';
    if (o && o.actuel < o.cible && totEp) {
      let s = o.actuel, quand = null;
      /* Seule l'épargne prévue pour le grand objectif, ou sans destination, le fait avancer (1.7) */
      for (let i = 1; i <= 24 && !quand; i++) { s += prevision(decale(cur, i)).epObj; if (s >= o.cible) quand = decale(cur, i); }
      if (quand) { const ecart = rang(quand) - rang(moisDe(o.echeance)); note += ` Avec ce plan, ton grand objectif (${eur(o.cible)}) serait atteint fin ${nomMois(quand)} ${quand.slice(0, 4)}` + (ecart < 0 ? ', avant ta date.' : ecart === 0 ? ', juste à temps.' : `, ${ecart} mois après ta date.`); }
      else note += " À ce rythme, ton grand objectif ne serait pas atteint d'ici 2 ans.";
    }
    return `<section class="page budget prevoir">
      ${titrePrev}
      ${carte}
      <div class="liste">
        ${haut}
        ${blocEp}
        <div class="entete suite"><span>MON BUDGET</span><span></span></div>
        ${!budget ? '<p class="vide">Aucune catégorie pour l\'instant.</p>' : V.catsOuvertes ? budget + ligneVers('voir-cats', '', 'Replier mes catégories', '', esc(eur(p.budget)) + ' ') : ligneVers('voir-cats', '', 'Mes catégories', sousCats, esc(eur(p.budget)) + ' ')}
        <div class="entete suite"><span>EN PLUS CE MOIS-LÀ</span><span>${p.extra ? esc(eur(p.extra)) : ''}</span></div>
        ${enPlus || '<p class="vide">Un anniversaire, les soldes, un voyage : note ce qui arrive.</p>'}
        ${budgetTotal}
      </div>
      ${p.cats.length && V.catsOuvertes ? `<p class="note toucher">${esc('Touche une catégorie pour changer son budget de ' + nm + ' seulement.')}</p>` : ''}
      <div class="boutons"><button class="btn plein" data-a="prevue-nouvelle">+ DÉPENSE PRÉVUE</button></div>
      <div class="liste">${p.revenus ? ligneVers('voir-sugg', '', 'Ma suggestion', V.sugg ? 'touche pour replier' : '20 % de tes revenus prévus', esc(eur(auEuro(p.revenus * 0.2))) + ' ') : ''}</div>
      ${V.sugg ? `<div class="liste">${suggestionPrevu(p, E)}</div>` : ''}
      <div class="liste pret">${pret}</div>
      <div class="section"><div class="script">Mes prochains mois</div></div>
      <div class="liste"><div class="entete quatre"><span>MOIS</span><span>DÉPENSES</span><span>ÉPARGNE</span><span>IL RESTE</span></div>${lignes}${ligneTotal}</div>
      ${note ? `<p class="note">${esc(note.trim())}</p>` : ''}
    </section>`;
  }
  /* Mois en cours ou passé : ce que j'avais prévu, et ce qui s'est vraiment passé */
  function pageRealise(mo) {
    const cur = moisDe(auj()), courant = mo === cur, nm = nomMois(mo), suivant = decale(cur, 1);
    const nav = `<div class="mois"><button class="fl${rang(mo) <= rang(premierMois()) ? ' off' : ''}" data-a="mois" data-v="-1" aria-label="Mois précédent">‹</button><span class="script">${esc(moisTitre(mo))}</span><button class="fl" data-a="mois" data-v="1" aria-label="Mois suivant">›</button></div>`;
    const preparer = courant ? `<div class="boutons" style="margin-top:16px"><button class="btn plein" data-a="prevoir" data-v="${suivant}">PRÉPARER ${esc(nomMois(suivant).toUpperCase())}</button></div>` : '';
    if (!aPrevu(mo)) {
      return `<section class="page budget prevoir">${titrePrev}
        <div class="carte"><div class="in">${nav}<div class="label">PAS DE PRÉVISIONNEL</div>
          <div class="sous">${esc(`Tu n'avais rien prévu pour ${nm}.`)}</div>${preparer}</div></div>
        <p class="note">${esc(courant ? `Prépare celui de ${nomMois(suivant)} : le mois prochain, tu verras ici ce que tu avais prévu et ce qui s'est vraiment passé.` : `Touche › pour revenir à tes prochains mois.`)}</p>
      </section>`;
    }
    const x = tenue(mo), p = x.p, t = x.t, bl = bilan(mo), au = t.depenses - p.depenses;
    const carte = `<div class="carte"><div class="in">${nav}<div class="label">${courant ? 'DÉPENSÉ CE MOIS-CI' : 'DÉPENSÉ CE MOIS-LÀ'}</div>
        <div class="montant${au > 0 ? ' rouge' : ''}">${grand(t.depenses)}</div><div class="sous">${esc('sur ' + eur(p.depenses) + ' prévus')}</div>
        ${au > 0 ? `<div class="sous fort">${depasse(au)}</div>` : ''}</div></div>`;
    const l3 = (n, pr, re, cls, clsP) => `<div class="m3"><span class="nom">${esc(n)}</span><span class="c${clsP ? ' ' + clsP : ''}">${pr}</span><span class="c reel${cls ? ' ' + cls : ''}">${re}</span></div>`;
    const v = c => esc(eur(c)), tiret = c => (c ? v(c) : '—');
    const resteR = t.revenus - t.depenses - t.epargne;
    /* Colonne « prévu » en bordeaux ; « réel » : bleu seulement pour l'argent vraiment ajouté, rouge pour un dépassement */
    const resume = l3('Revenus', tiret(p.revenus), tiret(t.revenus), t.revenus > 0 ? 'bleu' : '')
      + l3('Dépenses', v(p.depenses), v(t.depenses), au > 0 ? 'rouge' : '')
      + l3('Épargne', tiret(p.epargne), tiret(t.epargne), t.epargne > 0 ? 'bleu' : '')
      + l3('Il reste', v(p.reste), t.revenus ? v(resteR) : '—', t.revenus && resteR < 0 ? 'rouge' : '', p.reste < 0 ? 'rouge' : '');
    const cats = p.cats.map(y => { const r = bl.cats.find(z => z.c.id === y.c.id), d = r ? r.depense : 0; return (y.prevu || d || y.perso) ? l3(y.c.nom, v(y.prevu), v(d), d > y.prevu ? 'rouge' : '') : ''; }).join('');
    const horsP = p.extra + p.libres.reduce((s, c) => s + c.montant, 0), horsR = bl.libres.reduce((s, y) => s + y.dep, 0);
    const hors = (horsP || horsR) ? l3('Hors catégories', v(horsP), v(horsR), horsR > horsP ? 'rouge' : '') : '';
    const objs = [ligneObjectif('Tenir mon prévisionnel', x.sous, x.etat, '', courant && x.etat === 'non' ? 'DÉPASSÉ' : '', { brut: true, rouge: x.etat === 'non' })];
    if (p.epargne) {
      const e = t.epargne >= p.epargne ? 'ok' : courant ? 'cours' : 'non';
      objs.push(ligneObjectif('Épargner ce que j\'avais prévu', `${eur(t.epargne)} mis de côté sur ${eur(p.epargne)} prévus`, e, ''));
    }
    return `<section class="page budget prevoir realise">${titrePrev}
      ${carte}
      <div class="liste">
        <div class="entete trois"><span>${esc(nm.toUpperCase())}</span><span>PRÉVU</span><span>${courant ? 'À CE JOUR' : 'RÉEL'}</span></div>
        ${resume}
        <div class="entete trois suite"><span>PAR CATÉGORIE</span><span></span><span></span></div>
        ${cats}${hors}
      </div>
      <div class="section"><div class="script">Mon prévisionnel tenu ?</div></div>
      <div class="liste">${objs.join('')}</div>
      ${courant ? `<p class="note">${esc(Maj(nm) + ' est en cours : la colonne « à ce jour » compte ce que tu as noté jusqu\'ici.')}</p>` : ''}
      ${preparer ? preparer.replace('margin-top:16px', 'margin-top:26px') : ''}
    </section>`;
  }

  /* Ma suggestion (Maëva, 22/12/2026) : la règle 50/30/20, popularisée par Elizabeth Warren et Amelia Warren Tyagi (« All Your Worth », 2005), sur les revenus nets :
     50 % pour l'essentiel, 30 % pour les envies, 20 % de côté ; comparée à ce que son budget lui laisse. */
  function suggestion() {
    const cur = moisDe(auj());
    let mo = cur, rev = 0;
    for (let i = 0; i < 12 && !rev; i++) { rev = totauxMois(mo).revenus; if (!rev) mo = decale(mo, -1); }
    if (!rev) return null;
    const libresCh = S.prelevements.filter(p => !catDe(p.cat)).reduce((t, p) => t + p.montant, 0);
    let plan = budgetTotalDe(cur) + libresCh, d = 'budget';
    if (!plan) { const avant = totauxMois(decale(cur, -1)); plan = avant.depenses; d = 'depenses'; }
    const vingt = auEuro(rev * 0.2), dix = auEuro(rev * 0.1), laisse = rev - plan;
    const conseil = laisse >= vingt ? vingt : laisse > 0 ? Math.floor(laisse / 100) * 100 : 0;
    return { mo, rev, plan, d, vingt, dix, laisse, conseil, essentiel: auEuro(rev * 0.5), envies: auEuro(rev * 0.3) };
  }
  function blocSuggestion() {
    const g = suggestion();
    if (!g) return `<p class="vide">Note tes revenus du mois : je te dirai combien mettre de côté.</p>`;
    const quoi = g.d === 'budget' ? 'ton budget de ' + eur(g.plan) : 'tes dépenses du mois dernier (' + eur(g.plan) + ')';
    const texte = !g.plan ? `Avec ${eur(g.rev)} de revenus, mets ${eur(g.vingt)} de côté chaque mois : c'est 20 % de tes revenus.`
      : g.laisse >= g.vingt ? `Avec ${eur(g.rev)} de revenus, mets ${eur(g.vingt)} de côté chaque mois : c'est 20 % de tes revenus. Après ${quoi}, il te reste ${eur(g.laisse)} : c'est possible.`
      : g.laisse > 0 ? `L'idéal serait ${eur(g.vingt)} de côté (20 % de tes revenus). Après ${quoi}, il te reste ${eur(g.laisse)} : commence par ${eur(g.conseil)}, puis allège une catégorie de ${eur(g.vingt - g.conseil)}.`
      : `Ton budget dépasse tes revenus de ${eur(-g.laisse)}. Allège d'abord une catégorie, puis vise 10 % de côté, soit ${eur(g.dix)}.`;
    const deja = S.epargneVisee && S.epargneVisee === g.conseil;
    return `<div class="sugg">
      <div class="regle-3"><div><div class="chiffre">${esc(eur(g.essentiel))}</div><div class="k">50 % ESSENTIEL</div></div><div><div class="chiffre">${esc(eur(g.envies))}</div><div class="k">30 % ENVIES</div></div><div><div class="chiffre bx">${esc(eur(g.vingt))}</div><div class="k">20 % DE CÔTÉ</div></div></div>
      <p class="texte">${esc(texte)}</p>
      ${g.conseil && !deja ? `<div class="boutons"><button class="btn plein" data-a="suggestion-ok" data-v="${g.conseil}">EN FAIRE MON OBJECTIF · ${esc(eur(g.conseil))}</button></div>` : ''}
      ${deja ? '<p class="petit centre">C\'est ton objectif d\'épargne.</p>' : ''}
    </div>`;
  }
  /* Ma suggestion du prévisionnel (Maëva, 22/12/2026 : « forcément ajoute aussi un "ma suggestion" pour le prévisionnel ») :
     la même règle 50/30/20, sur les revenus PRÉVUS du mois, comparée à ses dépenses prévues (budget de ce mois, charges, en plus).
     Le bouton applique la suggestion : 0 ou 1 ligne d'épargne = cette ligne prend le montant ; plusieurs = une ligne « Épargne en plus » pour ce qui manque. */
  function suggestionPrevu(p, E) {
    const nm = nomMois(p.mo), rev = p.revenus;
    if (!rev) return `<p class="vide">${esc(`Note tes revenus prévus de ${nm} : je te dirai combien mettre de côté.`)}</p>`;
    const plan = p.depenses, vingt = auEuro(rev * 0.2), dix = auEuro(rev * 0.1), laisse = rev - plan;
    const conseil = laisse >= vingt ? vingt : laisse > 0 ? Math.floor(laisse / 100) * 100 : 0;
    const quoi = `tes ${eur(plan)} de dépenses prévues`;
    const texte = !plan ? `Avec ${eur(rev)} de revenus prévus, mets ${eur(vingt)} de côté en ${nm} : c'est 20 % de tes revenus.`
      : laisse >= vingt ? `Avec ${eur(rev)} de revenus prévus, mets ${eur(vingt)} de côté en ${nm} : c'est 20 % de tes revenus. Après ${quoi}, il te reste ${eur(laisse)} : c'est possible.`
      : laisse > 0 ? `L'idéal serait ${eur(vingt)} de côté (20 % de tes revenus prévus). Après ${quoi}, il te reste ${eur(laisse)} : commence par ${eur(conseil)}, puis allège une catégorie de ${eur(vingt - conseil)}.`
      : `Tes dépenses prévues dépassent tes revenus prévus de ${eur(-laisse)}. Allège d'abord une catégorie, puis vise 10 % de côté, soit ${eur(dix)}.`;
    const total = p.epargne, n = E.lignes.length;
    let suite = '';
    if (conseil && total === conseil) suite = `<p class="petit centre">${esc(`C'est ton épargne prévue de ${nm}.`)}</p>`;
    else if (conseil && n <= 1) suite = `<div class="boutons"><button class="btn plein" data-a="prev-sugg" data-v="${conseil}">EN FAIRE MON ÉPARGNE PRÉVUE · ${esc(eur(conseil))}</button></div>`;
    else if (conseil && total < conseil) suite = `<div class="boutons"><button class="btn plein" data-a="prev-sugg" data-v="${conseil}">AJOUTER LES ${esc(eur(conseil - total))} QUI MANQUENT</button></div>`;
    else if (conseil) suite = `<p class="petit centre">${esc(`Tu prévois ${eur(total)} de côté, ${eur(total - conseil)} de plus que ma suggestion.`)}</p>`;
    return `<div class="sugg">
      <div class="regle-3"><div><div class="chiffre">${esc(eur(auEuro(rev * 0.5)))}</div><div class="k">50 % ESSENTIEL</div></div><div><div class="chiffre">${esc(eur(auEuro(rev * 0.3)))}</div><div class="k">30 % ENVIES</div></div><div><div class="chiffre bx">${esc(eur(vingt))}</div><div class="k">20 % DE CÔTÉ</div></div></div>
      <p class="texte">${esc(texte)}</p>
      ${suite}
    </div>`;
  }
  function pageEpargne() {
    /* L'épargne, c'est ce qu'elle note elle-même (Maëva, 22/12/2026) : ses envies, son grand objectif, et ce qu'elle met de côté à part.
       Le grand objectif est dans l'épargne (Maëva, 22/12/2026 : « Sécurité ») : ce qui est déjà là compte, comme pour une envie. */
    const g = S.objectif;
    const lie = o => (o.obj && g) || S.envies.some(e => e.id === o.envie);
    const horsEnvies = somme(S.operations.filter(o => o.type === 'epargne' && !lie(o)));
    const pourEnvies = S.envies.reduce((t, e) => t + e.verse, 0), pourObj = g ? g.actuel : 0;
    const total = pourEnvies + pourObj + horsEnvies;
    /* Une épargne prévue pour ce mois dans le prévisionnel devient l'objectif du mois (1.5) ; un toucher la change */
    const mo = moisDe(auj()), ceMois = somme(S.operations.filter(o => o.type === 'epargne' && moisDe(o.date) === mo)), ep = epargnePrevue(mo);
    const v = ep > 0 ? ep : S.epargneVisee;
    /* « Épargne totale, comme un compte épargne » (Maëva, 22/12/2026) : les montants n'ont pas besoin d'aller à une envie */
    const parts = [pourObj ? eur(pourObj) + ' pour ' + g.titre : '', pourEnvies ? eur(pourEnvies) + ' pour tes envies' : ''].filter(Boolean);
    const sousT = !total ? 'ajoute chaque montant que tu mets de côté' : parts.length ? 'dont ' + parts.join(' et ') : 'comme sur un compte épargne';
    const grandObj = g
      ? `<div class="env gobj-e" data-a="objectif">${blocCible(g.titre, g.actuel, g.cible, 'atteint, bravo')}
          ${g.actuel < g.cible ? `<div class="bas"><span class="petit">${esc("d'ici le " + dateCourte(g.echeance))}</span><span class="petit">${esc('soit ' + eur(parMois(g)) + ' par mois')}</span></div>` : ''}</div>`
      : ligneObjectif('Fixer mon grand objectif', 'un rêve, un montant, une date', 'sans', ' data-a="objectif"');
    const pv = v ? Math.min(1, ceMois / v) : 0;
    const objectif = v ? `<div class="env" data-a="visee" data-v="${mo}"><div class="haut"><span class="nom">${esc(ep > 0 ? 'Prévu pour ' + nomMois(mo) : 'Chaque mois')}</span><span class="chiffre">${pctTxt(pv)}</span></div>
        <div class="barre"><i class="bleu" style="width:${(pv * 100).toFixed(1)}%"></i></div>
        <div class="bas"><span class="petit">${esc(eur(ceMois) + ' sur ' + eur(v) + ' en ' + nomMois(mo))}</span><span class="petit">${ceMois >= v ? 'atteint, bravo' : esc('il manque ' + eur(v - ceMois))}</span></div></div>`
      : `<div class="boutons" style="margin-top:12px"><button class="btn" data-a="visee">FIXER MON OBJECTIF</button></div>`;
    const items = S.envies.map(e => `<div class="env" data-a="envie" data-id="${e.id}">
        <div class="haut"><span class="nom">${esc(e.nom)}</span><span class="chiffre">${pctTxt(pct(e))}</span></div>
        <div class="barre"><i style="width:${(pct(e) * 100).toFixed(1)}%"></i></div>
        <div class="bas"><span class="petit">${eur(e.verse)} sur ${eur(e.cible)}</span><span class="petit">${e.verse >= e.cible ? 'atteinte, bravo' : 'il manque ' + eur(e.cible - e.verse)}</span></div>
      </div>`).join('');
    /* 1.10 (Maëva, 22/12/2026 à 22 h 18) : le gros chiffre de l'épargne en bordeaux, plus en bleu ;
       « un moyen de modifier le montant qu'on a inscrit en épargne si on fait une erreur » : ses 3 derniers montants ici, un toucher = modifier ou supprimer */
    const versements = versementsTries(), plus = versements.length > 3;
    const blocVersements = versements.length ? `<div class="section"><div class="script">Mes versements</div></div>
      <div class="liste versements">${versements.slice(0, 3).map(ligneOp).join('')}${plus ? ligneVers('versements', '', 'Tous mes versements', versements.length + ' montants notés', '') : ''}</div>
      <p class="note toucher">Touche un montant pour le modifier ou le supprimer.</p>` : '';
    return `<section class="page epargne">
      <div class="tete"><div class="script">Mon épargne</div></div>
      <div class="carte"><div class="in"><div class="label">MON ÉPARGNE TOTALE</div><div class="montant">${grand(total)}</div>
        <div class="sous">${esc(sousT)}</div>
        <div class="boutons" style="margin-top:16px"><button class="btn plein" data-a="verser">+ ÉPARGNE</button></div></div></div>
      ${blocVersements}
      <div class="section"><div class="script">Mon grand objectif</div></div>
      <div class="liste">${grandObj}${ligneVers('onglet', 'plan', 'Mon plan', 'mes prochains pas et mes règles d\'or')}</div>
      <div class="section"><div class="script">Mon objectif d'épargne</div></div>
      <div class="liste">${objectif}${(() => { const g = suggestion(); return g ? ligneVers('voir-sugg', '', 'Ma suggestion', V.sugg ? 'touche pour replier' : '20 % de tes revenus', esc(eur(g.vingt)) + ' ') : ''; })()}</div>
      ${V.sugg ? `<div class="liste">${blocSuggestion()}</div>` : ''}
      <div class="section"><div class="script">Mes envies</div></div>
      <div class="liste">${items || '<p class="vide">Un voyage, un parfum, un manteau : note ce qui te fait rêver.</p>'}</div>
      <div class="boutons"><button class="btn" data-a="envie-nouvelle">+ ENVIE</button></div>
    </section>`;
  }

  function ligneOp(o) {
    let n = o.note, sous;
    if (o.type === 'depense') {
      const c = catDe(o.cat);
      if (c) { sous = c.nom; if (!n) n = c.nom; } else { sous = n ? 'Dépense' : ''; if (!n) n = 'Dépense'; }
      if (o.prel) sous += (sous ? ' · ' : '') + 'charge';
    } else if (o.type === 'revenu') {
      const s = SOURCES.find(x => x.v === o.source);
      sous = 'Revenu' + (s && s.v !== 'autre' && s.n !== n ? ' · ' + s.n : '');
      if (!n) n = s ? s.n : 'Revenu';
    } else {
      const e = S.envies.find(x => x.id === o.envie), g = o.obj ? S.objectif : null;
      n = e ? e.nom : g ? g.titre : (o.note || 'Épargne'); sous = 'Mis de côté' + ((e || g) && o.note ? ' · ' + o.note : '');
    }
    /* Plus d'en-tête par jour dans le carnet (Maëva, 22/12/2026) : la date passe en petit sous le nom */
    sous = [sous, dateCourte(o.date)].filter(Boolean).join(' · ');
    /* Carnet (Maëva, 22/12/2026) : montants en gras, signe − devant les dépenses, revenus et épargne en bleu roi avec + */
    const signe = o.type === 'depense' ? '−' : '+';
    const m = `<span class="signe">${signe}</span>` + esc(eur(o.montant, true));
    return `<div class="op" data-a="operation" data-id="${o.id}"><div><div class="n">${esc(n)}</div>${sous ? `<div class="petit">${esc(sous)}</div>` : ''}</div><span class="chiffre${o.type === 'revenu' ? ' plus' : o.type === 'epargne' ? ' bleu' : ''}">${m}</span></div>`;
  }
  function pageCarnet() {
    const mo = V.mois, courant = mo === moisDe(auj());
    let ops = S.operations.filter(o => moisDe(o.date) === mo);
    if (V.filtre === 'depenses') ops = ops.filter(o => o.type === 'depense');
    else if (V.filtre === 'revenus') ops = ops.filter(o => o.type === 'revenu');
    else if (V.filtre === 'epargne') ops = ops.filter(o => o.type === 'epargne');
    ops.sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : (y.cree || 0) - (x.cree || 0)));
    /* À la place des jours (« AUJOURD'HUI » et leur montant), un seul TOTAL du mois (Maëva, 22/12/2026) :
       total des revenus pour les revenus, total des dépenses pour les dépenses ; les deux (et l'épargne) dans « Tout ». */
    const tot = t => somme(ops.filter(o => o.type === t));
    const ligneTot = (k, t) => `<div class="total-l"><span class="k">${k}</span><span class="chiffre${t === 'depense' ? '' : ' bleu'}"><span class="signe">${t === 'depense' ? '−' : '+'}</span>${esc(eur(tot(t), true))}</span></div>`;
    const seul = { depenses: 'depense', revenus: 'revenu', epargne: 'epargne' }[V.filtre];
    const totaux = !ops.length ? '' : seul ? ligneTot('TOTAL', seul)
      : [['revenu', 'TOTAL DES REVENUS'], ['depense', 'TOTAL DES DÉPENSES'], ['epargne', 'TOTAL MIS DE CÔTÉ']].filter(([t]) => tot(t)).map(([t, k]) => ligneTot(k, t)).join('');
    const html = ops.length ? `<div class="totaux">${totaux}</div>${ops.map(ligneOp).join('')}` : '';
    const filtres = [['tout', 'TOUT'], ['depenses', 'DÉPENSES'], ['revenus', 'REVENUS'], ['epargne', 'ÉPARGNE']]
      .map(([k, n]) => `<button class="btn${V.filtre === k ? '' : ' gris'}" data-a="filtre" data-v="${k}">${n}</button>`).join('');
    return `<section class="page carnet">
      ${retour('budget', 'MON BUDGET')}
      <div class="tete"><div class="script">Mon carnet</div></div>
      <div class="mois-petit"><button data-a="mois" data-v="-1" aria-label="Mois précédent">‹</button><span>${esc(moisTitre(mo).toUpperCase())}</span><button class="${courant ? 'off' : ''}" data-a="mois" data-v="1" aria-label="Mois suivant">›</button></div>
      <div class="boutons filtres">${filtres}</div>
      <div class="liste">${html || '<p class="vide">Rien de noté ce mois-ci.</p>'}</div>
    </section>`;
  }

  function pagePlan() {
    const o = S.objectif;
    let carte;
    if (o) {
      const p = o.cible > 0 ? Math.min(1, o.actuel / o.cible) : 0;
      const atteint = o.actuel >= o.cible;
      carte = `<div class="carte" data-a="objectif"><div class="in"><div class="label">MON GRAND OBJECTIF</div><div class="obj">${esc(o.titre)}</div>
        <div class="barre"><i style="width:${(p * 100).toFixed(1)}%"></i></div>
        <div class="bas"><span class="petit">${eur(o.actuel)} déjà là</span><span class="petit">d'ici le ${esc(dateCourte(o.echeance))}</span></div>
        <div class="sous">${atteint ? '<b>objectif atteint, bravo</b>' : 'soit <b>' + eur(parMois(o)) + ' par mois</b>'}</div></div></div>`;
    } else {
      carte = `<div class="carte"><div class="in"><div class="label">MON GRAND OBJECTIF</div><div class="obj doux">Un rêve, un montant, une date.</div>
        <div class="boutons" style="margin-top:16px"><button class="btn plein" data-a="objectif">FIXER MON OBJECTIF</button></div></div></div>`;
    }
    const pas = S.pas.map(x => `<div class="pas${x.fait ? ' fait' : ''}"><button class="rond" data-a="pas-coche" data-id="${x.id}" aria-label="Cocher">${x.fait ? COCHE : ''}</button>
        <div class="txt" data-a="pas" data-id="${x.id}"><div class="n">${esc(x.texte)}</div>${x.quand ? `<div class="petit">${esc(x.quand)}</div>` : ''}</div></div>`).join('');
    const regles = S.regles.map(r => `<div class="regle" data-a="regle" data-id="${r.id}"><span class="k">SI</span><span class="v">${esc(ponct(r.si, ','))}</span><span class="k">ALORS</span><span class="v">${esc(ponct(r.alors, '.'))}</span></div>`).join('');
    return `<section class="page plan">
      ${retour('epargne', 'MON ÉPARGNE')}
      <div class="tete"><div class="script">Mon plan</div></div>
      <div class="devise">Un rêve devient un plan dès qu'il a une date.</div>
      ${carte}
      <div class="section"><div class="script">Mes prochains pas</div><button class="plus" data-a="pas-nouveau" aria-label="Ajouter un pas">+</button></div>
      <div class="liste">${pas || '<p class="vide">Un petit pas, une date.</p>'}</div>
      <div class="section"><div class="script">Mes règles d'or</div><button class="plus" data-a="regle-nouvelle" aria-label="Ajouter une règle">+</button></div>
      <div class="liste">${regles || "<p class=\"vide\">Si… alors… : une décision prise à l'avance.</p>"}</div>
    </section>`;
  }

  /* ---------- Mon guide (Maëva, 01/01/2027 : « mettre mon guide 2027 pour être chic sur mon appli ») ----------
     L'adresse de l'appli est publique : le texte du guide arrive chiffré (guide.enc) et s'ouvre avec son code, une seule fois par téléphone.
     Aucune phrase personnelle dans ce fichier. Le contenu ouvert reste sur le téléphone (CLE_GUIDE), ce qu'elle coche est dans S.guide. */
  let GUIDE = null;
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function dechiffrer(enc, code) {
    const sub = crypto.subtle;
    const base = await sub.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await sub.deriveBits({ name: 'PBKDF2', salt: b64(enc.sel), iterations: enc.iter, hash: 'SHA-256' }, base, 512));
    const iv = b64(enc.iv), data = b64(enc.data);
    const kMac = await sub.importKey('raw', bits.slice(32), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const tout = new Uint8Array(iv.length + data.length); tout.set(iv); tout.set(data, iv.length);
    if (!(await sub.verify('HMAC', kMac, b64(enc.mac), tout))) throw new Error('code');
    const kAes = await sub.importKey('raw', bits.slice(0, 32), { name: 'AES-CBC' }, false, ['decrypt']);
    return JSON.parse(new TextDecoder().decode(await sub.decrypt({ name: 'AES-CBC', iv }, kAes, data)));
  }
  async function lireGuideEnc() {
    if (window.ENC_ESSAI) return window.ENC_ESSAI;
    const r = await fetch('guide.enc'); if (!r.ok) throw new Error('reseau');
    return r.json();
  }
  function guideGarde() { try { return JSON.parse(localStorage.getItem(CLE_GUIDE) || 'null'); } catch (e) { return null; } }
  function guide() {
    if (GUIDE) return GUIDE;
    if (DEMO) return (GUIDE = window.GUIDE_ESSAI || null);
    const g = guideGarde();
    return (GUIDE = (g && g.contenu) || null);
  }
  function rangerGuide(code, enc, contenu) {
    GUIDE = contenu;
    if (!DEMO) try { localStorage.setItem(CLE_GUIDE, JSON.stringify({ code, sceau: enc.mac, contenu })); } catch (e) { /* plus de place : le guide reste ouvert jusqu'à la fermeture */ }
  }
  /* Un guide mis à jour en ligne remplace celui du téléphone, sans redemander le code */
  async function actualiserGuide() {
    const g = DEMO ? null : guideGarde(); if (!g || !g.code) return;
    try { const enc = await lireGuideEnc(); if (enc.mac === g.sceau) return; rangerGuide(g.code, enc, await dechiffrer(enc, g.code)); if (V.onglet === 'guide' && !FS) rendre(); } catch (e) { /* on garde celui du téléphone */ }
  }
  function feuilleGuide() {
    FS = { genre: 'guide' };
    ouvrirFeuille(`<div class="tete"><button class="fermer" data-a="fermer" aria-label="Fermer">${CROIX}</button><div class="script">Mon guide 2027</div></div>
      <p class="intro">Il est à toi seule, donc il est protégé. Ton code est le même que pour Haute Courtière.</p>
      <div class="form"><label class="champ"><span class="k">MON CODE</span><input id="g-code" class="v" type="password" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"></label></div>
      <p class="erreur" id="g-erreur"></p>
      <div class="boutons valider"><button class="btn plein" id="g-ok" data-a="guide-ouvrir">OUVRIR MON GUIDE</button></div>
      <p class="note">Une seule fois sur ce téléphone. Ensuite, il s'ouvre tout seul, même sans internet.</p>`);
  }
  async function ouvrirGuide() {
    const code = $('#g-code').value.trim(), er = $('#g-erreur'), ok = $('#g-ok');
    if (!code) { er.textContent = 'Tape ton code.'; return; }
    er.textContent = ''; ok.textContent = "J'OUVRE…"; ok.disabled = true;
    try {
      const enc = await lireGuideEnc();
      rangerGuide(code, enc, await dechiffrer(enc, code));
      fermerFeuille(); allerGuide('');
    } catch (e) {
      if ($('#g-ok')) { er.textContent = e && e.message === 'code' ? 'Ce code ne fonctionne pas.' : 'Pas de connexion : réessaie dans un instant.'; ok.textContent = 'OUVRIR MON GUIDE'; ok.disabled = false; }
    }
  }
  function allerGuide(ch) {
    if (!guide()) { feuilleGuide(); return; }
    V.onglet = 'guide'; V.chapitre = ch || null; V.prevoir = null; window.scrollTo(0, 0); rendre();
  }
  const suiviGuide = () => { const g = S.guide || (S.guide = {}); g.suivi = g.suivi || {}; g.faits = g.faits || {}; return g; };
  /* Texte du guide : **gras** seulement ; un montant privé suit le masque de l'appli */
  const gx = (t, prive) => esc(prive && S.masque ? String(t).replace(/\d[\d\s  ]*€/g, masque()) : t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/ ([:;!?»€])/g, NBSP + '$1').replace(/(\d) (?=[a-zà-ÿ])/g, '$1' + NBSP).replace(/« /g, '«' + NBSP);
  const jours = (a, b) => Math.round((enDate(b) - enDate(a)) / 86400000);
  const prochaineEtape = () => guide().etapes.find(e => e.d >= auj() && !suiviGuide().faits[e.id]);
  const dansJours = e => { const n = jours(auj(), e.d); return e.mois ? '' : n === 0 ? "aujourd'hui" : n === 1 ? 'demain' : `dans ${n} jours`; };
  /* L'épargne du mois se coche toute seule dès qu'un versement est noté */
  const epargneDuMois = mo => somme(S.operations.filter(o => o.type === 'epargne' && moisDe(o.date) === mo));
  function suiviFait(mo, i) { return !!((suiviGuide().suivi[mo] || [])[i]) || (i === 2 && epargneDuMois(mo) > 0); }
  const TRIS = [['oui', 'OUI'], ['tard', 'PLUS TARD'], ['non', 'NON']];
  function envieParMois(e) { const a = guide().annee + '-12', n = Math.max(1, rang(a) - rang(moisDe(auj())) + 1); return Math.ceil(Math.max(0, e.cible - e.verse) / n / 100) * 100; }
  function blocEnvies() {
    const oui = S.envies.filter(e => e.tri === 'oui' && e.verse < e.cible), total = oui.reduce((t, e) => t + envieParMois(e), 0);
    const lignes = S.envies.map(e => {
      const sous = e.verse >= e.cible ? 'atteinte, bravo' : e.tri === 'oui' ? `${eur(envieParMois(e))} par mois d'ici décembre` : 'il manque ' + eur(e.cible - e.verse);
      return `<div class="g-envie"><div class="haut" data-a="envie" data-id="${e.id}"><span class="n">${esc(e.nom)}</span><span class="chiffre">${esc(eur(e.cible))}</span></div>
        <div class="petit">${esc(sous)}</div>
        <div class="boutons">${TRIS.map(([k, n]) => `<button class="btn ${e.tri === k ? 'plein' : 'gris'}" data-a="guide-tri" data-id="${e.id}" data-v="${k}">${n}</button>`).join('')}</div></div>`;
    }).join('');
    const idees = (guide().idees || []).filter(x => !S.envies.some(e => simple(e.nom).includes(x.mot)));
    return `<div class="liste">${lignes || '<p class="vide">Note ta 1re envie, avec son prix.</p>'}</div>
      ${total ? `<div class="carte"><div class="in"><div class="label">MES OUI</div><div class="g-date">${esc(eur(total))}</div><div class="sous">à mettre de côté chaque mois, d'ici décembre</div></div></div>` : ''}
      ${idees.length ? `<div class="g-texte"><h3>À ajouter avec leur prix</h3></div><div class="liste">${idees.map(x => ligneVers('guide-idee', x.nom, x.nom, '')).join('')}</div>` : ''}
      <div class="boutons g-bouton"><button class="btn" data-a="envie-nouvelle">+ ENVIE</button></div>`;
  }
  function blocGuide(b) {
    const g = guide(), p = b.prive, titre = b.titre ? `<h3>${gx(b.titre)}</h3>` : '';
    switch (b.b) {
      case 'images': return `<div class="g-images">${b.images.map(i => `<img src="${i}" alt="">`).join('')}</div>`;
      case 'bandeau': return `<div class="g-bandeau"><img src="${b.image}" alt=""><p class="petit">${gx(b.legende)}</p></div>`;
      case 'codes': return `<div class="liste g-codes">${b.items.map(([t, x]) => `<div><h3>${gx(t)}</h3><p>${gx(x)}</p></div>`).join('')}</div>`;
      case 'carte': return `<div class="carte g-carte${b.centre ? ' centre-g' : ''}"><div class="in">${titre}${b.lignes.map(x => `<p>${gx(x, p)}</p>`).join('')}${b.petit ? `<p class="petit">${gx(b.petit)}</p>` : ''}</div></div>`;
      case 'texte': return `<div class="g-texte">${titre}${b.lignes.map(x => `<p>${gx(x)}</p>`).join('')}</div>`;
      case 'numeros': return `<div class="g-texte">${titre}${b.intro ? `<p>${gx(b.intro)}</p>` : ''}<ol>${b.items.map(x => `<li><span>${gx(x)}</span></li>`).join('')}</ol></div>`;
      case 'objectifs': return `<div class="liste g-codes">${b.items.map(([t, x, pr], i) => `<div><h3>${i + 1}. ${gx(t)}</h3><p>${gx(x)}</p><p class="petit"><b>Ma preuve</b> ${gx(pr)}</p></div>`).join('')}</div>`;
      case 'si': return `<div class="liste">${b.items.map(([s, a]) => `<div class="regle g-si"><span class="k">SI</span><span class="v">${gx(s)}</span><span class="k">ALORS</span><span class="v">${gx(a)}</span></div>`).join('')}</div>`;
      case 'lignes': return `<div class="g-texte">${titre}</div><div class="liste">${b.items.map(([k, x]) => `<div class="g-ligne"><span>${gx(k)}</span><div>${gx(x)}</div></div>`).join('')}</div>`;
      case 'tableau': return `<div class="liste g-tab${b.forte ? ' forte' : ''}">${b.intro ? `<p class="petit">${gx(b.intro)}</p>` : ''}<table><tr>${b.tetes.map(x => `<th>${gx(x)}</th>`).join('')}</tr>${b.lignes.map(l => `<tr>${l.map(x => `<td>${gx(x, p)}</td>`).join('')}</tr>`).join('')}${b.total ? `<tr class="t">${b.total.map(x => `<td>${gx(x, p)}</td>`).join('')}</tr>` : ''}</table></div>`;
      case 'bouton': return `<div class="boutons g-bouton"><button class="btn" data-a="${esc(b.a)}">${esc(b.label)}</button></div>`;
      case 'source': return `<p class="g-source">${gx(b.texte)}</p>`;
      case 'envies': return blocEnvies();
      case 'etapes': {
        const pr = prochaineEtape();
        return `<div class="liste">${g.etapes.map(e => { const f = !!suiviGuide().faits[e.id];
          return `<div class="obj-l g-etape${f ? ' passe' : ''}" data-a="guide-etape" data-id="${e.id}"><span class="rond${f ? ' ok' : ''}">${f ? COCHE : ''}</span><div class="txt"><div class="n">${gx(e.q)}</div><div class="petit">${gx(e.t)}</div></div>${pr === e && dansJours(e) ? `<span class="etat ok">${esc(dansJours(e).toUpperCase())}</span>` : ''}</div>`; }).join('')}</div>
          <p class="note toucher">Touche une ligne quand c'est fait.</p>`;
      }
      case 'suivi': {
        const ici = moisDe(auj());
        return `<div class="liste g-suivi"><div class="tetes"><span></span>${g.suivi.map(x => `<span>${esc(x.toUpperCase())}</span>`).join('')}</div>${MOIS.map((n, i) => { const mo = g.annee + '-' + pad(i + 1);
          return `<div class="rangee${mo === ici ? ' ici' : ''}"><span class="n">${Maj(n)}</span>${g.suivi.map((x, c) => { const f = suiviFait(mo, c); return `<button data-a="guide-suivi" data-v="${mo}" data-i="${c}" aria-label="${esc(x + ', ' + n)}"><span class="rond${f ? ' ok' : ''}">${f ? COCHE : ''}</span></button>`; }).join('')}</div>`; }).join('')}</div>
          <p class="note toucher">L'épargne se coche toute seule dès que tu notes un versement.</p>`;
      }
      default: return '';
    }
  }
  function pageGuide() {
    const g = guide(); if (!g) { V.onglet = 'accueil'; return pageAccueil(); }
    const c = V.chapitre && g.chapitres[V.chapitre];
    if (c) {
      const ordre = g.parties.reduce((t, x) => t.concat(x.chapitres), []), suite = ordre[ordre.indexOf(V.chapitre) + 1], s = suite && g.chapitres[suite];
      return `<section class="page guide">
        <button class="retour" data-a="guide" data-v="">‹ MON GUIDE</button>
        <div class="tete"><div class="script${c.titre.length > 15 ? ' long' : ''}">${gx(c.titre)}</div></div>
        <div class="devise">${gx(c.devise)}</div>
        ${c.blocs.map(blocGuide).join('')}
        ${s ? `<div class="liste g-suite">${ligneVers('guide', suite, s.ligne.replace(/’/g, "'"), 'la page suivante')}</div>` : ''}
      </section>`;
    }
    const e = prochaineEtape();
    return `<section class="page guide">
      ${retour('accueil', 'ACCUEIL')}
      <div class="tete"><div class="script">${gx(g.titre)}</div></div>
      <div class="devise">${gx(g.devise)}</div>
      ${e ? `<div class="carte" data-a="guide" data-v="pas"><div class="in"><div class="label">MA PROCHAINE ÉTAPE</div><div class="g-date">${gx(e.q)}</div><div class="sous">${gx(e.t)}</div>${dansJours(e) ? `<div class="petit">${esc(dansJours(e))}</div>` : ''}</div></div>` : ''}
      ${g.parties.map(x => `<div class="section"><div class="script">${gx(x.titre)}</div></div><div class="liste">${x.chapitres.map(k => ligneVers('guide', k, g.chapitres[k].ligne, g.chapitres[k].sous)).join('')}</div>`).join('')}
    </section>`;
  }

  /* ---------- Bilan : la vision d'ensemble du budget et de l'épargne (22/12/2026) ----------
     Épargné = revenus - dépenses du mois (ce qui va aux envies en fait partie).
     États d'un objectif : ok (atteint), cours (mois en cours), non (manqué ou dépassé), sans (rien pour juger). */
  const part =(a, b) => (b > 0 ? Math.round(a / b * 100) + NBSP + '%' : '');
  const auEuro = c => Math.round(c / 100) * 100;
  const dateDans = mo => (mo === moisDe(auj()) ? auj() : mo + '-01');
  function totauxMois(mo) {
    const ops = S.operations.filter(o => moisDe(o.date) === mo);
    const revenus = somme(ops.filter(o => o.type === 'revenu')), depenses = somme(ops.filter(o => o.type === 'depense'));
    /* epargne = ce qu'elle a noté elle-même (Maëva, 22/12/2026 : l'appli ne calcule pas son épargne) ; solde sert seulement à voir un dépassement */
    const epargne = somme(ops.filter(o => o.type === 'epargne'));
    return { mo, revenus, depenses, epargne, envies: epargne, solde: revenus - depenses, actif: ops.length > 0 };
  }
  function premierMois() {
    let m = S.depuis ? moisDe(S.depuis) : moisDe(auj());
    S.operations.forEach(o => { if (rang(moisDe(o.date)) < rang(m)) m = moisDe(o.date); });
    return m;
  }
  function moisEntre(de, a) { const r = []; let m = de; while (rang(m) <= rang(a) && r.length < 600) { r.push(m); m = decale(m, 1); } return r; }
  /* L'épargne visée d'un mois : celle prévue pour ce mois-là dans le prévisionnel, sinon l'objectif de chaque mois */
  function visee(mo) {
    const ep = mo ? epargnePrevue(mo) : null;
    if (ep > 0) return { montant: ep, prevu: true };
    if (S.epargneVisee) return { montant: S.epargneVisee };
    const o = S.objectif;
    return (o && o.actuel < o.cible) ? { montant: parMois(o) } : null;
  }
  function etatsMois(mo) {
    const t = totauxMois(mo), courant = mo === moisDe(auj()), b = budgetTotalDe(mo), v = visee(mo);
    let budget = 'sans', epargne = 'sans';
    if (b && t.actif) budget = courant ? (bilan(mo).reste >= 0 ? 'cours' : 'non') : (t.depenses <= b ? 'ok' : 'non');
    if (v && (t.actif || courant)) epargne = t.epargne >= v.montant ? 'ok' : (courant ? 'cours' : 'non');
    return { t, budget, epargne, v };
  }
  const MOT = { ok: 'ATTEINT', cours: 'EN COURS', non: 'MANQUÉ', sans: '' };
  /* o.brut : sous déjà en HTML ; o.rouge : dépassement */
  function ligneObjectif(titre, sous, etat, attrs, mot, o = {}) {
    const r = o.rouge ? ' rouge' : '';
    return `<div class="obj-l"${attrs || ''}><span class="rond ${etat}${r}">${etat === 'ok' ? COCHE : ''}</span>
      <div class="txt"><div class="n">${esc(titre)}</div>${sous ? `<div class="petit">${o.brut ? sous : esc(sous)}</div>` : ''}</div><span class="etat ${etat}${r}">${mot || MOT[etat]}</span></div>`;
  }
  const ligneChiffre = (n, v, cls, sous, brut) => `<div class="op"><div><div class="n">${esc(n)}</div>${sous ? `<div class="petit">${brut ? sous : esc(sous)}</div>` : ''}</div><span class="chiffre${cls ? ' ' + cls : ''}">${v}</span></div>`;
  const plus = c => '+' + NBSP + eur(c);
  /* Dépenses au-delà des revenus : en rouge, « au-delà » en gras */
  const ligneDepenses = t => (t.revenus && t.depenses > t.revenus)
    ? ligneChiffre('Dépenses', esc(eur(t.depenses)), 'rouge', depasse(t.depenses - t.revenus) + ' de tes revenus', true)
    : ligneChiffre('Dépenses', esc(eur(t.depenses)));
  /* La carte du Bilan montre l'épargne NOTÉE par elle, jamais revenus - dépenses */
  function carteEpargne(haut, t, quand, extra, suite, date) {
    if (!t.epargne) return `<div class="carte"><div class="in">${haut}<div class="label">${esc('ÉPARGNÉ ' + quand)}</div><div class="montant">${grand(0)}</div>
      <div class="sous">rien de noté : ajoute ce que tu mets de côté</div>
      <div class="boutons" style="margin-top:14px"><button class="btn plein" data-a="verser"${date ? ` data-date="${date}"` : ''}>+ ÉPARGNE</button></div></div></div>`;
    const sous = t.revenus ? 'soit ' + part(t.epargne, t.revenus) + ' de tes revenus' : 'noté par toi';
    return `<div class="carte"><div class="in">${haut}<div class="label">${esc('ÉPARGNÉ ' + quand)}</div><div class="montant bleu">${grand(t.epargne)}</div>
      <div class="sous">${esc((extra || '') + sous + (suite || ''))}</div></div></div>`;
  }
  function comptes(liste) {
    const jb = liste.filter(x => x.budget !== 'sans'), je = liste.filter(x => x.epargne !== 'sans');
    const l = [];
    if (jb.length) l.push(ligneChiffre('Budget tenu', jb.filter(x => x.budget === 'ok').length + ' mois sur ' + jb.length));
    if (je.length) l.push(ligneChiffre('Épargne visée atteinte', je.filter(x => x.epargne === 'ok').length + ' mois sur ' + je.length));
    return l.join('');
  }

  /* ---------- Semaine : ce que je dépense chaque semaine, et le point du dimanche (Maëva, 22/12/2026) ----------
     Semaines du lundi au dimanche. « Dépensé » = le quotidien ; les charges déduites sont comptées à part. */
  const MOIS_C = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const plusJours = (s, n) => { const d = enDate(s); d.setDate(d.getDate() + n); return iso(d); };
  const lundi = s => { const d = enDate(s); return plusJours(s, -((d.getDay() + 6) % 7)); };
  function plage(l) {
    const a = enDate(l), b = enDate(plusJours(l, 6));
    return a.getMonth() === b.getMonth() ? `du lundi ${jourTxt(a.getDate())} au dimanche ${jourTxt(b.getDate())} ${MOIS[b.getMonth()]}`
      : `du lundi ${jourTxt(a.getDate())} ${MOIS[a.getMonth()]} au dimanche ${jourTxt(b.getDate())} ${MOIS[b.getMonth()]}`;
  }
  function totauxSemaine(l) {
    const fin = plusJours(l, 6);
    const dep = S.operations.filter(o => o.type === 'depense' && o.date >= l && o.date <= fin);
    const quot = dep.filter(o => !o.prel);
    return { l, quotidien: somme(quot), charges: somme(dep.filter(o => o.prel)), ops: quot, actif: dep.length > 0,
      jours: [0, 1, 2, 3, 4, 5, 6].map(i => somme(quot.filter(o => o.date === plusJours(l, i)))) };
  }
  function serieDimanches() {
    let l = lundi(auj()), n = 0;
    if (!S.points[l]) l = plusJours(l, -7);
    while (S.points[l] && n < 520) { n++; l = plusJours(l, -7); }
    return n;
  }
  function bilanSemaine() {
    const a = auj(), cette = lundi(a), prem = lundi(premierMois() + '-01');
    const l = (!V.semaine || V.semaine > cette) ? cette : V.semaine < prem ? prem : V.semaine;
    const t = totauxSemaine(l), courant = l === cette;
    const nom = courant ? 'Cette semaine' : l === plusJours(cette, -7) ? 'La semaine dernière' : 'Semaine du ' + jourTxt(enDate(l).getDate()) + ' ' + MOIS_C[enDate(l).getMonth()];
    const nav = `<div class="mois"><button class="fl${l <= prem ? ' off' : ''}" data-a="semaine" data-v="-1" aria-label="Semaine précédente">‹</button><span class="script">${esc(nom)}</span><button class="fl${courant ? ' off' : ''}" data-a="semaine" data-v="1" aria-label="Semaine suivante">›</button></div>`;
    const carte = `<div class="carte"><div class="in">${nav}<div class="label">${courant ? 'DÉPENSÉ CETTE SEMAINE' : 'DÉPENSÉ CETTE SEMAINE-LÀ'}</div>
      <div class="montant">${grand(t.quotidien)}</div><div class="sous">${esc(plage(l))}</div></div></div>`;
    const maxJ = Math.max(1, ...t.jours);
    const jours = t.jours.map((v, i) => {
      const d = plusJours(l, i);
      return `<span class="col${d === a ? ' maintenant' : ''}${d > a ? ' futur' : ''}"><span class="barres">${v ? `<i class="d" style="height:${(v / maxJ * 100).toFixed(1)}%"></i>` : ''}</span><span class="m">${'LMMJVSD'[i]}</span></span>`;
    }).join('');
    /* Comparaisons : la semaine d'avant, ma moyenne (semaines finies), ma plus grosse dépense */
    const ici = courant ? 'cette semaine' : 'cette semaine-là';
    const lAvant = plusJours(l, -7), avant = lAvant >= prem ? totauxSemaine(lAvant) : null;
    let ecart = '';
    if (avant) { const d = t.quotidien - avant.quotidien; ecart = d > 0 ? `${eur(d)} de plus ${ici}` : d < 0 ? `${eur(-d)} de moins ${ici}` : 'autant que ' + ici; }
    const finies = []; for (let x = prem; x < cette && finies.length < 520; x = plusJours(x, 7)) finies.push(totauxSemaine(x));
    const moy = finies.length ? auEuro(finies.reduce((s, x) => s + x.quotidien, 0) / finies.length) : 0;
    const grosse = t.ops.slice().sort((x, y) => y.montant - x.montant)[0];
    const nomOp = o => o.note || (catDe(o.cat) || {}).nom || 'Dépense';
    const chiffres = [
      t.charges ? ligneChiffre('Charges déduites', eur(t.charges), 'doux', 'loyer, abonnements… comptés à part') : '',
      avant ? ligneChiffre("La semaine d'avant", eur(avant.quotidien), '', ecart) : '',
      finies.length ? ligneChiffre('Ma moyenne par semaine', eur(moy), '', `sur ${finies.length} semaine${finies.length > 1 ? 's' : ''}`) : '',
      grosse ? ligneChiffre('Ma plus grosse dépense', eur(grosse.montant), '', nomOp(grosse)) : ''
    ].join('');
    /* Mes 8 dernières semaines */
    const sem = []; for (let i = 7; i >= 0; i--) { const x = plusJours(cette, -7 * i); if (x >= prem) sem.push(totauxSemaine(x)); }
    const maxS = Math.max(1, ...sem.map(x => x.quotidien));
    const graphe8 = sem.map(x => `<button class="col${x.l === l ? ' maintenant' : ''}" data-a="voir-semaine" data-v="${x.l}" aria-label="${esc(plage(x.l))}"><span class="barres">${x.quotidien ? `<i class="d" style="height:${(x.quotidien / maxS * 100).toFixed(1)}%"></i>` : ''}</span><span class="m">${enDate(x.l).getDate()}/${pad(enDate(x.l).getMonth() + 1)}</span></button>`).join('');
    /* Le point du dimanche */
    const fait = S.points[l], serie = serieDimanches();
    const etat = fait ? 'ok' : courant ? 'cours' : 'sans';
    const sousP = fait ? 'fait le ' + dateCourte(fait) + (serie > 1 ? ` · ${serie} semaines de suite` : '')
      : courant ? 'dimanche : relis ta semaine, ajoute ce qui manque' : 'pas fait cette semaine-là';
    const point = `<div class="obj-l point-l"><button class="rond ${etat}" data-a="point-coche" data-v="${l}" aria-label="J'ai fait le point">${fait ? COCHE : ''}</button>
      <div class="txt"><div class="n">J'ai fait le point de ma semaine</div><div class="petit">${esc(sousP)}</div></div><span class="etat ${etat}">${fait ? 'FAIT' : courant ? 'À FAIRE' : ''}</span></div>`;
    return `${carte}
      <div class="graphe sept">${jours}</div>
      <div class="liste chiffres">${chiffres || '<p class="vide">Rien de noté cette semaine.</p>'}</div>
      <div class="section"><div class="script">Le point du dimanche</div></div>
      <div class="liste">${point}</div>
      <div class="boutons oubli"><button class="btn" data-a="depense" data-date="${courant ? a : plusJours(l, 6)}">+ DÉPENSE OUBLIÉE</button></div>
      ${sem.length > 1 ? `<div class="section"><div class="script">Mes dernières semaines</div></div>
      <div class="graphe semaines" style="grid-template-columns:repeat(${sem.length}, 1fr)">${graphe8}</div><p class="note">Touche une semaine pour la revoir.</p>` : ''}`;
  }

  function pageBilan() {
    const vues = [['semaine', 'SEMAINE'], ['mois', 'MOIS'], ['annee', 'ANNÉE'], ['global', 'GLOBAL']]
      .map(([k, n]) => `<button class="vue${V.vue === k ? ' actif' : ''}" data-a="vue" data-v="${k}">${n}</button>`).join('');
    const corps = V.vue === 'semaine' ? bilanSemaine() : V.vue === 'annee' ? bilanAnnee() : V.vue === 'global' ? bilanGlobal() : bilanMois();
    return `<section class="page bilan"><div class="tete"><div class="script">Mon bilan</div></div><div class="vues">${vues}</div>${corps}</section>`;
  }

  function bilanMois() {
    const mo = V.mois, courant = mo === moisDe(auj()), e = etatsMois(mo), t = e.t, b = budgetTotalDe(mo), bl = bilan(mo);
    const nav = `<div class="mois"><button class="fl" data-a="mois" data-v="-1" aria-label="Mois précédent">‹</button><span class="script">${esc(moisTitre(mo))}</span><button class="fl${courant ? ' off' : ''}" data-a="mois" data-v="1" aria-label="Mois suivant">›</button></div>`;
    const carte = carteEpargne(nav, t, courant ? 'CE MOIS-CI' : 'CE MOIS-LÀ', courant ? "pour l'instant, " : '', '', dateDans(mo));
    const chiffres = [
      ligneChiffre('Revenus', t.revenus ? esc(plus(t.revenus)) : 'aucun', t.revenus ? 'plus' : 'doux'),
      ligneDepenses(t),
      courant && bl.totalVenir ? ligneChiffre('Charges à venir', esc(eur(bl.totalVenir)), 'doux') : '',
      b ? ligneChiffre('Budget prévu', esc(eur(b)), 'doux') : ''
    ].join('');
    const objs = [];
    if (b) {
      const sousB = e.budget === 'sans' ? 'rien de noté ce mois-là'
        : e.budget === 'ok' ? esc(`${eur(t.depenses)} dépensés sur ${eur(b)}`)
        : e.budget === 'cours' ? esc(`encore ${eur(bl.reste)} d'ici la fin du mois`)
        : depasse(t.depenses + (courant ? bl.totalVenir : 0) - b);
      objs.push(ligneObjectif('Tenir mon budget', sousB, e.budget, ' data-a="onglet" data-v="budget"', courant && e.budget === 'non' ? 'DÉPASSÉ' : '', { brut: true, rouge: e.budget === 'non' }));
    }
    if (e.v) {
      const sousE = e.epargne === 'ok' ? `${eur(t.epargne)} mis de côté` : e.epargne === 'cours' ? (t.epargne ? `${eur(t.epargne)} pour l'instant` : 'note ce que tu mets de côté')
        : e.epargne === 'non' ? `${eur(t.epargne)} mis de côté sur ${eur(e.v.montant)}` : 'rien de noté ce mois-là';
      objs.push(ligneObjectif('Épargner ' + eur(e.v.montant), sousE + (e.v.prevu ? ' · prévu pour ' + nomMois(mo) : ''), e.epargne, ` data-a="visee" data-v="${mo}"`));
    } else objs.push(ligneObjectif("Fixer mon objectif d'épargne", 'combien mettre de côté chaque mois', 'sans', ' data-a="visee"'));
    const avecB = bl.cats.filter(x => x.b || x.perso);
    if (avecB.length && t.actif) {
      const hors = avecB.filter(x => x.reste < 0);
      const et = hors.length ? 'non' : (courant ? 'cours' : 'ok');
      const sousC = hors.length ? `<b>dépassé</b> : <span class="rouge">${esc(hors.map(x => x.c.nom).join(', '))}</span>` : esc(`les ${avecB.length} dans leur budget`);
      objs.push(ligneObjectif('Chaque catégorie dans son budget', sousC, et, ' data-a="onglet" data-v="budget"', hors.length ? 'DÉPASSÉ' : '', { brut: true, rouge: hors.length > 0 }));
    }
    /* Mon prévisionnel tenu ? (1.5) : seulement si un prévisionnel avait été fait pour ce mois-là */
    if (aPrevu(mo)) {
      const x = tenue(mo);
      objs.push(ligneObjectif('Tenir mon prévisionnel', x.sous, x.etat, ` data-a="prevoir" data-v="${mo}"`, courant && x.etat === 'non' ? 'DÉPASSÉ' : '', { brut: true, rouge: x.etat === 'non' }));
    }
    return `${carte}
      <div class="liste chiffres">${chiffres}</div>
      <div class="section"><div class="script">Mes objectifs du mois</div></div>
      <div class="liste">${objs.join('')}</div>`;
  }

  function bilanAnnee() {
    const y = V.annee, moA = moisDe(auj()), prem = premierMois();
    const tous = moisEntre(y + '-01', y + '-12');
    const dedans = mo => rang(mo) >= rang(prem) && rang(mo) <= rang(moA);
    const periode = tous.filter(dedans), tot = periode.map(totauxMois);
    const T = { revenus: somme(tot.map(x => ({ montant: x.revenus }))), depenses: somme(tot.map(x => ({ montant: x.depenses }))), epargne: somme(tot.map(x => ({ montant: x.epargne }))) };
    T.solde = T.revenus - T.depenses;
    const minY = Number(prem.slice(0, 4)), maxY = Number(moA.slice(0, 4));
    const nav = `<div class="mois"><button class="fl${y <= minY ? ' off' : ''}" data-a="annee" data-v="-1" aria-label="Année précédente">‹</button><span class="script">${y}</span><button class="fl${y >= maxY ? ' off' : ''}" data-a="annee" data-v="1" aria-label="Année suivante">›</button></div>`;
    const sansRev = tot.filter(x => x.actif && !x.revenus).length;
    const carte = carteEpargne(nav, T, 'EN ' + y, '', T.revenus && sansRev ? ` · ${sansRev} mois sans revenus notés` : '', y === maxY ? auj() : y + '-12-31');
    const max = Math.max(1, ...tot.map(x => Math.max(x.revenus, x.depenses)));
    const graphe = tous.map((mo, i) => {
      const lettre = 'JFMAMJJASOND'[i], x = dedans(mo) ? totauxMois(mo) : null;
      if (!x || !x.actif) return `<span class="col${mo === moA ? ' maintenant' : ''}"><span class="barres"></span><span class="m">${lettre}</span></span>`;
      return `<button class="col${mo === moA ? ' maintenant' : ''}" data-a="voir-mois" data-v="${mo}" aria-label="${esc(Maj(nomMois(mo)))}"><span class="barres">
        <i class="r" style="height:${(x.revenus / max * 100).toFixed(1)}%"></i><i class="d" style="height:${(x.depenses / max * 100).toFixed(1)}%"></i></span><span class="m">${lettre}</span></button>`;
    }).join('');
    const lignes = tot.map(x => `<div class="mm" data-a="voir-mois" data-v="${x.mo}"><span class="nom">${esc(Maj(nomMois(x.mo)))}${x.mo === moA ? '<i>en cours</i>' : ''}</span>
        <span class="c${x.revenus ? ' plus' : ''}">${x.revenus ? esc(plus(x.revenus)) : '—'}</span><span class="c${x.revenus && x.depenses > x.revenus ? ' rouge' : ''}">${esc(eur(x.depenses))}</span><span class="c${x.epargne ? ' s' : ''}">${x.epargne ? esc(eur(x.epargne)) : '—'}</span></div>`).reverse().join('');
    const c = comptes(periode.filter(mo => mo !== moA).map(etatsMois));
    return `${carte}
      <div class="graphe">${graphe}</div>
      <div class="legende"><span><i class="r"></i>REVENUS</span><span><i class="d"></i>DÉPENSES</span></div>
      <div class="section"><div class="script">Mois par mois</div></div>
      <div class="liste"><div class="entete quatre"><span>MOIS</span><span>REVENUS</span><span>DÉPENSES</span><span>ÉPARGNÉ</span></div>${lignes || '<p class="vide">Rien de noté cette année.</p>'}</div>
      <div class="section"><div class="script">Mes objectifs</div></div>
      <div class="liste">${c || '<p class="vide">Le bilan se remplit à la fin de chaque mois.</p>'}</div>
      ${periode.includes(moA) ? `<p class="note">${esc(Maj(nomMois(moA)))} est en cours : il comptera à la fin du mois.</p>` : ''}`;
  }

  function bilanGlobal() {
    const prem = premierMois(), moA = moisDe(auj()), mois = moisEntre(prem, moA), tot = mois.map(totauxMois);
    const T = { revenus: somme(tot.map(x => ({ montant: x.revenus }))), depenses: somme(tot.map(x => ({ montant: x.depenses }))), epargne: somme(tot.map(x => ({ montant: x.epargne }))) };
    T.solde = T.revenus - T.depenses;
    const haut = `<div class="script">Depuis ${esc(nomMois(prem) + (autreAnnee(prem + '-01') ? ' ' + prem.slice(0, 4) : ''))}</div>`;
    const carte = carteEpargne(haut, T, '', `en ${mois.length} mois, `, '', auj());
    /* Épargne notée par elle : moyenne sur les mois tenus, meilleur mois */
    const actifs = tot.filter(x => x.actif), avecEp = tot.filter(x => x.epargne);
    const moy = actifs.length ? auEuro(T.epargne / actifs.length) : 0;
    const meilleur = avecEp.slice().sort((a, b) => b.epargne - a.epargne)[0];
    const chiffres = [
      ligneChiffre('Revenus', T.revenus ? esc(plus(T.revenus)) : 'aucun', T.revenus ? 'plus' : 'doux'),
      ligneDepenses(T),
      avecEp.length ? ligneChiffre('Épargne moyenne par mois', esc(eur(moy)), 'bleu') : '',
      meilleur ? ligneChiffre('Mon meilleur mois', esc(eur(meilleur.epargne)), 'bleu', Maj(nomMois(meilleur.mo)) + (autreAnnee(meilleur.mo + '-01') ? ' ' + meilleur.mo.slice(0, 4) : '')) : ''
    ].join('');
    const o = S.objectif;
    let grandObj;
    if (o) {
      const p = o.cible > 0 ? Math.min(1, o.actuel / o.cible) : 0;
      let proj;
      if (o.actuel >= o.cible) proj = 'Objectif atteint, bravo.';
      else if (moy > 0) {
        const fin = decale(moA, Math.ceil((o.cible - o.actuel) / moy)), ecart = rang(fin) - rang(moisDe(o.echeance));
        proj = `Si tu y mets ton épargne moyenne (${eur(moy)} par mois), tu l'atteins vers ${nomMois(fin)} ${fin.slice(0, 4)}` + (ecart < 0 ? ', avant ta date.' : ecart === 0 ? ', juste à temps.' : `, ${ecart} mois après ta date.`);
      } else proj = `Il manque ${eur(o.cible - o.actuel)}, soit ${eur(parMois(o))} par mois.`;
      grandObj = `<div class="env gobj" data-a="onglet" data-v="plan"><div class="haut"><span class="nom">${esc(o.titre)}</span><span class="chiffre">${pctTxt(p)}</span></div>
        <div class="barre"><i style="width:${(p * 100).toFixed(1)}%"></i></div>
        <div class="bas"><span class="petit">${eur(o.actuel)} sur ${eur(o.cible)}</span><span class="petit">d'ici le ${esc(dateCourte(o.echeance))}</span></div>
        <p class="proj">${esc(proj)}</p></div>`;
    } else grandObj = ligneObjectif('Fixer mon grand objectif', 'un rêve, un montant, une date', 'sans', ' data-a="objectif"');
    const nE = S.envies.length, atteintes = S.envies.filter(e => e.verse >= e.cible).length;
    const envies = nE ? ligneChiffre('Envies atteintes', atteintes + ' sur ' + nE) + ligneChiffre('Mis de côté pour mes envies', eur(S.envies.reduce((s, e) => s + e.verse, 0)), '', 'sur ' + eur(S.envies.reduce((s, e) => s + e.cible, 0)) + ' au total') : '';
    const c = comptes(mois.filter(mo => mo !== moA).map(etatsMois));
    const parCat = {};
    S.operations.filter(op => op.type === 'depense' && rang(moisDe(op.date)) >= rang(prem)).forEach(op => {
      const c = catDe(op.cat), nom = c ? c.nom : (String(op.note || '').trim() || 'Autres'), k = c ? 'c:' + c.id : 'n:' + (simple(nom) || 'autres');
      (parCat[k] || (parCat[k] = { nom, m: 0 })).m += op.montant;
    });
    const cats = Object.values(parCat).sort((a, b) => b.m - a.m);
    const maxC = cats.length ? cats[0].m : 1;
    const ou = cats.slice(0, 6).map(x => `<div class="ligne"><div class="haut"><span class="cat">${esc(x.nom)}</span><span class="droite"><span class="petit">${part(x.m, T.depenses)}</span><span class="chiffre">${eur(x.m)}</span></span></div>
        <div class="barre"><i style="width:${(x.m / maxC * 100).toFixed(1)}%"></i></div></div>`).join('');
    return `${carte}
      <div class="liste chiffres">${chiffres}</div>
      <div class="section"><div class="script">Mes objectifs</div></div>
      <div class="liste">${grandObj}${envies}${c}</div>
      ${ou ? `<div class="section"><div class="script">Où part mon argent</div></div><div class="liste">${ou}</div>` : ''}`;
  }

  /* ---------- Feuilles ---------- */
  function ouvrirFeuille(html) {
    const f = $('#feuille');
    f.innerHTML = `<div class="feuille-in">${html}</div>`;
    f.hidden = false; f.scrollTop = 0;
    if (PHOTO) f.classList.add('ouverte'); else requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add('ouverte')));
  }
  function fermerFeuille() {
    const f = $('#feuille'); FS = null;
    f.classList.remove('ouverte');
    setTimeout(() => { if (!f.classList.contains('ouverte')) { f.hidden = true; f.innerHTML = ''; } }, 320);
  }

  /* Saisie d'un montant au clavier : dépense, revenu ou versement vers une envie */
  function feuilleMontant(type, op, dateDefaut) {
    const opts = type === 'depense' ? S.categories.map(c => ({ v: c.id, n: c.nom }))
      : type === 'revenu' ? SOURCES
      : (S.objectif && (S.objectif.actuel < S.objectif.cible || (op && op.obj)) ? [{ v: 'objectif', n: S.objectif.titre }] : [])
        .concat(S.envies.filter(e => e.verse < e.cible || (op && e.id === op.envie)).map(e => ({ v: e.id, n: e.nom })));
    /* Épargne (Maëva, 22/12/2026) : un montant va sur l'épargne totale ; le grand objectif ou une envie sont facultatifs */
    let choix = op ? (type === 'depense' ? op.cat : type === 'revenu' ? op.source : (op.obj && S.objectif ? 'objectif' : op.envie)) : null;
    /* charge : la charge reconnue ; auto : le montant affiché est proposé (le clavier le remplace) */
    FS = { genre: 'montant', type, op, txt: op ? versTexte(op.montant) : '', choix, date: op ? op.date : (dateDefaut || auj()), charge: null, auto: false };
    const charges = (type === 'depense' && !op) ? chargesAPayer() : [];
    const rangCharges = charges.length ? `<div class="etiquette">DÉDUIRE UNE CHARGE</div><div class="charges"><div class="rang">${charges.map(x => `<button class="btn" data-a="charge-deduire" data-id="${x.p.id}">${esc(x.p.nom.toUpperCase())}<b>${esc(eur(x.p.montant))}</b></button>`).join('')}</div></div>` : '';
    const titre = { depense: op ? 'Ma dépense' : 'Nouvelle dépense', revenu: op ? 'Mon revenu' : 'Nouveau revenu', epargne: op ? 'Mon épargne' : 'Mettre de côté' }[type];
    const etiq = { depense: 'CATÉGORIE, SI TU VEUX', revenu: 'TYPE', epargne: S.objectif ? 'POUR UN OBJECTIF, SI TU VEUX' : 'POUR UNE ENVIE, SI TU VEUX' }[type];
    const note = `<label class="champ"><span class="k">${type === 'depense' ? "C'EST QUOI" : 'NOTE'}</span><input class="v" id="m-note" maxlength="60" placeholder="${type === 'depense' ? 'café, courses, vernis…' : type === 'epargne' ? 'livret, compte épargne…' : 'facultatif'}" autocomplete="off" value="${esc(op ? op.note || '' : '')}"></label>`;
    const touches = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'eff']
      .map(t => `<button data-a="touche" data-v="${t}"${t === 'eff' ? ' class="eff" aria-label="Effacer"' : ''}>${t === 'eff' ? EFFACER : t}</button>`).join('');
    ouvrirFeuille(`<div class="saisie saisie-${type}${charges.length ? ' avec-charges' : ''}">
      <div class="tete"><button class="fermer" data-a="fermer" aria-label="Fermer">${CROIX}</button><div class="script">${titre}</div></div>
      <div class="carte"><div class="in"><div class="montant" id="m-aff"></div>
        <div class="sous ligne-date"><label class="date"><span id="m-date-txt"></span><input type="date" id="m-date" value="${FS.date}"></label><span id="m-prevu"></span></div></div></div>
      ${rangCharges}
      ${type === 'depense' ? note : ''}
      ${opts.length ? `<div class="etiquette" id="m-etiq">${etiq}</div><div class="boutons choix">${opts.map(o => `<button class="btn ${choix === o.v ? 'plein' : 'gris'}" data-a="m-choix" data-v="${esc(o.v)}">${esc(o.n.toUpperCase())}</button>`).join('')}</div>` : ''}
      ${type !== 'depense' ? note : ''}
      <div class="boutons valider"><button class="btn plein" data-a="m-ok">ENREGISTRER</button>${op ? '<button class="btn gris" data-a="m-suppr">SUPPRIMER</button>' : ''}</div>
      <div class="clavier">${touches}</div>
    </div>`);
    majMontant(); majDate();
  }
  function majMontant() {
    const el = $('#m-aff'); if (!el || !FS) return;
    const t = FS.txt || '0';
    const [e, d] = t.split(',');
    const joli = e.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP) + (d !== undefined ? ',' + d : '');
    el.innerHTML = esc(joli) + '<span class="eur">€</span>';
    el.classList.toggle('zero', !FS.txt);
  }
  function majDate() { const el = $('#m-date-txt'); if (el && FS) el.textContent = dateLongue(FS.date); }
  function majPrevu() {
    const el = $('#m-prevu'); if (!el || !FS) return;
    el.textContent = FS.charge ? ' · charge reconnue' : FS.auto ? ' · montant prévu' : '';
  }
  /* Une catégorie à montant fixe (ex. « Vandenborre » à 45 € par mois, encore rien dépensé) propose son montant ; un montant tapé ne bouge jamais. */
  function suggererCategorie() {
    if (!FS || FS.type !== 'depense' || FS.op || FS.charge) return;
    if (FS.txt && !FS.auto) return;
    const x = FS.choix ? bilan(moisDe(FS.date)).cats.find(y => y.c.id === FS.choix) : null;
    if (x && x.b > 0 && x.depense === 0 && x.venir === 0) { FS.txt = versTexte(x.b); FS.auto = true; }
    else if (FS.auto) { FS.txt = ''; FS.auto = false; }
    majMontant(); majPrevu();
  }
  /* « C'est quoi » : le nom d'une charge pas encore déduite ce mois-ci la reconnaît (montant et catégorie) ; le nom exact d'une catégorie la choisit. */
  function reconnaitre() {
    if (!FS || FS.type !== 'depense' || FS.op) return;
    const el = $('#m-note'), t = simple(el ? el.value : '');
    let p = null;
    if (t.length >= 4 && moisDe(FS.date) === moisDe(auj())) {
      const l = chargesAPayer().filter(x => { const n = simple(x.p.nom); return n && (n === t || n.startsWith(t) || (n.length >= 4 && t.startsWith(n + ' '))); });
      if (l.length === 1) p = l[0].p;
    } else if (t && moisDe(FS.date) === moisDe(auj())) {
      const l = chargesAPayer().filter(x => simple(x.p.nom) === t);
      if (l.length === 1) p = l[0].p;
    }
    if (p) {
      if (FS.charge !== p.id) {
        FS.charge = p.id;
        if (!FS.txt || FS.auto) { FS.txt = versTexte(p.montant); FS.auto = true; }
        if (catDe(p.cat)) { FS.choix = p.cat; majChoix('#feuille [data-a="m-choix"]', FS.choix); }
      }
    } else {
      if (FS.charge) { FS.charge = null; if (FS.auto) { FS.txt = ''; FS.auto = false; } }
      const c = t.length >= 3 ? S.categories.find(x => simple(x.nom) === t) : null;
      if (c && FS.choix !== c.id) { FS.choix = c.id; majChoix('#feuille [data-a="m-choix"]', FS.choix); suggererCategorie(); }
    }
    majMontant(); majPrevu();
  }
  function majChoix(groupe, valeur) {
    $$(groupe).forEach(b => { const on = b.dataset.v === valeur; b.classList.toggle('plein', on); b.classList.toggle('gris', !on); });
  }
  function touche(t) {
    let s = FS.txt;
    if (FS.auto) { FS.auto = false; s = ''; majPrevu(); if (t === 'eff') { FS.txt = ''; majMontant(); return; } }
    if (t === 'eff') s = s.slice(0, -1);
    else if (t === ',') { if (!s.includes(',')) s = (s || '0') + ','; }
    else {
      if (s.includes(',')) { if (s.split(',')[1].length >= 2) return; }
      else if (s.replace(/^0+/, '').length >= 7) return;
      s = (s === '0' ? '' : s) + t;
    }
    FS.txt = s; majMontant();
  }
  function okMontant() {
    const c = centimes(FS.txt);
    if (!c) { secouer('#m-aff'); return; }
    /* La catégorie d'une dépense est facultative (Maëva, 22/12/2026) : sans elle, la dépense va dans « Autres ». */
    const noteEl = $('#m-note'); const note = noteEl ? noteEl.value.trim() : '';
    const date = FS.date || auj(), type = FS.type, op = FS.op;
    if (type === 'epargne') {
      /* Vers le grand objectif (obj:true, s'ajoute à « déjà là »), vers une envie, ou sur l'épargne seule */
      const g = FS.choix === 'objectif' ? S.objectif : null;
      const e = !g && FS.choix ? S.envies.find(x => x.id === FS.choix) : null;
      let x = op;
      if (x) { retirerEpargne(x); Object.assign(x, { montant: c, envie: e ? e.id : null, note, date }); }
      else { x = { id: nouvelId(), cree: Date.now(), type: 'epargne', montant: c, envie: e ? e.id : null, note, date }; S.operations.push(x); }
      if (g) { x.obj = true; g.actuel += c; } else delete x.obj;
      if (e) e.verse += c;
      sauver(); fermerFeuille(); rendre();
      const cible = g ? { nom: g.titre, a: g.actuel, c: g.cible } : e ? { nom: e.nom, a: e.verse, c: e.cible } : null;
      message(cible ? (cible.a >= cible.c ? `${cible.nom} : c'est atteint. Bravo !` : `Il manque ${eur(cible.c - cible.a)} pour ${cible.nom}.`) : `${eur(c)} mis de côté. Bravo.`);
      return;
    }
    const champ = type === 'depense' ? { cat: FS.choix || null } : { source: FS.choix || 'autre' };
    let lien = null, nv = null, reserve = false;
    if (type === 'depense' && !op && FS.charge) {
      const p = S.prelevements.find(x => x.id === FS.charge);
      if (p && !(S.payes[moisDe(date)] || []).includes(p.id)) lien = p;
    }
    if (op) {
      const avant = moisDe(op.date);
      Object.assign(op, { montant: c, note, date }, champ);
      if (op.prel && op.main && avant !== moisDe(date)) { marquer(op.prel, avant, false); marquer(op.prel, moisDe(date), true); }
    } else {
      nv = Object.assign({ id: nouvelId(), cree: Date.now(), type, montant: c, note, date }, champ);
      /* « vand » ou « vandenborre » s'écrit « Vandenborre », le nom de la charge ; un titre plus long tapé exprès reste tel quel */
      if (lien && (!note || simple(lien.nom).startsWith(simple(note)))) nv.note = lien.nom;
      if (lien) { nv.prel = lien.id; nv.main = true; reserve = reservee(lien, moisDe(date)); marquer(lien.id, moisDe(date), true); }
      S.operations.push(nv);
    }
    sauver(); fermerFeuille(); rendre();
    if (lien) { messageCharge({ p: lien, op: nv, reserve }); return; }
    const bm = bilan(moisDe(date)), ceMois = moisDe(date) === moisDe(auj());
    const x = (type === 'depense' && champ.cat) ? bm.cats.find(y => y.c.id === champ.cat) : null;
    if (x && (x.b || x.perso)) message(x.reste < 0 ? `${x.c.nom} : budget dépassé de ${eur(-x.reste)}.` : `Il te reste ${eur(x.reste)} pour ${x.c.nom}.`);
    else if (ceMois && bm.revenus) message(bm.libre < 0 ? `Tu dépasses tes revenus de ${eur(-bm.libre)} ce mois-ci.` : `Il te reste ${eur(bm.libre)} à dépenser ce mois-ci.`);
    else message(ceMois ? 'Noté.' : `Noté en ${nomMois(date)}.`);
  }
  function supprimerOp() {
    const o = FS.op;
    confirmer(o.type === 'epargne' ? `Supprimer ces ${eur(o.montant)} de ton épargne ?` : 'Supprimer cette ligne de ton carnet ?', 'SUPPRIMER', () => {
      if (o.type === 'epargne') retirerEpargne(o);
      /* Une charge déduite à la main et supprimée redevient à venir (sauf si son jour est passé : l'appli l'a comptée) */
      if (o.prel && o.main) { const p = S.prelevements.find(x => x.id === o.prel); if (p && !dueAuto(p, moisDe(o.date))) marquer(o.prel, moisDe(o.date), false); }
      S.operations = S.operations.filter(x => x !== o);
      sauver(); fermerFeuille(); rendre();
    });
  }

  /* Formulaire simple : quelques champs, Enregistrer, Supprimer */
  function feuilleForm(o) {
    FS = { genre: 'form', o, choix: {} };
    const champs = o.champs.map(c => {
      if (c.type === 'note') return `<p class="note">${esc(c.texte)}</p>`;
      if (c.type === 'bouton') return `<div class="boutons pile"><button class="btn${c.gris ? ' gris' : ''}" data-a="${c.action}">${esc(c.label)}</button></div>`;
      if (c.type === 'choix') {
        FS.choix[c.k] = c.valeur || null;
        return `<div class="etiquette" id="f-etiq-${c.k}">${esc(c.label)}</div><div class="boutons choix">${c.options.map(x => `<button class="btn ${c.valeur === x.v ? 'plein' : 'gris'}" data-a="f-choix" data-k="${c.k}" data-v="${esc(x.v)}">${esc(x.n.toUpperCase())}</button>`).join('')}</div>`;
      }
      const attrs = c.type === 'montant' ? 'inputmode="decimal" class="v chiffre"'
        : c.type === 'jour' ? 'inputmode="numeric" class="v chiffre" maxlength="2"'
        : c.type === 'date' ? 'type="date" class="v"' : 'class="v"';
      /* c.zero : un montant de 0 s'affiche « 0 » (un budget prévu à 0 n'est pas un champ vide) */
      const val = c.type === 'montant' ? (c.zero && c.valeur === 0 ? '0' : versTexte(c.valeur)) : (c.valeur == null ? '' : c.valeur);
      return `<label class="champ"><span class="k">${esc(c.label)}</span><input ${attrs} data-k="${c.k}" value="${esc(val)}" placeholder="${esc(c.placeholder || '')}" autocomplete="off"${c.max ? ` maxlength="${c.max}"` : ''}></label>`;
    }).join('');
    const fermer = o.apres ? `<button class="retour" data-a="fermer" aria-label="Retour">‹</button>` : `<button class="fermer" data-a="fermer" aria-label="Fermer">${CROIX}</button>`;
    ouvrirFeuille(`<div class="tete">${fermer}<div class="script${o.titre.length > 15 ? ' long' : ''}">${esc(o.titre)}</div></div>
      ${o.intro ? `<p class="intro">${esc(o.intro)}</p>` : ''}
      <div class="form">${champs}</div>
      <p class="erreur" id="f-erreur"></p>
      <div class="boutons valider">${o.ok ? `<button class="btn plein" data-a="f-ok">${o.okLabel || 'ENREGISTRER'}</button>` : ''}${o.supprimer ? '<button class="btn gris" data-a="f-suppr">SUPPRIMER</button>' : ''}</div>`);
  }
  function valeursForm() {
    const v = Object.assign({}, FS.choix);
    $$('#feuille input[data-k]').forEach(i => { v[i.dataset.k] = i.value.trim(); });
    return v;
  }
  function okForm() {
    const o = FS.o, err = o.ok(valeursForm());
    if (err) { $('#f-erreur').textContent = err; return; }
    rendre();
    if (o.apres) o.apres(); else fermerFeuille();
    if (o.merci) message(o.merci);
  }

  /* nomLibre : une ligne sans catégorie (« Disney ») qui reçoit un budget ; ses dépenses et charges du même nom s'y rangent */
  /* mo : le mois affiché dans le Budget ; si son prévisionnel a changé le budget de cette catégorie, la fiche montre les 2 montants (1.5) */
  function feuilleCategorie(cid, nomLibre, mo) {
    const c = catDe(cid), perso = c && mo ? budgetPerso(c.id, mo) : null;
    const champs = [{ k: 'nom', label: 'NOM', type: 'texte', valeur: c ? c.nom : (nomLibre || ''), placeholder: 'Shopping', max: 28 }];
    if (perso != null) champs.push({ k: 'mois', label: 'EN ' + nomMois(mo).toUpperCase(), type: 'montant', valeur: perso, zero: true, placeholder: (versTexte(c.budget || 0) || '0') + ' €' });
    champs.push({ k: 'budget', label: perso != null ? 'LES AUTRES MOIS' : 'PAR MOIS', type: 'montant', valeur: c ? c.budget : null, placeholder: '0 €' });
    feuilleForm({
      titre: c ? 'Ma catégorie' : 'Nouvelle catégorie',
      intro: nomLibre ? `Donne un budget à « ${nomLibre} » : ses dépenses s'y rangent, et tu vois tout de suite si tu le dépasses.`
        : perso != null ? `Ton prévisionnel a prévu un budget pour ${nomMois(mo)}. Vide, ${nomMois(mo)} reprend celui des autres mois.` : '',
      champs,
      ok: v => {
        if (!v.nom) return 'Donne-lui un nom.';
        const b = centimes(v.budget); if (b == null && v.budget) return 'Le montant ne se lit pas.';
        if (perso != null) { const m = centimes(v.mois); if (m == null && v.mois) return 'Le montant ne se lit pas.'; poserBudgetMois(mo, c.id, m, b || 0); }
        if (c) { c.nom = v.nom; c.budget = b || 0; } else {
          const nc = { id: nouvelId(), nom: v.nom, budget: b || 0 };
          S.categories.push(nc);
          if (nomLibre) {
            const k = simple(nomLibre) || 'autres', meme = s => (simple(s) || 'autres') === k;
            S.operations.forEach(o => { if (o.type === 'depense' && o.cat !== nc.id && !catDe(o.cat) && meme(o.note)) o.cat = nc.id; });
            S.prelevements.forEach(p => { if (p.cat !== nc.id && !catDe(p.cat) && meme(p.nom)) p.cat = nc.id; });
          }
        }
        sauver();
      },
      supprimer: c ? () => { S.categories = S.categories.filter(x => x !== c); sauver(); } : null,
      supprTexte: c ? `Supprimer « ${c.nom} » ? Ses dépenses restent dans ton carnet, sous « Autres ».` : ''
    });
  }
  /* Le budget d'une catégorie pour un seul mois (prévisionnel, 1.5) : vide ou égal au budget habituel = plus de budget à part */
  function poserBudgetMois(mo, cid, m, habituel) {
    const p = S.prevus[mo] || (S.prevus[mo] = {}), cats = p.cats || (p.cats = {});
    if (m == null || m === habituel) delete cats[cid]; else cats[cid] = m;
    if (!Object.keys(cats).length) delete p.cats;
    if (!Object.keys(p).length) delete S.prevus[mo];
  }
  function feuilleBudgetMois(mo, cid) {
    const c = catDe(cid); if (!c) return;
    const perso = budgetPerso(cid, mo), hab = c.budget || 0, nm = nomMois(mo);
    feuilleForm({
      titre: c.nom,
      intro: `Ton budget pour ${nm} seulement. Les autres mois gardent ${eur(hab)}. Laisse vide pour garder ce montant.`,
      champs: [{ k: 'm', label: 'EN ' + nm.toUpperCase(), type: 'montant', valeur: perso != null ? perso : (hab || null), zero: true, placeholder: (versTexte(hab) || '0') + ' €' }],
      ok: v => {
        const m = centimes(v.m);
        if (m == null && v.m) return 'Le montant ne se lit pas.';
        poserBudgetMois(mo, cid, m, hab); sauver();
      },
      merci: `Budget de ${nm} noté pour ${c.nom}.`
    });
  }
  function feuilleAjuster() {
    if (!S.categories.length) { feuilleCategorie(); return; }
    const mo = V.onglet === 'budget' ? V.mois : null, persos = mo ? S.categories.filter(c => budgetPerso(c.id, mo) != null) : [];
    feuilleForm({
      titre: 'Mon budget',
      intro: "Ce que tu t'accordes chaque mois, par catégorie." + (persos.length ? ` En ${nomMois(mo)}, ${persos.map(c => c.nom).join(', ')} ${persos.length > 1 ? 'suivent' : 'suit'} ton prévisionnel : touche sa ligne pour le changer.` : ''),
      champs: S.categories.map(c => ({ k: c.id, label: c.nom.toUpperCase(), type: 'montant', valeur: c.budget, placeholder: '0 €' })),
      ok: v => {
        for (const c of S.categories) { if (centimes(v[c.id]) == null && v[c.id]) return `Le montant de ${c.nom} ne se lit pas.`; }
        S.categories.forEach(c => { c.budget = centimes(v[c.id]) || 0; });
        sauver();
      },
      merci: 'Ton budget est à jour.'
    });
  }
  function feuilleEnvie(eid, nom) {
    const e = S.envies.find(x => x.id === eid);
    feuilleForm({
      titre: e ? 'Mon envie' : 'Nouvelle envie',
      champs: [
        { k: 'nom', label: 'MON ENVIE', type: 'texte', valeur: e ? e.nom : (nom || ''), placeholder: 'Week-end à Positano', max: 32 },
        { k: 'cible', label: 'IL ME FAUT', type: 'montant', valeur: e ? e.cible : null, placeholder: '0 €' },
        { k: 'verse', label: 'DÉJÀ DE CÔTÉ', type: 'montant', valeur: e ? e.verse : null, placeholder: '0 €' },
        { k: 'accueil', label: 'SUR MON ACCUEIL', type: 'choix', valeur: e && S.surAccueil === e.id ? 'oui' : null, options: [{ v: 'oui', n: 'Afficher sur mon accueil' }] }
      ],
      ok: v => {
        if (!v.nom) return 'Donne-lui un nom.';
        const ci = centimes(v.cible), ve = centimes(v.verse);
        if (!ci) return 'Indique combien il te faut.';
        if (ve == null && v.verse) return 'Le montant déjà de côté ne se lit pas.';
        let x = e;
        if (x) Object.assign(x, { nom: v.nom, cible: ci, verse: ve || 0 }); else { x = { id: nouvelId(), nom: v.nom, cible: ci, verse: ve || 0 }; S.envies.push(x); }
        if (v.accueil === 'oui') S.surAccueil = x.id; else if (S.surAccueil === x.id) S.surAccueil = null;
        sauver();
      },
      supprimer: e ? () => { S.envies = S.envies.filter(x => x !== e); if (S.surAccueil === e.id) S.surAccueil = null; sauver(); } : null,
      supprTexte: e ? `Supprimer l'envie « ${e.nom} » ?` : ''
    });
  }
  function feuilleObjectif() {
    const o = S.objectif;
    const d = enDate(auj()); d.setMonth(d.getMonth() + 6);
    feuilleForm({
      titre: 'Mon grand objectif',
      champs: [
        { k: 'titre', label: 'MON OBJECTIF', type: 'texte', valeur: o ? o.titre : '', placeholder: 'Un coussin de sécurité', max: 34 },
        { k: 'cible', label: 'MONTANT', type: 'montant', valeur: o ? o.cible : null, placeholder: '0 €' },
        { k: 'actuel', label: 'DÉJÀ LÀ', type: 'montant', valeur: o ? o.actuel : null, placeholder: '0 €' },
        { k: 'echeance', label: "D'ICI LE", type: 'date', valeur: o ? o.echeance : iso(d) },
        { k: 'accueil', label: 'SUR MON ACCUEIL', type: 'choix', valeur: S.surAccueil === 'objectif' && o ? 'oui' : null, options: [{ v: 'oui', n: 'Afficher sur mon accueil' }] }
      ],
      ok: v => {
        const ci = centimes(v.cible), ac = centimes(v.actuel);
        if (!ci) return 'Indique le montant à atteindre.';
        if (ac == null && v.actuel) return 'Le montant déjà là ne se lit pas.';
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v.echeance)) return 'Choisis une date.';
        S.objectif = { titre: v.titre || 'Mettre ' + eur(ci) + ' de côté', cible: ci, actuel: ac || 0, echeance: v.echeance };
        if (v.accueil === 'oui') S.surAccueil = 'objectif'; else if (S.surAccueil === 'objectif') S.surAccueil = null;
        sauver();
      },
      /* Retiré : ses épargnes restent dans l'épargne totale, sans objectif ; l'accueil revient à la plus avancée */
      supprimer: o ? () => { S.objectif = null; S.operations.forEach(x => { delete x.obj; }); if (S.surAccueil === 'objectif') S.surAccueil = null; sauver(); } : null,
      supprTexte: 'Retirer ton grand objectif ?'
    });
  }
  /* Choisir ce que l'accueil montre (Maëva, 22/12/2026) : un toucher choisit et ferme */
  /* Tous les montants mis de côté, du plus récent au plus ancien (1.10) */
  function versementsTries() {
    return S.operations.filter(o => o.type === 'epargne')
      .sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : (y.cree || 0) - (x.cree || 0)));
  }
  function feuilleVersements() {
    FS = { genre: 'versements' };
    const l = versementsTries();
    ouvrirFeuille(`<div class="tete"><button class="fermer" data-a="fermer" aria-label="Fermer">${CROIX}</button><div class="script">Mes versements</div></div>
      <p class="intro">Touche un montant pour le modifier ou le supprimer.</p>
      <div class="liste versements">${l.map(ligneOp).join('') || '<p class="vide">Rien de mis de côté pour l\'instant.</p>'}</div>`);
  }
  function feuilleSurAccueil() {
    FS = { genre: 'accueil' };
    const v = S.surAccueil, cur = (v === 'objectif' && S.objectif) || S.envies.some(e => e.id === v) ? v : '';
    const etat = (a, c) => pctTxt(c > 0 ? Math.min(1, a / c) : 0) + ' · ' + eur(a) + ' sur ' + eur(c);
    const ligne = (k, nom, sous) => `<div class="obj-l" data-a="accueil-choix" data-v="${esc(k)}"><span class="rond ${cur === k ? 'ok' : 'sans'}">${cur === k ? COCHE : ''}</span>
        <div class="txt"><div class="n">${esc(nom)}</div><div class="petit">${esc(sous)}</div></div></div>`;
    const p = prochaineEnvie(), l = [ligne('', 'La plus avancée', p ? "choisie par l'appli, aujourd'hui : " + p.nom : "choisie par l'appli")];
    if (S.objectif) l.push(ligne('objectif', S.objectif.titre, 'mon grand objectif · ' + etat(S.objectif.actuel, S.objectif.cible)));
    S.envies.forEach(e => l.push(ligne(e.id, e.nom, etat(e.verse, e.cible))));
    ouvrirFeuille(`<div class="tete"><button class="fermer" data-a="fermer" aria-label="Fermer">${CROIX}</button><div class="script">Sur mon accueil</div></div>
      <p class="intro">Choisis ce que tu veux garder sous les yeux.</p>
      <div class="liste choix-accueil">${l.join('')}</div>`);
  }
  function feuilleVisee() {
    const o = S.objectif, conseil = (o && o.actuel < o.cible) ? parMois(o) : 0;
    feuilleForm({
      titre: "Objectif d'épargne",
      intro: 'Ce que tu veux mettre de côté chaque mois.' + (conseil ? ` Pour ton grand objectif, il faut ${eur(conseil)} par mois.` : ''),
      champs: [{ k: 'visee', label: 'PAR MOIS', type: 'montant', valeur: S.epargneVisee, placeholder: conseil ? versTexte(conseil) + ' €' : '0 €' }],
      ok: v => {
        const m = centimes(v.visee);
        if (m == null && v.visee) return 'Le montant ne se lit pas.';
        S.epargneVisee = m || null; sauver();
      },
      merci: "Ton objectif d'épargne est noté."
    });
  }
  /* Prévoir : revenus ou épargne prévus d'un mois à venir (vide = revenir au montant habituel) */
  function feuillePrevu(mo, k) {
    const r = prevuRef(mo, k), p = S.prevus[mo] || {}, rev = k === 'revenus';
    /* Épargne prévue en plusieurs lignes (1.7) : un champ par ligne ; une ligne vide est retirée, tout vide = retour à l'objectif de chaque mois */
    if (k === 'epargne' && p.eps && p.eps.length > 1) {
      feuilleForm({
        titre: 'Épargne prévue',
        intro: `Prévu pour ${nomMois(mo)}, ligne par ligne. Laisse une ligne vide pour la retirer.`,
        champs: p.eps.map(x => ({ k: x.id, label: x.nom.toUpperCase(), type: 'montant', valeur: x.montant, placeholder: '0 €' })),
        ok: v => {
          for (const x of p.eps) { if (centimes(v[x.id]) == null && v[x.id]) return `Le montant de ${x.nom} ne se lit pas.`; }
          p.eps = p.eps.filter(x => centimes(v[x.id])).map(x => Object.assign(x, { montant: centimes(v[x.id]) }));
          if (p.eps.length) totalEps(p); else { delete p.eps; delete p.epargne; if (!Object.keys(p).length) delete S.prevus[mo]; }
          sauver();
        },
        merci: 'Ton épargne prévue est notée.'
      });
      return;
    }
    feuilleForm({
      titre: rev ? 'Revenus prévus' : 'Épargne prévue',
      intro: rang(mo) > rang(moisDe(auj())) ? (rev ? `Pour ${nomMois(mo)} ${mo.slice(0, 4)}. Les mois suivants reprennent ce montant, sauf si tu en notes un autre.`
          : `Pour ${nomMois(mo)} ${mo.slice(0, 4)} seulement. Laisse vide pour reprendre ton objectif de chaque mois.`)
        : `Prévu pour ${nomMois(mo)}. Laisse vide pour reprendre ton objectif de chaque mois.`,
      champs: [{ k: 'm', label: rev ? 'REVENUS PRÉVUS' : 'ÉPARGNE PRÉVUE', type: 'montant', valeur: p[k] != null ? p[k] : (r.montant || null), placeholder: '0 €' }],
      ok: v => {
        const c = centimes(v.m);
        if (c == null && v.m) return 'Le montant ne se lit pas.';
        const q = S.prevus[mo] || (S.prevus[mo] = {});
        if (c == null) delete q[k]; else q[k] = c;
        /* Les lignes suivent le montant (1.7) : vide = plus de lignes ; sinon la ligne unique prend le montant */
        if (k === 'epargne' && q.eps) { if (c == null) delete q.eps; else q.eps = [Object.assign(q.eps[0] || { id: nouvelId(), nom: 'Épargne du mois', pour: null }, { montant: c })]; }
        if (k === 'revenus' && q.revs) { if (c == null) delete q.revs; else q.revs = [Object.assign(q.revs[0] || { id: nouvelId(), nom: 'Revenus' }, { montant: c })]; }
        if (!Object.keys(q).length) delete S.prevus[mo];
        sauver();
      },
      merci: rev ? 'Tes revenus prévus sont notés.' : 'Ton épargne prévue est notée.'
    });
  }
  /* Un revenu prévu (1.6) : i = son rang dans la liste du mois, null = un nouveau. Le changer donne au mois sa propre liste. */
  function feuilleRevPrevu(mo, i) {
    const L = lignesRev(mo), x = i != null ? L.lignes[i] : null, nm = nomMois(mo);
    if (i != null && !x) return;
    feuilleForm({
      titre: x ? 'Revenu prévu' : 'Nouveau revenu',
      intro: `Pour ${nm} ${mo.slice(0, 4)}. Les mois suivants reprennent tes revenus, sauf si tu les changes.`,
      champs: [
        { k: 'nom', label: "C'EST QUOI", type: 'texte', valeur: x ? x.nom : '', placeholder: L.lignes.length ? 'Prime' : 'Salaire', max: 32 },
        { k: 'montant', label: 'MONTANT', type: 'montant', valeur: x ? x.montant : null, placeholder: '0 €' }
      ],
      ok: v => {
        const c = centimes(v.montant);
        if (c == null && v.montant) return 'Le montant ne se lit pas.';
        if (!c) return 'Indique le montant.';
        const q = revsDuMois(mo), nom = v.nom || 'Revenu';
        if (x) Object.assign(q.revs[i], { nom, montant: c }); else q.revs.push({ id: nouvelId(), nom, montant: c });
        totalRevs(q); sauver();
      },
      supprimer: x ? () => { const q = revsDuMois(mo); q.revs.splice(i, 1); totalRevs(q); sauver(); } : null,
      supprTexte: x ? `Retirer « ${x.nom} » de tes revenus de ${nm} ?` : '',
      merci: x ? 'Tes revenus prévus sont à jour.' : 'Ton revenu prévu est noté.'
    });
  }
  /* Une épargne prévue (1.7) : i = son rang dans la liste du mois, null = une nouvelle. « Pour » est facultatif (grand objectif ou envie). */
  function feuilleEpPrevu(mo, i) {
    const L = lignesEp(mo), x = i != null ? L.lignes[i] : null, nm = nomMois(mo);
    if (i != null && !x) return;
    const options = [];
    if (S.objectif) options.push({ v: 'objectif', n: S.objectif.titre });
    S.envies.forEach(e => options.push({ v: e.id, n: e.nom }));
    const champs = [];
    if (options.length) champs.push({ k: 'pour', label: 'POUR, SI TU VEUX', type: 'choix', valeur: x && x.pour && nomPour(x.pour) ? x.pour : null, options });
    champs.push({ k: 'nom', label: "C'EST QUOI", type: 'texte', valeur: x ? x.nom : '', placeholder: 'De côté', max: 32 },
      { k: 'montant', label: 'MONTANT', type: 'montant', valeur: x ? x.montant : null, placeholder: '0 €' });
    /* 1.8 : un mois encore vide montre seulement l'objectif d'épargne ; la 1re ligne notée le remplace pour ce mois (elle ne s'y ajoute pas) */
    const vide = (S.prevus[mo] || {}).epargne == null, remplace = !x && vide && L.visee && L.lignes.length;
    feuilleForm({
      titre: x ? 'Épargne prévue' : 'Nouvelle épargne',
      intro: remplace ? `Pour ${nm} ${mo.slice(0, 4)} seulement. Elle remplace ton objectif d'épargne (${eur(L.montant)}) pour ce mois-là.`
        : `Pour ${nm} ${mo.slice(0, 4)} seulement. Chaque mois a sa propre épargne prévue.`,
      champs,
      ok: v => {
        const c = centimes(v.montant);
        if (c == null && v.montant) return 'Le montant ne se lit pas.';
        if (!c) return 'Indique le montant.';
        const pour = v.pour || null, auto = ['Épargne du mois', x ? nomPour(x.pour) : ''];
        /* Choisir « pour » nomme la ligne, sauf si elle porte déjà un nom à elle */
        const nom = pour && (!v.nom || auto.includes(v.nom)) ? nomPour(pour) : (v.nom || 'Épargne');
        const q = remplace ? (S.prevus[mo] || (S.prevus[mo] = {})) : epsDuMois(mo);
        if (remplace) q.eps = [];
        if (x) Object.assign(q.eps[i], { nom, montant: c, pour }); else q.eps.push({ id: nouvelId(), nom, montant: c, pour });
        totalEps(q); sauver();
      },
      supprimer: x ? () => { const q = epsDuMois(mo); q.eps.splice(i, 1); totalEps(q); sauver(); } : null,
      supprTexte: x ? `Retirer « ${x.nom} » de ton épargne de ${nm} ?` : '',
      merci: x ? 'Ton épargne prévue est à jour.' : 'Ton épargne prévue est notée.'
    });
  }
  function feuillePrevue(id, mo) {
    const x = S.prevues.find(y => y.id === id), m = x ? x.mo : mo;
    if (!m) return;
    feuilleForm({
      titre: x ? 'Dépense prévue' : 'Nouvelle prévision',
      intro: `En ${nomMois(m)} ${m.slice(0, 4)}, en plus de ton budget de chaque mois.`,
      champs: [
        { k: 'nom', label: "C'EST QUOI", type: 'texte', valeur: x ? x.nom : '', placeholder: 'Anniversaire de maman', max: 40 },
        { k: 'montant', label: 'MONTANT', type: 'montant', valeur: x ? x.montant : null, placeholder: '0 €' }
      ],
      ok: v => {
        if (!v.nom) return "Écris ce que c'est.";
        const c = centimes(v.montant); if (!c) return 'Indique le montant.';
        if (x) Object.assign(x, { nom: v.nom, montant: c }); else S.prevues.push({ id: nouvelId(), mo: m, nom: v.nom, montant: c });
        sauver();
      },
      supprimer: x ? () => { S.prevues = S.prevues.filter(y => y !== x); sauver(); } : null,
      supprTexte: x ? `Supprimer « ${x.nom} » de tes prévisions ?` : '',
      merci: x ? '' : "C'est prévu."
    });
  }
  function feuillePas(pid) {
    const p = S.pas.find(x => x.id === pid);
    feuilleForm({
      titre: p ? 'Mon pas' : 'Un nouveau pas',
      champs: [
        { k: 'texte', label: 'MON PAS', type: 'texte', valeur: p ? p.texte : '', placeholder: 'Résilier un abonnement', max: 60 },
        { k: 'quand', label: 'QUAND', type: 'texte', valeur: p ? p.quand : '', placeholder: 'avant le 10 janvier', max: 40 }
      ],
      ok: v => { if (!v.texte) return 'Écris ton pas.'; if (p) Object.assign(p, v); else S.pas.push({ id: nouvelId(), texte: v.texte, quand: v.quand, fait: false }); sauver(); },
      supprimer: p ? () => { S.pas = S.pas.filter(x => x !== p); sauver(); } : null,
      supprTexte: 'Retirer ce pas ?'
    });
  }
  function feuilleRegle(rid) {
    const r = S.regles.find(x => x.id === rid);
    feuilleForm({
      titre: r ? "Ma règle d'or" : "Une règle d'or",
      intro: 'Une décision prise à l\'avance, pour ne plus hésiter le moment venu.',
      champs: [
        { k: 'si', label: 'SI', type: 'texte', valeur: r ? r.si : '', placeholder: 'un achat dépasse 50 €', max: 60 },
        { k: 'alors', label: 'ALORS', type: 'texte', valeur: r ? r.alors : '', placeholder: "j'attends 48 heures", max: 60 }
      ],
      ok: v => { if (!v.si || !v.alors) return 'Remplis le « si » et le « alors ».'; if (r) Object.assign(r, v); else S.regles.push({ id: nouvelId(), si: v.si, alors: v.alors }); sauver(); },
      supprimer: r ? () => { S.regles = S.regles.filter(x => x !== r); sauver(); } : null,
      supprTexte: 'Retirer cette règle ?'
    });
  }
  function feuillePrelevement(pid) {
    const p = S.prelevements.find(x => x.id === pid);
    const champs = [
      { k: 'nom', label: 'NOM', type: 'texte', valeur: p ? p.nom : '', placeholder: 'Forfait téléphone', max: 32 },
      { k: 'montant', label: 'MONTANT', type: 'montant', valeur: p ? p.montant : null, placeholder: '0 €' },
      { k: 'jour', label: 'LE … DU MOIS', type: 'jour', valeur: p ? p.jour : '', placeholder: '1 à 31' }
    ];
    if (S.categories.length) champs.push({ k: 'cat', label: 'CATÉGORIE', type: 'choix', valeur: p ? p.cat : null, options: S.categories.map(c => ({ v: c.id, n: c.nom })) });
    feuilleForm({
      titre: p ? 'Ma charge' : 'Nouvelle charge',
      champs,
      ok: v => {
        const m = centimes(v.montant), j = Number(v.jour);
        if (!v.nom) return 'Donne-lui un nom.';
        if (!m) return 'Indique le montant.';
        if (!(Number.isInteger(j) && j >= 1 && j <= 31)) return 'Le jour va de 1 à 31.';
        if (S.categories.length && !v.cat) return 'Choisis sa catégorie.';
        if (p) Object.assign(p, { nom: v.nom, montant: m, jour: j, cat: v.cat || null });
        else S.prelevements.push({ id: nouvelId(), nom: v.nom, montant: m, jour: j, cat: v.cat || null, depuis: auj() });
        sauver(); appliquerPrelevements();
      },
      supprimer: p ? () => { S.prelevements = S.prelevements.filter(x => x !== p); sauver(); } : null,
      supprTexte: p ? `Supprimer la charge « ${p.nom} » ? Celles déjà déduites restent dans ton carnet.` : '',
      apres: feuilleAVenir
    });
  }
  /* À venir : mes charges du mois. Le rond déduit une charge payée avant son jour (ou la remet à venir). */
  function feuilleAVenir() {
    const mo = moisDe(auj()), payes = S.payes[mo] || [];
    const venir = aVenir(mo), total = venir.reduce((t, x) => t + x.p.montant, 0);
    const tous = S.prelevements.map(p => ({ p, date: datePrel(p, mo) })).sort(parDate);
    const deduites = tous.filter(x => payes.includes(x.p.id));
    const plusTard = tous.filter(x => !payes.includes(x.p.id) && x.date < x.p.depuis);
    const ligne = (x, etat) => {
      let quand = dateLongue(x.date);
      if (etat === 'deduite') { const o = S.operations.find(y => y.prel === x.p.id && moisDe(y.date) === mo); quand = 'déduite le ' + dateCourte(o ? o.date : x.date); }
      else if (etat === 'plus-tard') quand = 'dès ' + nomMois(decale(mo, 1));
      const ok = etat === 'deduite';
      return `<div class="op charge${ok ? ' passe' : ''}" data-a="prelevement" data-id="${x.p.id}">
        <button class="rond${ok ? ' ok' : ''}" data-a="charge-coche" data-id="${x.p.id}" aria-label="${ok ? 'Remettre à venir' : 'Déduire maintenant'}">${ok ? COCHE : ''}</button>
        <div class="txt"><div class="n">${esc(x.p.nom)}</div><div class="petit">${esc(quand)}</div></div><span class="chiffre">${eur(x.p.montant, true)}</span></div>`;
    };
    const blocs = [];
    if (venir.length) blocs.push(['CHARGE', 'MONTANT', venir.map(x => ligne(x, 'venir'))]);
    if (deduites.length) blocs.push(['DÉJÀ DÉDUITES CE MOIS-CI', '', deduites.map(x => ligne(x, 'deduite'))]);
    if (plusTard.length) blocs.push(['À PARTIR DE ' + nomMois(decale(mo, 1)).toUpperCase(), '', plusTard.map(x => ligne(x, 'plus-tard'))]);
    FS = { genre: 'avenir' };
    ouvrirFeuille(`<div class="tete"><button class="retour" data-a="fermer" aria-label="Retour">‹</button><div class="script">À venir</div></div>
      <div class="carte"><div class="in"><div class="label">D'ICI LE ${esc((nbJours(mo) + ' ' + nomMois(mo)).toUpperCase())}</div><div class="montant">${grand(total)}</div>
        <div class="sous">${total ? 'déjà réservés dans ton reste à dépenser' : "plus rien d'ici la fin du mois"}</div></div></div>
      <div class="liste avenir">
        ${blocs.map((b, i) => `<div class="entete${i ? ' deja' : ''}"><span>${esc(b[0])}</span><span>${esc(b[1])}</span></div>${b[2].join('')}`).join('')}
        ${S.prelevements.length ? '' : '<p class="vide">Loyer, téléphone, abonnements : note ce qui revient chaque mois.</p>'}
      </div>
      ${venir.length || plusTard.length ? '<p class="note">Une charge déjà payée ? Touche son rond : elle est déduite tout de suite.</p>' : ''}
      <div class="boutons bas-liste"><button class="btn" data-a="prelevement-nouveau">+ CHARGE</button></div>`);
  }
  function feuilleReglages() {
    feuilleForm({
      titre: 'Réglages',
      champs: [
        { k: 'prenom', label: 'MON PRÉNOM', type: 'texte', valeur: S.prenom, max: 24 },
        { k: 'masqueAvec', label: 'MASQUER MES MONTANTS AVEC', type: 'choix', valeur: S.masqueAvec || '🍸', options: Object.keys(MASQUES).map(k => ({ v: k, n: MASQUES[k] })) },
        { type: 'note', texte: "Touche un grand montant, sur l'accueil ou dans ton épargne, pour masquer tous tes montants. Touche-le encore pour les revoir." },
        { type: 'note', texte: 'Tes chiffres restent sur ce téléphone : rien ne part sur internet. Fais une sauvegarde de temps en temps, dans Fichiers ou iCloud Drive.' },
        { type: 'bouton', label: 'SAUVEGARDER MES DONNÉES', action: 'exporter' },
        { type: 'bouton', label: 'RESTAURER UNE SAUVEGARDE', action: 'importer' },
        { type: 'bouton', label: 'TOUT EFFACER', action: 'effacer', gris: true },
        { type: 'note', texte: 'Petite Fortune, version ' + VERSION + '.' }
      ],
      ok: v => { S.prenom = v.prenom; if (v.masqueAvec && MASQUES[v.masqueAvec]) S.masqueAvec = v.masqueAvec; sauver(); }
    });
  }
  function basculerMasque() {
    S.masque = !S.masque; sauver(); rendre();
    message(S.masque ? 'Tes montants sont masqués. Touche un montant pour les revoir.' : 'Tes montants sont visibles.');
  }

  /* ---------- Dialogue, message, secousse ---------- */
  function confirmer(texte, oui, action) {
    const d = $('#dialogue');
    d.innerHTML = `<div class="boite"><div class="in"><p>${esc(texte)}</p><div class="boutons"><button class="btn plein" data-a="d-oui">${esc(oui)}</button><button class="btn gris" data-a="d-non">ANNULER</button></div></div></div>`;
    d.hidden = false; DLG = action;
  }
  function fermerDialogue() { const d = $('#dialogue'); d.hidden = true; d.innerHTML = ''; DLG = null; }
  /* Petit message ; avec une action, il porte « ANNULER » et reste 6 secondes */
  function message(t, annuler) {
    const m = $('#message');
    m.innerHTML = `<span>${esc(t)}</span>` + (annuler ? '<button class="annuler" data-a="msg-annuler">ANNULER</button>' : '');
    message.annuler = annuler || null;
    m.classList.toggle('action', !!annuler); m.classList.add('vu');
    clearTimeout(message.t); message.t = setTimeout(() => { m.classList.remove('vu'); message.annuler = null; }, annuler ? 6000 : 2800);
  }
  function secouer(sel) { const el = $(sel); if (!el) return; el.classList.remove('secoue'); void el.offsetWidth; el.classList.add('secoue'); }

  /* ---------- Sauvegarde ---------- */
  async function exporter() {
    const nom = 'petite-fortune-' + auj() + '.json';
    const fichier = new File([JSON.stringify(S, null, 1)], nom, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
      try { await navigator.share({ files: [fichier], title: 'Sauvegarde Petite Fortune' }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(fichier); a.download = nom;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function importer(input) {
    const f = input.files && input.files[0]; input.value = '';
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      let data = null;
      try { data = JSON.parse(r.result); } catch (e) { /* illisible */ }
      if (!data || data.v !== 1 || !Array.isArray(data.operations)) { message("Ce fichier n'est pas une sauvegarde de Petite Fortune."); return; }
      confirmer('Remplacer tes chiffres actuels par cette sauvegarde ?', 'REMPLACER', () => {
        S = Object.assign(vide(), data); sauver(); MR = null;
        fermerFeuille(); fermerOuverture(); appliquerPrelevements(); V.onglet = 'accueil'; rendre(); message('Ta sauvegarde est revenue.');
      });
    };
    r.readAsText(f);
  }

  /* ---------- Ouverture et mise en route ---------- */
  function ouverture() {
    const o = $('#ouverture'); o.classList.remove('fondu'); o.hidden = false; document.body.classList.add('sur-ouverture');
    const logo = `<div class="cadre"></div><div class="logo"><div class="script">Petite Fortune</div><div class="filet"></div><div class="phrase-o">Suis le plan, pas l'humeur.</div></div>`;
    if (S.pret) {
      o.innerHTML = logo;
      setTimeout(() => o.classList.add('fondu'), 700);
      setTimeout(fermerOuverture, 1250);
      return;
    }
    const installee = navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const bas = (ios && !installee && !PHOTO)
      ? `<p class="installer">Pour l'avoir comme une vraie appli, ajoute-la d'abord à ton écran d'accueil : dans Safari, touche Partager, puis «${NBSP}Sur l'écran d'accueil${NBSP}». Ouvre-la ensuite depuis son icône.</p><button class="lien" data-a="commencer">Commencer ici quand même</button>`
      : `<button class="commencer" data-a="commencer">COMMENCER</button><button class="lien" data-a="restaurer">Restaurer une sauvegarde</button>`;
    o.innerHTML = logo + `<div class="bas">${bas}</div>`;
  }
  function fermerOuverture() { const o = $('#ouverture'); o.hidden = true; o.innerHTML = ''; document.body.classList.remove('sur-ouverture'); }

  function miseEnRoute(etape) {
    if (!MR) {
      const cats = CATS_DEPART.map(n => ({ id: nouvelId(), nom: n, montant: '' }));
      MR = { prenom: S.prenom || '', revenus: '', cats, deja: '', prels: [{ nom: '', montant: '', jour: '', cat: cats[0].id }] };
    }
    MR.etape = etape; rendreMR(); window.scrollTo(0, 0);
  }
  function totalMR() { return MR.cats.reduce((t, c) => t + (centimes(c.montant) || 0), 0); }
  function rendreMR() {
    montrerOnglets(false);
    let corps = '';
    const retour = MR.etape > 1 ? '<button class="retour" data-a="mr-retour" aria-label="Retour">‹</button>' : '';
    if (MR.etape === 1) {
      corps = `<div class="tete"><div class="script">Bienvenue</div></div>
        <p class="intro">Trois petites questions, et ton budget est prêt.</p>
        <div class="form"><label class="champ"><span class="k">TON PRÉNOM</span><input class="v" data-mr="prenom" value="${esc(MR.prenom)}" maxlength="24" autocomplete="given-name" placeholder="Maëva"></label>
          <label class="champ"><span class="k">TES REVENUS DE ${esc(nomMois(auj()).toUpperCase())}</span><input class="v chiffre" data-mr="revenus" value="${esc(MR.revenus)}" inputmode="decimal" placeholder="0 €"></label></div>
        <p class="note">Ton salaire et ce qui rentre ce mois-ci : c'est ce que tu pourras dépenser. Tes chiffres restent sur ce téléphone, rien ne part sur internet.</p>
        <div class="boutons valider"><button class="btn plein" data-a="mr-suivant">SUIVANT</button></div>`;
    } else if (MR.etape === 2) {
      const lignes = MR.cats.map((c, i) => `<div class="ligne-mr"><input class="nom" data-mr="cats" data-i="${i}" data-c="nom" value="${esc(c.nom)}" placeholder="Catégorie" maxlength="28">
          <input class="mt" data-mr="cats" data-i="${i}" data-c="montant" value="${esc(c.montant)}" inputmode="decimal" placeholder="0 €">
          <button class="x" data-a="mr-cat-suppr" data-i="${i}" aria-label="Retirer">${CROIX_P}</button></div>`).join('');
      corps = `<div class="tete">${retour}<div class="script">Mon budget</div></div>
        <p class="intro">Ce que tu t'accordes chaque mois, par catégorie. Tu pourras tout changer ensuite.</p>
        <div class="form">${lignes}</div>
        <div class="total-mr"><span>TOTAL PAR MOIS</span><b id="mr-total">${eur(totalMR())}</b></div>
        <div class="boutons ajout"><button class="btn" data-a="mr-cat-ajout">+ CATÉGORIE</button></div>
        <div class="form"><label class="champ"><span class="k">DÉJÀ DÉPENSÉ CE MOIS-CI</span><input class="v chiffre" data-mr="deja" value="${esc(MR.deja)}" inputmode="decimal" placeholder="facultatif"></label></div>
        <div class="boutons valider"><button class="btn plein" data-a="mr-suivant">SUIVANT</button></div>`;
    } else {
      const options = sel => MR.cats.filter(c => c.nom.trim()).map(c => `<option value="${c.id}"${sel === c.id ? ' selected' : ''}>${esc(c.nom)}</option>`).join('');
      const lignes = MR.prels.map((p, i) => `<div class="prel-mr">
          <div class="l1"><input class="nom" data-mr="prels" data-i="${i}" data-c="nom" value="${esc(p.nom)}" placeholder="Loyer, téléphone…" maxlength="32">
            <input class="mt" data-mr="prels" data-i="${i}" data-c="montant" value="${esc(p.montant)}" inputmode="decimal" placeholder="0 €"></div>
          <div class="l2"><span>le</span><input class="jour-in" data-mr="prels" data-i="${i}" data-c="jour" value="${esc(p.jour)}" inputmode="numeric" maxlength="2" placeholder="1"><span>du mois</span>
            <select data-mr="prels" data-i="${i}" data-c="cat">${options(p.cat)}</select>
            <button class="x" data-a="mr-prel-suppr" data-i="${i}" aria-label="Retirer">${CROIX_P}</button></div></div>`).join('');
      corps = `<div class="tete">${retour}<div class="script">Mes charges</div></div>
        <p class="intro">Ce qui revient chaque mois : loyer, téléphone, abonnements. Je les réserve d'avance.</p>
        <div class="form">${lignes}</div>
        <div class="boutons ajout"><button class="btn" data-a="mr-prel-ajout">+ CHARGE</button></div>
        <p class="erreur" id="mr-erreur"></p>
        <div class="boutons valider"><button class="btn plein" data-a="mr-fin">C'EST PRÊT</button></div>`;
    }
    $('#app').innerHTML = `<section class="page depart"><div class="marque">PETITE FORTUNE</div>${corps}<div class="etapes">${MR.etape} / 3</div></section>`;
  }
  function terminerMR() {
    const prels = MR.prels.filter(p => p.nom.trim() || p.montant || p.jour);
    for (const p of prels) {
      const j = Number(p.jour);
      if (!p.nom.trim() || !centimes(p.montant) || !(Number.isInteger(j) && j >= 1 && j <= 31)) {
        $('#mr-erreur').textContent = 'Chaque charge a besoin d\'un nom, d\'un montant et d\'un jour (1 à 31).'; return;
      }
    }
    const a = auj();
    S.prenom = MR.prenom.trim(); S.depuis = a;
    S.categories = MR.cats.filter(c => c.nom.trim()).map(c => ({ id: c.id, nom: c.nom.trim(), budget: centimes(c.montant) || 0 }));
    const rev = centimes(MR.revenus);
    if (rev) S.operations.push({ id: nouvelId(), cree: Date.now(), type: 'revenu', montant: rev, source: 'salaire', note: 'Revenus de ' + nomMois(a), date: a });
    const deja = centimes(MR.deja);
    if (deja) S.operations.push({ id: nouvelId(), cree: Date.now(), type: 'depense', montant: deja, cat: null, note: 'Avant Petite Fortune', date: a });
    S.prelevements = prels.map(p => ({ id: nouvelId(), nom: p.nom.trim(), montant: centimes(p.montant), jour: Number(p.jour), cat: catDe(p.cat) ? p.cat : (S.categories[0] || {}).id || null, depuis: a }));
    suggestionsPlan(S);
    S.pret = true; MR = null;
    appliquerPrelevements(); sauver();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    V.onglet = 'accueil'; window.scrollTo(0, 0); rendre();
    message('Ton budget est prêt.');
  }

  /* ---------- Gestes ---------- */
  document.addEventListener('click', ev => {
    /* Un toucher sur un grand montant (accueil, épargne, budget, bilan…) masque ou montre tous les montants ; jamais dans une feuille de saisie */
    if (S.pret && ev.target.closest('#app .carte .montant')) { basculerMasque(); return; }
    const el = ev.target.closest('[data-a]'); if (!el) return;
    const a = el.dataset.a, v = el.dataset.v, id = el.dataset.id;
    switch (a) {
      case 'onglet': V.onglet = v; V.prevoir = null; window.scrollTo(0, 0); rendre(); break;
      case 'mois': {
        const cur = moisDe(auj());
        /* Prévoir : du premier mois noté (prévu ou réel) jusqu'à 12 mois à l'avance */
        if (V.onglet === 'prevoir') {
          const pm = decale(V.prevoir || decale(cur, 1), Number(v));
          if (rang(pm) >= rang(premierMois()) && rang(pm) <= rang(cur) + 12) { V.prevoir = pm; window.scrollTo(0, 0); rendre(); }
          break;
        }
        /* Budget : après le mois en cours, la flèche › ouvre la rubrique Prévoir sur le mois suivant */
        if (V.onglet === 'budget' && V.mois === cur && Number(v) > 0) { V.onglet = 'prevoir'; V.prevoir = decale(cur, 1); window.scrollTo(0, 0); rendre(); break; }
        const nm = decale(V.mois, Number(v)); if (rang(nm) <= rang(cur)) { V.mois = nm; rendre(); } break;
      }
      case 'prevoir': V.onglet = 'prevoir'; V.prevoir = v || decale(moisDe(auj()), 1); window.scrollTo(0, 0); rendre(); break;
      case 'prevu': feuillePrevu(V.prevoir || decale(moisDe(auj()), 1), v); break;
      case 'rev-prevu': feuilleRevPrevu(V.prevoir || decale(moisDe(auj()), 1), v === 'nouveau' ? null : Number(v)); break;
      case 'ep-prevu': feuilleEpPrevu(V.prevoir || decale(moisDe(auj()), 1), v === 'nouveau' ? null : Number(v)); break;
      case 'prev-sugg': {
        /* Appliquer ma suggestion (1.7) : 0 ou 1 ligne = elle prend le montant ; plusieurs = « Épargne en plus » pour ce qui manque */
        const mo = V.prevoir || decale(moisDe(auj()), 1), c = Number(v), q = epsDuMois(mo);
        if (!c) break;
        if (q.eps.length <= 1) q.eps = [Object.assign(q.eps[0] || { id: nouvelId(), nom: 'Épargne du mois', pour: null }, { montant: c })];
        else { const manque = c - q.eps.reduce((t, x) => t + x.montant, 0); if (manque > 0) q.eps.push({ id: nouvelId(), nom: 'Épargne en plus', montant: manque, pour: null }); }
        totalEps(q); sauver(); rendre(); message(`Ton épargne prévue de ${nomMois(mo)} suit ma suggestion.`);
        break;
      }
      case 'prevue': feuillePrevue(id); break;
      case 'prevue-nouvelle': feuillePrevue(null, V.prevoir || decale(moisDe(auj()), 1)); break;
      case 'budget-mois': feuilleBudgetMois(V.prevoir || decale(moisDe(auj()), 1), id); break;
      case 'prevoir-pret': {
        /* Valider le mois : ses revenus et son épargne prévus sont figés, pour comparer ensuite avec le réel */
        const mo = V.prevoir || decale(moisDe(auj()), 1), q = S.prevus[mo] || (S.prevus[mo] = {});
        if (q.pret) { delete q.pret; if (!Object.keys(q).length) delete S.prevus[mo]; sauver(); rendre(); message(`Ton prévisionnel de ${nomMois(mo)} est de nouveau à faire.`); break; }
        const p = prevision(mo);
        /* Les revenus repris d'un autre mois sont figés ligne par ligne (1.6) */
        if (q.revenus == null && p.revenus) { revsDuMois(mo); totalRevs(q); }
        if (q.epargne == null && p.epargne) { epsDuMois(mo); totalEps(q); }
        q.pret = auj(); sauver(); rendre();
        message(`Ton prévisionnel de ${nomMois(mo)} est prêt. Le 1er, tu verras s'il est tenu.`);
        break;
      }
      case 'categorie-libre': feuilleCategorie(null, v); break;
      case 'voir-revenus': V.onglet = 'carnet'; V.filtre = 'revenus'; V.prevoir = null; window.scrollTo(0, 0); rendre(); break;
      case 'suggestion-ok': S.epargneVisee = Number(v) || null; sauver(); rendre(); message("C'est ton objectif d'épargne."); break;
      case 'filtre': V.filtre = v; rendre(); break;
      case 'voir-sugg': V.sugg = !V.sugg; rendre(); break;
      case 'versements': feuilleVersements(); break;
      case 'voir-cats': V.catsOuvertes = !V.catsOuvertes; rendre(); break;
      case 'vue': V.vue = v; window.scrollTo(0, 0); rendre(); break;
      case 'annee': { const y = V.annee + Number(v); if (y >= Number(premierMois().slice(0, 4)) && y <= Number(auj().slice(0, 4))) { V.annee = y; rendre(); } break; }
      case 'voir-mois': V.vue = 'mois'; V.mois = v; window.scrollTo(0, 0); rendre(); break;
      case 'visee': if (v && epargnePrevue(v) > 0) feuillePrevu(v, 'epargne'); else feuilleVisee(); break;
      case 'depense': feuilleMontant('depense', null, el.dataset.date); break;
      case 'revenu': feuilleMontant('revenu', null, el.dataset.date); break;
      case 'verser': feuilleMontant('epargne', null, el.dataset.date); break;
      case 'avenir': feuilleAVenir(); break;
      case 'reglages': feuilleReglages(); break;
      case 'ajuster': feuilleAjuster(); break;
      case 'categorie': feuilleCategorie(id, null, V.onglet === 'budget' ? V.mois : null); break;
      case 'categorie-nouvelle': feuilleCategorie(); break;
      case 'envie': feuilleEnvie(id); break;
      case 'envie-nouvelle': feuilleEnvie(); break;
      case 'objectif': feuilleObjectif(); break;
      case 'sur-accueil': feuilleSurAccueil(); break;
      case 'accueil-choix': {
        S.surAccueil = v || null; sauver(); fermerFeuille(); rendre();
        const sa = surAccueil();
        message(!v ? 'Sur ton accueil : la plus avancée.' : 'Sur ton accueil : ' + (sa && sa.obj ? sa.obj.titre : sa ? sa.e.nom : '') + '.');
        break;
      }
      /* Mon guide (1.13) */
      case 'guide': allerGuide(v); break;
      case 'guide-ouvrir': ouvrirGuide(); break;
      case 'guide-idee': feuilleEnvie(null, v); break;
      case 'guide-etape': { const f = suiviGuide().faits; if (f[id]) delete f[id]; else f[id] = auj(); sauver(); rendre(); if (f[id]) message('Une étape de plus. Bravo.'); break; }
      case 'guide-suivi': {
        const i = Number(el.dataset.i), s = suiviGuide().suivi;
        if (i === 2 && epargneDuMois(v) > 0) { message(`Coché tout seul : ${eur(epargneDuMois(v))} de côté en ${nomMois(v)}.`); break; }
        const l = s[v] || (s[v] = [false, false, false]); l[i] = !l[i]; sauver(); rendre();
        break;
      }
      case 'guide-tri': { const e = S.envies.find(x => x.id === id); if (e) { if (e.tri === v) delete e.tri; else e.tri = v; sauver(); rendre(); } break; }
      case 'pas': feuillePas(id); break;
      case 'pas-nouveau': feuillePas(); break;
      case 'pas-coche': { const p = S.pas.find(x => x.id === id); if (p) { p.fait = !p.fait; sauver(); rendre(); if (p.fait) message('Un pas de plus. Bravo.'); } break; }
      case 'regle': feuilleRegle(id); break;
      case 'regle-nouvelle': feuilleRegle(); break;
      case 'operation': { const o = S.operations.find(x => x.id === id); if (o) feuilleMontant(o.type, o); break; }
      case 'prelevement': feuillePrelevement(id); break;
      case 'prelevement-nouveau': feuillePrelevement(); break;
      case 'fermer': if (FS && FS.o && FS.o.apres) FS.o.apres(); else fermerFeuille(); break;
      case 'touche': touche(v); break;
      case 'm-choix': FS.choix = FS.choix === v ? null : v; majChoix('#feuille [data-a="m-choix"]', FS.choix); suggererCategorie(); break;
      case 'charge-deduire': { const r = payerCharge(id); fermerFeuille(); rendre(); if (r) messageCharge(r); break; }
      case 'charge-coche': {
        const mo = moisDe(auj()), p = S.prelevements.find(x => x.id === id); if (!p) break;
        if (!(S.payes[mo] || []).includes(id)) { const r = payerCharge(id); rendre(); feuilleAVenir(); if (r) messageCharge(r); }
        else {
          const o = S.operations.find(x => x.prel === id && x.main && moisDe(x.date) === mo);
          if (o && !dueAuto(p, mo)) { annulerCharge(o); rendre(); feuilleAVenir(); message(`${p.nom} n'est plus déduite.`); }
          else message('Son jour est passé : elle reste déduite. Tu la retrouves dans ton carnet.');
        }
        break;
      }
      case 'msg-annuler': { const f = message.annuler; message.annuler = null; $('#message').classList.remove('vu'); if (f) f(); break; }
      case 'semaine': { const cette = lundi(auj()), l = plusJours(V.semaine && V.semaine <= cette ? V.semaine : cette, 7 * Number(v)); if (l <= cette && l >= lundi(premierMois() + '-01')) { V.semaine = l; rendre(); } break; }
      case 'voir-semaine': V.semaine = v; rendre(); break;
      case 'point-semaine': V.onglet = 'bilan'; V.vue = 'semaine'; V.semaine = v; window.scrollTo(0, 0); rendre(); break;
      case 'point-coche': {
        if (S.points[v]) delete S.points[v]; else S.points[v] = auj();
        sauver(); rendre();
        if (S.points[v]) { const n = serieDimanches(); message(n > 1 ? `Ta semaine est faite : ${n} semaines de suite. Bravo.` : 'Ta semaine est faite. Bravo.'); }
        break;
      }
      case 'm-ok': okMontant(); break;
      case 'm-suppr': supprimerOp(); break;
      case 'f-choix': { const k = el.dataset.k; FS.choix[k] = FS.choix[k] === v ? null : v; majChoix(`#feuille [data-a="f-choix"][data-k="${k}"]`, FS.choix[k]); break; }
      case 'f-ok': okForm(); break;
      case 'f-suppr': { const o = FS.o; confirmer(o.supprTexte || 'Supprimer ?', 'SUPPRIMER', () => { o.supprimer(); rendre(); if (o.apres) o.apres(); else fermerFeuille(); }); break; }
      case 'd-oui': { const f = DLG; fermerDialogue(); if (f) f(); break; }
      case 'd-non': fermerDialogue(); break;
      case 'exporter': exporter(); break;
      case 'importer': case 'restaurer': $('#fichier').click(); break;
      case 'effacer': confirmer("Effacer tous tes chiffres de ce téléphone ? Fais d'abord une sauvegarde si tu veux les garder.", 'TOUT EFFACER', () => {
        S = vide(); GUIDE = null; try { localStorage.removeItem(CLE); localStorage.removeItem(CLE_GUIDE); } catch (e) { /* rien */ } fermerFeuille(); $('#app').innerHTML = ''; montrerOnglets(false); ouverture(); });
        break;
      case 'commencer': fermerOuverture(); miseEnRoute(1); break;
      case 'mr-suivant': miseEnRoute(MR.etape + 1); break;
      case 'mr-retour': miseEnRoute(MR.etape - 1); break;
      case 'mr-cat-ajout': MR.cats.push({ id: nouvelId(), nom: '', montant: '' }); rendreMR(); { const l = $$('.ligne-mr .nom'); if (l.length) l[l.length - 1].focus(); } break;
      case 'mr-cat-suppr': MR.cats.splice(Number(el.dataset.i), 1); rendreMR(); break;
      case 'mr-prel-ajout': MR.prels.push({ nom: '', montant: '', jour: '', cat: (MR.cats[0] || {}).id }); rendreMR(); { const l = $$('.prel-mr .nom'); if (l.length) l[l.length - 1].focus(); } break;
      case 'mr-prel-suppr': MR.prels.splice(Number(el.dataset.i), 1); rendreMR(); break;
      case 'mr-fin': terminerMR(); break;
      default: break;
    }
  });
  const lireMR = t => {
    const { mr, i, c } = t.dataset;
    if (mr === 'prenom') MR.prenom = t.value;
    else if (mr === 'revenus') MR.revenus = t.value;
    else if (mr === 'deja') MR.deja = t.value;
    else if (MR[mr] && MR[mr][Number(i)]) MR[mr][Number(i)][c] = t.value;
    if (mr === 'cats') { const tot = $('#mr-total'); if (tot) tot.textContent = eur(totalMR()); }
  };
  document.addEventListener('input', ev => {
    const t = ev.target;
    if (MR && t.dataset && t.dataset.mr) lireMR(t);
    else if (t.id === 'm-note' && FS && FS.genre === 'montant') reconnaitre();
  });
  document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.id === 'g-code') { ev.preventDefault(); ouvrirGuide(); } });
  document.addEventListener('change', ev => {
    const t = ev.target;
    if (t.id === 'm-date' && FS) { FS.date = t.value || auj(); majDate(); }
    else if (t.id === 'fichier') importer(t);
    else if (MR && t.dataset && t.dataset.mr) lireMR(t);
  });
  let jourVu = auj();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !S.pret) return;
    const change = appliquerPrelevements();
    if (auj() !== jourVu) { jourVu = auj(); V.mois = moisDe(jourVu); }
    if (!FS && (change || true)) rendre();
  });

  /* ---------- Photos d'essai (Edge sans fenêtre, sur l'ordinateur) ---------- */
  function photo() {
    document.body.classList.add('photo');
    const e = P.get('ecran') || 'accueil';
    if (P.get('vue')) V.vue = P.get('vue');
    if (/^\d{4}-\d{2}$/.test(P.get('mois') || '')) V.mois = P.get('mois');
    if (/^\d{4}-\d{2}-\d{2}$/.test(P.get('semaine') || '')) V.semaine = lundi(P.get('semaine'));
    if (e === 'ouverture') { ouverture(); return; }
    if (e === 'prevoir' || e === 'budget-mois' || e === 'rev-prevu' || e === 'ep-prevu') {
      V.onglet = 'prevoir'; V.mois = moisDe(auj()); V.prevoir = /^\d{4}-\d{2}$/.test(P.get('mois') || '') ? P.get('mois') : decale(moisDe(auj()), 1); rendre();
      if (e === 'budget-mois') feuilleBudgetMois(V.prevoir, (S.categories[1] || {}).id);
      if (e === 'rev-prevu') feuilleRevPrevu(V.prevoir, null);
      if (e === 'ep-prevu') feuilleEpPrevu(V.prevoir, null);
      return;
    }
    if (/^depart[123]$/.test(e)) {
      miseEnRoute(Number(e.slice(-1)));
      if (e === 'depart2') { ['800', '300', '120', '80', '', ''].forEach((m, i) => { MR.cats[i].montant = m; }); rendreMR(); }
      if (e === 'depart3') { Object.assign(MR.prels[0], { nom: 'Forfait téléphone', montant: '15', jour: '24' }); rendreMR(); }
      return;
    }
    if (e === 'guide') { allerGuide(P.get('chapitre')); if (!guide()) rendre(); return; }
    if (ONGLETS.some(o => o[0] === e) || PARENT[e]) { V.onglet = e; rendre(); return; }
    rendre();
    if (e === 'depense') {
      feuilleMontant('depense'); FS.txt = '12,00'; FS.choix = (S.categories[2] || {}).id || null;
      $('#m-note').value = 'Vernis rose poudré'; majMontant(); majChoix('#feuille [data-a="m-choix"]', FS.choix);
    } else if (e === 'revenu') feuilleMontant('revenu');
    else if (e === 'verser') feuilleMontant('epargne');
    else if (e === 'avenir') feuilleAVenir();
    else if (e === 'reglages') feuilleReglages();
    else if (e === 'ajuster') feuilleAjuster();
    else if (e === 'objectif') feuilleObjectif();
    else if (e === 'sur-accueil') feuilleSurAccueil();
    else if (e === 'versements') feuilleVersements();
    else if (e === 'envie') feuilleEnvie((S.envies[0] || {}).id);
    else if (e === 'prelevement') feuillePrelevement();
    else if (e === 'message') message('Il te reste 43 € pour Beauté & soins.');
    else if (e === 'dialogue') confirmer('Supprimer cette ligne de ton carnet ?', 'SUPPRIMER', null);
  }

  /* ---------- Démarrage ---------- */
  function demarrer() {
    if (S.pret) appliquerPrelevements();
    if (PHOTO) { photo(); return; }
    if (S.pret) rendre();
    ouverture();
    actualiserGuide();
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !DEMO) {
      const avait = !!navigator.serviceWorker.controller;
      let recharge = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (avait && !recharge) { recharge = true; location.reload(); } });
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }
  demarrer();
})();

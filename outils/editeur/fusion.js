/* Complète une sauvegarde validée sans écraser les retouches du staff. */
(function (global) {
  'use strict';
  // Réglages livrés jusqu’à la V3.2. Un seul écart protège tout le cadrage local.
  const fields = ['ratio','x','y','zoom','mirror','paper','overflow'];
  const legacy = new Map([
    ['dilon', [1.5,35,19,106,false,false,false]],
    ['holith', [2,56,16,98,true,false,false]],
    ['vladimir', [2,53,36,68,true,false,false]]
  ]);
  const roster = () => global.HUDJoueurs || {};
  const extras = () => global.HUDRenforts || {};
  const aliases = () => global.HUDAlias || {};
  const categories = new Set(['pnj','invocation','familier','compagnon']);
  const extraKey = id => 'portrait:' + id;
  const aliasKey = (id, name) => 'alias:' + id + ':' + name;
  const pigeonImage = 'image:pigeon:13';
  function additions() {
    const list = Object.keys(extras()).filter(id => categories.has(extras()[id])).map(extraKey);
    list.push(pigeonImage);
    for (const [id, names] of Object.entries(aliases())) {
      for (const name of names) list.push(aliasKey(id, name));
    }
    return list;
  }
  const markers = () => [...Object.keys(roster()), ...additions()];
  const seen = data => new Set([
    ...(Array.isArray(data.seenPlayers) ? data.seenPlayers : []),
    ...(Array.isArray(data.seenAdditions) ? data.seenAdditions : [])
  ]);

  // Ces marqueurs appartiennent à la sauvegarde de l’atelier, jamais au ZIP public.
  function removedLots(data) {
    const lots = data?.removedLots;
    if (lots === undefined) return new Set();
    if (!Array.isArray(lots) || lots.length > 5000 || lots.some(n => !Number.isSafeInteger(n) || n < 1))
      throw Error('Liste des lots supprimés invalide dans la sauvegarde.');
    return new Set(lots);
  }
  // Un alias retiré après migration ne doit pas revenir à chaque ouverture.
  function remember(data, ids, Registre, removed = new Set()) {
    const list = Object.keys(roster()).filter(id => ids.has(id));
    const extra = additions().filter(key => ids.has(key));
    if (list.length) data.seenPlayers = list;
    if (extra.length) data.seenAdditions = extra;
    // Un lot encore représenté se protège déjà par la présence d'une fiche.
    // Seuls les lots vidés volontairement ont besoin d'une trace durable.
    for (const p of data.portraits) removed.delete(p.lot);
    if (removed.size > 5000) throw Error('Trop de lots supprimés dans la sauvegarde.');
    if (removed.size) data.removedLots = [...removed];
    if ((list.length || extra.length || removed.size) && new Blob([JSON.stringify(data)]).size > Registre.maxBackup)
      throw Error('Sauvegarde supérieure à 96 Mo. Allège les images ou utilise des liens HTTPS.');
    return data;
  }
  function validate(raw, Registre, prior = []) {
    const removed = removedLots(raw);
    for (const lot of prior) removed.add(lot);
    return remember(Registre.validate(raw), seen(raw), Registre, removed);
  }
  function fromSite(data, Registre) {
    return remember(data, new Set(markers()), Registre);
  }
  // L'absence de réglage local laisse l'atelier suivre l'opacité du site.
  function copySettings(local, portraits) {
    const data = {version: 1, portraits};
    if (Object.hasOwn(local, 'opacity')) data.opacity = local.opacity;
    return data;
  }
  function remove(data, id, Registre) {
    const known = seen(data);
    const removed = removedLots(data), portrait = data.portraits.find(p => p.id === id);
    if (portrait?.lot) removed.add(portrait.lot);
    known.add(id);
    known.add(extraKey(id));
    if (Object.hasOwn(aliases(), id)) for (const name of aliases()[id]) known.add(aliasKey(id, name));
    return remember(copySettings(data, data.portraits.filter(p=>p.id!==id)),known,Registre,removed);
  }
  function pendingPlayers(data) {
    const known = seen(data);
    return markers().some(id => !known.has(id));
  }
  function pending(data, online) {
    if (pendingPlayers(data)) return true;
    if (!online) return false;
    const present = removedLots(data);
    for (const p of data.portraits) present.add(p.lot);
    return online.portraits.some(p => p.lot && !present.has(p.lot));
  }
  function combine(local, online, Registre, skipLots = false) {
    const copy = p => ({...p, aliases: [...p.aliases]});
    const data = copySettings(local, []);
    const ids = new Map(), names = new Map(), profiles = new Set(), conflicts = [];
    const keys = p => [p.name, ...p.aliases].map(s => Registre.key(s));
    let added = 0, tagged = 0;

    function append(record) {
      const p = copy(record);
      data.portraits.push(p);
      ids.set(p.id.toLowerCase(), p);
      if (p.category === 'joueur' && p.forumId) profiles.add(p.forumId);
      for (const key of keys(p)) names.set(key, p);
    }

    const removed = removedLots(local), present = new Set(removed), missing = new Map();
    for (const p of local.portraits) {
      append(p);
      if (p.lot) present.add(p.lot);
    }
    // Une seule fiche du lot suffit. Les suppressions individuelles sont volontaires.
    for (const p of online.portraits) {
      if (!p.lot || present.has(p.lot)) continue;
      if (!missing.has(p.lot)) missing.set(p.lot, []);
      missing.get(p.lot).push(p);
    }
    for (const [lot, records] of missing) {
      if (skipLots) continue;
      const additions = [], matches = [];
      const previousConflicts = conflicts.length;
      for (const incoming of records) {
        const existing = ids.get(incoming.id.toLowerCase());
        const otherOwner = keys(incoming).some(key => names.has(key) && names.get(key) !== existing);
        if (otherOwner || (existing && (
          existing.id !== incoming.id || existing.category !== incoming.category ||
          (existing.forumId && incoming.forumId && existing.forumId !== incoming.forumId) ||
          Registre.key(existing.name) !== Registre.key(incoming.name) ||
          existing.lot != null
        ))) {
          conflicts.push(incoming.name);
        } else if (existing) {
          matches.push(existing);
        } else {
          additions.push(incoming);
        }
      }
      // Un ajout partiel empêcherait toute nouvelle tentative après correction.
      if (conflicts.length !== previousConflicts) continue;
      for (const p of additions) append(p);
      for (const existing of matches) existing.lot = lot;
      missing.delete(lot); // Les lots différés ou en conflit restent en attente.
      added += additions.length;
      tagged += matches.length;
    }

    const known = seen(local), players = roster(), others = extras(), updates = aliases();
    // Le Pigeon était déjà présent sans image dans le lot 13. Ne proposer
    // le premier cadrage qu'une fois, sur la fiche d'origine non retouchée.
    if (!known.has(pigeonImage) && !missing.has(13) && !skipLots) {
      const current = ids.get('pigeon');
      const original = p => p?.id === 'pigeon' && p.lot === 13 && p.category === 'bestiaire' &&
        p.name === 'Pigeon' && p.race === 'Créature';
      const incoming = online.portraits.find(original);
      if (original(current) && incoming?.src && !current.src && !current.aliases.length &&
          current.portraitOpacity === undefined &&
          fields.every((k,i) => current[k] === [1.5,50,27,105,false,false,false][i])) {
        current.src = incoming.src;
        for (const k of fields) current[k] = incoming[k];
        tagged++;
      }
      if (incoming?.src || !current) known.add(pigeonImage);
    }
    for (const incoming of online.portraits) {
      const {id,forumId,name,category} = incoming;
      const player = category === 'joueur';
      const marker = player ? id : extraKey(id);
      // Une migration individuelle ne doit ni contourner un conflit de lot,
      // ni recréer une fiche supprimée dans un lot connu.
      if (known.has(marker) || missing.has(incoming.lot)) continue;
      if (player) {
        if (!forumId || !Object.hasOwn(players,id) || players[id] !== forumId) continue;
      } else if (!categories.has(category) || !Object.hasOwn(others,id) || others[id] !== category) continue;
      const current = ids.get(id.toLowerCase());
      if (removed.has(incoming.lot) || (incoming.lot && !current)) {known.add(marker);continue}
      if (current) {
        if (current.id !== id || current.category !== category ||
            Registre.key(current.name) !== Registre.key(name) ||
            (player && (current.forumId ? current.forumId !== forumId : profiles.has(forumId)))) {
          conflicts.push(name);
          continue;
        }
        if (player && !current.forumId) {
          current.forumId = forumId;
          profiles.add(forumId);
          tagged++;
        }
        const defaults = player && legacy.get(id);
        if (defaults && current.src && current.src === incoming.src &&
            fields.every((k,i)=>current[k] === defaults[i])) {
          for (const k of fields) current[k] = incoming[k];
        }
      } else if (!player || (!legacy.has(id) && !profiles.has(forumId))) {
        if (keys(incoming).some(key=>names.has(key))) {
          conflicts.push(name);
          continue;
        }
        append(incoming);
        added++;
      }
      known.add(marker);
    }

    // Un ajout de nom ne reçoit jamais les autres réglages du site. Le numéro de
    // profil seul ne suffit pas lorsqu’un compte est réutilisé pour un autre rôle.
    for (const {id, name, category, forumId, aliases: published, lot} of online.portraits) {
      if (missing.has(lot) || !Object.hasOwn(updates,id)) continue;
      const isPlayer = category === 'joueur';
      if (isPlayer && (!forumId || players[id] !== forumId || !known.has(id))) continue;
      const current = ids.get(id.toLowerCase());
      for (const alias of updates[id]) {
        const marker = aliasKey(id, alias), key = Registre.key(alias);
        if (known.has(marker) || !published.some(s => Registre.key(s) === key)) continue;
        if (removed.has(lot)) {known.add(marker);continue}
        if (current) {
          if (current.id !== id || current.category !== category ||
              (isPlayer && current.forumId !== forumId) ||
              Registre.key(current.name) !== Registre.key(name) ||
              (names.has(key) ? names.get(key) !== current : current.aliases.length >= 40)) {
            if (!conflicts.includes(name)) conflicts.push(name);
            continue;
          }
          if (!names.has(key)) {
            current.aliases.push(alias);
            names.set(key, current);
            tagged++;
          }
        }
        known.add(marker);
      }
    }
    // Deux registres valides peuvent dépasser ensemble les limites de l'atelier.
    Registre.validate(data);
    remember(data, known, Registre, removed);
    return {data, added, conflicts, tagged};
  }
  global.DuralasFusion = Object.freeze({combine, validate, fromSite, remove, pendingPlayers, pending});
})(window);

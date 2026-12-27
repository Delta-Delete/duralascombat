/* Lecture seule. Aucun nœud importé ne rejoint le document de l’atelier. */
(function (global) {
  'use strict';
  const maxBytes = 8 * 1024 * 1024;
  // Sources de lecture uniquement. Le parseur du bestiaire central ne
  // s'applique pas aux anciennes descriptions régionales en texte libre.
  const regions=new Set(['15#23','17#27','21#35'].map(pair=>{
    const [topic,post]=pair.split('#');
    return 'https://www.lemondededuralas.org/t'+topic+'-description-des-lieux-et-monstres-presents#'+post;
  }));
  const isRegional=url=>regions.has(url);
  const compact = s => String(s || '').replace(/\s+/g,' ').trim();
  const key = s => compact(s).normalize('NFC').replace(/[’‘ʼ]/g,"'").toLocaleLowerCase('fr');
  const fold = s => key(s).normalize('NFD').replace(/\p{M}/gu,'');
  const die = msg => {throw new Error(msg)};
  const mismatch = () => die('Le nom de la fiche ne correspond pas au portrait sélectionné.');
  const incomplete = () => die('Fiche incomplète. Il faut la vitalité, la vitesse et les dégâts d’un même combattant.');
  const ambiguous = () => die('Statistique ambiguë. Vérifie les valeurs multiples ou barrées.');
  const multiple = () => die('Plusieurs fiches trouvées. Colle une seule fiche de personnage.');
  const strike='s,del,strike,[style*="line-through" i]';
  const names = m => [m.name,m.sourceName,...(m.aliases || [])].filter(Boolean).map(key);
  const matches = (s,m) => names(m).includes(key(s));
  const empty = s => /^(?:[./…–—-]+|aucun(?:e)?(?:s)?(?: capacites?(?: speciales?)?)?\.?|neant|rien)$/i.test(fold(s));
  function htmlFragment(html) {
    if(typeof html!=='string'||!html.trim()||html.length>maxBytes)die('La fiche est vide ou trop volumineuse.');
    if(!/<[a-z][\w:-]*(?:[\s/>])/i.test(html))return null;
    // Le contenu d’un template est inerte, y compris les médias et les scripts.
    const template=global.document.createElement('template');
    template.innerHTML=html;
    // Les détails repliables du bestiaire utilisent hidden="until-found".
    for(const node of template.content.querySelectorAll('blockquote,[hidden]:not([hidden="until-found" i])'))node.remove();
    return template.content;
  }
  function words(el,{markItems=false,ignore,separateNumbers=false}={}) {
    const parts=[];
    let previous='';
    function append(text){
      // Ne pas souder deux nombres séparés par des balises. Un séparateur
      // de milliers dans le texte, une barre de PV ou un bonus restent lisibles.
      if(separateNumbers){
        text=text.replace(/\t/g,'\n');
        const value=text.trim();
        if(/\d$/.test(previous)&&/^\d/.test(value))parts.push('\n');
        if(value)previous=value;
      }
      parts.push(text);
    }
    function collect(n,depth) {
      if(depth>175)die('Fiche trop imbriquée.');
      if(ignore?.has(n)){parts.push('\n');return}
      if(n.nodeType===3){append(n.data);return}
      const tag=n.localName;
      if(/^(?:script|style|title|noscript|template|svg|math|iframe|object|embed|audio|video|img|link|base|head)$/.test(tag))return;
      if(tag==='br'){parts.push('\n');return}
      if(tag==='textarea'){append(n.value || n.textContent || '');return}
      const block=/^(?:li|ul|ol|div|p|article|section|h[1-6]|tr|table|hr)$/.test(tag);
      if(block)parts.push('\n');
      if(markItems&&tag==='li')parts.push('• ');
      for(const child of n.childNodes)collect(child,depth+1);
      if(block)parts.push('\n');
      if(tag==='td'||tag==='th')parts.push(ignore?'\n':' ');
    }
    if(el)collect(el,0);
    return parts.join('').split(/\r?\n/).map(compact).filter(Boolean).join('\n');
  }
  // L’état vient du même lecteur que le HUD. N’accepter ni interpréteur
  // local de secours ni chaînes de classes arbitraires dans une fiche.
  let engine;
  function useHUD(hud) {
    if(typeof hud?.abilityClasses!=='function'||typeof hud?.abilityClassesFor!=='function')
      die('Le lecteur de capacités est indisponible. Recharge la page.');
    engine=hud;
  }
  function trait(text,li) {
    const value=compact(text).replace(/^(?:[•×*-]|x)\s+/i,'');
    if(!engine)die('Le lecteur de capacités n’est pas encore prêt.');
    const state=li?engine.abilityClassesFor(li):engine.abilityClasses('',value);
    const split=value.indexOf(':');
    let title=split>0?compact(value.slice(0,split)):value;
    let desc=split>0?compact(value.slice(split+1)):'';
    const em=li?.querySelector('em');
    if(em&&value.startsWith(compact(words(em)))){
      title=compact(words(em)).replace(/\s*:$/,'');
      desc=compact(value.slice(title.length).replace(/^\s*[:–—-]?\s*/,''));
    }
    if(!title||title.length>155||desc.length>5000)die('Une capacité est illisible. Vérifie son nom et son effet.');
    // Dans le tuple historique [nom, effet, état], les deux champs facultatifs
    // suivants indiquent une ligne barrée puis un état déjà résolu dans le DOM.
    // Le second empêche de donner un sens à un lien devenu du texte simple.
    if(li&&state&&engine.abilityClasses(state,value)!==state)return [title,desc,state,false,true];
    return [title,desc,state];
  }
  const readTrait=li=>trait(words(li),li);
  function creatureTraits(raw) {
    const groups=[];
    for(let line of raw.split(/\n+/)){
      line=compact(line);
      if(!line||empty(line))continue;
      const dieLabel=/^utilise le d[ée]\s*[-–—]\s*([^.:\[\]]{1,40})\.?$/i.exec(line);
      if(dieLabel)line=dieLabel[1]+' : '+line;
      // Paragraphes et listes de détails, notamment les postures et le cycle du Beholder.
      const subline=line.indexOf(':')>70||/^(?:[•\[–—-]|(?:les )?postures?\b|\d+(?:er|e|ème) tour\b)/i.test(line);
      const title=/^[^:]{1,155}\s*:/.test(line);
      if(groups.length&&(subline||!title))groups[groups.length-1]+=' '+line;
      else groups.push(!title&&line.length>155?'Effet : '+line:line);
    }
    if(groups.length>120)die('Trop de capacités. Colle une seule fiche.');
    return groups.map(s=>trait(s));
  }
  function playerTrait(text) {
    let value=compact(text).replace(/\\(['"])/g,'$1').replace(/\[\/?(?:b|u|i)\]/gi,'');
    const struck=/^\[(strike|s)\].*\[\/\1\]$/i.test(value);
    if(struck)value=value.replace(/^\[(?:strike|s)\]|\[\/(?:strike|s)\]$/gi,'');
    // Certains objets sont écrits « Nom (effet) » ou « Nom ; effet ».
    // Garder les précisions courtes dans les noms comme « Arme (faux) : … ».
    const wrapped=/^([^:;()]{1,100}?)\s+\((.+)\)\s*$/.exec(value);
    if(wrapped&&(!value.includes(':')||/^(?:\d+\s+places?\b|[-–—]\s+)/i.test(wrapped[2])))
      value=wrapped[1]+' : '+wrapped[2];
    if(!value.includes(':'))value=value.replace(/^([^;]{1,100}?)\s*;\s*(?=\S)/,'$1 : ');
    // Conserver dans la description tout le texte d'un effet sans intitulé.
    if(value.indexOf(':')>155||(!value.includes(':')&&value.length>70))value='Effet : '+value;
    const result=trait(value);
    if(struck)result[2]=engine.abilityClasses('utilisée',value);
    return result;
  }
  function abilities(raw,m,container) {
    if(raw===undefined)return (m.traits||[]).map(t=>t.slice());
    if(!compact(raw)||empty(raw))return [];
    const list=container?[...container.querySelectorAll('li')].filter(n=>!n.parentElement?.closest('li')):[];
    if(container?.matches('.data-abilities')){
      if(!list.length)return creatureTraits(raw);
      if(raw!==list.map(n=>words(n)).join('\n'))return creatureTraits(words(container,{markItems:true}));
    }
    if(list.length>120)die('Trop de capacités. Colle une seule fiche.');
    if(list.length)return list.map(readTrait);
    // Conserver les sauts de paragraphe des zones de texte du profil.
    const areas=container?.querySelectorAll('textarea');
    if(areas?.length>1)die('Plusieurs listes de capacités trouvées. Vérifie la fiche.');
    if(areas?.length)raw=areas[0].value||areas[0].textContent||raw;
    // Un x sur la même ligne peut aussi désigner « 10 x le niveau » ou « 5% × item ».
    const bullet=/(?:^|\s)(?:[xX×•]\s+(?=[^\s\d])|[x×•](?=\p{Lu}[^:\n]{0,90}[:;]))/gu;
    raw=raw.replace(/[^\S\r\n]+/g,' ').replace(/^ +/gm,'');
    const parts=[];
    let marked=false;
    for(const paragraph of raw.split(/\r?\n\s*\r?\n/)){
      let start=0,flag=false;
      for(const token of paragraph.matchAll(bullet)){
        const i=token.index;
        const after=i+token[0].length;
        if(i&&!/[\r\n•]/.test(token[0])&&/[\d%]/.test(paragraph[i-1])&&
           !/^\p{Lu}(?:[^:\n.;]|\.(?=\p{Lu})){0,80}:/u.test(paragraph.slice(after,after+82)))continue;
        if(i>start)parts.push([paragraph.slice(start,i),flag]);
        marked=flag=true;
        start=after;
      }
      if(start<paragraph.length)parts.push([paragraph.slice(start),flag]);
    }
    const groups=[];
    for(let [line,flag] of marked?parts:raw.split(/\n+/).map(s=>[s,false])){
      line=compact(line);
      if(!line||empty(line))continue;
      const heading=/^[^:]{1,155}:/.test(line);
      const detail=/^(?:[-–—\d♣♥♠♦]|royal\s*:|en (?:rp|combat)\s*:|effets?\s*:|liste des bonus selon le symbole\s*:|l['’]effet du nombre\b)/i.test(line);
      if(!flag&&groups.length&&(!heading||marked&&detail))groups[groups.length-1]+=' '+line;
      else groups.push(line);
    }
    if(groups.length>120)die('Trop de capacités. Colle une seule fiche.');
    return groups.map(playerTrait);
  }
  function checkNumbers(text){
    if(/\d[^\S\n\t]*[\n\t]\s*\d/.test(text))ambiguous();
    for(const [digits] of text.matchAll(/\b\d+(?: +\d+)+/g))
      if(!/^\d{1,3}(?: \d{3})+$/.test(digits))ambiguous();
  }
  function finish(values,traits,m,creature=false) {
    let perHead=false,rate='',fixed=false;
    const notes=[];
    const stats=values.map((v,i)=>{
      let s=compact(v).replace(/^[\s:=]+|[\s|;,]+$/g,'');
      if(!s||s.length>128)incomplete();
      checkNumbers(v);
      if(creature){
        if(s==='-')return '-';
        if(/^\d{1,3}\s*%$/.test(s))return s.replace(/\s/g,'');
        if(i===0){
          const aura=/^(\d[\d ]*)\s+aura exaltée\s*:\s*(\d[\d ]*)$/i.exec(s);
          if(aura){
            notes.push('Aura exaltée de '+aura[2]+' points.');
            s=aura[1].trim();
          }
          const level=/^niveau des joueurs\s*[*x×]\s*(\d{1,4})$/i.exec(s);
          if(level){
            notes.push('La vitalité est égale au niveau des joueurs multiplié par '+level[1]+'.');
            return 'Niv. × '+level[1];
          }
          if(/^\d+ tours?$/i.test(s))return s.toLowerCase();
          const capture=/^(.+?)\s*(\/|\(ou\s+)\s*taux (de vitalit[ée]|d['’]apprivoisement)\s*:?\s*(\d{1,3})\s*%(\)?)$/i.exec(s);
          if(capture){
            const enclosed=capture[2].startsWith('(');
            if(enclosed!==Boolean(capture[5])||Number(capture[4])>100)incomplete();
            rate='Taux '+key(capture[3]).replace("'","’")+' '+capture[4]+' %.';
            s=capture[1].replace(/^(\d+)\s*\{(vies?)\}$/i,'$1 $2').trim();
          }
        }
        if(i===1&&/^(?:(?:vitesse )?des joueurs|égale à celle du joueur\/groupe)\s*\+\s*1$/i.test(s)){
          notes.push('La vitesse dépasse de 1 celle du joueur ou du groupe.');
          return 'Vit. +1';
        }
      }
      const pool=/^\(?\s*(\d[\d ]*)\s*\/\s*(\d[\d ]*)\s*\)?$/.exec(s);
      if(pool&&i===0){
        const [a,b]=pool.slice(1).map(x=>Number(x.replace(/\s/g,'')));
        if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b))incomplete();
        return a===b?a:a+'/'+b;
      }
      if(i===0){
        const lives=/^\{\s*(\d+)\s+(vies?)\s*\}(?:\s*\/\s*taux de vitalit[ée]\s*:\s*(\d{1,3})\s*%)?$/i.exec(s);
        if(lives){
          if(Number(lives[3])>100)incomplete();
          if(lives[3])rate='Taux de vitalité '+lives[3]+' %.';
          return lives[1]+' '+lives[2].toLowerCase();
        }
      }
      if(/\(stats? fixes?\)$/i.test(s)||creature&&/\(statistiques? fixes?\)$/i.test(s)){
        fixed=true;
        s=s.replace(/\s*\(stat(?:istique)?s? fixes?\)$/i,'');
      }
      if(/(?:\bpar\s+|\/\s*)t[êe]te\b/i.test(s)){
        perHead=true;
        s=s.replace(/\s*[\[({]?\s*(?:par\s+|\/\s*)t[êe]te\b.*$/i,'');
      }
      if(!creature&&i===2&&/^\d{1,3}(?:[.,]\d+)?\s*%$/.test(s))return s.replace(/\s/g,'');
      if(/^\d[\d ]*$/.test(s)||(!creature&&i===1&&/^[-−]\s*\d[\d ]*$/.test(s))){
        const n=Number(s.replace(/\s/g,'').replace('−','-'));
        if(!Number.isSafeInteger(n))incomplete();
        return n;
      }
      if(i===0&&/^k\.?o\.?$/i.test(s))return 'K.O';
      if(/^\d[\d ]*(?:vies?|(?:[({\[][^<>{}()\[\]]{1,72}[)}\]]|[+−-]\s*\d+(?:[.,]\d+)?%?)(?:\s*\/\s*t)?)+$/i.test(s))return s;
      incomplete();
    });
    const result={stats,traits};
    if(perHead)notes.push(/hydre/i.test(m.name+' '+m.sourceName)?'Valeurs par tête. Trois têtes au début du combat.':'Valeurs par tête.');
    if(fixed)notes.push('Statistiques fixes.');
    if(rate)notes.push(rate);
    if(notes.length)result.note=notes.join(' ');
    return result;
  }
  // Ne réduire les trois lignes à une valeur par tête que si elles concordent.
  function headStats(body) {
    if(!/(?:vitalit[ée]|d[ée]g[âa]ts?)\s+t[êe]te\s*\d/i.test(body))return body;
    const heads=[new Map(),new Map()];
    const rows=[];
    for(const line of body.split('\n')){
      const parts=/^\s*(vitalit[ée]|d[ée]g[âa]ts?)\s+t[êe]te\s*([1-3])\s*:\s*(\d[\d ]*)\s*$/i.exec(line);
      if(!parts){
        if(/^\s*(vitalit[ée]|d[ée]g[âa]ts?)\s*(?:t[êe]te|:)/i.test(line))incomplete();
        rows.push(line);
        continue;
      }
      const set=heads[/^v/i.test(parts[1])?0:1];
      const n=parts[3].replace(/ /g,'');
      if(set.has(parts[2]))die('Une tête est indiquée plusieurs fois. Vérifie la fiche.');
      if(!set.size)rows.push(parts[1]+' : '+n+' par tête');
      set.set(parts[2],n);
    }
    if(heads.some(set=>set.size!==3))die('La vitalité et les dégâts des trois têtes sont nécessaires.');
    if(heads.some(set=>new Set(set.values()).size!==1))die('Les têtes ont des valeurs différentes. Impossible de les résumer en une seule ligne.');
    return rows.join('\n');
  }
  function checkName(text,m,freeField=false) {
    const labels=/(?:^|\n)\s*(?:stats\s*(?:&|et)\s*[ée]quipements\s+de\s+|(?:(nom)|(?:nom du )?personnage)(?:[^\S\n]*[:=]\s*| *\t+))([^\r\n]+)/gi;
    for(const [,short,name] of text.matchAll(labels))if(!(freeField&&short)&&!matches(name,m))mismatch();
  }
  function plain(text,m) {
    const cleaned=text.replace(/\r\n?/g,'\n').replace(/[\u00A0\u202F]/g,' ').trim();
    checkName(cleaned,m);
    const cap=/\bcapacit[ée]s?(?:\s+sp[ée]ciales?)?\s*:/im.exec(cleaned);
    const body=headStats(cap?cleaned.slice(0,cap.index):cleaned);
    const raw=cap?cleaned.slice(cap.index+cap[0].length).split(/(?:^|\n)\s*(?:malus|sp[ée]cialisation|comp[ée]tence raciale)\s*:/i)[0].trim():undefined;
    const hp=/(?:^|[\s;|])(?:vitalit[ée]|pv)\s*[:=]\s*/i.exec(body);
    const sp=/(?:^|[\s;|])vitesse\s*[:=]\s*/i.exec(body);
    const dm=/(?:^|[\s;|])d[ée]g[âa]ts?\s*[:=]\s*/i.exec(body);
    if(!sp||!dm||sp.index>=dm.index||hp&&hp.index>=sp.index)incomplete();
    // Vérifier aussi ce qui suit les capacités ou l’équipement avant de
    // tronquer les rubriques du profil ou de transformer les lignes en effets.
    const tail=body.slice(dm.index+dm[0].length);
    const after=cap?cleaned.slice(cap.index+cap[0].length):'';
    // Une capacité peut elle-même s'appeler « Vitesse » ou « Vitalité ».
    const statLine=/(?:^|[\n;|])[ \t]*(?:vitalit[ée]|pv|vitesse|d[ée]g[âa]ts?)\s*[:=]\s*(?:[({\d]|[-−]\s*\d|k\.?o\.?)/i;
    const inline=/\bvitesse\s*[:=]\s*[-−]?\s*\d+(?: \d{3})*[ \t]+d[ée]g[âa]ts?\s*[:=]\s*\d/i;
    if([tail,after].some(part=>statLine.test(part)||inline.test(part))||
      /(?:^|[\n;|])[ \t]*capacit[ée]s?(?:\s+sp[ée]ciales?)?\s*:/i.test(after))multiple();
    let health=body.slice(hp?hp.index+hp[0].length:0,sp.index).trim();
    if(!hp){
      const combat=/^([^\n:]+)\s*:\s*(.+)$/s.exec(health);
      if(!combat)incomplete();
      if(!matches(combat[1],m))mismatch();
      health=combat[2];
    }else{
      const pre=body.slice(0,hp.index).trim().replace(/\s*:$/,'');
      if(pre&&!/[\n:=\t]/.test(pre)&&!/^stats\s*(?:&|et)|^statistiques(?: de combat)?$/i.test(pre)&&!matches(pre,m))mismatch();
    }
    const speed=body.slice(sp.index+sp[0].length,dm.index).trim();
    const damage=tail.split(/\n\s*(?:inventaire d.armes|niveau|statistiques de combat|[ée]quipement|malus|esquive|d[ée]fense)\s*:/i)[0].trim();
    if(/\n/.test(damage)&&!cap){
      const extra=damage.slice(damage.indexOf('\n')).trim();
      if(empty(extra)||/^[^:\n]{1,155}\s*:/i.test(extra))
        return finish([health,speed,damage.split('\n')[0]],abilities(extra,m),m);
    }
    return finish([health,speed,damage],abilities(raw,m),m);
  }
  function selectCreature(index,m) {
    const category=key(m.sourceCategory);
    const candidates=name=>!name?[]:(index.get(key(name))||[]).filter(card=>
      !category||key(card.getAttribute('data-category'))===category);
    // Le nom de la source est prioritaire. Les alias ne servent qu’en dernier recours.
    let hits=candidates(m.sourceName);
    if(!hits.length)hits=candidates(m.name);
    if(!hits.length)hits=(m.aliases||[]).flatMap(candidates);
    if(!hits.length)mismatch();
    if(hits.length===1)return hits[0];
    const signatures=hits.map(card=>JSON.stringify([
      key(words(card.querySelector('.creature-name'))),
      words(card.querySelector('.data-stats')),
      words(card.querySelector('.data-abilities')),
      card.querySelector('img.creature-img')?.getAttribute('src')
    ]));
    if(new Set(signatures).size>1)die('Plusieurs fiches portent ce nom. Colle la fiche voulue.');
    return hits[0];
  }
  function creature(card,m) {
    const stats=card.querySelector('.data-stats'),caps=card.querySelector('.data-abilities');
    if(!stats)incomplete();
    if(card.querySelectorAll('.data-stats').length!==1)ambiguous();
    const data=headStats(statText(stats));
    if(data.length>768)incomplete();
    const traits=abilities(caps?words(caps):undefined,m,caps);
    const fire=/^barre d['’]incendie\s*:\s*(\d{1,3})\s*%$/i.exec(data);
    if(fire&&Number(fire[1])<=100)return {stats:['-','-','-'],traits,note:'Barre d’incendie à '+fire[1]+' %.'};
    const fields=/^vitalit[ée]\s*:\s*(.+?)\s+vitesse\s*:\s*(.+?)\s+d[ée]g[âa]ts?\s*:\s*(.+)$/is.exec(data);
    if(!fields)incomplete();
    return finish(fields.slice(1),traits,m,true);
  }
  function statText(cell){
    if(cell.closest(strike)||cell.querySelector(strike))ambiguous();
    const value=words(cell,{separateNumbers:true});
    checkNumbers(value);
    return value;
  }
  // Ne jamais compléter des PV avec la vitesse ou les dégâts d’un autre
  // tableau, même si les deux fiches incomplètes n’ont aucun champ en commun.
  function playerRows(doc,m) {
    if(/ce membre n['’]a pas activé sa feuille de personnage/i.test(doc.textContent||''))
      die('Feuille de personnage non activée sur le forum.');
    const rows=new Map(),values=new Set(doc.querySelectorAll('textarea'));
    const label=cell=>fold(words(cell)).replace(/\s*:$/,'');
    const owner=/^(?:nom|(?:nom du )?personnage)$/;
    let profile,combat;
    for(const tr of doc.querySelectorAll('tr')){
      const cells=[...tr.children].filter(x=>x.matches('td,th'));
      if(cells.length<2||cells[0].querySelector('tr'))continue;
      const name=label(cells[0]);
      // Une ligne d’identité peut omettre les deux-points. Vérifier son
      // contenu ici, avant de chercher les autres déclarations hors champs.
      const shifted=cells.length===3&&(!name||cells[1].localName==='th')&&owner.test(label(cells[1]));
      if(shifted||owner.test(name)){
        if(!shifted&&cells.length!==2||!matches(words(cells.at(-1)),m))mismatch();
        values.add(tr);
        continue;
      }
      // Un champ libre peut contenir le nom d’un familier. Un titre du
      // forum engage en revanche toute la fiche, quelle que soit sa colonne.
      for(const cell of cells.slice(1))if(!cell.querySelector('tr')){
        const field=!!name&&cell.localName==='td'&&!cell.querySelector('h1,h2,h3,h4,h5,h6');
        checkName(words(cell,{ignore:values}),m,field);
        values.add(cell);
      }
      if(!['classe','race','vitalite','vitesse','degats','capacites speciales'].includes(name))continue;
      // Forumactif place race et classe dans un second tableau de la
      // même fiche. Les statistiques restent dans un seul tableau.
      const table=tr.closest('table')||doc;
      const scope=tr.closest('table.forumline')||table;
      const stat=name!=='race'&&name!=='classe';
      if(rows.has(name)||(profile&&scope!==profile)||(stat&&combat&&table!==combat))multiple();
      profile=scope;
      if(stat)combat=table;
      if(stat&&name!=='capacites speciales'){
        if(cells.length!==2)ambiguous();
        statText(cells[1]);
      }
      rows.set(name,cells[1]);
    }
    if(rows.size)checkName(words(doc,{ignore:values}),m);
    return rows;
  }
  function playerSheet(rows,m) {
    const stats=['vitalite','vitesse','degats'].map(k=>words(rows.get(k)));
    if(stats.some(value=>!value))incomplete();
    const caps=rows.get('capacites speciales');
    const parsed=finish(stats,abilities(caps?words(caps):undefined,m,caps),m);
    if(rows.has('classe'))parsed.classe=compact(words(rows.get('classe'))).slice(0,80);
    return parsed;
  }
  function fromHtml(doc,index,m) {
    if(index.size)return creature(selectCreature(index,m),m);
    const rows=playerRows(doc,m);
    if(rows.size)return playerSheet(rows,m);
    // Les fragments de combat doivent passer par le même lecteur que
    // le simulateur. Ne pas prendre la première vitesse ou liste de la page.
    if(doc.querySelector('.vitalité,.vitesse,.dégâts,.combat-séparation,.vitesse-equipe'))
      die('Colle une seule fiche de combat reconnue, ou une fiche de personnage.');
    for(const node of doc.querySelectorAll(strike))if(/^\s*[-−(]?\s*\d[\d\s/%)]*$/.test(node.textContent))ambiguous();
    return plain(words(doc,{separateNumbers:true}),m);
  }
  function parsePage(text) {
    const doc=htmlFragment(text);
    const index=new Map();
    if(doc)for(const card of doc.querySelectorAll('article.creature-card')){
      const name=key(words(card.querySelector('.creature-name')));
      if(!index.has(name))index.set(name,[]);
      index.get(name).push(card);
    }
    function parse(m){
      if(!m||typeof m.name!=='string'||!compact(m.name))die('Sélectionne d’abord un portrait.');
      return doc?fromHtml(doc,index,m):plain(text,m);
    }
    return Object.freeze({parse});
  }
  const parse=(text,m)=>parsePage(text).parse(m);

  // Un relevé peut conserver les champs lisibles d’une fiche incomplète
  // pour vérification manuelle, seulement après le contrôle d’identité.
  function playerReport(text,m) {
    const report={race:'',classe:''};
    let rows;
    try{
      const doc=htmlFragment(text);
      if(!doc||doc.querySelector('article.creature-card')||!compact(m?.name))incomplete();
      rows=playerRows(doc,m);
      report.race=compact(words(rows.get('race'))).slice(0,80);
      report.classe=compact(words(rows.get('classe'))).slice(0,80);
      report.sheet=playerSheet(rows,m);
    }catch(error){
      report.error=error.message;
      if(rows)for(const [field,cell] of rows){
        if(field!=='race'&&field!=='classe')
          (report.fields??={})[field]=cell.textContent.trim().slice(0,18000);
      }
    }
    return report;
  }
  async function readPage(source,{signal}={}) {
    if(typeof source!=='string'||!/^https:\/\/www\.lemondededuralas\.org\/(?:u[1-9]\d*rpgsheet|t556-bestiaire-de-duralas(?:#\d+)?)$/.test(source))
      die('Cette adresse ne correspond pas à une fiche publique de Dùralas.');
    signal?.throwIfAborted();
    const controller=new AbortController();
    const stop=()=>controller.abort();
    signal?.addEventListener('abort',stop,{once:true});
    const timeout=setTimeout(()=>controller.abort(),9000);
    let body;
    try{
      const response=await global.fetch(source.split('#')[0],{mode:'cors',credentials:'omit',
        referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:controller.signal});
      if(!response.ok||Number(response.headers?.get('content-length'))>maxBytes)throw Error();
      if(response.arrayBuffer){
        const bytes=await response.arrayBuffer();
        if(bytes.byteLength>maxBytes)throw Error();
        const type=response.headers?.get('content-type')||'';
        const encoding=/charset\s*=\s*["']?(?:iso-8859-1|windows-1252)/i.test(type)?'windows-1252':'utf-8';
        body=new TextDecoder(encoding).decode(bytes);
      }else body=await response.text();
    }catch{
      signal?.throwIfAborted();
      die('Lecture directe indisponible. Ouvre la fiche sur le forum puis colle son contenu ici.');
    }finally{
      clearTimeout(timeout);
      signal?.removeEventListener('abort',stop);
    }
    if(!body.trim()||body.length>maxBytes)die('La fiche est vide ou trop volumineuse.');
    return body;
  }
  async function refresh(model) {
    return parse(await readPage(model?.url),model);
  }
  global.DuralasSources=Object.freeze({parse,refresh,readPage,parsePage,useHUD,readTrait,playerReport,isRegional});
})(window);

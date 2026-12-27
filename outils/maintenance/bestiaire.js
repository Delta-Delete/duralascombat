/* Lecture seule. On compare les textes bruts du bestiaire entre eux, jamais
   une capacité intégrale du forum à son résumé éditorial dans le HUD. */
(function(global){
'use strict';
const topic='https://www.lemondededuralas.org/t556-bestiaire-de-duralas';
const clean=s=>String(s??'').normalize('NFC').replace(/\s+/g,' ').trim();
const key=s=>clean(s).toLocaleLowerCase('fr').replace(/[’‘ʼ]/g,"'");
const detail=(label,before,after)=>({label,before:clean(before)||'—',after:clean(after)||'—'});
function picture(src){
  if(!src||src.length>2048||!/^(?:https?:\/\/|\/|\.{1,2}\/)/i.test(src))return '';
  try{
    const u=new URL(src,topic);
    if(!/^https?:$/.test(u.protocol)||u.username||u.password||u.port)return '';
    u.protocol='https:';u.hash='';u.search='';
    return u.href;
  }catch{return ''}
}
function section(url){
  return /^https:\/\/www\.lemondededuralas\.org\/t556-bestiaire-de-duralas#\d+$/.test(url)?url:topic;
}
function parse(html){
  if(typeof html!=='string'||!html.trim())throw Error('Le bestiaire est indisponible.');
  const template=global.document.createElement('template');
  template.innerHTML=html;
  const doc=template.content,seen=new Set(),cards=[];
  let url=topic,incomplete=0;
  for(const node of doc.querySelectorAll('a[name],article.creature-card')){
    if(node.matches('a')){
      const number=node.getAttribute('name');
      if(/^\d+$/.test(number))url=topic+'#'+number;
      continue;
    }
    const field=selector=>clean(node.querySelector('.'+selector)?.textContent);
    // Le premier relevé utilisait textContent, sans séparateur pour les <br>.
    // Conserver ces frontières pour l'affichage sans produire un écart de texte.
    const rawStats=field('data-stats'),rawAbilities=field('data-abilities');
    for(const br of node.querySelectorAll('br'))br.replaceWith('\n');
    const name=field('creature-name'),family=clean(node.getAttribute('data-category'))||field('data-family');
    const stats=field('data-stats'),abilities=field('data-abilities');
    if(!name||name.length>250||!family||!stats||stats.length>2048||abilities.length>40000){incomplete++;continue}
    const image=picture(node.querySelector('img.creature-img')?.getAttribute('src'));
    const signature=JSON.stringify([key(name),key(family),image,key(stats),key(abilities)]);
    if(seen.has(signature))continue;
    seen.add(signature);
    cards.push({name,family,stats,abilities,rawStats,rawAbilities,image,url});
  }
  if(!cards.length)throw Error('Aucune fiche lisible dans le bestiaire. Vérifie la page du forum.');
  // Le navigateur répare automatiquement les balises d’une réponse tronquée.
  const unclosed=/<html[\s>]/i.test(html)&&!/<\/html\s*>/i.test(html)||
    (html.match(/<article[\s>]/gi)||[]).length!==(html.match(/<\/article\s*>/gi)||[]).length;
  return {cards,incomplete,unclosed};
}
function stats(text){
  const m=/^vitalit[ée]\s*:\s*(.+?)\s*vitesse\s*:\s*(.+?)\s*d[ée]g[âa]ts?\s*:\s*(.+)$/i.exec(clean(text));
  return m?m.slice(1).map(clean):null;
}
function summary(text){
  return clean(text).replace(/(\S)\s*(?=(?:Vitalité|Vitesse|Dégâts)(?: tête \d+)?\s*:)/g,'$1 · ');
}
function compare(ref,card){
  const changes=[];
  const diff=(label,before,after)=>{
    if(key(before)!==key(after))changes.push(detail(label,before,after));
  };
  diff('Nom',ref.name,card.name);
  diff('Famille',ref.family,card.family);
  const old=stats(ref.stats),live=stats(card.stats),raw=stats(card.rawStats);
  if(old&&live)['Vitalité','Vitesse','Dégâts'].forEach((label,i)=>{
    if(!raw||key(old[i])!==key(raw[i]))diff(label,old[i],live[i]);
  });
  else if(key(ref.stats)!==key(card.rawStats))diff('Statistiques',summary(ref.stats),summary(card.stats));
  const effects=s=>/^[./…–—-]*$/.test(clean(s))?'Aucune':clean(s);
  if(key(ref.abilities)!==key(card.rawAbilities))diff('Capacités',effects(ref.abilities),effects(card.abilities));
  // Les chemins d’images sont sensibles à la casse.
  const original=picture(ref.image);
  if(original!==card.image)changes.push(detail('Illustration',original,card.image||'Lien manquant ou illisible'));
  return changes;
}
function register(portraits,fiches,base){
  const originals=new Map(base.map(row=>[row.id,row]));
  return portraits.filter(p=>p.category==='bestiaire').map(p=>{
    const ref=originals.get(p.id),saved=fiches?.[p.id],aliases=[p.name,...(p.aliases||[])].map(key);
    const fiche=saved&&aliases.includes(key(saved.name))?saved:null;
    const names=new Set([...aliases,key(fiche?.sourceName)].filter(Boolean));
    const relabelled=ref&&!names.has(key(ref.name));
    if(ref)names.add(key(ref.name));
    const family=key(ref?.family||fiche?.sourceCategory||p.race);
    return {p,ref,names,family,relabelled,image:picture(ref?.image),url:section(ref?.url||fiche?.url)};
  });
}
function candidates(card,records){
  const name=key(card.name),category=key(card.family);
  const named=records.filter(r=>r.names.has(name));
  const family=named.filter(r=>r.family===category);
  if(family.length===1)return family;
  const sameImage=card.image?records.filter(r=>r.image===card.image):[];
  if(sameImage.length===1&&(!named.length||named.includes(sameImage[0])))return sameImage;
  return family.length?family:named;
}
function check(signal){
  if(signal?.aborted)throw new DOMException('Lecture annulée.','AbortError');
}
async function scan({portraits,fiches,base,get,signal,progress=()=>{}}){
  check(signal);
  progress('Lecture du bestiaire public…');
  const html=await get(topic);
  check(signal);
  const {cards,incomplete,unclosed}=parse(html);
  const records=register(portraits,fiches,base),total=records.length;
  const groups=new Map(),ambiguous=new Set(),rows=[];
  progress('Comparaison de '+cards.length+' fiches du bestiaire…');
  for(const card of cards){
    const hits=candidates(card,records);
    if(!hits.length){
      rows.push({kind:'new',name:card.name,url:card.url,image:card.image,
        details:[detail('Famille','',card.family),detail('Statistiques','',summary(card.stats))]});
    }else if(hits.length!==1){
      for(const r of hits)ambiguous.add(r);
      rows.push({kind:'review',name:card.name,url:card.url,image:card.image,
        details:[detail('Homonymes',hits.map(r=>r.p.name).join(' · '),card.family)]});
    }else{
      const record=hits[0];
      if(!groups.has(record))groups.set(record,[]);
      groups.get(record).push(card);
    }
  }
  for(const [record,group] of groups){
    const {p,ref}=record;
    const card=group[0],entry={name:card.name,id:p.id,url:card.url,image:card.image};
    if(group.length>1){
      rows.push({...entry,kind:'review',details:[detail('Correspondance',p.name,
        group.length+' fiches distinctes à vérifier sur le forum'),...group.map((c,i)=>detail('Fiche '+(i+1),c.name+' · '+c.family,summary(c.stats)))]});
      continue;
    }
    if(record.relabelled){
      rows.push({...entry,kind:'review',details:[detail('Nom du registre',ref.name,p.name)]});
      continue;
    }
    if(!ref){
      rows.push({...entry,kind:'review',details:[detail('Référence','Aucun relevé initial pour ce portrait',card.family)]});
      continue;
    }
    const details=compare(ref,card);
    if(!p.src)details.push(detail('Portrait','Sans image',card.image?'Illustration disponible':'Image à vérifier'));
    if(details.length){
      const kind=key(ref.name)!==key(card.name)?'identity':!card.image||!p.src?'review':'changed';
      rows.push({...entry,kind,details});
    }
  }
  // Le registre inclut aussi des créatures régionales. Toutes participent à
  // l’identification, mais seules celles du relevé sont attendues sur t556.
  // Sans identifiant commun, conserver le contrôle historique du registre.
  const referenced=records.filter(r=>r.ref);
  const expected=referenced.length?referenced:records;
  const missing=expected.filter(r=>!groups.has(r)&&!ambiguous.has(r));
  // Une perte massive de fiches indique plus vraisemblablement un problème
  // de lecture qu’une suppression de tout un chapitre par les arbitres.
  const absentChapter=missing.some(r=>r.url!==topic&&
    !cards.some(c=>c.url===r.url)&&missing.some(other=>other!==r&&other.url===r.url)&&
    !expected.some(other=>other.url===r.url&&groups.has(other)));
  const loss=absentChapter||missing.length>Math.max(1,Math.floor(expected.length*.1));
  const complete=!incomplete&&!unclosed&&!loss;
  if(complete)for(const {p,url} of missing){
    rows.push({kind:'missing',name:p.name,id:p.id,url,
      details:[detail('Fiche',p.name,'Non retrouvée sur cette page. Vérifier le nom ou la section.')]});
  }
  const note=complete?'':'Lecture partielle du bestiaire. Les absences ne sont pas signalées.';
  return {rows,scanned:cards.length,total,complete,note};
}
global.DuralasCreatures=Object.freeze({scan});
})(window);

/* Lecture de l’annuaire public et comparaison avec le registre. Aucun portrait n’est chargé ici. */
(function(global){
  'use strict';
  const forum='https://www.lemondededuralas.org/',directory=forum+'memberlist';
  const firstYear=2026,pageSize=50,maxPages=40,maxChecks=4;
  const clean=s=>String(s||'').normalize('NFC').replace(/\s+/g,' ').trim();
  const key=s=>clean(s).replace(/[’‘ʼ]/g,"'").toLocaleLowerCase('fr');
  const number=v=>/^[1-9]\d{0,8}$/.test(String(v))?String(v):'';
  const profile=id=>forum+'u'+id;
  const detail=(label,before,after)=>({label,before,after});
  function parse(html){
    if(typeof html!=='string'||!html.trim()||html.length>8*1024*1024)throw Error();
    const t=global.document.createElement('template');
    t.innerHTML=html;
    return t.content;
  }
  function avatar(raw,id){
    if(!raw||raw.length>2048||!/^((https:)?\/\/|\/[^/])/i.test(raw)||/[\s\\\x00-\x1f\x7f]/.test(raw))return '';
    try{
      const u=new URL(raw,forum);
      if(u.protocol!=='https:'||u.port||u.username||u.password||u.href.length>2048||
        !/^[a-z0-9.-]+\.[a-z][a-z0-9-]*$/i.test(u.hostname)||/\.(?:local|localhost|internal|lan|home|invalid|test)$/i.test(u.hostname))return '';
      const hosted=u.hostname==='2img.net'&&/\/avatars\/(\d+)-/.exec(u.pathname);
      if(hosted&&hosted[1]!==id)return '';
      u.hash='';
      return u.href;
    }catch{return ''}
  }
  function year(text){
    const date=key(text);
    if(/^(aujourd'hui|hier)\b/.test(date))return new Date().getFullYear();
    return Number(date.match(/\b(20\d\d)\b/)?.[1]||0);
  }
  // Le DOM referme même un tableau coupé au milieu d'une réponse. Vérifier
  // la fin du document sur la source, y compris après la dernière ligne.
  function closedPage(html){
    const raw=html.toLowerCase(),tail=raw.slice(raw.lastIndexOf('<tr'));
    return /<\/table\s*>/.test(tail)&&
      (!/<body[\s>]/.test(raw)||/<\/body\s*>/.test(tail))&&
      (!/<html[\s>]/.test(raw)||/<\/html\s*>/.test(tail));
  }
  // Un compteur explicite permet de contrôler la dernière page, de taille
  // variable. Ne jamais en déduire une adresse à interroger.
  function memberTotal(doc,rows){
    let total;
    for(const node of doc.querySelectorAll('caption,h1,h2,h3,p,div,span,td,b,strong')){
      if(rows.has(node.closest('tr'))||node.closest('script,style,template,a')||node.querySelector('table'))continue;
      const text=key(node.textContent);
      if(text.length>100)continue;
      const count=/^(?:(?:nous avons|il y a|total)\s*:?\s*)?(\d[\d ]*) (?:membres?|utilisateurs?|profils?)(?: (?:inscrits?|enregistrés?|trouvés?|au total))?\.?$/.exec(text)||
        /^(?:affichage de )?\d+ (?:à|[-–]) \d+ sur (\d[\d ]*) (?:membres?|utilisateurs?|profils?)\.?$/.exec(text)||
        /^(?:(?:nombre|total) (?:de |des |d'))?(?:membres?|utilisateurs?|profils?)(?: (?:inscrits?|enregistrés?|trouvés?))?\s*:\s*(\d[\d ]*)\.?$/.exec(text);
      if(!count)continue;
      const value=Number(count[1].replaceAll(' ',''));
      if(total!==undefined&&total!==value)return NaN;
      total=value;
    }
    return total;
  }
  function page(html){
    const doc=parse(html),entries=[],rows=new Set();
    let intact=closedPage(html);
    let last=0;
    // On utilise les numéros de page pour reconstruire les URL sur le seul domaine du forum.
    for(const a of doc.querySelectorAll('a[href*="memberlist?"]')){
      let u;
      try{u=new URL(a.getAttribute('href'),forum)}catch{continue}
      if(u.origin+'/'!==forum||u.pathname!=='/memberlist'||u.username||u.password)continue;
      const offset=Number(u.searchParams.get('start'));
      if(Number.isSafeInteger(offset)&&offset>last&&offset%pageSize===0)last=offset;
    }
    for(const a of doc.querySelectorAll('tr .avatar a[href]')){
      const href=a.getAttribute('href'),match=/^(?:\/|https:\/\/www\.lemondededuralas\.org\/)u([1-9]\d{0,8})\/?$/.exec(href);
      if(!match){intact=false;continue}
      const id=match[1],tr=a.closest('tr');
      const link=tr.querySelector('a.gen[href="/u'+id+'"],a.gen[href="'+profile(id)+'"]');
      const group=link?.querySelector('.usr_grp_clr');
      const name=clean((group||link)?.textContent);
      if(rows.has(tr)||!name)intact=false;
      rows.add(tr);
      const eligible=!!group&&!group.classList.contains('group-15')&&id!=='952';
      const cells=[...tr.children].filter(el=>el.localName==='td');
      const visit=year(cells[5]?.textContent),created=year(cells[4]?.textContent);
      entries.push({id,name:name.length<=150?name:'',eligible,visit,created,
        image:avatar(a.querySelector('img')?.getAttribute('src'),id)});
    }
    if(!entries.length||!entries.some(e=>e.name)||entries.length>pageSize)throw Error();
    // Une ligne dont le lien d'avatar a disparu échappe à la boucle ci-dessus.
    for(const table of new Set([...rows].map(row=>row.closest('table')))){
      if(!table){intact=false;continue}
      for(const field of table.querySelectorAll('.avatar,a.gen[href^="/u"],a.gen[href^="'+forum+'u"]'))
        if(!rows.has(field.closest('tr')))intact=false;
    }
    return {entries,last,intact,total:memberTotal(doc,rows)};
  }
  function readProfile(html,id){
    const doc=parse(html),titles=[...doc.querySelectorAll('title')].filter(el=>!el.closest('svg,math,template'));
    const name=titles.length===1&&/^Profil\s*-\s*(.+)$/i.exec(clean(titles[0].textContent))?.[1];
    if(!name||name.length>150)return null;
    const tabs=new RegExp('^(?:/|https://www\\.lemondededuralas\\.org/)u'+id+'(?:wall|attachments|friends|awards|contact|rpg)/?$');
    if(![...doc.querySelectorAll('a[href]')].some(a=>tabs.test(a.getAttribute('href'))))return null;
    const images=doc.querySelectorAll('table.forumline td.row1.gensmall[align="center" i] > img:first-child');
    const img=images.length===1&&images[0];
    const image=img&&key(img.getAttribute('alt'))===key(name)?avatar(img.getAttribute('src'),id):'';
    return {id,name,image,eligible:true};
  }
  function add(map,k,p){
    if(!k)return;
    if(!map.has(k))map.set(k,new Set());
    map.get(k).add(p);
  }
  function account(p,fiches){
    const sheet=fiches?.[p.id];
    if(p.forumId)return number(p.forumId);
    // L’ancienne fiche de Vahresh n’avait pas encore de champ forumId.
    if(key(sheet?.name)===key(p.name))
      return /^https:\/\/www\.lemondededuralas\.org\/u([1-9]\d{0,8})rpgsheet$/.exec(sheet?.url)?.[1]||'';
    return '';
  }
  function compare(players,sources,people,complete){
    const rows=[],byName=new Map(),byId=new Map(),seenNames=new Map(),originals=new Map();
    const report=(kind,p,live,...details)=>{
      const forumId=live?.id||p?.account||'';
      rows.push({kind,...(p?{id:p.id}:{}),name:p?.name||live.name,forumId,
        url:forumId?profile(forumId):directory,...(live?.image?{image:live.image}:{}),details});
    };
    for(const p of players){
      add(byId,p.account,p);
      for(const name of [p.name,...(p.aliases||[])])add(byName,key(name),p);
    }
    for(const p of sources)add(originals,number(p.forumId),p);
    for(const live of people.values())if(live.eligible)add(seenNames,key(live.name),live);
    let scanned=0;
    for(const p of players){
      const id=p.account,live=people.get(id);
      if(!id||byId.get(id).size!==1){
        report('review',p,null,detail('Profil',id?'N° '+id:'Non renseigné',id?'Numéro associé à plusieurs fiches':'Numéro à renseigner'));
        continue;
      }
      if(!live){
        if(complete&&![p.name,...(p.aliases||[])].some(n=>seenNames.has(key(n))))
          report('missing',p,null,detail('Profil','N° '+id,'Absent de l’annuaire public. Suppression non confirmée.'));
        continue;
      }
      if(!live.name){
        report('review',p,null,detail('Nom',p.name,'Nom illisible dans l’annuaire'));continue;
      }
      scanned++;
      // Même numéro et autre nom, y compris un ancien alias : le titulaire a pu changer.
      if(key(p.name)!==key(live.name)){
        report('identity',p,live,detail('Nom du profil n° '+id,p.name,live.name));continue;
      }
      if(!live.eligible||seenNames.get(key(live.name))?.size>1){
        report('review',p,live,detail('Identification','N° '+id,!live.eligible?'Compte hors groupe joueur':'Plusieurs comptes portent ce nom'));continue;
      }
      if(id==='909'&&p.id==='vahresh')continue;
      const refs=originals.get(id),ref=refs?.size===1?[...refs][0]:null;
      const current=avatar(p.src,id),before=ref&&key(ref.name)===key(p.name)?avatar(ref.image,id):'';
      if(!live.image){
        report('review',p,live,detail('Avatar',before||'Portrait enregistré','Image du forum non vérifiable'));continue;
      }
      if(current===live.image)continue;
      if(!before){
        report('review',p,live,detail('Avatar','Aucune adresse de référence fiable',live.image));continue;
      }
      if(before!==live.image)report('avatar',p,live,detail('Adresse de l’avatar',before,live.image));
    }
    for(const live of people.values()){
      if(!live.eligible||!live.name||byId.has(live.id))continue;
      const names=byName.get(key(live.name));
      if(names){
        if(names.size===1){
          const p=[...names][0];
          if(p.account)report('identity',p,live,detail('Profil de '+live.name,'N° '+p.account,'N° '+live.id));
        }else report('review',null,live,detail('Nom',live.name,'Plusieurs fiches possibles'));
        continue;
      }
      if(Math.max(live.visit,live.created)>0&&Math.max(live.visit,live.created)<firstYear)continue;
      if(seenNames.get(key(live.name))?.size>1){
        report('review',null,live,detail('Nom',live.name,'Plusieurs comptes portent ce nom'));continue;
      }
      report('new',null,live,detail('Joueur','Hors registre','Profil n° '+live.id));
    }
    return {rows,scanned,total:players.length};
  }
  async function scan({portraits,fiches,base=[],get,signal,progress=()=>{}}){
    const players=portraits.filter(p=>p.category==='joueur').map(p=>({...p,account:account(p,fiches)}));
    const ids=[...new Set(players.map(p=>p.account).filter(Boolean))],people=new Map();
    let last=0,complete=false,note='',tried=false,unstable=false,total;
    const check=()=>{if(signal?.aborted)throw new DOMException('Lecture annulée.','AbortError')};
    const absent=()=>ids.filter(id=>!people.has(id));
    try{
      for(let index=0;index<maxPages;index++){
        check();
        // Une lecture des archives au-delà des quatre premières pages reste séquentielle et espacée.
        if(index>=4){await new Promise(resolve=>setTimeout(resolve,300));check()}
        const start=index*pageSize;
        progress('Annuaire · page '+(index+1));
        const html=await get(directory+(start?'?mode=lastvisit&order=DESC&start='+start+'&username':''));
        check();
        const data=page(html),count=people.size;
        last=Math.max(last,data.last);
        // Une page douteuse prive toute la lecture de la preuve d'absence.
        // Les profils retrouvés restent utiles, même sur les pages suivantes.
        if(!data.intact||(start<last&&data.entries.length!==pageSize))unstable=true;
        if(data.total!==undefined){
          if(total!==undefined&&data.total!==total)unstable=true;
          total=data.total;
        }
        if(total!==undefined&&(!Number.isSafeInteger(total)||total<=last||
          (start>=last&&start+data.entries.length!==total)))unstable=true;
        for(const entry of data.entries){
          const previous=people.get(entry.id);
          if(previous){
            // Un mouvement dans le classement peut aussi avoir fait sauter une ligne.
            unstable=true;
            if(previous.name!==entry.name){previous.name='';previous.image=''}
            continue;
          }
          people.set(entry.id,entry);
        }
        if(people.size===count)throw Error();
        if(start>=last){
          // Sans compteur de fin, une page correctement fermée peut encore
          // omettre des lignes. Rester prudent au-delà des vérifications isolées.
          const missing=absent().length;
          if(total===undefined&&((!index&&data.entries.length===pageSize)||missing>maxChecks))unstable=true;
          if(missing>Math.max(5,ids.length/5))unstable=true;
          complete=true;break;
        }
        if(!unstable&&!tried&&data.entries.at(-1).visit>0&&data.entries.at(-1).visit<firstYear){
          // Au-delà des dernières visites du périmètre, vérifier directement les rares anciens connus.
          // Si l'identité de l'un d'eux reste incertaine, terminer la lecture de l'annuaire.
          const pending=absent();
          if(pending.length<=maxChecks){
            tried=true;
            const checked=[];
            for(const id of pending){
              check();progress('Annuaire · vérification du profil n° '+id);
              let entry;
              try{entry=readProfile(await get(profile(id)),id)}catch{check()}
              check();
              if(!entry)break;
              checked.push(entry);
            }
            if(checked.length===pending.length){
              for(const entry of checked)people.set(entry.id,entry);
              complete=true;break;
            }
          }
        }
      }
    }catch{
      // L’expiration d’une page lève aussi AbortError. Seul l’arrêt demandé annule le relevé.
      check();
      if(!people.size)throw Error('Annuaire public indisponible. Réessaie dans un instant.');
    }
    check();
    if(unstable)complete=false;
    if(!complete)note='Lecture partielle de l’annuaire. Les absences ne sont pas évaluées.';
    return {...compare(players,base,people,complete),complete,note};
  }
  global.DuralasAnnuaire=Object.freeze({scan});
})(window);

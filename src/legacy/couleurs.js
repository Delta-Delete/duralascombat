  // Dernier recours après refus du lecteur ordinaire. Chaque triplet doit
  // porter trois lignes consécutives de statistiques vérifiables.
  function readColoredArchives(root){
    if(!archiveContext(root))return 0;
    repairStyxArchive(root);
    const kanaan=root.querySelector('div[align="center"] strong')?prepareKanaan(root):null;
    const marineTitle=readMaritimeHeading(root);
    const rival=ritournelleOpponent(root);
    const purifiers=archiveHas(root,'purificateurs'),rescue=archiveHas(root,'sauvetageTheodred');
    const oldStyle=archiveHas(root,'taillesAnciennes'),companion=archiveHas(root,'compagnonFaustus');
    const clocks=archiveHas(root,'partitionsYuli'),deer=archiveHas(root,'daimsMorts');
    const hasBonus=purifiers||rescue||companion||['guivreColoree','duelStyx','partitionHoly','cartesAlrun'].some(tag=>archiveHas(root,tag));
    const hasExample=!!root.querySelector('dl.codebox:not(.spoiler),pre.code');
    const doc=root.ownerDocument;
    const exactValue=(s,kind)=>{
      s=s.trim();
      if(kind==='vitalité'&&(ko(s)||/^\d+\s+vies?$/i.test(s)))return true;
      return /^[-−+]?\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?%?(?:\s*\(\s*[-−+]?\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?\s*\))?$/.test(s);
    };
    const text=nodes=>nodes.map(n=>n.textContent).join('');
    const clean=(n,skill=false)=>n.nodeType===3?!rawProtected?.has(n):n.nodeType===1&&
      is(n,'strong,b,span,font,em,i,u,small,s,strike,del,a,br')&&
      (!concealed(n,root,true)||skill&&!displayHidden(n)&&/^text-decoration\s*:\s*line-through;?$/i.test(n.getAttribute("style")||"")&&!n.closest('[hidden],[inert],[aria-hidden="true"]'))&&!n.matches(excluded)&&
      Array.from(n.attributes).every(a=>(/^(?:class|color|style|href|rel|target|title|data-id)$/.test(a.name)&&
        !/url\s*\(|expression\s*\(|javascript:|vbscript:/i.test(a.value))||
        is(n,'a.mentiontag')&&/^\/u\d+(?:rpg)?$/.test(n.getAttribute('href')||'')&&a.value===''&&/^[\p{L}'-]{1,30}$/u.test(a.name)&&!/^on/i.test(a.name))&&
      (!is(n,'a')||/^(?:https?:\/\/|\/u\d+(?:rpg)?(?:[?#]|$)|#)/i.test(n.getAttribute('href')||''))&&
      Array.from(n.childNodes).every(c=>clean(c,skill));
    const safeSkill=n=>clean(n,true);
    const protectedBlock='[hidden],[inert],[aria-hidden="true"],.quote,.quotecontent,blockquote,q,.spoiler,.spoiler_content,.codebox,code,pre,.signature,.signature_div,.post-signature,s,strike,del,.blur';
    const visible=n=>active(n)&&!concealed(n,root)&&!n.closest(protectedBlock);
    const blocks=[root,...Array.from(root.children).filter(n=>is(n,'div,center')&&!n.attributes.length&&visible(n))];
    function lines(block){
      const out=[];let nodes=[];
      function end(){out.push({nodes,text:text(nodes).trim(),block});nodes=[]}
      for(const n of block.childNodes){
        if(line(n)){end();continue}
        if(is(n,'div,center,ul,ol,dl,hr,table,p,section,article,.clear')||n.nodeType===1&&n.matches(protectedBlock)){
          if(nodes.length)end();nodes=[n];end();continue;
        }
        nodes.push(n);
      }
      if(nodes.length)end();
      return out;
    }
    // Un titre JcJ doit désigner les deux combattants, dans l'ordre et de
    // part et d'autre d'une séparation visible. Le sigle seul ne suffit pas.
    const jcjTitle=s=>/^\[jcj\]\s*([^<>\[\]:]{1,100})\s+contre\s+([^<>\[\]:]{1,100})$/i.exec(s);
    // Quelques duels écrivent seulement les deux noms et le tour dans le titre.
    const shortDuel=/^([^<>:\[\]\n]{1,70})\s+vs\s+([^<>:\[\]\n]{1,70})\s+[-–—]\s+tour\s*\d{1,3}$/i;
    function title(row){
      if(!row||row.nodes.length!==1)return null;
      const n=row.nodes[0],s=row.text;
      if(archiveMarkers.startsDuel(n)&&newFormatAllowed(root))return n;
      if(!is(n,archiveMarkers.titleSelector)||!visible(n)||!visibleMarker(n,root)||
         n.querySelector('img,ul,ol,li,form,script,style,.bestiaire-fiche')||s.length>200||
         /\bbestiaire\b/i.test(s))return null;
      const prefix=/^(?:\[[^\]\n]{1,30}\]\s*)*(?:début du combat|combat\b|duel\b|capture\b|tour\s*\d+\b)|^\[(?:capture|duel|combat|pnj|entraînement)\]/i;
      if(purifiers&&is(n,'div[align="center"]')&&/^[456]ème tour du combat Harzhan & Azura Khayla - Les Purificateurs$/.test(s))return n;
      if(rescue&&is(n,'div.titrerace')&&s==='Sauvetage de Théodred')return n;
      return n===marineTitle||prefix.test(s)||is(n,'div[align="center"]')&&shortDuel.test(s)&&newFormatAllowed(root)||is(n,'.titre,.titrerace')&&(isCombatTitle(s)||jcjTitle(s))?n:null;
    }
    const labelKind=s=>/^vitesse\s*:\s*$/i.test(s)?'vitesse':/^dégâts?\s*:\s*$/i.test(s)?'dégâts':'';
    // Une variante orthographique ou un point-virgule ne vaut que si la
    // classe ou la couleur de la valeur confirme la mesure, sans ambiguïté.
    const variantLabel=(s,kind)=>kind==='vitesse'?/^(?:vitese\s*[:;]|vitesse\s*;)$/i.test(s):
      kind==='dégâts'&&/^(?:dégats?\s*[:;]|dégâts?\s*;)$/i.test(s);
    const archiveName=s=>s.replace(/^\[b\s*([^\[\]]{1,100})\[\/b\]$/i,'$1').trim();
    const nameOK=s=>{const check=s.replace(/\(corps? réceptacle\s*:\s*[^()]{1,75}\)/gi,'(réceptacle)');return s.length>0&&s.length<=120&&/[\p{L}]/u.test(s)&&
      !/^(?:vitalité|vitesse|dégâts?|aura|absorption|soins?|bonus|capacités?|butins?|effets?|spécialisation|joueurs?|ennemis?|équipe|equipe)\b/i.test(s)&&
      !siegeEngine(s)&&!/[<>:\[\]\n]/.test(check);};
    function field(row,kind){
      if(!row||!row.nodes.length||!row.nodes.every(n=>clean(n))||row.text.length>260)return null;
      const numericLayer=n=>{
        const parts=Array.from(n.childNodes).filter(c=>c.nodeType!==3||c.data.trim());
        return parts.every(c=>c.nodeType===3||line(c)&&!c.attributes.length&&c===n.lastChild)||
          parts.length===1&&is(parts[0],'strong,b,span')&&(!parts[0].attributes.length||
            is(parts[0],'span[style]')&&parts[0].attributes.length===1&&
            /^font-size:\s*(?:1[0-9]|2[0-4])px;\s*line-height:\s*normal;?$/i.test(parts[0].getAttribute('style')))&&
          Array.from(parts[0].childNodes).every(c=>c.nodeType===3);
      };
      // Deux anciennes palettes sont documentées sur ces seuls tours.
      const historic=color=>kind==='vitesse'&&color==='#cc9900'&&deer||
        kind==='vitalité'&&color==='#009933'&&companion;
      const known=Array.from(row.nodes).map((n,i)=>({n,i,kind:stat(n),color:is(n,'font[color]')?n.getAttribute('color').toLowerCase():''})).filter(v=>v.kind||v.color&&(archiveMarkers.knownColor(v.color)||historic(v.color)));
      // At most one value-bearing element; note markup may not masquerade as another stat.
      let prefix='',value='',after=[],typed=false,source=null,lead=[];
      let matches=known.filter(v=>(v.kind===kind||!v.kind&&(archiveMarkers.hasColor(kind,v.color)||historic(v.color)||
        kind==='vitalité'&&archiveMarkers.hasColor('dégâts',v.color)&&(/^(?:0|0\s+vies?)$/i.test(v.n.textContent.trim())||ko(v.n.textContent))))&&
        exactValue(kind==='dégâts'?v.n.textContent.replace(/(\d)[ \u00a0\u202f](?=%)/,'$1'):v.n.textContent,kind)&&numericLayer(v.n));
      let mismatch=false;
      if(!matches.length&&kind!=='vitalité'&&known.length===1&&known[0].color&&!known[0].kind&&
         exactValue(known[0].n.textContent,kind)&&numericLayer(known[0].n)&&
         labelKind(text(row.nodes.slice(0,known[0].i)).trim())===kind){
        matches=known;mismatch=true;
      }
      if(matches.length===1){
        const {n,i}=matches[0];
        lead=row.nodes.slice(0,i);prefix=text(lead).trim();value=n.textContent.trim();source=n;typed=!mismatch;
        const suffix=row.nodes.slice(i+1);
        if(suffix.length&&text(suffix).trim()){
          const t=text(suffix).trim();
          // Un calcul publié et sa valeur temporaire sont deux annotations
          // distinctes de la même attaque. Garder les deux sans les évaluer.
          const calculation=kind==='dégâts'&&/^\(\d{1,8}\s*[+−-]\s*\d{1,8}\)/.exec(t);
          if(calculation&&is(suffix.at(-1).nextSibling,protectedBlock))return null;
          const pair=calculation&&typed&&known.length===1&&newFormatAllowed(row.block)&&
            suffix.every(n=>n.nodeType===3)&&/^\s*\(\d{1,8}\s+jusqu['’]au T\d{1,3}\)$/i.test(t.slice(calculation[0].length));
          if(!pair&&!(marineTitle&&marineSuffix(root,kind,prefix,t))&&!/^(?:\([^()]{1,110}\)|\[[^\[\]]{1,70}\]|[-+−]\s*\d[\d .,]*%?(?:\s*\/\s*t(?:our)?)?)\s*$/iu.test(t)&&
             !(kind==='vitalité'&&/^(?:miasme\s*:\s*[-−]\s*\d{1,8}\s*\/\s*t(?:our)?\.?|empoisonné\s*[-–—:]\s*perd\s+\d+\s*(?:de vitalité\s*)?\/\s*t(?:our)?|ressuscitée? par (?:la |le |l['’])?[\p{L}’' -]{1,55}|perdra\s+\d+\s+de vie [aà] la fin du tour)$/iu.test(t)))return null;
          if(suffix.some(v=>v.nodeType===1&&v.querySelector?.('br,div,ul,li,dl,script,form')))return null;
          after=suffix.map(archiveCopy);
        }
      }else if(!matches.length&&!known.length){
        // An explicitly written death or one uncoloured numeric line can be
        // admitted only alongside two other typed, valid lines.
        const m=/^(.{1,130}:)\s*([^:]*)$/u.exec(row.text);
        if(!m||!exactValue(m[2],kind))return null;
        prefix=m[1].trim();value=m[2];lead=row.nodes.slice();
      }else return null;
      const repeated=kind==='vitalité'&&typed&&is(source,'font[color]')&&lead.length===1&&lead[0].nodeType===3&&
        /^Uma\s*:\s*Uma\s*:$/.test(prefix)&&archiveHas(root,'umaRepetee');
      if(repeated)prefix='Uma :';
      if(kind==='vitalité'){
        if(!/:\s*$/.test(prefix)&&(!rival||source!==rival)||!nameOK(archiveName(prefix.replace(/\s*:\s*$/,'').trim())))return null;
      }else if(labelKind(prefix)!==kind){
        if(hasExample||!typed||known.length!==1||!variantLabel(prefix,kind))return null;
      }
      const val=doc.createElement('strong');
      val.className=source&&stat(source)===kind?source.className:kind;
      val.textContent=value;
      const label=doc.createElement('span');label.className='bestiaire-champ';label.textContent=kind==='vitesse'?'Vitesse':'Dégâts';
      return {kind,val,label,after,typed,source,prefix,lead,mismatch,repeated};
    }
    function makeName(h){
      let display=archiveName(h.prefix.replace(/\s*:\s*$/,'').trim());
      const name=doc.createElement('strong');
      const original=h.lead.find(n=>is(n,'strong[class]')&&trim(n.textContent)===trim(display));
      name.className=original&&bareName(original)?original.className:'personnage';
      if(kanaan?.enemies.has(h.lead[0]))name.className='bestiaire-nom';
      // Le profil peut être entouré d'une balise de race ou d'une emphase.
      // L'identité repose toujours sur le texte, jamais sur le numéro de profil.
      const mentions=h.lead.flatMap(n=>is(n,'a.mentiontag')?[n]:Array.from(n.querySelectorAll?.('a.mentiontag')||[]))
        .filter(n=>n.textContent.trim()===display&&/^(?:https:\/\/www\.lemondededuralas\.org)?\/u\d+(?:rpg)?(?:[?#]|$)/i.test(n.getAttribute('href')||''));
      const link=mentions.length===1&&mentions[0];
      if(link)name.append(archiveCopy(link));
      else name.textContent=display;
      const archiveKey=link&&/^@[^@]+$/.test(display)?key(display.slice(1)):undefined;
      const colored=h.lead.find(n=>is(n,'font[color]')&&n.attributes.length===1&&/^#[a-f0-9]{6}$/i.test(n.getAttribute('color'))&&
        n.childNodes.length===1&&is(n.firstChild,'strong,b')&&!n.firstChild.attributes.length&&!n.firstChild.children.length&&
        n.textContent.trim()===display);
      return {name,archiveKey,colored};
    }
    const capPrefix=/^\s*(?:bonus|capacités? spéciales?)\s*:\s*/i;
    const isCap=row=>row&&capPrefix.test(row.text);
    function canList(n){
      return is(n,'ul,ol')&&!n.attributes.length&&n.children.length&&
        Array.from(n.childNodes).every(t=>blank(t)||line(t)||is(t,'li')&&legacyPlainItem(t)&&
          Array.from(t.childNodes).every(safeSkill))&&
        !n.querySelector('.vitalité,.vitesse,.dégâts,.bestiaire-champ,.titre,.titrerace,.combat-séparation,.bestiaire-séparation');
    }
    const {confirmedDuel,wrappedDuel,plainColored,crossedGroup,archiveLines,duelSides,archiveHealth,numberedAlly}=coloredLines({
      root,doc,text,clean,safeSkill,visible,lines,title,nameOK,field,isCap,makeName,oldAbilityTail
    });
    const writtenPowers=coloredPowers({safeSkill,title,capLabel,archiveHealth});
    const extraBonus=coloredBonuses({doc,safeSkill,title,capLabel,capPrefix,isCap,canList,oldAbilityTail,archiveHealth});
    function oldAbilityTail(seq,index,rowEnd){
      let last=rowEnd,partial=false;
      const list=seq[index]?.nodes.length===1&&seq[index].nodes[0];
      if(canList(list))return {last:list,list,label:capLabel(),none:false};
      const first=seq[index];
      if(first&&/^\s*(?:bonus|capacités? spéciales?)\s*:\s*$/i.test(first.text)&&
         first.nodes.every(safeSkill)&&seq[index+1]?.nodes.length===1&&canList(seq[index+1].nodes[0]))
        return {last:seq[index+1].nodes[0],list:seq[index+1].nodes[0],label:capLabel(),none:false};
      // Un exemple cité ou masqué qui suit la fiche n'est pas son bonus.
      if(first?.nodes.length===1&&(is(list,'blockquote,q,pre,code,.quote,.quotecontent')||displayHidden(list)))
        return {last,none:true};
      // L’ancien éditeur indente parfois les italiques avec des espaces insécables.
      const firstContent=first?.nodes.find(n=>n.nodeType!==3||n.data.trim());
      const implicit=!!first&&is(firstContent,'i,em')&&/^[^:]{1,100}:\s*\S/u.test(first.text)&&first.nodes.every(safeSkill);
      if(!isCap(first)&&!implicit)return {last,none:true,partial:!!(first?.text&&
        !title(first)&&!archiveHealth(first)&&/^[^:]{1,90}:\s*\S/.test(first.text)&&
        !/^(?:vitesse\s+d|vitesse\s+du|vitesse\s+des|équipe|equipe|joueurs?|ennemis?|butins?)/i.test(first.text))};
      const underline=first.sideLabel;
      if(!implicit&&!underline&&(firstContent?.nodeType!==3||!capPrefix.test(firstContent.data)))return {last,none:true,partial:true};
      const residual=first.text.replace(capPrefix,'').trim();
      if(marker(residual)&&residual)return {last:first.nodes.at(-1),none:true};
      const rows=[];let j=index;
      for(;j<seq.length&&seq[j].text;j++){
        const row=seq[j];
        if(title(row)||archiveHealth(row)||/^(?:vitesse\s+d|vitesse\s+du|vitesse\s+des|équipe|equipe|joueurs?|ennemis?|butins?)\b/i.test(row.text)||
           /^[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$/i.test(row.text))break;
        if(!row.nodes.every(safeSkill)||row.text.length>1800||j-index>=24){partial=true;break;}
        const contents=row.nodes.map(archiveCopy);
        if(j===index&&underline){
          contents.shift();
          if(contents[0]?.nodeType===3)contents[0].data=contents[0].data.replace(/^\s*:\s*/,'');
        }else if(j===index&&!implicit){
          // Le titre peut suivre plusieurs nœuds de texte exclusivement blancs.
          const prefix=contents[first.nodes.indexOf(firstContent)];
          prefix.data=prefix.data.replace(capPrefix,'');
        }
        const t=text(contents).trim();
        if(!t){if(j===index){last=row.nodes.at(-1);continue}break;}
        // Continuations must look like an explicit ability, never a free RP line.
        if(j!==index&&!/^[^:]{1,100}:\s*\S/u.test(t)&&!is(row.nodes[0],'i,em,span,s,strike,del')){partial=true;break}
        const li=doc.createElement('li');
        // A historical line without an explicit class is a basic capability.
        // Keep barring and status wording as published; do not infer immunity.
        li.append(...contents);
        const state=/[\[{]\s*(utilisé(?:e)?|bloqué(?:e)?(?: par [^\]}]{1,60})?|inacti(?:f|ve)|imblocable)\s*[\]}]\s*$/i.exec(t)?.[1]?.toLowerCase();
        if(state)li.className='capacité_spéciale '+(state.startsWith('utilis')?'utilisée':state.startsWith('bloqu')?'bloquée':state.startsWith('inacti')?'inactive':'imblocable');
        else if(spentActivation(li.childNodes))li.className='capacité_spéciale utilisée';
        else if(li.querySelector(strike)||li.querySelector('[style*="line-through"]'))li.className='fdc-archive-unclassified';
        rows.push(li);last=row.nodes.at(-1);
      }
      if(partial)return {last:rowEnd,none:true,partial:true};
      if(!rows.length)return {last,none:true};
      const ul=doc.createElement('ul');ul.append(...rows);
      return {last,list:ul,label:capLabel(),none:false};
    }
    function abilityTail(seq,index,rowEnd){
      if(kanaan){const power=kanaanPower(seq,index,rowEnd,safeSkill,capLabel,kanaan);if(power)return power}
      const legacy=hasBonus&&historicalBonus(root,seq,index,safeSkill,capLabel,canList)||
        writtenPowers(seq,index,rowEnd)||extraBonus(seq,index);
      if(legacy)return legacy;
      const old=oldAbilityTail(seq,index,rowEnd);
      if(!old.partial)return old;
      const battle=exactTurn(root,'bonusBataille'),dart=exactTurn(root,'bonusDartiques'),
        khali=exactTurn(root,'bonusKhali');
      const previous=oldStyle||clocks||companion?key(seq[index-3]?.text||''):'';
      const faustus=oldStyle&&/^faustus fortuna \(compagnon de styx\) *:/.test(previous)||
        companion&&/^faustus fortuna \{compagnon de styx\} *:/.test(previous);
      const yuli=(oldStyle||clocks)&&/^yuli sibly *:/.test(previous);
      if(!battle&&!dart&&!khali&&!faustus&&!yuli)return old;
      const rows=[],opaque=[],interstitial=[];let last=rowEnd,j=index,first=seq[j],explicit=false;
      const spoiler=r=>r?.nodes.length===1&&oldBonusSpoiler(r.nodes[0]);
      const limit=r=>!r||!r.text||!!title(r)||!!archiveHealth(r)||/^(?:vitesse\s+d|vitesse\s+du|vitesse\s+des|équipe|equipe|joueurs?|ennemis?|butins?)\b/i.test(r.text)||/^[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$/i.test(r.text)||/^[-–—*_=]{3,}$/.test(r.text)||/^\[$/.test(r.text);
      if(battle&&spoiler(first)&&/^apparence/i.test(first.nodes[0].firstElementChild.textContent)){
        opaque.push(first.nodes[0]);interstitial.push(first.nodes[0]);last=first.nodes[0];first=seq[++j];
      }
      if(!first)return old;
      if(isCap(first)&&first.nodes[0]?.nodeType===3&&capPrefix.test(first.nodes[0].data))explicit=true;
      if(!explicit&&!dart)return old;
      for(let k=0;k<40&&j<seq.length;k++,j++){
        const row=seq[j];
        if(spoiler(row)){
          if(!battle||!/^rapidité|^(?:liste des )?partitions|^effets?/i.test(row.nodes[0].firstElementChild.textContent.trim()))return old;
          const sp=row.nodes[0];opaque.push(sp);last=sp;
          if(/^effets?/i.test(sp.firstElementChild.textContent.trim())&&rows.length)rows.at(-1).parts.push(sp);
          else rows.push({note:true,parts:[sp]});
          continue;
        }
        if(limit(row))break;
        if(!row.nodes.every(safeSkill)||row.text.length>1800)return old;
        const contents=row.nodes.map(archiveCopy);if(j===index||j===index+1&&interstitial.length&&isCap(row)){
          if(explicit&&contents[0].nodeType===3)contents[0].data=contents[0].data.replace(capPrefix,'');
        }
        const t=text(contents).trim();last=row.nodes.at(-1);
        if(!t&&explicit)continue;
        if(!explicit&&dart&&!/^(?:Reine pondeuse|Drain de vie(?: royal)?)\s*:/i.test(t))return old;
        // L'intitulé de talent reste affiché dans sa couleur et dans sa position.
        const talent=explicit&&rows.length&&is(contents[0],'font[color]')&&
          /^\[talent caché\]$/i.test(contents[0].textContent.trim())&&is(contents[2],'i,em');
        // Le dé du compagnon et le délai de la partition ne sont pas
        // des capacités supplémentaires. Exiger leur rubrique et leur porteur.
        const note=rows.length===2&&faustus&&key(t)==='lance le dé vampire.'&&
          /^tarot de märe seille *:/.test(key(seq[j-1].text))||
          yuli&&(rows.length===2&&key(t)==="- beat'hoven dans 5 tours."&&/^virtuose *:/.test(key(seq[j-1].text))||
          clocks&&rows.length===3&&key(t)==="- beat'hoven dans 3 tours."&&/^virtuose *:/.test(key(seq[j-1].text))&&
          /^rapidité *:/.test(key(seq[j-2].text))||
          clocks&&rows.length===4&&rows[3].note&&key(t)==='- ablution dans 6 tours.');
        const a=note?{note:true}:oldBonusEntry(talent?t.slice(contents[0].textContent.length).trim():t,spoiler(seq[j+1]));
        if(!a)return old;
        rows.push({...a,parts:contents});
      }
      if(!limit(seq[j])||!rows.length&&!opaque.length)return old;
      if(faustus||yuli){
        const note=rows[2]?.note&&rows.length<=4||clocks&&rows.length===5&&rows[3]?.note&&rows[4]?.note;
        if(!note||!(faustus?/^bonus *: *infernal *:/:/^bonus *: *télépathie *:/).test(key(first.text)))return old;
      }
      return {last,none:!rows.length,rows,label:capLabel(),partial:false,opaque,interstitial};
    }
    function capLabel(){const n=doc.createElement('span');n.className='bestiaire-champ';n.textContent='Capacités spéciales';return n;}
    // Les bonus d'attaque intitulés « Vitesse » ne sont pas un champ de fiche.
    const speedLine=s=>/^vitesse\s*:/i.test(s)&&!/^vitesse\s*:\s*(?:peut (?:attaquer|lancer|taper)|attaque|tape)\s+(?:deux|2)\s+(?:fois|dés)\b/i.test(s);
    const rows=[],headings=new Set(),counts={speed:0,damage:0};
    for(const block of blocks){
      const seq=duelSides(archiveLines(block));let proof=null;
      const pair=wrappedDuel(seq);
      if(pair){
        rows.push(...pair);
        headings.add(pair[0].archiveHeading);
        continue;
      }
      const firstProof=seq.findIndex(r=>title(r));
      if(firstProof>=0)for(const r of seq.slice(firstProof+1)){
        // Le textContent d'un ensemble barré commence aussi par « Vitesse ».
        // Compter ses vraies lignes une seule fois, même si le groupe est refusé.
        const bar=crossedGroup(r);
        for(const row of bar?lines(bar):[r]){
          if(speedLine(row.text)||/^(?:vitese\s*[:;]|vitesse\s*;)\s*[-+−\d]/i.test(row.text))counts.speed++;
          if(/^dégâts?\s*:/i.test(row.text)||/^(?:dégats?\s*[:;]|dégâts?\s*;)\s*[-+−\d]/i.test(row.text))counts.damage++;
        }
      }
      for(let i=0;i<seq.length;i++){
        const row=seq[i],heading=title(row);
        if(heading){proof=heading;continue;}
        if(!proof||!row.text)continue;
        const hp=archiveHealth(row);if(!hp)continue;
        let a=seq[i+1],b=seq[i+2],crossed=null,crossTail=null;
        if(!a)continue;
        const shell=a.nodes[0],bar=crossedGroup(a);
        if((ko(hp.val.textContent)||/^0(?:\s+vies?)?$/.test(hp.val.textContent))&&is(bar,strike)&&!bar.attributes.length){
          const sub=lines(bar);
          if(sub.length<2)continue;
          a=sub[0];b=sub[1];crossTail=abilityTail(sub,2,b.nodes.at(-1));
          const lastIndex=sub.findIndex(r=>r.nodes.includes(crossTail.last));
          if(crossTail.partial||lastIndex<0||sub.slice(lastIndex+1).some(r=>r.text))continue;
          crossed=shell;
          if(crossTail.list){
            // Conserver la liste barrée dans le HUD et laisser la source intacte.
            const copy=archiveCopy(crossTail.list);
            for(const li of copy.querySelectorAll(':scope > li')){
              const bar=doc.createElement('s');bar.append(...Array.from(li.childNodes));li.append(bar);
            }
            crossTail.list=copy;
          }
        }
        if(!b)continue;
        const speed=field(a,'vitesse')||field(b,'vitesse'),damage=field(a,'dégâts')||field(b,'dégâts');
        if(!speed||!damage||Number(hp.typed)+Number(speed.typed)+Number(damage.typed)<2&&!numberedAlly(hp,speed,damage,seq,i)||
           !(field(a,'vitesse')&&field(b,'dégâts')||field(a,'dégâts')&&field(b,'vitesse')))continue;
        // Un triplet moderne ne suffit pas à justifier cette reprise.
        const colored=[hp,speed,damage].some(f=>is(f.source,'font[color]'));
        // Une tourelle arrêtée complète un combat déjà établi. Deux machines
        // isolées ne doivent pas suffire à déclencher le lecteur.
        if(hp.offline&&(!is(proof,'div[align="center"]')||!/^\[PNJ\]\s*Combat\b/i.test(proof.textContent.trim())||
           rows.filter(r=>r.archiveHeading===proof&&!r.auxiliary).length!==2||
           !plainColored(a,speed)||!plainColored(b,damage)))continue;
        const underlined=[a,b].some(r=>r.nodes.some(n=>is(n,'u')&&/^(?:vitesse|dégâts?)$/i.test(trim(n.textContent))));
        if(!colored&&!underlined&&![hp,speed,damage].every(f=>!!f.source&&stat(f.source)===f.kind))continue;
        const end=b.nodes.at(-1),tail=crossed?{...crossTail,last:crossed}:abilityTail(seq,i+3,end);
        const nodes=range(hp.start||row.nodes[0],tail.last);
        if(!nodes.length||unsafe(nodes)||nodes.some(n=>n.nodeType===1&&n.matches(protectedBlock)&&!tail.opaque?.includes(n)))continue;
        const name=makeName(hp);
        rows.push({...name,archiveSide:row.side,health:hp,fields:[speed,damage],nodes,parents:crossed&&tail.interstitial?.length?[bar]:[],
          retired:hp.offline,auxiliary:hp.offline,
          out:!!crossed||hp.death||ko(hp.val.textContent),
          none:tail.none,list:tail.list,label:tail.label,rows:tail.rows,interstitial:tail.interstitial,partial:tail.partial,archiveHeading:proof,legacyWitness:colored||underlined});
        headings.add(proof);i+=crossed?1:2;
      }
    }
    if(kanaan&&rows.length!==4)return 0;
    if(rows.length<2||!rows.some(r=>r.legacyWitness)||rival&&!ritournelleBonuses(rows,rival))return 0;
    if(rescue&&!confirmedRescue(rows,headings))return 0;
    for(const h of headings){
      const duel=jcjTitle(h.textContent.trim());
      if(duel&&!confirmedDuel(h,duel,rows))return 0;
      const names=h.nodeType===3?archiveMarkers.duelNames(h.textContent.trim()):
        is(h,'div[align="center"]')&&shortDuel.exec(h.textContent.trim());
      if(names){
        const pair=rows.filter(r=>r.archiveHeading===h);
        if(pair.length!==2||key(names[1])===key(names[2])||pair.some(r=>r.nodes[0].parentNode!==h.parentNode)||
           pair.some((r,i)=>{
             const full=key(r.name.textContent),given=key(names[i+1]);
             return full!==given&&!(i===0&&h.nodeType===1&&full.startsWith(given+' '));
           })||!range(pair[0].nodes.at(-1),pair[1].nodes[0]).some(n=>
              (n.nodeType===3?!rawProtected?.has(n):is(n,'span')&&!n.children.length&&visibleMarker(n,root))&&
              /^[-–—]*\s*versus\s*[-–—]*$/i.test(n.textContent.trim())))return 0;
      }
    }
    // Some historical turns have several snapshots. Never combine or recalculate
    // teams, and never move the original speed summaries or separators.
    if(counts.speed>rows.length||counts.damage>rows.length||rows.some(r=>r.partial))partialArchives.add(root);
    try{
      const used=new Set();
      for(const r of rows)for(const n of r.nodes){
        if(used.has(n)||!root.contains(n)||Array.from(used).some(x=>x.contains(n)||n.contains(x))){restore(root);return 0}
        used.add(n);
      }
      const cards=rows.map(buildArchive);
      for(const [i,row] of rows.entries())if(row.health?.repeated)cards[i].dataset.fdcDuplicatePrefix='1';
      recognizeZeroKO(cards,false);
      for(const h of headings){
        if(jcjTitle(h.textContent.trim()))decorate(h,'data-fdc-title');
        else if(is(h,'.titre,div[align="center"]'))decorateTitle(h,cards);
      }
      for(const block of blocks)for(const sep of block.children){
        if((opposition(sep)||is(sep,'div[align="center"]'))&&visibleMarker(sep,root)&&simpleRule(sep)&&
           /^[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$/i.test(sep.textContent.trim())&&
           cards.some(c=>c.parentElement===block&&(c.compareDocumentPosition(sep)&4))&&
           cards.some(c=>c.parentElement===block&&(c.compareDocumentPosition(sep)&2))){
          if(decorate(sep,'data-fdc-versus'))compactEdges(sep);
        }
      }
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }


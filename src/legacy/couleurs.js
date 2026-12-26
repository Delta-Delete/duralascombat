  // Archive reader. This is a last resort, after the ordinary parser has refused
  // a post. It consumes only three consecutive, independently attested stat lines.
  function readColoredArchives(root){
    if(root.querySelector('.ny-carte-tcg,.ny-carte-front,.ny-carte-back,.FdCBase,.FdCVahresh,.CV56,.dr56,.bestiaire-fiche,.blur,[data-fdc-ignore]')||
       /\[quote(?:=|\])|\[spoiler(?:=|\])/i.test(root.textContent))return 0;
    const doc=root.ownerDocument;
    const colors={
      'vitalité':new Set(['green','#009900','#00cc00','#006600','#336600']),
      'vitesse':new Set(['orange','#ffcc00','#ff9933','#cc6600']),
      'dégâts':new Set(['red','#ff0000','#ff3300'])
    };
    const exactValue=(s,kind)=>{
      s=s.trim();
      if(kind==='vitalité'&&(ko(s)||/^\d+\s+vies?$/i.test(s)))return true;
      return /^[-−+]?\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?%?(?:\s*\(\s*[-−+]?\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?\s*\))?$/.test(s);
    };
    const text=nodes=>nodes.map(n=>n.textContent).join('');
    const clean=(n,skill=false)=>n.nodeType===3||n.nodeType===1&&
      is(n,'strong,b,span,font,em,i,u,small,s,strike,del,a,br')&&
      (!concealed(n,root)||skill&&/^text-decoration\s*:\s*line-through;?$/i.test(n.getAttribute("style")||"")&&!n.closest('[hidden],[inert],[aria-hidden="true"]'))&&!n.matches(excluded)&&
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
    function title(row){
      if(!row||row.nodes.length!==1)return null;
      const n=row.nodes[0],s=row.text;
      if(!is(n,'.titre,.titrerace,div[align="center"],center,font[color]')||!visible(n)||
         n.querySelector('img,ul,ol,li,form,script,style,.bestiaire-fiche')||s.length>200||
         /\bbestiaire\b/i.test(s))return null;
      const prefix=/^(?:\[[^\]\n]{1,30}\]\s*)*(?:début du combat|combat\b|duel\b|capture\b|tour\s*\d+\b)|^\[(?:capture|duel|combat|pnj|entraînement)\]/i;
      return prefix.test(s)||is(n,'.titre,.titrerace')&&combatTitle.test(s)?n:null;
    }
    const labelKind=s=>/^vitesse\s*:\s*$/i.test(s)?'vitesse':/^dégâts?\s*:\s*$/i.test(s)?'dégâts':'';
    const archiveName=s=>s.replace(/^\[b\s*([^\[\]]{1,100})\[\/b\]$/i,'$1').trim();
    const nameOK=s=>{const check=s.replace(/\(corps? réceptacle\s*:\s*[^()]{1,75}\)/gi,'(réceptacle)');return s.length>0&&s.length<=120&&/[\p{L}]/u.test(s)&&
      !/^(?:vitalité|vitesse|dégâts?|aura|absorption|soins?|bonus|capacités?|butins?|effets?|spécialisation|joueurs?|ennemis?|équipe|equipe)\b/i.test(s)&&
      !/\b(?:engin de siège|trébuchet|catapulte|baliste)\b/i.test(s)&&!/[<>:\[\]\n]/.test(check);};
    function field(row,kind){
      if(!row||!row.nodes.length||!row.nodes.every(n=>clean(n))||row.text.length>260)return null;
      const numericLayer=n=>{
        const parts=Array.from(n.childNodes).filter(c=>c.nodeType!==3||c.data.trim());
        return parts.every(c=>c.nodeType===3||line(c)&&!c.attributes.length&&c===n.lastChild)||
          parts.length===1&&is(parts[0],'strong,b,span')&&!parts[0].attributes.length&&
          Array.from(parts[0].childNodes).every(c=>c.nodeType===3);
      };
      const known=Array.from(row.nodes).map((n,i)=>({n,i,kind:stat(n),color:is(n,'font[color]')?n.getAttribute('color').toLowerCase():''})).filter(v=>v.kind||v.color&&Object.values(colors).some(c=>c.has(v.color)));
      // At most one value-bearing element; note markup may not masquerade as another stat.
      let prefix='',value='',after=[],typed=false,source=null,lead=[];
      let matches=known.filter(v=>(v.kind===kind||!v.kind&&(colors[kind].has(v.color)||
        kind==='vitalité'&&colors['dégâts'].has(v.color)&&(/^(?:0|0\s+vies?)$/i.test(v.n.textContent.trim())||ko(v.n.textContent))))&&
        exactValue(v.n.textContent,kind)&&numericLayer(v.n));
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
          if(!/^(?:\([^()]{1,110}\)|\[[^\[\]]{1,70}\]|[-+−]\s*\d[\d .,]*%?(?:\s*\/\s*t(?:our)?)?)\s*$/iu.test(t)&&
             !(kind==='vitalité'&&/^(?:empoisonné\s*[-–—]\s*perd\s+\d+\s*\/\s*t(?:our)?|perdra\s+\d+\s+de vie [aà] la fin du tour)$/iu.test(t)))return null;
          if(suffix.some(v=>v.nodeType===1&&v.querySelector?.('br,div,ul,li,dl,script,form')))return null;
          after=suffix.map(n=>n.cloneNode(true));
        }
      }else if(!matches.length&&!known.length){
        // An explicitly written death or one uncoloured numeric line can be
        // admitted only alongside two other typed, valid lines.
        const m=/^([^:]{1,130}:)\s*(.*?)\s*$/u.exec(row.text);
        if(!m||!exactValue(m[2],kind))return null;
        prefix=m[1].trim();value=m[2];lead=row.nodes.slice();
      }else return null;
      if(kind==='vitalité'){
        if(!/:\s*$/.test(prefix)||!nameOK(archiveName(prefix.replace(/\s*:\s*$/,'').trim())))return null;
      }else if(labelKind(prefix)!==kind)return null;
      const val=doc.createElement('strong');
      val.className=source&&stat(source)===kind?source.className:kind;
      val.textContent=value;
      const label=doc.createElement('span');label.className='bestiaire-champ';label.textContent=kind==='vitesse'?'Vitesse':'Dégâts';
      return {kind,val,label,after,typed,source,prefix,lead,mismatch};
    }
    function makeName(h){
      let display=archiveName(h.prefix.replace(/\s*:\s*$/,'').trim());
      const name=doc.createElement('strong');
      const original=h.lead.find(n=>is(n,'strong[class]')&&trim(n.textContent)===trim(display));
      name.className=original&&bareName(original)?original.className:'personnage';
      const link=h.lead.find(n=>is(n,'a.mentiontag')&&n.textContent.trim()===display&&/^\/u\d+(?:rpg)?(?:[?#]|$)/.test(n.getAttribute('href')||''));
      // Preserve the published mention link, but do not derive an identity from
      // unknown historical user IDs or a description of a character.
      if(link){const a=doc.createElement('a');for(const attr of ['href','class','title','rel','data-id'])if(link.hasAttribute(attr))a.setAttribute(attr,link.getAttribute(attr));a.textContent=link.textContent;name.append(a);}
      else name.textContent=display;
      const archiveKey=link&&/^@[^@]+$/.test(display)?key(display.slice(1)):undefined;
      return {name,archiveKey};
    }
    const capPrefix=/^\s*(?:bonus|capacités? spéciales?)\s*:\s*/i;
    const isCap=row=>row&&capPrefix.test(row.text);
    function canList(n){
      return is(n,'ul,ol')&&!n.attributes.length&&n.children.length&&
        Array.from(n.childNodes).every(t=>blank(t)||line(t)||is(t,'li')&&legacyPlainItem(t)&&
          Array.from(t.childNodes).every(safeSkill))&&
        !n.querySelector('.vitalité,.vitesse,.dégâts,.bestiaire-champ,.titre,.titrerace,.combat-séparation,.bestiaire-séparation');
    }
    function oldAbilityTail(seq,index,rowEnd){
      let last=rowEnd,partial=false;
      const list=seq[index]?.nodes.length===1&&seq[index].nodes[0];
      if(canList(list))return {last:list,list,label:capLabel(),none:false};
      const first=seq[index];
      if(first&&/^\s*(?:bonus|capacités? spéciales?)\s*:\s*$/i.test(first.text)&&
         first.nodes.every(safeSkill)&&seq[index+1]?.nodes.length===1&&canList(seq[index+1].nodes[0]))
        return {last:seq[index+1].nodes[0],list:seq[index+1].nodes[0],label:capLabel(),none:false};
      const implicit=!!first&&is(first.nodes[0],'i,em')&&/^[^:]{1,100}:\s*\S/u.test(first.text)&&first.nodes.every(safeSkill);
      if(!isCap(first)&&!implicit)return {last,none:true,partial:!!(first?.text&&
        !title(first)&&!field(first,'vitalité')&&/^[^:]{1,90}:\s*\S/.test(first.text)&&
        !/^(?:vitesse\s+d|vitesse\s+du|vitesse\s+des|équipe|equipe|joueurs?|ennemis?|butins?)/i.test(first.text))};
      if(!implicit&&(!first.nodes.length||first.nodes[0].nodeType!==3||!capPrefix.test(first.nodes[0].data)))return {last,none:true,partial:true};
      const residual=first.text.replace(capPrefix,'').trim();
      if(marker(residual)&&residual)return {last:first.nodes.at(-1),none:true};
      const rows=[];let j=index;
      for(;j<seq.length&&seq[j].text;j++){
        const row=seq[j];
        if(title(row)||field(row,'vitalité')||/^(?:vitesse\s+d|vitesse\s+du|vitesse\s+des|équipe|equipe|joueurs?|ennemis?|butins?)\b/i.test(row.text)||
           /^[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$/i.test(row.text))break;
        if(!row.nodes.every(safeSkill)||row.text.length>1800||j-index>=24){partial=true;break;}
        const contents=row.nodes.map(n=>n.cloneNode(true));
        if(j===index&&!implicit)contents[0].data=contents[0].data.replace(capPrefix,'');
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
        else if(li.querySelector(strike)||li.querySelector('[style*="line-through"]'))li.className='fdc-archive-unclassified';
        rows.push(li);last=row.nodes.at(-1);
      }
      if(partial)return {last:rowEnd,none:true,partial:true};
      if(!rows.length)return {last,none:true};
      const ul=doc.createElement('ul');ul.append(...rows);
      return {last,list:ul,label:capLabel(),none:false};
    }
    function abilityTail(seq,index,rowEnd){
      const old=oldAbilityTail(seq,index,rowEnd);
      if(!old.partial)return old;
      const battle=exactTurn(root,'bonusBataille'),dart=exactTurn(root,'bonusDartiques'),
        khali=exactTurn(root,'bonusKhali');
      if(!battle&&!dart&&!khali)return old;
      const rows=[],opaque=[],interstitial=[];let last=rowEnd,j=index,first=seq[j],explicit=false;
      const spoiler=r=>r?.nodes.length===1&&oldBonusSpoiler(r.nodes[0]);
      const limit=r=>!r||!r.text||!!title(r)||!!field(r,'vitalité')||/^(?:vitesse\s+d|vitesse\s+du|vitesse\s+des|équipe|equipe|joueurs?|ennemis?|butins?)\b/i.test(r.text)||/^[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$/i.test(r.text)||/^[-–—*_=]{3,}$/.test(r.text)||/^\[$/.test(r.text);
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
        const contents=row.nodes.map(n=>n.cloneNode(true));if(j===index||j===index+1&&interstitial.length&&isCap(row)){
          if(explicit&&contents[0].nodeType===3)contents[0].data=contents[0].data.replace(capPrefix,'');
        }
        const t=text(contents).trim();last=row.nodes.at(-1);
        if(!t&&explicit)continue;
        if(!explicit&&dart&&!/^(?:Reine pondeuse|Drain de vie(?: royal)?)\s*:/i.test(t))return old;
        const a=oldBonusEntry(t,spoiler(seq[j+1]));if(!a)return old;
        rows.push({...a,parts:contents});
      }
      if(!limit(seq[j])||!rows.length&&!opaque.length)return old;
      return {last,none:!rows.length,rows,label:capLabel(),partial:false,opaque,interstitial};
    }
    function capLabel(){const n=doc.createElement('span');n.className='bestiaire-champ';n.textContent='Capacités spéciales';return n;}
    // Les bonus d'attaque intitulés « Vitesse » ne sont pas un champ de fiche.
    const speedLine=s=>/^vitesse\s*:/i.test(s)&&!/^vitesse\s*:\s*(?:peut (?:attaquer|lancer|taper)|attaque|tape)\s+(?:deux|2)\s+(?:fois|dés)\b/i.test(s);
    const rows=[],headings=new Set(),dividerRows=[],counts={speed:0,damage:0};
    for(const block of blocks){
      const seq=lines(block);let proof=null;
      const firstProof=seq.findIndex(r=>title(r));
      if(firstProof>=0)for(const r of seq.slice(firstProof+1)){
        if(speedLine(r.text))counts.speed++;
        if(/^dégâts?\s*:/i.test(r.text))counts.damage++;
        const crossed=r.nodes.length===1&&is(r.nodes[0],'span')&&r.nodes[0].children.length===1&&r.nodes[0].firstElementChild;
        if(is(crossed,strike))for(const l of lines(crossed)){if(speedLine(l.text))counts.speed++;if(/^dégâts?\s*:/i.test(l.text))counts.damage++;}
      }
      for(let i=0;i<seq.length;i++){
        const row=seq[i],heading=title(row);
        if(heading){proof=heading;continue;}
        if(!proof||!row.text)continue;
        const hp=field(row,'vitalité');if(!hp)continue;
        let a=seq[i+1],b=seq[i+2],crossed=null,crossTail=null;
        if(!a)continue;
        const shell=a.nodes.length===1&&a.nodes[0],bar=is(shell,'span')&&!shell.attributes.length&&shell.childNodes.length===1&&shell.firstChild;
        if((ko(hp.val.textContent)||/^0(?:\s+vies?)?$/.test(hp.val.textContent))&&is(bar,strike)&&!bar.attributes.length){
          const sub=lines(bar);
          if(sub.length<2)continue;
          a=sub[0];b=sub[1];crossTail=abilityTail(sub,2,b.nodes.at(-1));
          const lastIndex=sub.findIndex(r=>r.nodes.includes(crossTail.last));
          if(crossTail.partial||lastIndex<0||sub.slice(lastIndex+1).some(r=>r.text))continue;
          crossed=shell;
          if(crossTail.list){
            // Preserve a whole-list strike in the HUD; the source stays intact.
            const copy=crossTail.list.cloneNode(true);
            for(const li of copy.querySelectorAll(':scope > li')){
              const bar=doc.createElement('s');bar.append(...Array.from(li.childNodes));li.append(bar);
            }
            crossTail.list=copy;
          }
        }
        if(!b)continue;
        const speed=field(a,'vitesse')||field(b,'vitesse'),damage=field(a,'dégâts')||field(b,'dégâts');
        if(!speed||!damage||Number(hp.typed)+Number(speed.typed)+Number(damage.typed)<2||
           !(field(a,'vitesse')&&field(b,'dégâts')||field(a,'dégâts')&&field(b,'vitesse')))continue;
        // A completely modern native triplet is not a reason to run this fallback.
        const colored=[hp,speed,damage].some(f=>is(f.source,'font[color]'));
        const underlined=[a,b].some(r=>r.nodes.some(n=>is(n,'u')&&/^(?:vitesse|dégâts?)$/i.test(trim(n.textContent))));
        if(!colored&&!underlined&&![hp,speed,damage].every(f=>!!f.source&&stat(f.source)===f.kind))continue;
        const end=b.nodes.at(-1),tail=crossed?{...crossTail,last:crossed}:abilityTail(seq,i+3,end);
        const nodes=range(row.nodes[0],tail.last);
        if(!nodes.length||unsafe(nodes)||nodes.some(n=>n.nodeType===1&&n.matches(protectedBlock)&&!tail.opaque?.includes(n)))continue;
        const name=makeName(hp);
        rows.push({...name,health:hp,fields:[speed,damage],nodes,parents:[],out:!!crossed||ko(hp.val.textContent),
          none:tail.none,list:tail.list,label:tail.label,rows:tail.rows,interstitial:tail.interstitial,partial:tail.partial,archiveHeading:proof,legacyWitness:colored||underlined});
        headings.add(proof);i+=crossed?1:2;
      }
    }
    if(rows.length<2||!rows.some(r=>r.legacyWitness))return 0;
    // Some historical turns have several snapshots. Never combine or recalculate
    // teams, and never move the original speed summaries or separators.
    if(counts.speed>rows.length||counts.damage>rows.length||rows.some(r=>r.partial))partialArchives.add(root);
    try{
      const used=new Set();
      for(const r of rows)for(const n of r.nodes){
        if(used.has(n)||!root.contains(n)||Array.from(used).some(x=>x.contains(n)||n.contains(x))){restore(root);return 0}
        used.add(n);
      }
      const cards=rows.map(build);
      recognizeZeroKO(cards,false);
      for(const h of headings){
        if(is(h,'.titre,div[align="center"]'))decorateTitle(h,cards);
      }
      for(const block of blocks)for(const sep of block.children){
        if((opposition(sep)||is(sep,'div[align="center"]'))&&simpleRule(sep)&&
           /^[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$/i.test(sep.textContent.trim())&&
           cards.some(c=>c.parentElement===block&&(c.compareDocumentPosition(sep)&4))&&
           cards.some(c=>c.parentElement===block&&(c.compareDocumentPosition(sep)&2))){
          if(decorate(sep,'data-fdc-versus'))compactEdges(sep);
        }
      }
      legend(root,cards.at(-1),markAbilities(cards),cards,false);
      refused.delete(root);return cards.length;
    }catch(error){restore(root);throw error}
  }


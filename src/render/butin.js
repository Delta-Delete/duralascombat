  // Un butin reste au même endroit dans le message. Il ne valide ni une
  // opposition ni une capacité. Seules nos propres lignes sont ignorées
  // pour la somme, jamais une classe fournie par le message.
  const lootOwners=new WeakMap();
  function isLoot(n){
    const row=lootOwners.get(n);
    return !!row&&originals.has(row);
  }
  const lootHeading=/^\s*butins?\s*(?:[?:]\s*)?(?:au choix\s*[:?]?)?\s*$/iu;
  function readLoot(root,cards){
    const doc=root.ownerDocument;
    const inline='u,b,strong,span,font,small,em,i,a,s,del,strike,img,sup,sub';
    const blocked=reservedZones+',[hidden],[inert],[aria-hidden="true"],.titre,.titre2,.titrerace,.combat-séparation,.bestiaire-séparation,.vitalité,.vitesse,.dégâts,.aura,.absorption,.soin,.soins,[data-fdc],[data-fdc-team],[data-fdc-ignore],br,hr,ul,li,ol,div';
    const word=(el,cls,text)=>{
      const part=doc.createElement('span');
      part.className='fdc-loot-'+cls;part.textContent=text;el.append(part);
    };
    function rewardText(body,s){
      // Conserver les quantités, les conditions, les majuscules et le texte
      // d’origine. Un OU explicite signale une alternative, sans scinder les liens.
      for(const token of s.split(/(\s+OU\s+)/)){
        if(/^\s+OU\s+$/.test(token)){word(body,'or',token);continue}
        const q=/^(\s*(?:[x×]\s*\d{1,5}|\d{1,5}\s*[x×]?))(?=\s+\S)/i.exec(token);
        if(q)word(body,'qty',q[1]);
        if(token.length>(q?.[1].length||0))body.append(token.slice(q?.[1].length||0));
      }
    }
    // Pour les formes ambiguës, exiger un lot chiffré court et écarter
    // les unités de temps ou de combat les plus courantes.
    function quantified(text){
      if(text.length>240)return false;
      // L'équivalence du lot peut proposer plusieurs choix. Examiner le
      // produit hors de la parenthèse et afficher la formulation entière.
      const lot=text.trim().replace(/\s+\([^()]{1,180}\)[.;]?(?=\s+(?:OU|\+)\s+|$)/giu,'');
      return lot.split(/\s+(?:OU|\+)\s+/i).every(part=>{
        const m=/^(?:[x×]\s*\d{1,5}|\d{1,5}\s*[x×]?)\s+(\p{L}[\p{L}’'-]*(?:\s+[\p{L}’'-]+){0,5})$/iu.exec(part);
        return m&&!/^(?:jours?|heures?|minutes?|tours?|points?|pv|dégâts?|attaques?|soins?|vies?|vitesse|vitalité|aura|absorption|joueurs?|ennemis?|adversaires?|combattants?)(?:\s|$)/iu.test(m[1]);
      });
    }
    function inlineRow(start){
      const nodes=[];
      for(let n=start;n&&!line(n);n=n.nextSibling){
        if(n.nodeType!==3&&!is(n,inline)||n!==start&&boundary(n))break;
        if(nodes.length>=60||is(n,blocked)||n.querySelector?.(blocked)||stat(n)||
           is(n,'[data-fdc-loot],.fdc-original')||is(n,'img')&&blade(n)||
           n.nodeType===1&&concealed(n,n.parentNode))return;
        nodes.push(n);
      }
      if(!nodes.length)return;
      const last=nodes.at(-1),next=last.nextSibling;
      if(next&&!line(next)&&!boundary(next)&&!is(next,'[data-fdc],div.clear,.edited,div[align],ul,ol'))return;
      return nodes;
    }
    function rowAt(start,owner=null,inList=false){
      if(!start||!/^\s*butins?\b/i.test(start.textContent)||start.nodeType===8)return;
      const nodes=inlineRow(start);
      if(!nodes)return;
      // Un libellé isolé en gras ou souligné peut précéder un lien, une image
      // ou un texte sans deux-points. Ne jamais absorber une phrase de récit.
      const tagged=is(start,'u,b,em,i,strong,span,font');
      if(!tagged&&start.nodeType!==3)return;
      if(tagged&&(!lootHeading.test(start.textContent)||
         Array.from(start.querySelectorAll('*')).some(el=>!is(el,'u,b,em,i,strong,span,font'))))return;
      const prefix=start.textContent;
      const m=/^(\s*butins?\b)(\s*[?:]?\s*(?:au choix\s*[:?]?\s*)?)/iu.exec(prefix);
      if(!m)return;
      const rest=prefix.slice(m[0].length);
      if(!tagged&&rest&&!/[?:]|au choix/i.test(m[2])&&!/^(?:[x×]\s*\d+|\d+\s*[x×]?)(?=\s|$)/i.test(rest))return;
      if(!tagged&&!rest&&!m[2].trim()&&nodes.length>1&&nodes[1].nodeType===3&&
         !/^\s*(?:[?:]|[x×]?\d+\b)/i.test(nodes[1].data))return;
      let text=rest,offset=1;
      while(offset<nodes.length&&nodes[offset].nodeType===3)text+=nodes[offset++].data;
      const second=/^(\s*[?:]?\s*(?:au choix\s*[:?]?\s*)?)/iu.exec(text)[1];
      let meta=m[2];
      if(!meta.trim()||/au choix/i.test(second)){meta+=second;text=text.slice(second.length)}
      let parts=nodes.slice(offset);
      const br=nodes.at(-1).nextSibling;
      if(!text.trim()&&!parts.length&&line(br)&&!br.attributes.length){
        const following=inlineRow(br.nextSibling);
        if(following&&quantified(following.map(n=>n.textContent).join(''))){
          nodes.push(br,...following);
          parts=following;
          while(parts[0]?.nodeType===3)text+=parts.shift().data;
        }
      }
      if(inList){
        // Une ligne de butin doit clore la puce. Le titre d’une capacité
        // s’écrit aussi en italique et demande donc une quantité explicite.
        if(step(owner||nodes.at(-1)))return;
        const ambiguous=is(owner||start,'i,em')||start.nodeType===3&&!owner;
        if(ambiguous&&!quantified(text+parts.map(n=>n.textContent).join('')))return;
      }
      const wrap=replaceGroup(nodes,'data-fdc-loot',[],'span');
      lootOwners.set(owner||wrap,wrap);
      const label=doc.createElement('span'),body=doc.createElement('span');
      label.className='fdc-loot-title';body.className='fdc-loot-content';
      if(tagged){
        if(!start.children.length){
          originals.get(wrap).saved.push([start,Array.from(start.childNodes)]);
          start.textContent=m[1];
        }else meta=meta.slice(m[2].length);
        label.append(start);
      }else label.append(m[1]);
      const choice=/au choix/i.exec(meta);
      if(choice){
        if(choice.index)word(label,'punct',meta.slice(0,choice.index));
        word(label,'choice',choice[0]);
        if(choice.index+choice[0].length<meta.length)word(label,'punct',meta.slice(choice.index+choice[0].length));
      }else if(meta)word(label,'punct',meta);
      wrap.append(label,body);
      if(text)rewardText(body,text);
      body.append(...parts);
      if(!body.textContent.trim()&&!body.querySelector('img'))wrap.dataset.solo='1';
      return wrap;
    }
    function itemAt(n,inList=false){
      let first=n;
      // Certains juges barrent la ligne entière à la mort de la créature.
      if(is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike))first=n.firstChild;
      const isolated=first?.parentElement===n||!first?.nextSibling||line(first.nextSibling)||boundary(first.nextSibling);
      if(isolated&&is(first,'u,b,strong,span,em,i,'+strike)&&!first.attributes.length&&
         !first.querySelector('br')&&(is(first,strike)||!lootHeading.test(first.textContent)))
        return rowAt(first.firstChild,n,inList);
      return rowAt(n,null,inList);
    }
    for(const card of cards){
      if(!originals.has(card))continue;
      let end=card;
      for(let j=0;j<6;j++){
        const next=step(end);
        if(!next||next.nodeType===1&&!active(next)||!/^\s*butins?\b/i.test(next.textContent))break;
        if(is(next,'div.titrerace,div.titre2')&&!next.children.length&&lootHeading.test(next.textContent)){
          decorate(next,'data-fdc-rewards');compactEdges(next);break;
        }
        const row=itemAt(next);
        if(!row)break;
        end=isLoot(next)?next:row;
        for(let br=end.previousSibling;line(br)&&!br.attributes.length;br=br.previousSibling)decorate(br,'data-fdc-gap');
        const following=step(end);
        if(is(following,'[data-fdc],[data-fdc-team],.combat-séparation,.bestiaire-séparation,[data-fdc-versus],.clear')||!following)
          compactEdges(end);
      }
      for(const li of card.querySelectorAll('li')){
        if(!/butin/i.test(li.textContent)||!visibleAbility(li,card)||
           li.querySelector('li,blockquote,code,.spoiler,.quote,[data-fdc-loot]'))continue;
        // Dans une liste mal fermée, le butin peut être la dernière ligne
        // d'une vraie capacité. Conserver alors le picto de cette capacité.
        const first=Array.from(li.childNodes).find(n=>!blank(n)&&!line(n));
        const marked=li.matches('.capacité_spéciale_active,.capacité_spéciale_utilisée,.capacité_spéciale_imblocable,.active,.imblocable,.utilisée,.inactive,.volée,.bloquée,.blocage,.exorcisme,.dérobade,.non_applicable,.non_réalisable');
        if(!marked&&itemAt(first,true)){
          decorate(li,'data-fdc-loot-item');continue;
        }
        for(const br of li.querySelectorAll('br')){
          if(br.parentNode!==li)continue;
          const start=step(br);
          if(rowAt(start,null,true))
            decorate(br,'data-fdc-gap');
        }
      }
    }
    // Dans certains donjons, « Contre / » indique que la salle est vidée.
    // L'encadré de remise des gains reste entièrement celui du juge.
    for(const title of root.querySelectorAll('div.titre2,div.titrerace')){
      if(!active(title)||ornaments.has(title)||title.children.length||!lootHeading.test(title.textContent))continue;
      const prev=step(title,'previousSibling');
      if(prev?.nodeType===3&&prev.data.trim()==='/'&&
         is(step(prev,'previousSibling'),'.combat-séparation,[data-fdc-versus]')&&
         is(step(title),'div.notice')){
        decorate(title,'data-fdc-rewards');compactEdges(title);
      }
    }
  }

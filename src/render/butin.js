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
    const blocked='[hidden],[inert],[aria-hidden="true"],.quote,.spoiler,.spoiler_content,.signature,.signature_div,.post-signature,.postprofile,.titre,.titre2,.titrerace,.combat-séparation,.bestiaire-séparation,.vitalité,.vitesse,.dégâts,.aura,.absorption,[data-fdc],[data-fdc-team],[data-fdc-ignore],blockquote,form,code,script,style,pre,br,hr,ul,li,ol,div';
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
    function rowAt(start,owner=null){
      if(!start||!/^\s*butins?\b/i.test(start.textContent)||start.nodeType===8)return;
      const nodes=[];
      for(let n=start;n&&!line(n);n=n.nextSibling){
        if(n.nodeType!==3&&!is(n,inline))break;
        if(nodes.length>=60||is(n,blocked)||n.querySelector?.(blocked)||stat(n)||
           is(n,'[data-fdc-loot],.fdc-original')||is(n,'img')&&blade(n))return;
        nodes.push(n);
      }
      if(!nodes.length)return;
      const last=nodes.at(-1),next=last.nextSibling;
      if(next&&!line(next)&&!boundary(next)&&!is(next,'[data-fdc],div.clear,.edited,div[align],ul,ol'))return;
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
      if(nodes.some(n=>n.nodeType===1&&concealed(n,n.parentNode)&&!is(n,strike)))return;
      let text=rest,offset=1;
      while(offset<nodes.length&&nodes[offset].nodeType===3)text+=nodes[offset++].data;
      const second=/^(\s*[?:]?\s*(?:au choix\s*[:?]?\s*)?)/iu.exec(text)[1];
      let meta=m[2];
      if(!meta.trim()||/au choix/i.test(second)){meta+=second;text=text.slice(second.length)}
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
      body.append(...nodes.slice(offset));
      if(!body.textContent.trim()&&!body.querySelector('img'))wrap.dataset.solo='1';
      return wrap;
    }
    function itemAt(n){
      let first=n;
      // Certains juges barrent la ligne entière à la mort de la créature.
      if(is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike))first=n.firstChild;
      const isolated=first?.parentElement===n||!first?.nextSibling||line(first.nextSibling)||boundary(first.nextSibling);
      if(isolated&&is(first,'u,b,strong,span,em,i,'+strike)&&!first.attributes.length&&
         !first.querySelector('br')&&(is(first,strike)||!lootHeading.test(first.textContent)))
        return rowAt(first.firstChild,n);
      return rowAt(n);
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
        if(li.closest('ul,ol')?.parentElement!==card||li.closest('blockquote,code,.spoiler,.quote,[hidden],[inert]')||
           li.querySelector('li,blockquote,code,.spoiler,.quote,[data-fdc-loot]'))continue;
        // Dans une liste mal fermée, le butin peut être la dernière ligne
        // d'une vraie capacité. Conserver alors le picto de cette capacité.
        const first=Array.from(li.childNodes).find(n=>!blank(n)&&!line(n));
        if(!is(first,'em,i')&&!li.matches('.active,.imblocable,.utilisée,.inactive,.volée,.bloquée')&&itemAt(first)){
          decorate(li,'data-fdc-loot-item');continue;
        }
        for(const br of li.querySelectorAll('br')){
          if(br.parentNode!==li)continue;
          const start=step(br);
          if(is(start,'u,b,strong,span,em')&&lootHeading.test(start.textContent)&&rowAt(start))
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

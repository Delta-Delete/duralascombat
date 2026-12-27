  function build(card){
    const {name,out,nodes,health,fields,label,none,list,loose,parents}=card;
    const doc=name.ownerDocument,id=card.archiveKey||key(name.textContent);
    const kind=card.ownership?'compagnon':card.role?.textContent.trim()||(['pnj','invocation'].find(c=>name.classList.contains(c)));
    const resolution=card.noPortrait||card.auxiliary&&!card.healthOnly?{profile:null}:scopedPortrait(card);
    const candidate=resolution.profile;
    // Seul le lecteur des anciens duels établit les camps et vérifie les
    // deux identités dans le titre. Écarter ici les alias et noms approchés.
    const side=card.archiveSide;
    const playerAllowed=!kind&&(!side||/^[ée]quipe [ab]$/i.test(side.textContent)&&presets.get(id)?.category==='joueur');
    const profile=!playerAllowed&&candidate?.category==='joueur'?null:candidate;
    const icons=insignia(nodes[0]);
    // Un ancien bloc vaincu peut encore publier des PV positifs. Garder la
    // valeur du juge et le retrait, sans fabriquer un zéro ou un K.O.
    const retired=card.retired||(!out&&defeatedBlock(name.parentElement));
    const wrap=replaceGroup(icons.concat(nodes),'data-fdc',icons.length?[...parents,name]:parents);
    if(card.emptyBefore)originals.get(wrap).emptyBefore=card.emptyBefore;
    function reading(f){
      const v=f.val;
      const both=v.classList.contains('all');
      const antiBonus=both||v.classList.contains('anti-bonus');
      const antiMalus=both||v.classList.contains('anti-malus');
      const ward=(antiBonus||antiMalus)&&['vitalité','vitesse','dégâts'].includes(f.kind);
      const children=Array.from(v.childNodes);
      const caption=!f.crossed&&statComment(v,children);
      const auraType=f.kind==='aura'&&f.label.textContent.match(/exaltée|exlatée|gardienne|solaire/i);
      const rich=v.children.length||f.after.length||caption||auraType;
      const saved=originals.get(wrap).saved;
      if(rich||ward||f.crossed)saved.push([v,children]);
      if(f.crossed){
        // Réutiliser la barre de l'aura épuisée sur le nombre, sans barrer le combattant.
        saved.push([f.crossed,Array.from(f.crossed.childNodes)]);
        if(f.wrapper)saved.push([f.wrapper,[f.crossed]]);
        f.crossed.replaceChildren(...children);
        v.append(f.crossed);
        if(auraType){
          const note=doc.createElement('span');note.className='fdc-note fdc-caption';
          note.append(' '+auraType[0][0].toUpperCase()+auraType[0].slice(1).toLowerCase(),...f.after);
          v.append(note);wrap.dataset.annotated='1';
        }
      }else if(rich){
        const inner=doc.createElement('span');
        inner.className='fdc-reading';
        inner.append(...(caption?caption.value:children));
        if(caption||f.after.length||auraType){
          const note=doc.createElement('span');note.className='fdc-note';
          if(caption)note.append(...caption.note);
          if(auraType)note.append(' '+auraType[0][0].toUpperCase()+auraType[0].slice(1).toLowerCase());
          note.append(...f.after);
          if(caption||auraType||note.textContent.length>16||/\p{L}{3}/u.test(note.textContent.replace(/\btour\b/gi,'')))
            note.classList.add('fdc-caption');
          inner.append(note);
        }
        v.replaceChildren(inner);
        wrap.dataset.annotated='1';
      }
      if(ward){
        const icon=doc.createElement('span');
        icon.className='fdc-ward';
        icon.dataset.ward=antiBonus?(antiMalus?'closed':'upper'):'open';
        icon.setAttribute('role','img');
        const state=antiBonus?(antiMalus?'bonus et malus bloqués':'bonus bloqués'):'malus bloqués';
        icon.setAttribute('aria-label',f.kind+' · '+state);
        v.prepend(icon);
      }
      return v;
    }
    try{
      wrap.className=!card.auxiliary&&id==='vahresh'?'FdCVahresh':'FdCBase';
      if(card.auxiliary)wrap.dataset.fdcEffect='auxiliaire';
      if(card.healthOnly)wrap.dataset.healthOnly='1';
      wrap.dataset.personnage=id;
      if(out)wrap.dataset.ko='1';
      if(retired)wrap.dataset.retired='1';
      if(health.offline)wrap.dataset.fdcOffline='1';
      if(card.partial)wrap.dataset.partial='1';
      if(card.ambiguousHeading)wrap.dataset.fdcAmbiguousHeading='1';
      if(label&&(card.repeated||duplicateLabels.has(label)))wrap.dataset.fdcWarning='capacites-double';
      if(resolution.scoped&&!card.media)wrap.dataset.fdcPortrait=profile&&resolution.selected?resolution.selected:'';
      if(card.media)medallion(wrap,name,card.media,profile);
      else if(profile?.src)illustration(wrap,profile);
      const row=doc.createElement('div'),stats=doc.createElement('div'),sub=doc.createElement('div');
      row.className='fdc-head';stats.className='fdc-stats';sub.className='fdc-extras';
      wrap.append(row);row.append(name);
      if(card.nameMark)name.append(card.nameMark);
      if(card.colored){
        const original=name.getAttribute('style');
        // Les deux lecteurs de noms colorés valident la couleur. Écrire
        // directement l'attribut évite sa sérialisation différée après undo.
        name.setAttribute('style','color: '+card.colored.getAttribute('color'));
        const state=originals.get(wrap);
        state.restoreName=()=>{if(original===null)name.removeAttribute('style');else name.setAttribute('style',original);};
      }
      if(icons.length){
        const group=doc.createElement('span');
        group.className='fdc-insignes';
        group.append(...icons);
        name.prepend(group);
      }
      if(card.role||side){
        const role=doc.createElement('span');
        role.className='fdc-role';
        role.append('{',card.role||side,'}');
        row.append(role);
      }
      if(card.ownership||card.qualifier){
        const owner=doc.createElement('span');owner.className='fdc-role';owner.append(card.ownership||card.qualifier);row.append(owner);
      }
      row.append(stats);stats.append(reading(health));
      if(card.partialStrike){
        const saved=originals.get(wrap).saved;
        for(const node of [name,health.val]){
          if(!saved.some(([n])=>n===node))saved.push([node,Array.from(node.childNodes)]);
          const cross=doc.createElement('s');cross.append(...Array.from(node.childNodes));node.append(cross);
        }
      }
      for(const field of fields){
        if(field.kind==='aura'){
          // L'aura protège les PV et suit toujours le cœur, même si elle est écrite après les dégâts.
          const value=reading(field);
          health.val.after(value);
        }else if(field.kind==='vitesse'||field.kind==='dégâts')stats.append(field.label,reading(field));
        else if((field.kind==='absorption'&&!fields.some(f=>f.kind==='dégâts'))||(field.kind==='soin'&&!fields.some(f=>['dégâts','absorption'].includes(f.kind)))){
          stats.dataset.fdcAction=field.kind;
          const value=reading(field),caption=doc.createElement('span');
          caption.className=field.kind==='soin'?'fdc-absorption-label fdc-soin-label':'fdc-absorption-label';caption.textContent=field.label.textContent.trim()+' ';
          const state=originals.get(wrap);
          if(!state.saved.some(([n])=>n===value))state.saved.push([value,Array.from(value.childNodes)]);
          value.prepend(caption);
          stats.append(value);
        }
        else{
          const item=doc.createElement('span');
          const text=field.label.nodeType===3?field.label.textContent.replace(/^\s*[-–—]\s*/,'').replace(/:\s*$/,''):field.label;
          item.append(text,' · ',reading(field));sub.append(item);
        }
      }
      const detail=card.die||card.legacyMirage;
      if(detail){
        const item=doc.createElement('span');item.append(...detail);sub.append(item);
      }
      if(sub.children.length)wrap.append(sub);
      if(card.note)wrap.append(card.note);
      if(card.interstitial?.length)wrap.append(...card.interstitial);
      if(none)wrap.dataset.empty='1';
      else{
        const ul=list||doc.createElement('ul');
        if(card.listWrapper){
          // Déplacer la liste d'origine pour garder les écouteurs Forumactif.
          const state=originals.get(wrap);
          state.unclassifiedItems=card.unclassifiedItems;
          state.saved.push([card.listWrapper,Array.from(card.listWrapper.childNodes)]);
        }
        if(loose)ul.append(...loose);
        if(card.following){
          const saved=originals.get(wrap).saved;
          saved.push([ul,Array.from(ul.childNodes)]);
          for(const extra of card.following){
            if(is(extra,liSelector)){ul.append(extra);continue}
            const children=Array.from(extra.childNodes);
            saved.push([extra,children]);
            ul.append(...children);
          }
        }
        if(card.rows){
          const state=originals.get(wrap);
          state.extracted=[];
          if(list)state.saved.push([list,Array.from(list.childNodes)]);
          const items=card.rows.map(entry=>{
            if(entry.native)return entry.native;
            const li=doc.createElement('li');
            if(entry.source){
              state.extracted.push(entry);
              for(const original of entry.original)original.remove();
            }
            if(entry.unknown)li.dataset.fdcLegacyState='unknown';
            if(entry.note)li.dataset.fdcLegacyNote='1';
            const stateClass=legacyStateClass(entry);
            if(stateClass)li.className=stateClass;
            if(entry.text)li.textContent=entry.text;
            else if(entry.crossed){
              const bar=doc.createElement('s');
              bar.append(...entry.parts);li.append(bar);
            }else li.append(...entry.parts);
            return li;
          });
          ul.prepend(...items);
        }
        if(label)wrap.append(label);
        if(card.preface)wrap.append(card.preface);
        wrap.append(ul);
      }
      if(card.appendix)wrap.append(...card.appendix);
      if(card.trailingSpoilers)wrap.append(...card.trailingSpoilers);
      return wrap;
    }catch(e){undo(wrap);throw e}
  }

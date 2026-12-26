  // Ces archives admettent des formes trop ambiguës pour le lecteur courant.
  // Un séparateur peut être englouti par une puce mal fermée. Il ne prouve
  // rien seul dans une capacité. Vérifier aussi le bandeau hors de la liste.
  function nestedContest(root){
    return Array.from(root.querySelectorAll('em,i')).some(n=>{
      if(!visibleMarker(n,root)||n.children.length||!official.test(trim(n.textContent)))return false;
      const speed=step(n);
      if(!is(speed,fast)||!visibleMarker(speed,root)||speed.children.length||integer(speed.textContent)===null)return false;
      return Array.from(root.querySelectorAll('li.capacité_spéciale > .combat-séparation')).some(sep=>
        sep.parentElement.parentElement===n.parentElement&&!concealed(sep,root,true)&&simpleRule(sep)&&
        (speed.compareDocumentPosition(sep)&4)&&versus(sep.textContent));
    });
  }
  function scopedArchive(root){
    if(!archiveHas(root,'lectureFinale'))return 0;
    // Une réédition d'un tour connu peut avoir remplacé le duel par un texte.
    const attested=archiveProof(root)||nestedContest(root)||Array.from(root.querySelectorAll('.titre')).some(n=>versusNames(n,root))||
      Array.from(root.querySelectorAll(legacyRule)).some(n=>visibleMarker(n,root)&&simpleRule(n)&&versus(n.textContent));
    if(root.querySelector('.ny-carte-tcg,.ny-carte-front,.ny-carte-back,.FdCBase,.FdCVahresh,.CV56,.dr56,.bestiaire-fiche,.blur,[data-fdc-ignore]')||
       /\[quote(?:=|\])|\[spoiler(?:=|\])/i.test(root.textContent))return 0;
    const doc=root.ownerDocument,guard=reservedZones+',[hidden],[inert],[aria-hidden="true"]';
    const visible=n=>n?.nodeType===1&&!n.closest(guard)&&!concealed(n,root);
    const cap=n=>is(n,header)&&/^(?:capacités?(?: spéciales?(?: active[s]?)?)?|bonus)$/.test(trim(n.textContent));
    const gap=n=>line(n)||(n?.nodeType===3&&!n.data.trim())||n?.nodeType===8;
    const num=s=>/^(?:[-−+]?\d[\d\s.,]*(?:%|\s*\([^()]{1,60}\))?|\d+\s+vies?|k\s*\.?\s*o\.?|mort(?:e)?|atomisé(?:e)?)$/iu.test(s.trim());
    const make=(tag,cls,s='')=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(s)n.textContent=s;return n};
    const parents=new Map();
    function remember(n){if(n&&!parents.has(n))parents.set(n,Array.from(n.childNodes));}
    function nameOf(hp){
      const source=hp.previousElementSibling,sep=hp.previousSibling;
      if(!visible(source)||siegeEngine(source.textContent)||sep?.nodeType!==3||!/^\s*(?:\([^()]{1,120}\)\s*)?:\s*$/u.test(sep.data)||source.nextSibling!==sep||sep.nextSibling!==hp||
         source.textContent.trim().length>120||!source.textContent.trim()||/^(?:vitalité|vitesse|dégâts?|aura|absorption|soins?|bonus|capacités?)$/i.test(trim(source.textContent)))return;
      if(is(source,'strong[class]')&&!stat(source)&&!is(source,'.equipe')&&(!is(source,header)||source.classList.contains('invocation')||bareName(source))){
        return {source,name:source,note:sep.data.includes('(')?doc.createTextNode(sep.data.trim().replace(/\s*:\s*$/,'')):null};
      }
      if(is(source,'a[href]')&&!source.children.length&&/^https:\/\/www\.lemondededuralas\.org\/t173-types-de-combats#[^\s]+$/i.test(source.getAttribute('href')||'')&&
         Array.from(source.attributes).every(a=>/^(?:href|class|rel|target|title)$/.test(a.name))){
        const name=make('strong','pnj');name.append(archiveCopy(source));return {source,name,note:null};
      }
    }
    function cleanCalc(field,extra,save){
      const v=field.val,boxes=Array.from(v.children).filter(n=>is(n,'dl.codebox.spoiler'));
      if(!boxes.length)return field;
      if(boxes.length!==v.children.length||boxes.some(n=>!/^calc\s*:?$/i.test(n.querySelector(':scope > dt')?.textContent.trim()||'')||n.querySelector('form,script,style,iframe'))||
         !num(Array.from(v.childNodes).filter(n=>n.nodeType===3).map(n=>n.data).join('')))return null;
      const copy=make('strong',v.className,Array.from(v.childNodes).filter(n=>n.nodeType===3).map(n=>n.data).join('').trim());
      extra.push(...boxes);save.push(v);return {...field,val:copy};
    }
    function scopedField(v,label,kind){
      let field=readField(v,label,kind),end=field.end;
      const a=end.nextSibling,b=a?.nextSibling,c=b?.nextSibling;
      // A printed change is not an additional combatant or a new value.
      if(a?.nodeType===3&&/^\s*\([+−-]\s*$/.test(a.data)&&is(b,'strong.vitalité,strong.vitesse,strong.dégâts')&&b.className===v.className&&
         !b.children.length&&/^\d+$/.test(b.textContent.trim())&&c?.nodeType===3&&/^\s*\)\s*$/.test(c.data)&&line(c.nextSibling)){
        field.after.push(a,b,c);field.end=c;
      }else if(kind==='vitalité'&&a?.nodeType===3&&/^\s*(?:paralys[ée]e?|étourdi(?:e)?)\s*$/iu.test(a.data)&&line(a.nextSibling)){
        field.after.push(a);field.end=a;
      }else if(kind==='dégâts'&&!field.after.length&&v.querySelector(strike)&&a?.nodeType===3&&line(a.nextSibling)){
        const m=/^\s*(\d+)\s+(au T\d{1,3})\s*$/i.exec(a.data);
        if(m){const value=v.cloneNode(true);value.append(' '+m[1]);field.val=value;field.after.push(doc.createTextNode(' '+m[2]));field.end=a;}
      }
      return field;
    }
    function core(hp){
      if(!visible(hp)||stat(hp)!=='vitalité')return;
      const head=nameOf(hp);if(!head)return;
      const extra=[],saved=[],fields=[];
      let health=scopedField(hp,null,'vitalité'),healthValue=cleanCalc(health,extra,saved);
      if(!healthValue)return;
      health=healthValue;
      if(!num(health.val.textContent)&&!hp.querySelector(strike)&&!/^\d/.test(health.val.textContent.trim()))return;
      let end=health.end,next=step(end),mirage=null;
      // Bounded auxiliary lines: the published label and its value must both exist.
      for(let i=0;i<3;i++){
        if(is(next,header)&&trim(next.textContent)==='mirage'){
          const v=step(next);
          if(!is(v,'strong:not([class]),font[color]')||v.children.length||integer(v.textContent)===null||next.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(next.nextSibling.data)||!line(v.nextSibling))break;
          mirage=range(next,v);end=v;next=step(end);continue;
        }
        let wrapper=null,inner=null,label=next;
        if(is(next,'u')&&!next.attributes.length)wrapper=inner=next;
        else if(is(next,'span')&&!next.attributes.length&&next.childNodes.length===1&&is(next.firstChild,strike)&&!next.firstChild.attributes.length){wrapper=next;inner=next.firstChild}
        if(inner)label=inner.firstElementChild;
        if(!is(label,header)||!labels.aura.test(trim(label.textContent)))break;
        const v=step(label);
        if(!is(v,'strong.aura,span.aura,font[color]')||!visible(v)&&!wrapper||!num(v.textContent)||
           !/^\s*:\s*$/.test(range(label,v).slice(1,-1).map(n=>n.textContent).join('')))break;
        if(is(v,'font')&&(!/^(?:blue|dodgerblue|#0094de|#00b2ff|#0000ff)$/i.test(v.getAttribute('color')||'')||
          v.children.length&&!(v.childNodes.length===1&&is(v.firstChild,'span')&&!v.firstChild.attributes.length&&v.firstChild.childNodes.length===1&&is(v.firstChild.firstChild,strike)&&!v.firstChild.firstChild.attributes.length&&!v.firstChild.firstChild.children.length)))break;
        if(wrapper){
          const rest=range(v,inner.lastChild).slice(1);
          if(rest.some(n=>n.nodeType!==3)||rest.map(n=>n.textContent).join('').trim()&&!/^\s*\([^()]{1,100}\)\s*$/.test(rest.map(n=>n.textContent).join('')))break;
          const val=make('strong','aura'),style=make(inner.localName,'',v.textContent);
          val.append(style);
          fields.push({kind:'aura',val,label:label.cloneNode(true),after:rest.map(n=>{const c=make(inner.localName,'',n.textContent);return c})});
          end=wrapper;next=step(end);
        }else{
          const f=scopedField(v,label,'aura');
          if(is(v,'font')){f.val=make('strong','aura');f.val.append(...Array.from(v.childNodes).map(archiveCopy));}
          fields.push(f);end=f.end;next=step(end);
        }
      }
      let complete=true;
      for(const kind of ['vitesse','dégâts']){
        const label=next,v=step(label);
        if(!is(label,header)||!labels[kind].test(trim(label.textContent))||stat(v)!==kind||
           !/^\s*:\s*$/.test(range(label,v).slice(1,-1).map(n=>n.textContent).join(''))){complete=false;break}
        const f=cleanCalc(scopedField(v,label,kind),extra,saved);
        if(!f||!/^[-−+]?\d/.test(f.val.textContent.trim())&&!ko(f.val.textContent)){complete=false;break}
        fields.push(f);end=f.end;next=step(end);
      }
      const auxiliary=!complete&&fields.length===0&&/^(?:mirage|totem)$/i.test(head.source.textContent.trim())&&
        /^\d+(?:\s+vies?)?$/i.test(health.val.textContent.trim())&&!is(next,header);
      if(!complete&&!auxiliary)return;
      return {...head,hp,health,fields,end,next,mirage,extra,saved,auxiliary,complete};
    }
    // Deux anciens formats ciblés ont un titre de fiche ou de capture.
    // Ne jamais abaisser la preuve commune, ni changer les adresses reconnues.
    function oldDuel(){
      const titles=Array.from(root.querySelectorAll('div.titre')).filter(n=>visibleMarker(n,root));
      if(titles.length!==1)return false;
      const title=titles[0],text=key(title.textContent);
      const capture=/^\[capture\]\s+.{1,80}\s+[-–—]\s+(.{1,80})$/u.exec(text);
      const sheet=/^fiche de (.{1,100})$/u.exec(text);
      if(!(capture&&archiveHas(root,'captureFilet')||sheet&&archiveHas(root,'ficheCentree')))return false;
      const fighters=[];
      for(const hp of root.querySelectorAll(vital)){
        if(hp.closest('li,ul,ol,'+reservedZones))continue;
        if(!visibleMarker(hp,root))return false;
        const row=core(hp);
        if(!row?.complete||row.source.parentElement!==title.parentElement||
           !(title.compareDocumentPosition(row.source)&4)||!range(row.source,row.end).every(n=>n.nodeType!==1||visibleMarker(n,root)))return false;
        fighters.push(row);
      }
      if(fighters.length<2)return false;
      const left=fighters[0],right=fighters[1];
      if(capture&&(!is(left.source,'.bestiaire-nom')||!is(right.source,'.bestiaire-nom')||key(right.name.textContent)!==capture[1]))return false;
      if(sheet&&key(left.name.textContent)!==sheet[1])return false;
      return range(left.end,right.source).some(node=>{
        if(!visibleMarker(node,root))return false;
        if(capture)return is(node,'hr');
        const sep=is(node,'div[align="center"]')&&node.children.length===1&&
          key(node.textContent)===key(node.firstElementChild.textContent)?node.firstElementChild:node;
        return is(sep,'div.titre2')&&is(node,'[align="center"]')&&simpleRule(sep)&&versus(sep.textContent);
      });
    }
    if(!attested&&!oldDuel())return 0;
    saveRepair(root,()=>{for(const [n,children] of parents)n.replaceChildren(...children)});
    // Move only the suffix starting at a verified native fighter or a known
    // separator. Keep the ability/terrain prose ahead of it in its own node.
    function beforeBoundary(start){
      for(let n=start.previousSibling;n;n=n.previousSibling){
        if(is(n,vital)||is(n,header)||is(n,liSelector))break;
        if(is(n,'.combat-séparation,.bestiaire-séparation')&&simpleRule(n)&&(versus(n.textContent)||!n.textContent.trim())){start=n;break;}
        if(n.nodeType===1&&!is(n,'br,em,i,b,strong,span,font,a,u'))break;
      }
      while(gap(start.previousSibling))start=start.previousSibling;
      return start;
    }
    function lift(c){
      let start=c.source,parent=start.parentElement;
      if(!parent||!parent.closest(liSelector))return false;
      // A crossed shell is preserved as a shell, not turned into active prose.
      if(is(parent,strike)){
        const shell=parent.parentElement;
        if(is(shell,'span')&&!shell.attributes.length&&shell.firstChild===parent&&parent.firstElementChild===start&&
           (shell.childNodes.length===1||shell.childNodes.length===2&&is(shell.lastChild,'div.sans_br')&&!shell.lastChild.querySelector(vital+','+fast+',.dégâts'))){
          start=shell;parent=shell.parentElement;
        }else if(is(parent.parentElement,liSelector)&&!parent.attributes.length){
          const old=parent,container=old.parentElement;
          const tail=range(start,old.lastChild);if(!tail.length||unsafe(tail))return false;
          remember(old);remember(container);
          const outer=make('span',''),cross=make(old.localName,'');outer.append(cross);cross.append(...tail);old.after(outer);start=outer;parent=container;
        }else return false;
      }
      for(let depth=0;depth<4&&parent&&parent!==root;depth++){
        if(!is(parent,liSelector)&&!(is(parent,'em,i,b,span')&&!parent.attributes.length&&parent.closest(liSelector)))break;
        if(parent.closest('ul,ol')||parent.closest(guard))break;
        const container=parent.parentElement;
        if(!container||!is(container,'div,li,em,i,span'))break;
        const begin=beforeBoundary(start),tail=range(begin,parent.lastChild);
        if(!tail.length||unsafe(tail)||tail.some(n=>n.nodeType===1&&n.matches('blockquote,q,pre,code,form,script,style,template')))break;
        remember(parent);remember(container);
        parent.after(...tail);
        start=begin;parent=container;
        // Don't keep an empty synthetic bullet. All original nodes remain in snapshots.
        const prev=begin.previousSibling;
        if(is(prev,liSelector)&&!prev.textContent.trim()&&!prev.querySelector('img,dl,ul,ol'))prev.remove();
      }
      return !c.source.closest(liSelector);
    }
    try{
      for(let i=0;i<5;i++){
        let moved=false;
        for(const hp of Array.from(root.querySelectorAll(vital))){
          const c=core(hp);if(c&&c.source.closest(liSelector)&&lift(c)){moved=true;break;}
        }
        if(!moved)break;
      }
      // A label in a sans_br box or an old run of dash/star lines has a bounded
      // list; convert only the list, preserving original markup and state words.
      function scopedTail(c){
        const label=c.next,prior=c.end;
        if(archiveHas(root,'invocationPartielle')&&is(c.source,'.invocation')&&cap(label))
          return {last:prior,none:true,partial:true};
        if(is(label,'div.sans_br')&&label.attributes.length===1&&cap(label.firstElementChild)){
          const lab=label.firstElementChild,list=step(lab);
          if(is(list,'ul,ol')&&!list.querySelector('.vitalité,.vitesse,.dégâts,.combat-séparation,.titre')&&!unsafe([list])&&Array.from(label.childNodes).every(n=>n===lab||n===list||line(n)||blank(n)))
            return {last:label,label:lab,list,parents:[label]};
        }
        let t=abilities(label,prior);
        if(t&&!t.partial)return t;
        if(!cap(label))return t||{last:prior,none:true,partial:true};
        const first=step(label);
        if(is(first,'span,s,strike,del')&&first.querySelector(vital)&&Array.from(first.querySelectorAll(vital)).some(n=>nameOf(n)))
          return {last:label.nextSibling&&blank(label.nextSibling)?label.nextSibling:label,none:true};
        // Keep the entire spoiler as a visible native control, not a list of cards.
        if(is(first,'dl.codebox.spoiler')&&!unsafe([first])&&/^partitions\s*:?$/i.test(first.querySelector(':scope > dt')?.textContent.trim()||'')){
          const next=step(first),r=abilities(next,first);
          if(r&&!r.partial)return {...r,interstitial:[first]};
          return {last:first,none:true,partial:!!next,interstitial:[first]};
        }
        const lines=[];let cursor=first,last=label,duplicates=0;
        const rowSafe=n=>n.nodeType===3||n.nodeType===1&&is(n,'em,i,b,strong,span,font,u,s,strike,del,a,small')&&
          !n.matches('form,script,style,template')&&!n.querySelector('.vitalité,.vitesse,.dégâts,.bestiaire-champ,li,ul,ol,div,br,.codebox,form,script,style,template')&&
          Array.from(n.attributes).every(a=>!/^(?:on|srcdoc)/i.test(a.name));
        for(let i=0;i<18&&cursor;i++){
          let marker=null,head=cursor;
          if(cap(cursor)){
            duplicates++;head=step(cursor);
            if(!is(head,'em,i'))break;
          }else if(cursor?.nodeType===3&&/^\s*[-*–—]\s*$/.test(cursor.data)){
            marker=cursor;head=cursor.nextSibling;
          }else if(is(cursor,'span,s,strike,del')&&/^\s*[-*–—]\s*/.test(cursor.textContent)&&rowSafe(cursor)){
            lines.push([cursor]);last=cursor;cursor=step(last);continue;
          }else if(i===0&&is(first,'em,i')&&first.textContent.trim()&&first.nextSibling?.nodeType===3&&first.nextSibling.data.trim()){head=first;}
          else if(i===0&&is(first,'span,s,strike,del')&&first.querySelector('i,em')&&rowSafe(first)&&!first.querySelector(vital)){
            lines.push([first]);last=first;cursor=step(last);break;
          }else break;
          if(!head||!rowSafe(head))break;
          const parts=[];
          for(let n=head;n&&!line(n);n=n.nextSibling){if(!rowSafe(n)){parts.length=0;break}parts.push(n);}
          if(!parts.length||!parts.map(n=>n.textContent).join('').trim()||parts.length>30)break;
          lines.push(parts);last=parts.at(-1);cursor=step(last);
          if(!cursor||(!cap(cursor)&&!(cursor.nodeType===3&&/^\s*[-*–—]\s*$/.test(cursor.data))&&!(is(cursor,'span,s,strike,del')&&/^\s*[-*–—]\s*/.test(cursor.textContent))))break;
        }
        if(lines.length){
          const list=make('ul','');
          for(const parts of lines){
            const li=make('li','');li.append(...parts.map(archiveCopy));
            const stateClass=legacyStateClass(legacyStateFlags(li.textContent.replace(/\{([^{}]+)\}([.;]?\s*)$/,'[$1]$2')));
            if(stateClass)li.className=stateClass;
            else if(li.querySelector(strike))li.className='fdc-archive-unclassified';
            list.append(li);
          }
          if(duplicates)duplicateLabels.set(label,duplicates);
          return {last,label,list,none:false,partial:cap(cursor)};
        }
        return t||{last:prior,none:true,partial:true};
      }
      const rows=[],unread=[];
      for(const hp of Array.from(root.querySelectorAll(vital))){
        if(!visible(hp)||!nameOf(hp))continue;
        const c=core(hp);
        if(!c||hp.closest(liSelector)){unread.push(hp);continue;}
        let tail=scopedTail(c);
        let nodes=range(c.source,tail.last),crossed=false,parentsSaved=c.saved.slice();
        if(!nodes.length||unsafe(nodes)){unread.push(hp);continue;}
        const bar=c.source.parentElement,outer=bar?.parentElement;
        if(is(bar,strike)&&is(outer,'span')&&!outer.attributes.length&&!bar.attributes.length&&outer.firstChild===bar){
          const rest=[...bar.childNodes].filter(n=>!nodes.includes(n)&&!gap(n));
          if(rest.length){unread.push(hp);continue;}
          if(outer.childNodes.length===2&&is(outer.lastChild,'div.sans_br')&&!outer.lastChild.querySelector(vital+','+fast+',.dégâts')){
            const box=outer.lastChild,lab=box.querySelector(header),list=box.querySelector('ul,ol');
            const items=list&&Array.from(list.querySelectorAll('li'));
            if(!cap(lab)||!items?.length||items.some(li=>!is(li,liSelector)||unsafe([li])||li.querySelector('li,ul,ol,form,script,style,template'))){unread.push(hp);continue;}
            const copy=make('ul','');
            for(const li of items){const item=make('li',li.className),cross=make('s','');cross.append(...Array.from(li.childNodes).map(archiveCopy));item.append(cross);copy.append(item);}
            tail={...tail,label:lab.cloneNode(true),list:copy,none:false,partial:false};
          }else if(outer.childNodes.length!==1){unread.push(hp);continue;}
          crossed=true;nodes=[outer];parentsSaved.push(outer,bar);
          if(archiveHas(root,'fosse')&&cap(c.next)&&is(step(outer),liSelector)&&/^dans la fosse\b/i.test(step(outer).textContent.trim())&&
             !step(outer).querySelector(vital+','+fast+',.dégâts,.combat-séparation')&&!unsafe([step(outer)])){
            const item=step(outer);nodes=range(outer,item);tail={label:c.next,last:item,loose:[item],none:false};
          }
        }else if(bar.closest(strike)){unread.push(hp);continue;}
        // Do not eat a second native actor when moving a list.
        const alien=nodes.flatMap(n=>n.nodeType===1?(is(n,vital)?[n]:[...n.querySelectorAll(vital)]):[]).filter(n=>n!==hp&&nameOf(n));
        if(alien.length){unread.push(hp);continue;}
        const health=effective(hp),out=ko(health)||/^0(?:\s+vies?)?\s*$/.test(health)||attestedDefeat(hp,c.source,root)||
          archiveHas(root,'atomise')&&/^atomisé(?:e)?$/i.test(hp.textContent.trim())&&!!hp.querySelector(strike);
        rows.push({name:c.name,health:c.health,fields:c.fields,nodes,parents:parentsSaved.concat(tail.parents||[]),
          out,retired:crossed&&!out,healthOnly:c.auxiliary,auxiliary:c.auxiliary,
          label:tail.label,none:tail.none,list:tail.list,loose:tail.loose,rows:tail.rows,preface:tail.preface,
          partial:!!tail.partial||/^atomisé(?:e)?$/i.test(hp.textContent.trim())&&!out,
          note:c.note,interstitial:c.extra.concat(tail.interstitial||[]),legacyMirage:c.mirage});
      }
      if(rows.filter(r=>!r.auxiliary).length<2){restore(root);return 0;}
      const used=new Set();
      for(const r of rows)for(const n of r.nodes){
        if(!root.contains(n)||Array.from(used).some(x=>x===n||x.contains(n)||n.contains(x))){restore(root);return 0}
        used.add(n);
      }
      // Une rubrique libre après plusieurs combattants et une invocation
      // ne désigne pas nécessairement cette dernière. Garder les puces
      // dans un groupe autonome si la totalité de la rubrique est bornée.
      const independent=[];
      if(archiveHas(root,'invocationPartielle'))for(const [i,row] of rows.entries()){
        if(!row.partial||i<2||!is(row.nodes[0],'.invocation')||!rows[i+1])continue;
        const label=step(row.nodes.at(-1)),items=[];
        if(!cap(label)||!visibleMarker(label,root)||label.children.length||!line(label.previousSibling))continue;
        let next=step(label);
        while(is(next,liSelector)&&visible(next)&&!unsafe([next])&&items.length<50&&
            !exposedContent(next,'.vitalité,.vitesse,.dégâts,.combat-séparation,.bestiaire-séparation,.titre').length){
          items.push(next);next=step(next);
        }
        if(items.length<2||!is(next,'div.combat-séparation')||!visibleMarker(next,root)||!versus(next.textContent)||
           step(next)!==rows[i+1].nodes[0]||step(rows[i-1].nodes.at(-1))!==row.nodes[0]||
           step(rows[i-2].nodes.at(-1))!==rows[i-1].nodes[0])continue;
        const nodes=range(label,items.at(-1));
        if(!nodes.length||nodes.some(n=>used.has(n)||!(n===label||items.includes(n)||blank(n)||line(n))))continue;
        const group=replaceGroup(nodes,'data-fdc-powers'),list=make('ul','');
        saveRepair(root,()=>undo(group));list.append(...items);group.append(label,list);
        independent.push(group);row.partial=false;
      }
      if(unread.length||rows.some(r=>r.partial))partialArchives.add(root);
      const cards=rows.map(buildArchive);
      recognizeZeroKO(cards,false);
      for(const el of root.querySelectorAll('.titre'))decorateTitle(el,cards);
      for(const el of root.querySelectorAll('.combat-séparation,.bestiaire-séparation,.titre2')){
        if(!visible(el)||!simpleRule(el)||!(versus(el.textContent)||!el.textContent.trim()))continue;
        if(cards.some(c=>c.compareDocumentPosition(el)&4)&&cards.some(c=>c.compareDocumentPosition(el)&2)){
          if(decorate(el,'data-fdc-versus'))compactEdges(el);
        }
      }
      legend(root,cards.at(-1),markAbilities(cards.concat(independent)),cards,false);
      refused.delete(root);return cards.length;
    }catch(error){restore(root);throw error}
  }

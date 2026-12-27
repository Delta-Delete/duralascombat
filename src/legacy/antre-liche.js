  // La classe des récompenses de la Fée contient du balisage avalé.
  // Seul le triplet visible est lisible. Ne jamais extraire un effet d'un attribut.
  const brokenCryptAbilities=new WeakSet(),cryptLoot=new WeakSet();
  function prepareCrypt(root){
    if(publishedBefore2024(root)||!newFormatAllowed(root))return;
    const frame=root.firstElementChild,title=frame?.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||!is(title,'div.titre')||title.children.length||
       key(title.textContent)!=="l'antre de la liche"||!visibleMarker(title,root))return;
    const dividers=frame.querySelectorAll('div.combat-séparation'),divider=dividers[0];
    if(dividers.length!==1||divider.parentElement!==frame||!visibleMarker(divider,root)||
       !simpleRule(divider)||!versus(divider.textContent))return;
    const br=n=>line(n)&&!n.attributes.length;
    const text=(n,re)=>abilityText(n,re)&&!rawProtected?.has(n);
    const plain=(n,selector)=>is(n,selector)&&n.attributes.length===1&&!n.children.length&&visibleMarker(n,root);
    const team=step(divider),speed=team?.lastChild;
    if(!is(team,'em')||team.attributes.length||team.childNodes.length!==2||
       !text(team.firstChild,/^Vitesse de l['’]équipe\s*:$/i)||!plain(speed,'strong.vitesse')||
       integer(speed.textContent)===null||!range(title,divider).some(n=>is(n,vital)&&legacyTriplet(n)))return;
    function foe(name,down){
      if(!plain(name,'strong')||name.classList.length!==1)return;
      const id=key(name.textContent);
      const boss=name.className==='bestiaire-nom'&&id==='la liche'&&!down;
      const zombie=name.className==='invocation'&&/^zombie [a-f]$/.test(id);
      const fairy=name.className==='bestiaire-nom'&&id==='fée zombifiée de la crypte';
      const grave=name.className==='bestiaire-nom'&&id==='undergrave de la crypte';
      if(!boss&&!zombie&&!fairy&&!grave)return;
      const rank=name.nextSibling,hp=rank?.nextSibling,gap=hp?.nextSibling,mark=gap?.nextSibling;
      const role=boss?'{BOSS}':zombie?'{Invocation de Liche}':'';
      if(rank?.nodeType!==3||rawProtected?.has(rank)||rank.data.trim()!==(role?role+' :':':')||
         !plain(hp,'strong.vitalité')||!(down?hp.textContent==='0':/^[1-9]\d*$/.test(hp.textContent))||
         !text(gap,/^$/)||!plain(mark,'font[color="purple"]')||mark.textContent!=='[Invisible]'||!br(mark.nextSibling))return;
      let end=mark;
      for(const field of ['vitesse','dégâts']){
        const label=step(end),number=step(label);
        if(!plain(label,'span.bestiaire-champ')||trim(label.textContent)!==field||!text(label.nextSibling,/^:$/)||
           label.nextSibling.nextSibling!==number||!plain(number,'strong.'+field)||integer(number.textContent)===null||
           !br(label.previousSibling))return;
        end=number;
      }
      const label=step(end),colon=label?.nextSibling;
      if(!abilityHeading(label)||!combatDetail(label)||!br(label.previousSibling)||
         !text(colon,grave?/^:\s*\/$/:/^:$/)||!br(colon.nextSibling))return;
      const item=step(label);
      let last=colon,powers,loot;
      if(fairy){
        loot=down?name.parentElement.nextSibling:item;
        const title=loot?.querySelector?.(':scope > div.titre2');
        const prize=loot?.firstChild;
        if(!is(loot,'li.capacité_spéciale')||concealed(loot,root,true)||
           !loot.className.startsWith('capacité_spéciale imblocable><em>')||
           !loot.className.endsWith('</li><br /><span class=')||
           down&&(!is(prize,'strike')||prize.attributes.length||prize.childNodes.length!==1)||
           !text(down?prize.firstChild:prize,/^Butin\s*:\s*\S/i)||
           !is(title,'div')||title.children.length||key(title.textContent)!=='butins'||
           loot.querySelector('li,.vitalité,.vitesse,.dégâts,.combat-séparation,.bestiaire-séparation')||
           displayHidden(title)||down&&item)return;
        powers={last,none:true,partial:true};
      }else if(zombie){
        if(!is(item,liSelector)||concealed(item,root,true)||!item.textContent.trim()||
           item.querySelector('li,ul,ol,.vitalité,.bestiaire-champ,.titre2'))return;
        last=item;
      }else if(boss&&(!is(item,'ul')||!item.querySelector(liSelector)))return;
      return {name,hp,gap,mark,role,powers,last,loot};
    }
    function register(row){
      const {name,hp,gap,mark,role,powers,loot}=row;
      recordProtectionNote(root,hp,[gap,mark]);
      if(role||powers){
        armyRoles.set(hp,{qualifier:role,powers});
        saveRepair(root,()=>armyRoles.delete(hp));
      }
      if(powers){
        cryptLoot.add(loot);
        saveRepair(root,()=>cryptLoot.delete(loot));
        brokenCryptAbilities.add(name);
        saveRepair(root,()=>brokenCryptAbilities.delete(name));
      }
    }
    const leader=step(team),boss=foe(leader,false);
    if(boss?.role!=='{BOSS}'||!br(leader.previousSibling))return;
    register(boss);
    for(const node of range(leader.nextSibling,frame.lastChild)){
      if(is(node,'strong')&&br(node.previousSibling)){
        const row=foe(node,false);
        if(row)register(row);
        continue;
      }
      // Les deux victimes séparées par --- sont sous la même rayure.
      // Isoler leurs fiches dans deux rayures. Le séparateur et le butin
      // conservent leurs enveloppes d'origine, hors des deux cartes.
      const bar=node.firstChild;
      if(!is(node,'span')||node.attributes.length||!is(bar,'strike')||bar.attributes.length||
         concealed(bar,root,true)||unsafe([bar]))continue;
      const first=foe(bar.firstChild,true);
      if(!first)continue;
      const dash=step(first.last),rows=[first];
      if(text(dash,/^---$/)&&br(dash.previousSibling)&&br(dash.nextSibling)){
        const second=foe(step(dash),true);
        if(!second||step(second.last))continue;
        const names=key(first.name.textContent)+'|'+key(second.name.textContent);
        if(names!=='zombie b|zombie c'&&names!=='undergrave de la crypte|fée zombifiée de la crypte')continue;
        rows.push(second);
      }else if(dash||!first.powers)continue;
      if(node.childNodes.length!==(rows.at(-1).powers?2:1))continue;
      rememberChildren(root,frame,node,bar);
      for(const row of rows){
        const shell=node.cloneNode(false),cross=bar.cloneNode(false);
        shell.append(cross);
        cross.append(...range(row.name,row.last));
        if(row===first)node.before(shell);
        else bar.after(shell);
        register(row);
      }
    }
  }

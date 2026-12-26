  // Un li de terrain non fermé englobe parfois le titre et les deux fiches.
  // Ne dégager que ce tour identifié et les enveloppes d'italique purement structurelles.
  function repairArchivePack(root){
    if(!exactTurn(root,4626,119919))return;
    const expected=['rejeton rafistolé a','rejeton rafistolé b','rejeton rafistolé c','rejeton rafistolé d'];
    const items=new Map(),names=[];
    for(const hp of Array.from(root.querySelectorAll(vital))){
      const name=hp.previousElementSibling,id=key(name?.textContent||'');if(!expected.includes(id))continue;
      if(!bareName(name)||!active(name.parentElement.parentElement)||concealed(hp,root)||!newFormatAllowed(hp)||
         !is(hp.parentElement,liSelector)||!is(hp.parentElement.parentElement,'div')||!/^\d+$/.test(hp.textContent.trim())||
         hp.previousSibling?.nodeType!==3||!/^\s*:\s*$/.test(hp.previousSibling.data))return;
      const li=hp.parentElement;let sl=step(hp);
      if(id===expected[0]&&is(sl,'dl.codebox.spoiler')&&/^apparence\s*:?$/i.test(sl.querySelector('dt')?.textContent.trim()||''))sl=step(sl);
      const sp=step(sl),dl=step(sp),dm=step(dl);
      if(!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(sp)!=='vitesse'||!is(dl,header)||trim(dl.textContent)!=='dégâts'||stat(dm)!=='dégâts'||
         !/^\d+$/.test(sp.textContent.trim())||!/^\d+$/.test(dm.textContent.trim()))return;
      let last=dm,after=step(dm);
      if(after&&!(bareName(after)&&stat(step(after))==='vitalité'&&expected.includes(key(after.textContent))))return;
      const row={name,hp,li,last,id};names.push(id);if(!items.has(li))items.set(li,[]);items.get(li).push(row);
    }
    if(names.join('|')!==expected.join('|')||items.size!==2||Array.from(items.values()).map(v=>v.length).join(',')!=='1,3')return;
    const [first,second]=Array.from(items.keys());if(first.parentElement!==second.parentElement)return;
    const plans=[];
    for(const [li,rows] of items){
      const a=rows[0],head=trim(li.firstElementChild?.textContent||'');
      if(!is(li.firstElementChild,'em')||head!==(li===first?'vitesse':'dans la fosse !'))return;
      const sep=Array.from(li.children).filter(n=>is(n,'.combat-séparation')&&simpleRule(n)&&versus(n.textContent));
      if(sep.length!==(li===first?1:0))return;
      let start=li===first?sep[0]:a.name;while(line(start.previousSibling)||blank(start.previousSibling))start=start.previousSibling;
      const tail=range(start,li.lastChild);
      if(!tail.length||unsafe(tail)||!start.previousSibling||!rows.every(r=>tail.includes(r.name)&&tail.includes(r.last)))return;
      plans.push({li,tail});
    }
    const saved=[[first.parentElement,Array.from(first.parentElement.childNodes)],...plans.map(({li})=>[li,Array.from(li.childNodes)])];
    saveRepair(root,()=>{for(const [n,kids] of saved.slice().reverse())n.replaceChildren(...kids);});
    for(const {li,tail} of plans)li.after(...tail);
  }
  function repairArchiveGroups420(root){
    const group=[
      [4626,[120045,120240,122970],['rejeton rafistolé a','rejeton rafistolé b','rejeton rafistolé c','rejeton rafistolé d'],['vitesse','nuée de bric à brac'],['dans la fosse !']],
      [4212,[112522,113819,114988],['diablotin 1','diablotine a','diablotin 2','diablotine b'],['un pour tous','rapidité'],['dans la fosse']],
      [4771,[123269,123357,123851],['jeune diablotin a','jeune diablotin b','jeune diablotin c','jeune diablotin d'],['rapidité','résistant comme la roche'],['encerclement']]
    ].find(([topic,ids])=>ids.some(pid=>exactTurn(root,topic,pid)));
    if(!group)return;
    const expected=group[2],rows=[],doc=root.ownerDocument;
    const protectedNode='[hidden],[inert],.quote,blockquote,q,.spoiler,.spoiler_content,.codebox,.signature_div,.signature,[data-fdc-ignore]';
    for(const hp of Array.from(root.querySelectorAll(vital))){
      const name=hp.previousElementSibling,id=key(name?.textContent||'');if(!expected.includes(id))continue;
      if(!bareName(name)||name.children.length||hp.closest(protectedNode)||!newFormatAllowed(hp)||concealed(hp,root)||
         !/^\d+$/.test(hp.textContent.trim())||hp.previousSibling?.nodeType!==3||!/^\s*:\s*$/.test(hp.previousSibling.data))return;
      const li=hp.closest(liSelector),bar=hp.parentElement;
      if(!li||!is(li.parentElement,'div'))return;
      for(let n=bar;n!==li;n=n.parentElement)if(!is(n,'span,s,strike,del')||n.attributes.length)return;
      let sl=step(hp);if(group[0]===4626&&id===expected[0]&&oldBonusSpoiler(sl)&&/^apparence/i.test(sl.firstElementChild.textContent.trim()))sl=step(sl);
      const sp=step(sl),dl=step(sp),dm=step(dl);
      if(!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(sp)!=='vitesse'||!is(dl,header)||trim(dl.textContent)!=='dégâts'||stat(dm)!=='dégâts'||
         !/^\d+$/.test(sp.textContent.trim())||!/^\d+$/.test(dm.textContent.trim()))return;
      let last=dm,after=step(dm);
      if(is(after,header)&&trim(after.textContent)==='capacités spéciales'){
        last=after;while(blank(last.nextSibling))last=last.nextSibling;after=step(last);
      }
      if(after&&!(bareName(after)&&expected.includes(key(after.textContent)))&&
         !(is(after,'span,s,strike,del')&&!after.attributes.length&&Array.from(after.querySelectorAll(vital)).some(x=>expected.includes(key(x.previousElementSibling?.textContent||'')))))return;
      const parts=range(name,last);if(!parts.length||unsafe(parts)||parts.some(n=>n.nodeType===1&&n.matches(protectedNode)&&!oldBonusSpoiler(n)))return;
      rows.push({id,name,li,bar,parts,crossed:!!name.closest(strike)});
    }
    if(rows.map(r=>r.id).join('|')!==expected.join('|'))return;
    const first=rows[0].li,second=rows[1].li;if(first===second||rows.slice(1).some(r=>r.li!==second)||first.parentElement!==second.parentElement)return;
    const head=li=>{let n=li.firstElementChild;while(is(n,'s,strike,del,span')&&!n.attributes.length)n=n.firstElementChild;return is(n,'em,i')?trim(n.textContent):'';};
    if(!group[3].includes(head(first))||!group[4].includes(head(second)))return;
    const sep=Array.from(first.children).filter(n=>is(n,'.combat-séparation')&&simpleRule(n)&&versus(n.textContent)).at(-1);
    if(!sep||!(sep.compareDocumentPosition(rows[0].name)&4))return;
    const saved=new Map(),remember=n=>{if(n&&!saved.has(n))saved.set(n,Array.from(n.childNodes));};
    remember(first.parentElement);remember(first);remember(second);
    for(const r of rows)for(let n=r.bar;n!==r.li;n=n.parentElement)remember(n);
    const firstTail=range(sep,first.lastChild);if(!firstTail.length||unsafe(firstTail)||!firstTail.some(n=>n===rows[0].name||n.contains?.(rows[0].name)))return;
    // Snapshot the original containers. Every original node returns to its original position on restore.
    saveRepair(root,()=>{for(const [n,kids] of Array.from(saved).reverse())n.replaceChildren(...kids);});
    first.after(...firstTail);
    const gap=()=>doc.createElement('br');
    function wrapper(r){if(!r.crossed)return r.parts;const span=doc.createElement('span'),bar=doc.createElement('strike');bar.append(...r.parts);span.append(bar);return [span]}
    // For the first row preserve the visible separator and the team line, including their original barring.
    if(rows[0].crossed){const r=rows[0];let shell=r.bar;while(shell.parentElement!==first.parentElement)shell=shell.parentElement;
      const moved=wrapper(r);shell.after(gap(),...moved,gap());
      if(!shell.textContent.trim()&&!shell.querySelector('dl,img'))shell.remove();
    }
    const rest=[];for(const r of rows.slice(1))rest.push(gap(),gap(),...wrapper(r));second.after(...rest);
    // Remove only emptied formatting shells (not markers, effects or text).
    for(const r of rows.slice(1))for(let n=r.bar;n&&n!==r.li;){const parent=n.parentElement;if(!n.textContent.trim()&&!n.querySelector('dl,img')&&is(n,'span,s,strike,del'))n.remove();n=parent;}
  }
  function repairScopedDirectTail(root){
    const rej=exactTurn(root,4626,119919),gig=exactTurn(root,6154,151425);
    if(!rej&&!gig)return;
    const names=rej?['rejeton rafistolé a','rejeton rafistolé b','rejeton rafistolé c','rejeton rafistolé d']:["gig'gal nam'kal"];
    const safe='code,pre,blockquote,q,.quote,.quotecontent,.spoiler,.spoiler_content,.codebox,.signature,.signature_div,[hidden],[inert],[data-fdc-ignore]';
    const rows=[];
    for(const hp of Array.from(root.querySelectorAll(vital))){
      const n=hp.previousElementSibling;if(!bareName(n)||!names.includes(key(n.textContent))||hp.closest(safe)||concealed(hp,root))continue;
      const item=hp.parentElement;
      if(!is(item,liSelector)||!is(item.parentElement,'div')||!newFormatAllowed(item)||
         n.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(n.nextSibling.data)||n.nextSibling.nextSibling!==hp||
         !/^\d+$/.test(hp.textContent.trim())||!is(item.firstElementChild,'em'))return;
      let sl=step(hp);
      if(rej&&names[0]===key(n.textContent)&&is(sl,'dl.codebox.spoiler')&&/^apparence\s*:?$/i.test(sl.querySelector('dt')?.textContent.trim()||''))sl=step(sl);
      const sp=step(sl),dl=step(sp),dm=step(dl);
      if(!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(sp)!=='vitesse'||!is(dl,header)||!labels['dégâts'].test(trim(dl.textContent))||
         stat(dm)!=='dégâts'||!/^\d+\s*(?:↑|↓)?$/.test(sp.textContent.trim())||!/^\d+$/.test(dm.textContent.trim())||
         step(dm))return;
      const title=trim(item.firstElementChild.textContent);
      const first=names[0]===key(n.textContent);
      if(rej&&title!==(first?'vitesse':'dans la fosse !')||gig&&title!=='rapidité')return;
      const sep=Array.from(item.children).filter(x=>is(x,'div.combat-séparation')&&simpleRule(x)&&versus(x.textContent));
      if(first&&sep.length!==1||!first&&sep.length)return;
      let start=first?sep[0]:n;
      while(line(start.previousSibling)||blank(start.previousSibling))start=start.previousSibling;
      const tail=range(start,item.lastChild);if(!tail.includes(n)||!tail.includes(dm)||unsafe(tail)||!start.previousSibling)return;
      rows.push({item,parent:item.parentElement,tail,name:key(n.textContent)});
    }
    if(rows.map(r=>r.name).join('|')!==names.join('|')||new Set(rows.map(r=>r.item)).size!==rows.length||
       new Set(rows.map(r=>r.parent)).size!==1)return;
    const parents=new Map();
    for(const {item,parent} of rows){if(!parents.has(parent))parents.set(parent,Array.from(parent.childNodes));parents.set(item,Array.from(item.childNodes));}
    saveRepair(root,()=>{for(const [n,kids] of Array.from(parents).reverse())n.replaceChildren(...kids);});
    for(const {item,tail} of rows)item.after(...tail);
  }

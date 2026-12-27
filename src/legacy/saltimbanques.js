  // La fin du quatrième pouvoir de Ma’ui contient parfois le butin et
  // toutes les invocations. Garder la première partie dans la liste.
  function repairTroupe(root){
    if(!exactTurn(root,'saltimbanques')||!newFormatAllowed(root))return;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector('blockquote,code,pre,form'))return;
    const extras=Array.from(frame.children).filter(e=>is(e,'strong.stat-bonus'));
    if(extras.length!==2||extras.some(e=>e.childNodes.length||e.attributes.length!==1||!line(e.nextSibling)))return;
    const hp=extras[0].previousElementSibling,speed=extras[1].previousElementSibling;
    if(stat(hp)!=='vitalité'||stat(speed)!=='vitesse'||key(hp.previousElementSibling?.textContent||'')!=='gealbhan'||
       !visibleMarker(hp,root)||!visibleMarker(speed,root)||step(step(extras[0]))!==speed)return;
    const boss=Array.from(frame.children).find(e=>is(e,'strong.abyssal'));
    if(!boss||!visibleMarker(boss,root)||key(boss.textContent)!=="ma'ui - l'arlequine maudite")return;
    const list=frame.lastElementChild;
    if(!is(list,'ul')||list.attributes.length||concealed(list,root,true)||list.querySelector('blockquote,code,pre,form')||
       ![4,5].includes(list.children.length)||!(boss.compareDocumentPosition(list)&4))return;
    const trap=list.children[3],head=list.querySelector(header),box=head?.parentElement;
    if(!is(trap,liSelector)||trap.querySelector(reservedZones)||!box||box.closest(reservedZones)||!/^piège\s*:/i.test(trap.textContent.trim())||
       !is(head,header)||trim(head.textContent)!=='butin'||head.children.length||!line(head.previousSibling)||
       !/^\s*:\s*1 fiole d['’]eau élémentaire /i.test(head.nextSibling?.data||'')||concealed(head,root,true))return;
    let owner=box;
    while(is(owner,'em')&&!owner.attributes.length&&owner===owner.parentElement.lastElementChild)owner=owner.parentElement;
    if(owner!==trap&&owner!==list||owner===list&&list.children.length!==5)return;
    const names=Array.from(box.querySelectorAll('strong.invocation'));
    if(![1,3,6].includes(names.length)||box.querySelectorAll(vital).length!==names.length||
       names.some((n,i)=>key(n.textContent)!=='chagrin sournois '+(i+1)||n.children.length||
         stat(step(n))!=='vitalité'||!/^(?:100|K\.O)$/.test(step(n).textContent.trim())))return;
    const tail=range(head,box.lastChild);
    if(!tail.length||tail.some(n=>n.nodeType===1&&!is(n,'span,strong,br')))return;
    rememberChildren(root,frame,box);
    for(const n of extras)n.remove();
    list.after(...tail);
  }

  function sandMirror(card){
    const root=card.closest('.postbody');
    if(!exactTurn(root,'saltimbanques',true))return false;
    const outer=step(card),bar=outer?.firstChild;
    const crossed=is(outer,'span')&&!outer.attributes.length&&outer.childNodes.length===1&&is(bar,'strike')&&
      !bar.attributes.length&&bar.childNodes.length===3;
    const name=crossed?bar.firstChild:outer,hp=name?.nextSibling?.nextSibling;
    if(!is(name,'strong.invocation')||name.children.length||key(name.textContent)!=='mirage de gealbhan'||
       !/^\s*:\s*$/.test(name.nextSibling?.data||'')||!is(hp,'strong.vitalité')||hp.children.length||
       !(crossed?hp.textContent==='K.O':/^\d+$/.test(hp.textContent))||
       displayHidden(name)||displayHidden(hp)||unsafe([outer]))return false;
    const sep=step(crossed?outer:hp);
    const centered=is(sep,'div[align="center"]')&&sep.childNodes.length===1&&is(sep.firstChild,'div.titre2');
    if(!(centered||is(sep,'div.combat-séparation'))||!visibleMarker(sep,root)||!versus(sep.textContent))return false;
    build({auxiliary:true,healthOnly:true,noPortrait:true,name,out:crossed,health:{kind:'vitalité',val:hp,after:[]},
      fields:[],parents:crossed?[outer,bar]:[],nodes:crossed?[outer]:range(name,hp),none:true});
    return true;
  }

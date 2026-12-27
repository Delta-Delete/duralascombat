  // En autogestion, la partie après « VS » peut être une copie du bestiaire.
  // La quantité et les statistiques de base ne donnent pas les PV adverses.
  function bestiaryCopy(enemy){
    if(!/^([\p{L}’' -]{2,64})(?: x [1-9]\d?)?$/iu.test(enemy.textContent.trim()))return false;
    const copy=range(enemy,enemy.parentNode.lastChild);
    if(!copy.length||copy.some(n=>n.nodeType===1&&!line(n)&&
       !(n===enemy&&is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&
         is(n.firstChild,'strike')&&!n.firstChild.attributes.length&&!n.firstChild.children.length)))return false;
    const lines=copy.map(n=>line(n)?'\n':n.textContent).join('').split('\n').map(s=>s.trim()).filter(Boolean);
    const tail=lines.slice(-5);
    return lines.length>=6&&/^Famille\s*:\s*\S/i.test(tail[0])&&/^Description\s*:\s*\S/i.test(tail[1])&&
       /^Statistiques de base\s*:\s*Vitalité\s*:\s*\d+\s*;\s*Vitesse\s*:\s*\d+\s*;\s*Dégâts\s*:\s*\d+$/i.test(tail[2])&&
       /^Capacités spéciales\s*[?:]\s*\S/i.test(tail[3])&&/^Butin\s*[?:]\s*\S/i.test(tail[4]);
  }
  // Pour l'apprivoisement sans titre de tour, le sujet doit nommer la
  // créature. Les valeurs d'une monture dans le butin ne la décrivent pas.
  function managedTaming(root,enemy){
    if(enemy.nodeType!==3)return;
    const animal=/^([\p{L}][\p{L}’' -]{1,63})\s+(\{Espèce protégée\}(?:\s+amadouée?)?)$/iu.exec(enemy.data.trim());
    if(!animal||publishedBefore2024(root))return;
    const doc=root.ownerDocument;
    // Le thème répète le titre en haut et en bas. Le volet des sujets
    // similaires a aussi un h1.cattitle, dans une autre cellule.
    const headings=Array.from(doc.querySelectorAll('h1.cattitle')).filter(n=>
      !n.closest('.postbody,.catBottom')&&visibleMarker(n,doc.body));
    const titles=new Set(headings.map(n=>key(n.textContent)));
    if(titles.size>1)return;
    const title=/^\[quête spéciale\]\s*\[auto-géré\]\s*apprivoisement d'une? (.+)$/.exec(titles.size?key(headings[0].textContent):key(doc.title));
    if(!title||title[1]!==key(animal[1]))return;
    // Le butin peut contenir plusieurs nœuds texte contigus (espaces insécables).
    const lines=range(enemy,enemy.parentNode.lastChild).filter(n=>!neutralBreak(n));
    const [,media,rate,speed,damage,capture,effect,loot,...rest]=lines;
    if(!loot||rest.some(n=>n.nodeType!==3||n.previousSibling.nodeType!==3)||
       !is(media,'img[src]')||!visibleMarker(media,root)||
       lines.slice(0,8).some(n=>!line(n.previousSibling)||n!==media&&n.nodeType!==3)||
       !/^Capture\s*\/\s*Apprivoisement\s*:\s*\S/i.test(capture.data.trim())||
       !/^(?:Feinte|Ruade)\s*:\s*\S/i.test(effect.data.trim())||!/^Butin\s*:\s*\S/i.test(loot.data.trim()))return;
    const percent=/^Taux d['’]apprivoisement\s*:\s*((?:100|[1-9]?\d)\s*%)$/i.exec(rate.data.trim());
    const velocity=/^Vitesse\s*:\s*(\d{1,8})$/i.exec(speed.data.trim());
    const power=/^Dégâts\s*:\s*(\d{1,8})$/i.exec(damage.data.trim());
    if(!percent||!velocity||!power)return;
    function make(tag,css,text){
      const el=doc.createElement(tag);el.className=css;el.textContent=text;return el;
    }
    const label=text=>make('span','bestiaire-champ',text);
    const field=(kind,title,value)=>({kind,label:label(title),val:make('strong',kind,value),after:[]});
    return {name:make('strong','bestiaire-nom',animal[1].trim()),qualifier:doc.createTextNode(animal[2]),media,
      health:captureGauge(doc.createTextNode(percent[1]),'apprivoisement','Taux d’apprivoisement :'),
      fields:[field('vitesse','Vitesse',velocity[1]),field('dégâts','Dégâts',power[1])],label:label('Capacités spéciales'),
      rows:[capture,effect].map(node=>({unknown:true,parts:[node]})),nodes:range(enemy,effect),parents:[]};
  }
  function readSelfManaged(root){
    if(!root.querySelector('strong.invocation')||!archiveContext(root)||!newFormatAllowed(root))return 0;
    const frame=root.firstElementChild;
    if(!is(frame,'div')||frame.attributes.length||unsafe([frame])||frame.querySelector(reservedZones+',.titre')||
       rawOpening.test(frame.textContent)||frame.querySelectorAll(vital).length!==3||
       frame.querySelectorAll('strong.invocation').length!==2||frame.querySelectorAll('ul').length!==3)return 0;
    const damage=frame.querySelector('strong.dégâts'),first=damage?.firstChild;
    // L'ancienne fermeture « /strong> » est du texte. Exiger un entier seul
    // avant elle, puis une rupture et toute la fiche de l'animiste.
    const last=first?.nextSibling?.nodeType===3?first.nextSibling:first;
    const broken=first?.nodeType===3&&/^(\d{1,8})\/strong>$/.exec(first.data+(first===last?'':last.data));
    if(broken){
      if(damage.parentElement!==frame||damage!==frame.lastElementChild||!line(last.nextSibling)||
         damage.querySelectorAll('strong.invocation').length!==2)return 0;
      rememberChildren(root,frame,damage);
      const rest=range(last.nextSibling,damage.lastChild);
      damage.replaceChildren(broken[1]);damage.after(...rest);
    }
    function read(){
      const lists=Array.from(frame.querySelectorAll('ul'));
      if(lists.some(n=>n.parentElement!==frame||n.attributes.length||concealed(n,root,true)))return;
      const vs=step(lists[2]),enemy=step(vs);
      if(vs?.nodeType!==3||!line(vs.previousSibling)||!/^vs$/i.test(vs.data.trim())||!line(vs.nextSibling)||!enemy)return;
      const animal=managedTaming(root,enemy);
      if(!animal&&!bestiaryCopy(enemy))return;
      const effects=Array.from(lists[0].childNodes).filter(n=>!neutralBreak(n));
      if(effects.length!==4||!effects.every(li=>is(li,liSelector)&&visibleModelItem(li,root))||
         !is(effects[0],'li.imblocable')||trim(effects[0].firstElementChild?.textContent||'')!=='animiste'||
         lists.slice(1).some(l=>l.childNodes.length))return;
      const rows=[];
      for(const [i,hp] of Array.from(frame.querySelectorAll(vital)).entries()){
        const name=hp.previousElementSibling;
        if(!bareName(name)||hp.parentElement!==frame||!visibleMarker(name,root)||!visibleMarker(hp,root)||
           !/^\d{1,8}$/.test(hp.textContent.trim())||hp.children.length||name.classList.length!==1||
           !(i?is(name,'strong.invocation'):scopeRaces.has(name.className))||
           i&&step(lists[i-1])!==name||!i&&range(frame.firstChild,name).slice(0,-1).some(n=>
              !line(n)&&!(n.nodeType===3&&/^(?:combat\s*:)?$/i.test(n.data.trim()))))return;
        const row=parse(hp,root);
        if(!row||row.nodes[0]!==name||row.nodes.at(-1)!==lists[i]||row.fields.length!==2||
           row.fields.some((f,j)=>f.kind!==(j?'dégâts':'vitesse')||f.val.children.length||
             !/^\d{1,8}$/.test(f.val.textContent.trim())||f.after.length))return;
        rows.push(row);
      }
      if(animal)rows.push(animal);
      return {rows,partial:!animal};
    }
    try{
      const group=read();
      if(!group){if(broken)restore(root);return 0}
      if(group.partial)partialArchives.add(root);
      const cards=group.rows.map(build);
      recognizeZeroKO(cards,false);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }

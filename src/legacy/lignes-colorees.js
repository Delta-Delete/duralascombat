    // Un titre JcJ doit désigner les deux combattants, dans l'ordre et de
    // part et d'autre d'une séparation visible. Le sigle seul ne suffit pas.
    const jcjTitle=s=>/^\[jcj\]\s*([^<>\[\]:]{1,100})\s+contre\s+([^<>\[\]:]{1,100})$/i.exec(s);
    function confirmedDuel(heading,duel,rows){
      const pair=rows.filter(r=>r.archiveHeading===heading);
      if(pair.length!==2||key(duel[1])===key(duel[2])||
         pair.some((r,i)=>r.nodes[0].parentNode!==heading.parentNode||key(r.name.textContent)!==key(duel[i+1])))return false;
      return range(pair[0].nodes.at(-1),pair[1].nodes[0]).some(n=>
        opposition(n)&&visibleMarker(n,root)&&simpleRule(n)&&versus(n.textContent));
    }
    const crossedGroup=r=>{
      const shell=r.nodes.length===1&&r.nodes[0];
      return is(shell,'span')&&!shell.attributes.length&&shell.childNodes.length===1&&
        is(shell.firstChild,strike)&&!shell.firstChild.attributes.length?shell.firstChild:null;
    };
    function archiveLines(block){
      const raw=lines(block),result=[];
      for(let i=0;i<raw.length;i++){
        const row=raw[i],n=row.nodes.length===1&&row.nodes[0];
        // Un combattant tombé peut être grisé en entier. Garder l'enveloppe
        // d'origine et ne jamais raccorder son contenu à une ligne extérieure.
        if(is(n,'font[color]')&&n.attributes.length===1&&/^(?:grey|gray)$/i.test(n.getAttribute('color'))&&
           visible(n)&&is(n.firstChild,'strong')&&n.querySelector('br')){
          const sub=lines(n),gap={block:n,nodes:[],text:''};
          if(sub.length>=3&&/:\s*(?:d\])?morte?\b/i.test(sub[0].text)&&
             /^vitesse\s*:/i.test(sub[1].text)&&/^dégâts?\s*:/i.test(sub[2].text)){
            result.push(gap,...sub,gap);continue;
          }
        }
        // Une ligne de présentation n'est pas une statistique. N'accepter le
        // saut avant les PV qu'après la mention « corps réceptacle ».
        const next=raw[i+1];
        if(n?.nodeType===3&&/^.{1,76}\(corps? réceptacle\s*:\s*[^()]{1,75}\)$/i.test(row.text)&&
           next?.nodes.length===1&&(is(next.nodes[0],'font[color]')||next.nodes[0].nodeType===3&&ko(next.text))&&
           /^vitesse\s*:/i.test(raw[i+2]?.text)&&/^dégâts?\s*:/i.test(raw[i+3]?.text)){
          result.push({block,nodes:[n,doc.createTextNode(' : '),...next.nodes],text:row.text+' : '+next.text});
          i++;continue;
        }
        result.push(row);
      }
      return result;
    }
    function archiveHealth(row){
      const ordinary=field(row,'vitalité');
      if(ordinary)return ordinary;
      const [first,sep,n]=row.nodes;
      // Si l'ouverture de couleur est restée en texte brut juste devant
      // le nom, l'écarter de l'identité sans la retirer du message.
      if(row.nodes.length===3&&first.nodeType===3&&/^\s*\[color:[0-9a-f]{4,8}=gr[ae]y\s*$/i.test(first.data)&&
         is(sep,'strong')&&n.nodeType===3&&/^\s*:\s*morte?\s*$/i.test(n.data)){
        const hp=field({...row,nodes:[sep,n],text:text([sep,n]).trim()},'vitalité');
        if(hp)return {...hp,start:sep};
      }
      if(row.nodes.length!==3||!is(first,'strong')||sep?.nodeType!==3||!is(n,'font[color]')||
         n.children.length||n.attributes.length!==1||!colors['dégâts'].has(n.getAttribute('color').toLowerCase())||
         !row.nodes.every(v=>clean(v)))return;
      // Restes de balise et notes de défaite. Ne rien réécrire à
      // l'écran et ne jamais déduire une mort de la seule couleur rouge.
      const damaged=/^\s*:\s*$/.test(sep.data)&&/^d\]MORTE?$/i.test(n.textContent.trim());
      const explanation=/^\s*:\s*morte?\s*$/i.test(sep.data)&&
        /^[\p{L}’' -]{1,60} succombe de ses blessures\b.{0,90}$/iu.test(n.textContent.trim());
      if(!damaged&&!explanation)return;
      const nodes=damaged?[first,sep,doc.createTextNode(n.textContent.trim().slice(2))]:[first,sep];
      const hp=field({...row,nodes,text:text(nodes).trim()},'vitalité');
      if(!hp)return;
      if(damaged){hp.val.textContent=n.textContent;hp.death=true}
      else hp.after=[doc.createTextNode(' '),archiveCopy(n)];
      return hp;
    }
    // Une vitesse de la mauvaise couleur et des PV en texte brut ne valent
    // pas deux témoins. Exiger une fiche sœur numérotée, de même série,
    // avec les deux valeurs identiques et leurs couleurs non ambiguës.
    function numberedAlly(hp,speed,damage,seq,i){
      if(hp.source||!speed.mismatch||!damage.typed||!/^\d+$/.test(hp.val.textContent)||
         !/^\d+$/.test(speed.val.textContent)||!/^\d+$/.test(damage.val.textContent))return false;
      const series=h=>/^([\p{L}’' -]{2,64}) ([A-Z]|\d{1,2})\s*:\s*$/u.exec(h.prefix);
      const group=series(hp);if(!group)return false;
      for(let j=i+3;j<seq.length&&j<=i+40;j++){
        const row=seq[j];
        if(title(row)||row.nodes.some(n=>is(n,'hr')||opposition(n))||/^[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$/i.test(row.text))break;
        if(!row.text.startsWith(group[1]+' '))continue;
        const peer=field(row,'vitalité'),id=peer&&series(peer);
        if(!id||group[1]!==id[1]||group[2]===id[2])continue;
        const fast=field(seq[j+1],'vitesse'),hit=field(seq[j+2],'dégâts');
        if(fast?.typed&&hit?.typed&&fast.val.textContent===speed.val.textContent&&hit.val.textContent===damage.val.textContent)return true;
      }
      return false;
    }

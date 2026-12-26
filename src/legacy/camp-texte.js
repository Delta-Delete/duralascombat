  // Certaines traques finissent par un camp entier en texte brut. Il faut une
  // fiche balisée juste avant, une opposition, la vitesse du camp et quatre
  // lignes par adversaire. Ne rien prélever dans une prose ou un camp incomplet.
  function readPlainCamp(card){
    const sep=step(card);
    if(!is(sep,'div.combat-séparation,div[align="center"]')||!originals.has(card)||!active(sep)||
       card.closest('li,ul,ol,s,del,strike')||!card.querySelector('.fdc-stats > .vitesse')||
       !card.querySelector('.fdc-stats > .dégâts')||!versus(sep.textContent)||
       !Array.from(sep.childNodes).every(n=>n.nodeType===3||
        (is(n,'br,strong,b')&&!n.attributes.length&&!n.children.length)))return;
    const team=step(sep),speed=team?.nodeType===3&&team.data.trim().match(plainTeam);
    if(!speed||!line(team.previousSibling)||!official.test(trim(speed[1]))||
       (key(speed[2])!=='auto'&&integer(speed[2])===null))return;
    const br=n=>line(n)&&!n.attributes.length;
    const doc=card.ownerDocument,rows=[];
    const tag=(css,text,kind='strong')=>{
      const el=doc.createElement(kind);
      el.className=css;el.textContent=text;return el;
    };
    const field=(title,kind,text)=>({kind,val:tag(kind,text),label:tag('bestiaire-champ',title,'span'),after:[]});
    let cursor=team.nextSibling;
    while(br(cursor)){
      while(br(cursor)||(cursor?.nodeType===3&&!cursor.data.trim()))cursor=cursor.nextSibling;
      if(!cursor||is(cursor,'.signature_div,.post-signature,.signature,.clear,.edited'))break;
      const frame=is(cursor,'span')&&!cursor.attributes.length&&cursor.childNodes.length===1?cursor.firstChild:cursor;
      const crossed=is(frame,strike)&&!frame.attributes.length;
      const start=crossed?frame.firstChild:cursor;
      const values=[];
      let end=start;
      for(let i=0;i<4;i++){
        if(i){if(!br(end.nextSibling))return;end=end.nextSibling.nextSibling}
        if(end?.nodeType!==3||end.data.length>150||/[\r\n]/.test(end.data.trim()))return;
        values.push(end.data.trim());
      }
      if(crossed&&end.nextSibling)return;
      const head=/^([\p{L}][\p{L}\p{M}\d ’'–-]{0,89})\s*:\s*(.+)$/u.exec(values[0]);
      const fast=/^vitesse\s*:\s*(.+)$/i.exec(values[1]);
      const hit=/^dégâts?\s*:\s*(.+)$/i.exec(values[2]);
      if(!head||!fast||!hit||/\b(?:engin|si[eè]ge|tr[ée]buchet|catapulte|baliste)s?\b/i.test(head[1])||
         (!ko(head[2])&&integer(head[2])===null)||integer(fast[1])===null||integer(hit[1])===null||
         !/^capacités? spéciales?\s*:\s*(?:\/|\.{2,}|…|[-–—]|aucune(?: capacité spéciale)?\.?)$/i.test(values[3]))return;
      const out=ko(head[2])||(crossed&&integer(head[2])===0);
      rows.push({name:tag('bestiaire-nom',head[1].trim()),out,retired:crossed&&!out,
        health:{kind:'vitalité',val:tag('vitalité',head[2]),after:[]},
        fields:[field('Vitesse','vitesse',fast[1]),field('Dégâts','dégâts',hit[1])],
        nodes:crossed?[cursor]:range(start,end),parents:[],none:true});
      cursor=(crossed?cursor:end).nextSibling;
    }
    if(!rows.length||cursor&&!is(cursor,'.signature_div,.post-signature,.signature,.clear,.edited'))return;
    for(const row of rows)build(row);
    if(decorate(sep,'data-fdc-versus'))compactEdges(sep);
  }

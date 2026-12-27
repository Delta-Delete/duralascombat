  // Les deux rubriques Bonus et Malus se suivent, parfois complétées par
  // Capacités spéciales. Une rubrique vide ou « / » ne donne aucune puce.
  // Valider l'ensemble avant de retirer une seule ligne du message.
  function pairedPowers(seq,index,rowEnd,{safeSkill,title,capLabel,archiveHealth}){
    const first=seq[index],bonus=/^\s*bonus\s*:\s*/i,malus=/^\s*malus\s*:\s*/i;
    if(index<3||!bonus.test(first?.text)||!newFormatAllowed(first.block))return;
    const special=/^\s*capacités? spéciales?\s*:\s*/i;
    const fraction=/^(\d{1,2})\s*\/\s*(\d{1,2})\s*[-–—]\s*(?=\p{Lu})/u;
    const stop=row=>title(row)||archiveHealth(row)||
      /^(?:butins?\s*:|[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$)/i.test(row.text);
    // Une ligne blanche peut séparer deux partitions numérotées.
    let end=index+1;
    for(;end<seq.length&&end-index<=24;end++){
      const row=seq[end];
      if(malus.test(row.text))break;
      if(!row.nodes.length&&fraction.test(seq[end+1]?.text))continue;
      if(!row.text||bonus.test(row.text)||special.test(row.text)||stop(row))return;
    }
    if(end-index>24||!malus.test(seq[end]?.text))return;
    const partial={last:rowEnd,none:true,partial:true};
    const rows=[],opaque=[];
    const inline=n=>safeSkill(n)&&(n.nodeType===3||!n.children.length&&(
      is(n,'i,em,b,strong')&&!n.attributes.length||is(n,'font[color]')&&n.attributes.length===1));
    const modifier=text=>/^x\d{1,2}\s+[\p{L}’' -]{2,60}$/iu.test(text)||
      /^[+−-]\d{1,3}\s*% de dégâts dans [\p{L}’' -]{2,60}$/iu.test(text)||
      /^attaque x\d{1,2} \([\p{L}’' -]{2,60}\), [\p{L}’' -]{2,60}\s*:\s*\S.{1,800}$/iu.test(text);
    let number,total;
    function read(row,heading){
      const head=row.nodes[0];
      if(row.text.length>1800||!row.nodes.every(inline)||
         heading&&(head?.nodeType!==3||!heading.test(head.data)))return false;
      const text=heading?row.text.replace(heading,''):row.text;
      if(!text||text==='/')return heading&&row.nodes.length===1;
      const part=fraction.exec(text);
      if(part){
        const n=Number(part[1]),size=Number(part[2]);
        if(!n||n>size||number&&(n!==number+1||size!==total)||heading&&heading!==bonus||!number&&!heading)return false;
        number=n;total=size;
      }else if(!heading&&number)return false;
      const effect=part?text.slice(part[0].length):text;
      if(/^(?:(?:tour|t)\s*\d+|condition|effet|durée|coût|exemple|description|note|butin|rappel|bonus|malus)s?\s*:/i.test(effect))return false;
      // Ces deux indications sans nom de capacité ne sont valides que dans
      // leur rubrique. Le pourcentage décrit le calcul déjà fait par le juge.
      const terrain=heading===bonus&&/^\+[1-9]\d?\s*% stats$/i.test(text)||
        heading===malus&&/^En cas de combat, la vitalité des combattants baisse de [1-9]\d?\s*%, que le combat soit un combat membre contre membre ou membre contre ennemi\.$/i.test(text);
      const flags=oldBonusEntry(effect)||(terrain||(!heading||heading===bonus)&&modifier(text))&&legacyStateFlags(text);
      if(!flags||flags.note)return false;
      const parts=row.nodes.map(archiveCopy);
      // « Malus » est une précision de l'arbitre, pas un état de blocage.
      if(heading&&heading!==malus)parts[0].data=parts[0].data.replace(heading,'');
      rows.push({...flags,parts});
      return true;
    }
    if(!read(first,bonus))return partial;
    for(let j=index+1;j<end;j++){
      const row=seq[j],box=row.nodes.length===1&&row.nodes[0];
      if(!row.nodes.length){
        if(!number)return partial;
        continue;
      }
      // Le volet d'origine reste en tête. Ne jamais en extraire d'effet,
      // de statistique ou d'état pour la ligne qui le suit.
      if(j===index+1&&first.text.replace(bonus,'')===''&&roundSpoiler(box)&&
         is(box.firstElementChild,'dt.spoiler_title')&&!displayHidden(box.firstElementChild)&&
         readableChildren(box.firstElementChild)&&
         /^(?:les |liste des )?partitions\s*:?$/i.test(box.firstElementChild.textContent.trim())){
        opaque.push(box);continue;
      }
      if(!read(row))return partial;
    }
    if(!read(seq[end],malus))return partial;
    if(special.test(seq[end+1]?.text)){
      end++;
      if(!read(seq[end],special))return partial;
    }
    const after=seq[end+1];
    if(after?.nodes.length&&!stop(after))return partial;
    return {last:seq[end].nodes.at(-1),rows,none:!rows.length,label:capLabel(),opaque,interstitial:opaque};
  }

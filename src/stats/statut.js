  // Un état complet peut préciser le tour ou une variation. Une condition ou
  // une annonce (« KO au prochain tour ») ne prouve pas une défaite.
  const downState=/^(?:k\s*\.?\s*o\.?|mort(?:e)?)(?:\s+(?:(?:depuis(?:\s+le)?|le|au)\s+)?t(?:our)?\s*\d+)?$/i;
  const zeroEffect=/^0(?:\s*pv)?(?:\s*\([+−-]\s*\d+\s*\/\s*t(?:our)?\))?\s*✟?$/i;
  function ko(text){
    const s=text.trim().replace(/^0(?:\s*pv)?\s*(?:[-–—]\s*)?/i,'').replace(/\s*✟$/,'').trim();
    if(downState.test(s))return true;
    const wrapped=/^(?:\(([^()]+)\)|\[([^\[\]]+)\])$/.exec(s);
    if(wrapped)return downState.test((wrapped[1]||wrapped[2]).trim());
    return /^(?:k\s*\.?\s*o\.?|mort(?:e)?)\s*(?:\(\s*(?:t(?:our)?\s*\d+|[+−-]\s*\d+\s*(?:\/\s*t(?:our)?|%))\s*\)|[+−-]\s*\d+\s*\/\s*t(?:our)?)$/i.test(s);
  }

  // Ignorer les anciennes valeurs barrées. Si un fragment est masqué, seul
  // un K.O. visible d'un seul tenant tranche le statut. On ne recolle jamais
  // deux morceaux séparés par un texte invisible pour former un nouvel état.
  function healthReading(hp){
    if(concealed(hp,hp.parentElement,true))return {text:'',uncertain:true};
    if(!hp.children.length)return {text:hp.textContent.trim(),uncertain:false};
    const parts=[''],pending=[hp];
    let revised=false,hidden=false;
    while(pending.length){
      const n=pending.pop();
      if(n.nodeType===3)parts[parts.length-1]+=n.data;
      else if(n.nodeType===1){
        if(n!==hp&&concealed(n,n.parentElement,true)){
          if(n.textContent.trim()){hidden=true;parts.push('')}
        }else if(is(n,strike)){
          if(!parts[0].trim()&&integer(n.textContent)!==null)revised=true;
          if(n.textContent.trim())parts.push('');
        }else if(is(n,'br,img,hr')){
          parts.push('');
        }else{
          for(let c=n.lastChild;c;c=c.previousSibling)pending.push(c);
        }
      }
    }
    const visible=parts.map(s=>s.trim()).filter(Boolean);
    let text=visible.length===1?visible[0]:'';
    if(revised)text=text.replace(/^→\s*/,'');
    // Une ancienne valeur barrée seule n'indique ni un vivant ni un K.O.
    // Ne jamais fabriquer « KO » en joignant deux fragments de lignes.
    const uncertain=visible.length!==1||hidden&&!ko(text);
    return {text:uncertain?'':text,uncertain};
  }

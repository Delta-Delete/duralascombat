  // Un état complet peut préciser le tour ou une variation. Une condition ou
  // une annonce (« KO au prochain tour ») ne prouve pas une défaite.
  const downState=/^(?:k\s*\.?\s*o\.?|mort(?:e)?)(?:\s+(?:(?:depuis(?:\s+le)?|le|au)\s+)?t(?:our)?\s*\d+)?$/i;
  const zeroEffect=/^0(?:\s*pv)?(?:\s*\([+−-]\s*\d+\s*\/\s*t(?:our)?\))?\s*✟?$/i;
  function ko(text){
    const s=text.trim().replace(/^0(?:\s*(?:pv|points?\s+de\s+vie|vies?))?\s*(?:[-–—]\s*)?/i,'')
      .replace(/✟$/,'').trimEnd().replace(/!+$/,'').trim();
    if(downState.test(s))return true;
    const wrapped=/^(?:\(([^()]+)\)|\[([^\[\]]+)\])$/.exec(s);
    if(wrapped)return downState.test((wrapped[1]||wrapped[2]).trim());
    return /^(?:k\s*\.?\s*o\.?|mort(?:e)?)\s*(?:\(\s*(?:t(?:our)?\s*\d+|[+−-]\s*\d+\s*(?:\/\s*t(?:our)?|%))\s*\)|[+−-]\s*\d+\s*\/\s*t(?:our)?)$/i.test(s);
  }

  // Le lecteur et le rendu reconnaissent les mêmes flèches. Une flèche en
  // début de ligne ne suffit jamais à elle seule à annoncer une défaite.
  const correctionArrow=/(?:[➽➤➜→⇒»⟶⟹➔➡>]\uFE0F?|[-=]>)/u;
  const correctionStart=new RegExp('^'+correctionArrow.source+'\\s*','u');
  function oldHealth(bar){
    // L’ancienne valeur peut encore porter une unité et des annotations.
    // Exiger un nombre complet, sans joindre des fragments masqués.
    const text=bar.textContent.trim();
    if(text.length>240)return false;
    const old=/^([\d \u00a0\u202f]+)(?:\s*(?:pv|points? de vie|vies?))?(?:\s*(?:\([^()\n]{1,85}\)|\[[^\[\]\n]{1,85}\]|\{[^{}\n]{1,85}\})){0,3}$/iu.exec(text);
    if(!old||integer(old[1])===null)return false;
    return !bar.children.length||Array.from(bar.querySelectorAll('*')).every(n=>
      !is(n,'br,img,hr,sub,sup')&&!concealed(n,bar,true));
  }

  function healthResult(text,hidden=false){
    // Un « ? », des points de suspension ou une flèche sans valeur ne
    // donnent aucune indication sur l'état actuel du combattant.
    const uncertain=!text||/^[\s\p{P}\p{S}\uFE0F]+$/u.test(text)||hidden&&!ko(text)||
      /^0(?:[.,]0+)?(?:\s*(?:pv|points?\s+de\s+vie))?\s*\//i.test(text)&&!zeroHealth(text);
    return {text:uncertain?'':text,uncertain};
  }
  // Ignorer les anciennes valeurs barrées. Si un fragment est masqué, seul
  // un K.O. visible d'un seul tenant tranche le statut. On ne recolle jamais
  // deux morceaux séparés par un texte invisible pour former un nouvel état.
  function healthReading(hp){
    if(concealed(hp,hp.parentElement,true))return {text:'',uncertain:true};
    if(!hp.children.length)return healthResult(hp.textContent.trim());
    const parts=[''],pending=[hp];
    let crossed=null,started=false,hidden=false;
    while(pending.length){
      const n=pending.pop();
      if(n.nodeType===3){
        if(n.data.trim())started=true;
        parts[parts.length-1]+=n.data;
      }
      else if(n.nodeType===1){
        if(n!==hp&&concealed(n,n.parentElement,true)){
          if(n.textContent.trim()){hidden=true;parts.push('')}
        }else if(is(n,strike)){
          if(n.textContent.trim()){
            if(!started)crossed=n;
            parts.push('');
          }
        }else if(is(n,'br,img,hr')){
          parts.push('');
        }else{
          for(let c=n.lastChild;c;c=c.previousSibling)pending.push(c);
        }
      }
    }
    const visible=parts.map(s=>s.trim()).filter(Boolean);
    let text=visible.length===1?visible[0]:'';
    if(crossed&&correctionStart.test(text))
      text=oldHealth(crossed)?text.replace(correctionStart,''):'';
    // Une valeur barrée suivie d’une flèche vide ne permet pas de trancher.
    // Ne jamais fabriquer « KO » en joignant deux fragments de lignes.
    return healthResult(text,hidden);
  }

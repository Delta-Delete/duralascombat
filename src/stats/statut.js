  // Un entier de combat peut employer des espaces comme séparateurs de milliers.
  const integer=s=>{
    if(!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)$/.test(s.trim()))return null;
    const v=Number(s.replace(/\s+/g,''));
    return Number.isSafeInteger(v)?v:null;
  };
  // Les unités de vitalité et le maximum explicite font partie de la
  // mesure. Un maximum nul, incomplet ou ambigu ne valide pas un zéro.
  function afterZero(text){
    const zero=/^0(?:[.,]0+)?(?:\s*(?:pv|points?\s+de\s+vie|vies?))?\s*/i.exec(text);
    return zero?text.slice(zero[0].length):null;
  }
  function zeroHealth(text){
    const rest=afterZero(text);
    if(rest===null)return false;
    if(!rest||rest==='✟')return true;
    const ratio=/^\/\s*(\d[\d \u00a0\u202f]{0,20})(?:\s*(?:pv|points?\s+de\s+vie|vies?))?\s*✟?$/i.exec(rest);
    return !!ratio&&integer(ratio[1])>0;
  }
  // Dans les anciennes fiches, le résultat après « = » est celui du
  // juge (ex. 140-335=0). Ne jamais exécuter ni recalculer la formule.
  function postedZero(text){
    if(text.length>160)return false;
    const loss=/^0(?:\s*pv)?\s*\(\s*[-−]\s*([\d \u00a0\u202f]{1,21})\s*(?:pv)?\s*\)$/i.exec(text);
    if(loss)return integer(loss[1])>0;
    const note=/^0(?:\s*pv)?\s*\(([^()]+)\)$/i.exec(text);
    const equation=/^([\d +−\u00a0\u202f-]+)=\s*0(?:\s*pv)?$/i.exec(note?note[1].trim():text);
    if(!equation)return false;
    const terms=equation[1].split(/[+−-]/);
    return terms.length>=2&&terms.length<=9&&terms.every(part=>integer(part)!==null);
  }
  // Une perte chiffrée explique un K.O. déjà déclaré. Un jet annoncé
  // n’est pas encore un ralliement réussi. Préserver toute la mention.
  function postedDefeat(text){
    if(text.length>110)return false;
    const report=/^(?:0\s+k\.?\s*o\.?|k\.?\s*o\.?\s*;\s*0)\s*\(\s*[-−]\s*([\d \u00a0\u202f]{1,21})\s*(?:hit|c\.?[rc]\.?)\s*\)(?:\s+jet de ralliement\.?)?$/i.exec(text);
    return !!report&&integer(report[1])>0;
  }
  // Ces pertes sont des annotations du juge séparées du zéro d’origine.
  // Une soustraction écrite directement dans les PV ne leur est pas équivalente.
  function reportedLosses(hp){
    const value=hp.querySelector(':scope > .fdc-reading'),note=value?.lastChild;
    if(!is(note,'.fdc-note')||!note.children.length||value.childNodes.length!==2||
       value.firstChild.nodeType!==3||value.firstChild.data.trim()!=='0'||concealed(value,hp.parentElement,true))return false;
    return Array.from(note.childNodes).every(n=>n.nodeType===3?!n.data.trim():
      is(n,'font[color]')&&!n.children.length&&/^(?:red|#ff0000)$/i.test(n.getAttribute('color'))&&
      /^\s*[-−]\d{1,8}\s*$/.test(n.textContent)&&!concealed(n,value,true));
  }
  // Un état complet peut préciser le tour ou une variation. Une condition ou
  // une annonce (« KO au prochain tour ») ne prouve pas une défaite.
  // Un même libellé est narratif dans un titre et décisif dans les PV.
  const downLabel=String.raw`^(?:k\s*\.?\s*o\.?|morte?|`+outsideCombat.words+')';
  const downState=new RegExp(downLabel+String.raw`(?:\s+(?:(?:depuis(?:\s+le)?|le|au)\s+)?t(?:our)?\s*\d+)?$`,'iu');
  // Séparer le statut de la machine d'un K.O. ou d'une condition de panne.
  const offlineLabel=/^hors(?:\s+|\s*[-‐‑]\s*)service\b/i;
  const offlineStatus=new RegExp(offlineLabel.source+'$','i');
  const downWithNote=new RegExp(downLabel+String.raw`\s*(?:\(([^()]{1,62})\)|[+−-]\s*\d+\s*\/\s*t(?:our)?)$`,'iu');
  const zeroEffect=/^0(?:\s*pv)?(?:\s*\([+−-]\s*\d+\s*\/\s*t(?:our)?\))?\s*✟?$/i;
  // Accepter une seule précision numérique après un état complet. Le signe
  // négatif signale une perte. Un nombre positif doit préciser la base.
  // Les unités, séparateurs de milliers et zéros suivent les règles des PV.
  function downNote(value){
    if(zeroHealth(value)||/^(?:t(?:our)?\s*\d+|[+−-]\s*\d+\s*(?:\/\s*t(?:our)?|%))$/i.test(value))return true;
    const amount=/^([−-])?\s*(\d[\d \u00a0\u202f]{0,20})(?:\s*(?:pv|points?\s+de\s+vie))?(\s+de\s+base)?$/i.exec(value);
    if(!amount||integer(amount[2])===null)return false;
    const [,loss,,base]=amount;
    return loss?!base:!!base;
  }
  function ko(text){
    if(postedDefeat(text.trim()))return true;
    const s=text.trim().replace(/^0(?:\s*(?:pv|points?\s+de\s+vie|vies?))?\s*(?:[-–—]\s*)?/i,'')
      .replace(/✟$/,'').trimEnd().replace(/!+$/,'').trim();
    if(downState.test(s))return true;
    const wrapped=/^(?:\(([^()]+)\)|\[([^\[\]]+)\])$/.exec(s);
    if(wrapped)return downState.test((wrapped[1]||wrapped[2]).trim());
    const annotated=downWithNote.exec(s);
    return !!annotated&&(!annotated[1]||downNote(annotated[1].trim()));
  }

  // Une précision lue à côté du champ peut conditionner la défaite.
  // Les effets du tour, barèmes et notes sans condition restent indépendants.
  function conditionalDefeat(after,root){
    if(after.some(n=>n.nodeType!==3&&!visibleMarker(n,root)))return false;
    const note=after.map(n=>n.textContent).join('').trim();
    return /^(?:\([^()]{1,85}\)|\{[^{}]{1,65}\}|\[[^\[\]\n]{1,70}\])$/u.test(note)&&
      /(?:^|[^\p{L}])(?:si|s['’]ils?|en\s+cas|prochain(?:es?|s|ement)?|conditions?|chances?|risques?|potentiellement)(?!\p{L})/iu.test(note);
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
      !is(n,'br,sub,sup,'+readingBreak)&&!concealed(n,bar,true));
  }

  // « ??? PV » et « ???/100 » n'indiquent pas la vitalité actuelle.
  // L'unité et le plafond éventuels ne rendent pas la mesure certaine.
  // Un point d'interrogation dans une note après la mesure reste une note.
  function missingHealth(text){
    const wrapped=/^\(([^()]+)\)$|^\[([^\[\]]+)\]$/.exec(text);
    if(wrapped)text=(wrapped[1]||wrapped[2]).trim();
    // Un nombre négatif ne précise pas à lui seul si la cible est K.O.
    if(/^[−–—-]\s*\d/.test(text))return true;
    if(!text||/^[\s\p{P}\p{S}\uFE0F]+$/u.test(text))return true;
    if(/^(?:[([]\s*)?(?:[?？…⋯]|\.{2}|[-−–—]+(?=\s*(?:pv|vies?|points?|\/)))/iu.test(text))return true;
    return /^(?:[aà] calculer|inconnue?)(?:\s*(?:pv|vies?|points?\s+de\s+vie))?(?:\s*\/|$)/i.test(text);
  }
  function healthResult(text,hidden=false,field){
    // Même sans barre sur l'ancienne valeur, « 100 ➜ ? » ne permet pas
    // d'additionner. La flèche seule n'atteste toujours pas une défaite.
    const arrow=correctionArrow.exec(text);
    const correction=arrow&&integer(text.slice(0,arrow.index).replace(/(?:pv|vies?|points?\s+de\s+vie)\s*$/i,''))!==null;
    // « 0 % » peut être arrondi et « 0 - 20 » ne donne pas une
    // vitalité absolue. Un modificateur de tour entre parenthèses reste distinct.
    const rest=afterZero(text)||'';
    const ambiguousZero=/^(?:%|[−–—-]\s*\d)/.test(rest);
    const pendingResult=/^[\d +−\u00a0\u202f-]{1,140}=\s*(?:[?…]+|0\s*%)?$/u.test(text);
    const uncertain=pendingResult||ambiguousZero&&!postedZero(text)&&!(field&&reportedLosses(field))||missingHealth(text)||
      hidden&&(postedDefeat(text)||!ko(text))||
      correction&&missingHealth(text.slice(arrow.index+arrow[0].length).trim())||
      rest.startsWith('/')&&!zeroHealth(text);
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
        // Seul le volet de calcul terminal et explicitement titré peut
        // accompagner ce relevé. Son contenu ne participe jamais aux PV.
        if(!pending.length&&is(n,'dl.codebox.spoiler')&&n.children.length===2&&
           is(n.firstElementChild,'dt.spoiler_title')&&is(n.lastElementChild,'dd')&&
           /^calc\s*:?$/i.test(n.firstElementChild.textContent.trim())&&
           (postedZero(parts[0].trim())||postedDefeat(parts[0].trim())))continue;
        if(n!==hp&&concealed(n,n.parentElement,true)){
          if(n.textContent.trim()){hidden=true;parts.push('')}
        }else if(is(n,'sub,sup')&&n.textContent.trim()){
          // Un exposant ou un indice ne complète ni un nombre ni le mot KO.
          return {text:'',uncertain:true};
        }else if(is(n,strike)){
          if(n.textContent.trim()){
            if(!started)crossed=n;
            parts.push('');
          }
        }else if(is(n,'br,'+readingBreak)){
          if(n.textContent.trim())hidden=true;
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
    return healthResult(text,hidden,hp);
  }

  function effective(el){
    if(is(el,vital))return healthReading(el).text;
    if(!el.querySelector(strike))return el.textContent.trim();
    const clone=el.cloneNode(true);
    clone.querySelectorAll(strike).forEach(n=>n.remove());
    return clone.textContent.trim();
  }

  function healthOnlyValue(text){
    const t=text.trim();
    if(ko(t))return true;
    const wrapped=/^\{\s*([^{}]+?)\s*\}$|^\(\s*([^()]+?)\s*\)$/.exec(t);
    const value=(wrapped?(wrapped[1]||wrapped[2]):t).trim();
    const match=/^(\d+(?:[ \u00a0\u202f]\d{3})*)(?:\s*(pv|points? de vie|vies?)(?:\s+restantes?)?)?$/iu.exec(value);
    return !!match&&integer(match[1])!==null;
  }

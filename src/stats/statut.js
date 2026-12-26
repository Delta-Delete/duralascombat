  // Accepter uniquement un état entier, jamais une éventualité (« KO au prochain tour »).
  const downState=/^(?:k\s*\.?\s*o\.?|mort(?:e)?)(?:\s+(?:depuis\s+)?(?:le\s+)?t(?:our)?\s*\d+)?$/i;
  const zeroEffect=/^0(?:\s*pv)?(?:\s*\([+−-]\s*\d+\s*\/\s*t(?:our)?\))?\s*✟?$/i;
  function ko(text){
    const s=text.trim().replace(/^0(?:\s*pv)?\s*/i,'').replace(/\s*✟$/,'').trim();
    if(downState.test(s))return true;
    const wrapped=/^(?:\(([^()]+)\)|\[([^\[\]]+)\])$/.exec(s);
    if(wrapped)return downState.test((wrapped[1]||wrapped[2]).trim());
    return /^(?:k\s*\.?\s*o\.?|mort(?:e)?)\s*(?:\(\s*(?:t(?:our)?\s*\d+|[+−-]\s*\d+\s*\/\s*t(?:our)?)\s*\)|[+−-]\s*\d+\s*\/\s*t(?:our)?)$/i.test(s);
  }

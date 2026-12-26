  const originals = new WeakMap();
  const stats=['vitalité','vitesse','dégâts','aura','absorption','soin','soins'];
  const header=':is(span,strong).bestiaire-champ', strike='s,strike,del';
  const is=(n,selector)=>n?.nodeType===1 && n.matches(selector);
  const line=n=>is(n,'br');
  const blank=n=>n?.nodeType===8 || (n?.nodeType===3 && /^[\s:]*$/.test(n.data));
  const trim=s=>key(s).replace(/\s*:\s*$/,'');

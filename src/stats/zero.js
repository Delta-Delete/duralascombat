  function recognizeZeroKO(cards,fiche){
    if(fiche)return;
    for(const card of cards){
      if(card.dataset.ko||card.closest('.ny-carte-tcg,.ny-carte-front,.ny-carte-back'))continue;
      const name=card.querySelector('.fdc-head > strong'),hp=card.querySelector('.fdc-stats > .vitalité');
      if(!name||!hp||!/^0(?:\s*(?:pv|points? de vie|vies?))?\s*✟?$/i.test(effective(hp)))continue;
      if(hp.querySelector('.fdc-note')&&hp.querySelector('.fdc-note').textContent.trim())continue;
      const explicit=!!name.querySelector(strike)||card.dataset.retired==='1';
      const action=Array.from(card.querySelectorAll('.fdc-stats > .vitesse,.fdc-stats > .dégâts,.fdc-stats > .absorption'));
      const full=action.length>=2;
      const allZero=full&&action.every(v=>/^0$/.test(effective(v)));
      const profile=getProfile(card.dataset.personnage);
      const invocation=name.matches('.invocation')||profile?.category==='invocation';
      // Une épée magique intouchable peut avoir 0 à toutes les statistiques sans être K.O.
      const invulnerable=invocation&&allZero&&(/^(?:abigaël|abigael)$/.test(key(name.textContent))||
        /(?:arme|épée|entité) (?:magique )?intouchable/i.test(card.textContent));
      const creature=card.dataset.healthOnly==='1'&&(name.matches('.bestiaire-nom,.créature,.creature,.monstre,.boss,.dragon,.animal')||profile?.category==='bestiaire');
      if(!explicit&&(invulnerable||!full&&!creature))continue;
      card.dataset.ko='1';delete card.dataset.retired;
    }
  }

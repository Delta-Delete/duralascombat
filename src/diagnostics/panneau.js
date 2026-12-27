  // Un seul bilan local par page. Le texte du forum, les identités et les
  // adresses des messages ne sont pas des champs du modèle de présentation.
  function mountDiagnostic({entries,unavailable,cardAt},base,revision){
    const labels={ok:'Lu',partial:'Lecture partielle',refused:'Lecture refusée',
      native:'Format d’origine',notice:'À vérifier'};
    const context={
      prefilter:'Les indices visibles ne suffisent pas à déclencher le HUD sur cette page. Vérifie les balises des statistiques et le titre du combat.',
      context:'Le contexte du combat n’est pas confirmé. Vérifie le titre, la séparation des camps ou la vitesse d’équipe.',
      preserved:'Le lecteur conserve volontairement ce tour dans son format d’origine.',
      unknown:'Le lecteur n’a pas identifié la cause exacte. Vérifie la structure de ce message dans le simulateur.'
    };
    const advice={
      'Doublon':'Vérifie si le titre des capacités apparaît deux fois.',
      'Nom répété':'Vérifie si les combattants homonymes sont distincts.',
      'État contradictoire':'Compare le titre du groupe avec les états des capacités.',
      'État non renseigné':'Vérifie les classes d’état des capacités anciennes.',
      'Attribution non précisée':'Un bloc de capacités ne peut pas être rattaché à un seul combattant.',
      'Balise invalide':'Vérifie la balise de capacité. Les statistiques lisibles sont conservées.',
      'Fiche non convertie':'Un bloc de statistiques reste en dehors des fiches.',
      'Écart à vérifier':'Compare la vitesse publiée et la somme indiquée dans la légende du combat.',
      'Calcul indisponible':'La vitesse d’équipe ne peut pas être calculée avec certitude.'
    };
    const number=(n,unit)=>n+' '+unit+(n>1?'s':'');
    const review=entries.filter(e=>e.report.status!=='ok').length;
    const panel=document.createElement('aside');
    panel.setAttribute('data-fdc-diagnostic','');
    panel.setAttribute('aria-label','Diagnostic du HUD');
    function add(parent,tag,text,cls){
      const el=document.createElement(tag);
      if(cls)el.className=cls;
      if(text)el.textContent=text;
      parent.append(el);
      return el;
    }
    function button(parent,attr,text,action){
      const el=add(parent,'button',text);
      el.type='button';
      el.setAttribute('data-fdc-'+attr,'');
      el.addEventListener('click',action);
      return el;
    }
    const sheet=add(panel,'link');
    sheet.rel='stylesheet';
    sheet.referrerPolicy='no-referrer';
    sheet.crossOrigin='anonymous';
    sheet.href=fichier(base,'styles/diagnostic.css',revision);
    const head=add(panel,'div','','diag-bar');
    const toggle=button(head,'toggle','Diagnostic',()=>expand(body.hidden));
    const total=add(toggle,'span',review?review+' à vérifier':number(entries.length,'message'));
    if(review)total.className='diag-attention';
    const close=button(head,'dismiss','×',()=>{
      panel.remove();
      // Conserver pagination, autres paramètres et ancre du message.
      try{
        const url=new URL(location.href);
        if(url.searchParams.get('hud')==='diagnostic'){
          url.searchParams.delete('hud');
          window.history.replaceState(window.history.state,'',url.href);
        }
      }catch{ /* Une politique du navigateur peut interdire la réécriture. */ }
    });
    close.setAttribute('aria-label','Quitter le diagnostic');
    close.title='Quitter le diagnostic';
    const body=add(panel,'div','','diag-body');
    function expand(open){
      body.hidden=!open;
      toggle.setAttribute('aria-expanded',String(open));
      toggle.title=open?'Réduire le diagnostic':'Afficher le diagnostic';
    }
    expand(true);
    panel.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!body.hidden){
        e.stopPropagation();
        expand(false);
        toggle.focus();
      }
    });
    const bar=add(body,'div','','diag-controls');
    add(bar,'span','HUD '+revision+' · Cette page');
    const list=add(body,'div','','diag-list');
    if(unavailable)add(list,'p','Analyse indisponible pour '+number(unavailable,'message')+'.','diag-note');
    if(!entries.length&&!unavailable)add(list,'p','Aucun bloc de statistiques à examiner sur cette page. Les contenus protégés et les tours datés d’avant 2024 sont ignorés.','diag-note');
    for(const {post,number:index,report:r} of entries){
      const row=add(list,'section');
      row.setAttribute('data-fdc-result',r.status);
      const line=add(row,'div','','diag-row');
      add(line,'strong','Message '+index);
      add(line,'span',labels[r.status],'diag-status');
      function show(target,control){
        if(!target||!document.body.contains(target)){
          control.disabled=true;
          add(row,'p','Cet élément a quitté la page. Recharge le sujet pour actualiser le diagnostic.');
          return;
        }
        expand(false);
        toggle.focus({preventScroll:true});
        target.scrollIntoView({block:'start',behavior:'instant'});
        window.scrollBy?.(0,-72);
      }
      const locate=button(line,'locate','Voir',()=>show(post,locate));
      locate.setAttribute('aria-label','Voir le message '+index);
      if(r.count)add(row,'p',number(r.count,'fiche')+(r.reader?' · '+r.reader:''),'diag-details');
      function cause(code,text){
        add(row,'p',text).setAttribute('data-fdc-cause',code);
      }
      if(r.reason)cause(r.reason,refusals[r.reason]||context[r.reason]||context.unknown);
      if(r.status==='partial'){
        if(r.partial){
          cause('partial',number(r.partial,'fiche')+' à relire. Vérifie les capacités laissées dans le texte d’origine.');
          const targets=add(row,'div','','diag-targets');
          for(const position of r.positions){
            const link=button(targets,'card','Fiche '+position,()=>{
              const card=cardAt(post,position);
              show(card?.hasAttribute('data-partial')?card:null,link);
            });
            link.setAttribute('aria-label','Voir la fiche '+position+' du message '+index);
          }
        }
        else cause('partial','Des blocs restent dans leur format d’origine. Vérifie les limites des fiches et les statistiques isolées.');
      }
      for(const kind of r.warnings)if(advice[kind])add(row,'p',kind+' · '+advice[kind]);
      const fields=r.remaining.filter(v=>hints[v.reason]);
      for(const v of fields.slice(0,3))cause(v.reason,'Vitalité n° '+v.position+' · '+hints[v.reason]);
      if(fields.length>3)add(row,'p',number(fields.length-3,'repère')+' de plus à vérifier.');
      if(!r.remaining.length&&r.labelsLeft&&!r.count)add(row,'p','Vérifie le nom et les PV avant les lignes de statistiques.');
      if(r.count&&r.labelsLeft)add(row,'p',number(r.labelsLeft,'libellé')+' de statistique hors fiche.');
    }
    if(review&&review<entries.length){
      const filter=button(bar,'filter','À vérifier uniquement',()=>filterRows(filter.getAttribute('aria-pressed')!=='true'));
      function filterRows(on){
        filter.setAttribute('aria-pressed',String(on));
        for(const row of list.querySelectorAll('[data-fdc-result="ok"]'))row.hidden=on;
        list.scrollTop=0;
      }
      filterRows(true);
    }
    document.body.append(panel);
  }

/* Les pages publiées avant la 5.22 peuvent rester en cache. Le module
   galeries.js conserve donc load, pager, add et le rendu d’une ligne.
   Les commandes des nouvelles pages consomment ces mêmes fonctions. */
(function(global){
  'use strict';
  const el=id=>document.getElementById(id);
  // Les liens de fiche comparent les noms exacts. La recherche admet aussi
  // les graphies sans accents, sans ponctuation et sans ligatures.
  const key=s=>String(s||'').trim().normalize('NFC').replace(/[’‘ʼ]/g,"'").replace(/\s+/g,' ').toLocaleLowerCase('fr');
  const fold=s=>key(s).normalize('NFD').replace(/\p{M}/gu,'').replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^\p{L}\d]/gu,'');
  function search(rows){
    const q=fold(el('search').value);
    return rows.filter(row=>row.keys.some(k=>k.includes(q)));
  }
  function setParam(name,value){
    const url=new URL(location.href);
    if(value==null)url.searchParams.delete(name);
    else url.searchParams.set(name,value);
    global.history.replaceState(global.history.state,'',url);
  }
  function initialPortrait(rows){
    const id=new URL(location.href).searchParams.get('portrait');
    const row=rows.find(p=>p.id===id);
    if(row)el('search').value=row.name;
    return row;
  }

  // La première fiche encore visible sous la barre fixe sert de repère.
  // Une actualisation asynchrone conserve sa position exacte. Un changement
  // de présentation réaligne le début de la fiche sous les commandes.
  function keepPosition(rows,change,align=false){
    const tools=el('tools'),gap=8;
    const rect=global.scrollY>0&&tools.getBoundingClientRect();
    // Sur les petits écrans la barre peut défiler au-dessus de la fenêtre.
    const limit=rect&&Math.max(0,rect.bottom)+gap;
    // Laisser un pixel pour l’arrondi du défilement. Le bas de la fiche
    // précédente dans l’interstice ne doit pas devenir la prochaine ancre.
    const anchor=rect&&rect.top<=1&&rows.find(r=>r.box.getBoundingClientRect().bottom>limit+1);
    const top=anchor&&anchor.box.getBoundingClientRect().top;
    change();
    if(anchor){
      const target=align?Math.max(0,tools.getBoundingClientRect().bottom)+gap:top;
      global.scrollBy(0,anchor.box.getBoundingClientRect().top-target);
    }
  }

  function navigation(gallery,options){
    const {references,hints}=options;
    const cards=el('cards');
    let mode='fiche',rows=[];
    const show=global.DuralasGalerie.pager({...options,render(visible){
      rows=visible;
      paint();
    }});

    function paint(single){
      for(const row of single?[single]:rows){
        gallery.render(row,mode);
        references(row);
      }
      const incomplete=rows.some(row=>!row.sheet||row.sheet.stats.includes('—'));
      const example=mode==='fiche'?'':mode==='compare'?'Chaque portrait apparaît sans capacité, puis avec quatre exemples.':
        mode==='0'?'Les capacités sont masquées pour vérifier le cadrage.':'Capacités d’exemple pour vérifier le cadrage.';
      hints({rows,mode,incomplete,example});
    }

    function switcher(id,action){
      const buttons=el(id).querySelectorAll('button');
      for(const chosen of buttons)chosen.onclick=()=>{
        if(chosen.getAttribute('aria-pressed')==='true')return;
        keepPosition(rows,()=>{
          for(const btn of buttons)btn.setAttribute('aria-pressed',String(btn===chosen));
          action(chosen.dataset);
        },true);
      };
    }
    switcher('amount',choice=>{mode=choice.count;paint()});
    switcher('width',choice=>cards.classList.toggle('mobile',choice.width==='mobile'));

    function refresh(row){
      // La lecture du forum a pu se terminer après une recherche ou un
      // changement de page. La fiche actualisée sera rendue à son retour.
      if(row&&!row.box)return;
      keepPosition(rows,()=>{
        const focus=document.activeElement;
        const box=focus?.closest('.references')?.closest('article');
        paint(row);
        if(box&&!focus.isConnected){
          const actions=box.querySelectorAll('.references a,.references button');
          Array.from(actions).find(a=>a.tagName===focus.tagName&&a.href===focus.href)?.focus({preventScroll:true});
        }
      });
    }
    el('pages').hidden=false;
    el('tools').disabled=false;
    return {show,refresh};
  }

  global.DuralasNavigationGalerie=Object.freeze({navigation,key,fold,search,initialPortrait,setParam});
})(window);

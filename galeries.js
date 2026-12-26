/* Joueurs, bestiaire et renforts. Chaque fiche est un aperçu indépendant,
   jamais un message du forum à détecter sur l'ensemble de la page. */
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

  function add(parent,tag,css,text){
    const node=document.createElement(tag);
    if(css)node.className=css;
    if(text!=null)node.textContent=String(text);
    parent.append(node);
    return node;
  }

  // Un même manifeste gouverne les deux registres, le moteur et sa feuille.
  // Une panne du relevé facultatif ne doit pas masquer les portraits.
  async function load(){
    const base=new URL('../',location.href);
    const ctrl=new AbortController(),{signal}=ctrl;
    const timeout=setTimeout(()=>ctrl.abort(),12000);
    const script=document.createElement('script'),style=document.createElement('link');
    async function json(path){
      const response=await fetch(new URL(path,base),{
        signal,cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'
      });
      if(!response.ok)throw Error('Ressource de galerie indisponible.');
      return response.json();
    }
    function attach(node){
      return new Promise((resolve,reject)=>{
        if(signal.aborted)return reject(signal.reason);
        signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
        node.onload=resolve;
        node.onerror=reject;
        document.head.append(node);
      });
    }
    try{
      const cfg=await json('config.json');
      if(cfg?.schema!==1||typeof cfg.revision!=='string'||!/^[a-zA-Z0-9._-]{1,80}$/.test(cfg.revision))throw Error();
      const version='?v='+cfg.revision;
      script.setAttribute('data-simulateur','');
      script.src=new URL('hud.js'+version,base).href;
      style.rel='stylesheet';
      style.href=new URL('hud.css'+version,base).href;
      const [registry,source]=await Promise.all([
        json('data/portraits.json'+version),
        json('data/fiches.json'+version).catch(()=>null),
        attach(script),attach(style)
      ]);
      // Les trois ressources obligatoires ont abouti. Si seul le relevé
      // facultatif a dépassé le délai, on peut encore afficher le registre.
      if(!style.sheet?.cssRules?.length)throw Error();
      const hud=script.duralasPreview(registry,base.href,cfg.revision);
      global.DuralasSources?.useHUD(hud);
      const fiches=source?.version===1&&source.fiches&&typeof source.fiches==='object'?source.fiches:{};
      const date=typeof source?.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(source.date)?
        source.date.split('-').reverse().join('/'):'';
      return {portraits:registry.portraits,fiches,date,
        readSheet:raw=>readSheet(raw,hud),navigation:options=>navigation(options,hud)};
    }catch(error){
      ctrl.abort();
      style.remove();
      throw error;
    }finally{
      clearTimeout(timeout);
      script.remove();
      script.onload=script.onerror=style.onload=style.onerror=null;
    }
  }

  function readSheet(raw,hud){
    if(!raw||(!Array.isArray(raw.stats)&&!Array.isArray(raw.traits)))return null;
    const stats=[0,1,2].map(i=>{
      const value=Array.isArray(raw.stats)?raw.stats[i]:null;
      return Number.isFinite(value)||typeof value==='string'&&value.trim()&&!/^[-–—]$/.test(value.trim())?value:'—';
    });
    const traits=[];
    for(const entry of Array.isArray(raw.traits)?raw.traits:[]){
      if(!Array.isArray(entry)||typeof entry[0]!=='string'||!entry[0].trim())continue;
      const [title,text,state,barred,resolved]=entry;
      const effect=typeof text==='string'?text:'';
      const classes=hud.abilityClasses(typeof state==='string'?state:'',resolved?'':title+' : '+effect);
      traits.push([classes,title,effect,barred,resolved]);
    }
    return {stats,traits,classe:typeof raw.classe==='string'?raw.classe:'',
      note:typeof raw.note==='string'?raw.note:''};
  }
  const examples=[
    ['active','Garde','Réduit les dégâts du premier coup reçu pendant le tour.'],
    ['imblocable','Ténacité','Permet de résister à une entrave.'],
    ['utilisée','Riposte','Cette action a déjà été utilisée.'],
    ['inactive','Élan','La vitesse augmente au prochain tour.'],
    ['active','Précision','Améliore les chances de toucher la cible.'],
    ['bloquée','Parade','La protection est suspendue ce tour-ci.'],
    ['imblocable','Instinct','Détecte un adversaire dissimulé.'],
    ['active','Endurance','Restaure une partie de la vitalité perdue.'],
    ['inactive','Fureur','Se déclenche à mi-vie.'],
    ['utilisée','Esquive','La première attaque a été évitée.'],
    ['volée','Renfort','L’adversaire bénéficie de cet effet.'],
    ['active','Dernier souffle','La puissance augmente au dernier tour.']
  ];
  function render(row,mode,hud){
    const lists=mode==='fiche'?[row.sheet?.traits||[]]:
      (mode==='compare'?[0,4]:[Number(mode)]).map(n=>examples.slice(0,n));
    // Construire hors du conteneur évite toute dépendance à son état caché
    // lors du démarrage, d'un filtrage à vide ou d'une actualisation.
    const posts=lists.map(traits=>{
      const post=document.createElement('div');
      post.className='postbody';
      post.setAttribute('aria-label',row.name+' · '+traits.length+(traits.length>1?' capacités':' capacité'));
      add(post,'strong',row.tone,row.name);
      post.append(' : ');
      const [hp,speed,damage]=row.sheet?.stats||['—','—','—'];
      add(post,'strong','vitalité',hp);
      for(const [label,value] of [['Vitesse',speed],['Dégâts',damage]]){
        add(post,'br');
        add(post,'span','bestiaire-champ',label);
        post.append(' : ');
        add(post,'strong',label.toLowerCase(),value);
      }
      if(traits.length){
        add(post,'br');
        add(post,'span','bestiaire-champ','Capacités spéciales');
        post.append(' : ');
        const ul=add(post,'ul');
        for(const [state,title,text,barred,resolved] of traits){
          const li=add(ul,'li','capacité_spéciale '+state);
          if(resolved)hud.setAbilityClasses(li,state);
          const parent=barred?add(li,'s'):li;
          add(parent,'em','',title);
          if(text)parent.append(' : '+text);
        }
      }
      // Le lecteur d'aperçu accepte une fiche unique, sans faux titre de combat.
      if(hud.enhance(post)!==1)add(post,'p','backup','Aperçu indisponible. Fiche au format original.');
      if(!row.hasArt)post.querySelector('.fdc-art')?.remove();
      return post;
    });
    row.box.replaceChildren(...posts);
  }

  function pager({pageSize,noun,empty},paint){
    const cards=el('cards'),notice=el('notice');
    let pageNumber=1,matches=[],shown=[];
    const upper=el('pages').querySelector('nav'),lower=upper.cloneNode(true);
    lower.setAttribute('aria-label','Pages en bas de la galerie');
    el('endPages').append(lower);
    const controls=[upper,lower].map(nav=>{
      const [prev,next]=nav.querySelectorAll('button'),select=nav.querySelector('select');
      prev.onclick=()=>goTo(pageNumber-1);
      next.onclick=()=>goTo(pageNumber+1);
      select.onchange=()=>goTo(Number(select.value));
      return {nav,prev,next,select};
    });
    function goTo(number,scroll=true){
      const total=matches.length,pages=Math.ceil(total/pageSize);
      pageNumber=Math.max(1,Math.min(pages,number));
      const start=(pageNumber-1)*pageSize;
      const next=matches.slice(start,start+pageSize);
      cards.hidden=!total;
      notice.hidden=!!total;
      notice.textContent=total?'':empty;
      if(shown.length!==next.length||shown.some((row,i)=>next[i]!==row)){
        for(const row of shown)row.box=null;
        shown=next;
        const fragment=document.createDocumentFragment();
        for(const row of shown){
          row.box=add(fragment,'article');
          row.box.setAttribute('aria-label',row.name);
        }
        paint(shown);
        cards.replaceChildren(fragment);
      }
      const range=pages>1?(start+1)+'–'+(start+shown.length)+' sur ':'';
      el('count').textContent=range+total+' '+noun+(total===1?'':'s');
      for(const {nav,prev,next,select} of controls){
        nav.hidden=pages<=1;
        prev.disabled=pageNumber===1;
        next.disabled=pageNumber>=pages;
        if(select.options.length!==pages){
          select.replaceChildren();
          for(let i=1;i<=pages;i++)add(select,'option','','Page '+i+' sur '+pages).value=String(i);
        }
        select.value=String(pageNumber);
      }
      el('endPages').hidden=pages<=1;
      if(scroll&&window.scrollY>0)el('haut').scrollIntoView();
    }
    return {
      get rows(){return shown},
      show(rows,scroll){matches=rows;goTo(1,scroll)}
    };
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

  function navigation(options,hud){
    const {references,hints}=options;
    const cards=el('cards');
    const pages=pager(options,paint);
    let mode='fiche';

    function paint(rows,single){
      for(const row of single?[single]:rows){
        render(row,mode,hud);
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
        keepPosition(pages.rows,()=>{
          for(const btn of buttons)btn.setAttribute('aria-pressed',String(btn===chosen));
          action(chosen.dataset);
        },true);
      };
    }
    switcher('amount',choice=>{mode=choice.count;paint(pages.rows)});
    switcher('width',choice=>cards.classList.toggle('mobile',choice.width==='mobile'));

    function refresh(row){
      // La lecture du forum a pu se terminer après une recherche ou un
      // changement de page. La fiche actualisée sera rendue à son retour.
      if(row&&!row.box)return;
      keepPosition(pages.rows,()=>{
        const focus=document.activeElement;
        const box=focus?.closest('.references')?.closest('article');
        paint(pages.rows,row);
        if(box&&!focus.isConnected){
          const actions=box.querySelectorAll('.references a,.references button');
          Array.from(actions).find(a=>a.tagName===focus.tagName&&a.href===focus.href)?.focus({preventScroll:true});
        }
      });
    }
    el('pages').hidden=false;
    el('tools').disabled=false;
    return {show:pages.show,refresh};
  }

  global.DuralasGalerie=Object.freeze({load,add,key,fold,search,initialPortrait,setParam});
})(window);

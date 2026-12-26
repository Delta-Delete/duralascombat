  // Statistiques du véhicule, non celles de son conducteur après l'abordage.
  // Le lecteur refuse de mêler l'Esquive à l'Aura et ne franchit pas le spoiler.
  function scopedVessels(root){
    if(!exactTurn(root,'vaisseaux'))return 0;
    const title=root.querySelector('.titre');if(!is(title,'div.titre')||!visibleMarker(title,root)||!combatTitle.test(title.textContent))return 0;
    const heads=Array.from(root.querySelectorAll(vital)).filter(n=>active(n)&&!concealed(n,root));
    if(heads.length!==2||heads[0].parentElement!==heads[1].parentElement)return 0;
    const doc=root.ownerDocument,parent=heads[0].parentElement;
    if(!is(parent,'em,i')||parent.attributes.length)return 0;
    const separators=Array.from(parent.children).filter(n=>is(n,'.combat-séparation')&&visibleMarker(n,root)&&simpleRule(n)&&versus(n.textContent));
    if(separators.length!==1)return 0;
    const make=(tag,cls,txt)=>{const n=doc.createElement(tag);if(cls)n.className=cls;n.textContent=txt;return n};
    const read=(n,cls,label)=>{
      if(!is(n,'strong.'+cls)||n.attributes.length!==1||n.children.length||!active(n)||concealed(n,root))return null;
      const m=new RegExp('^\\s*'+label+'\\s*:\\s*(\\d+(?:[.,]\\d+)?)\\s*$','i').exec(n.textContent);
      return m?{kind:cls,val:make('strong',cls,m[1]),label:make('span','bestiaire-champ',label),after:[]}:null;
    };
    const rows=[];
    for(const hp of heads){
      const previous=hp.previousElementSibling,typeText=previous?.previousSibling,prior=previous?.previousElementSibling;
      // Les deux retours délimitent « Nom : », « Type : ... », puis les quatre valeurs.
      const typeMatch=typeText?.nodeType===3&&/^\s*Type\s*:\s*([\p{L} -]{1,40})\s*$/iu.exec(typeText.data);
      const n=prior?.previousElementSibling;
      if(!line(previous)||!line(prior)||!typeMatch||!bareName(n)||!visibleMarker(n,root)||n.children.length||
         !/\{[^{}]{1,75}\}\s*$/.test(n.textContent)||n.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(n.nextSibling.data)||n.nextSibling.nextSibling!==prior)return 0;
      const speed=hp.nextElementSibling,damage=speed?.nextElementSibling,dodge=damage?.nextElementSibling;
      const h=read(hp,'vitalité','Vitalité'),sp=read(speed,'vitesse','Vitesse'),dm=read(damage,'dégâts','Dégâts'),es=read(dodge,'aura','Esquive');
      if(!h||!sp||!dm||!es||[hp,speed,damage].some((v,i)=>v.nextSibling?.nodeType!==3||!/^\s*[-–—]\s*$/.test(v.nextSibling.data)||v.nextSibling.nextSibling!==[speed,damage,dodge][i]))return 0;
      es.kind='esquive';es.val.className='';es.label=doc.createTextNode('Esquive');
      const type={kind:'type-vehicule',val:make('strong','',typeMatch[1].trim()),label:doc.createTextNode('Type'),after:[]};
      let label=step(dodge),last=dodge,list=null;
      if(is(label,header)&&/^capacités?(?: spéciales?)?$/.test(trim(label.textContent))){
        list=step(label);
        if(!visibleMarker(label,root)||displayHidden(list)||!is(list,'ul,ol')||list.attributes.length||!list.querySelector(':scope > li.capacité_spéciale')||
           Array.from(list.childNodes).some(n=>!is(n,liSelector)&&!line(n)&&!blank(n))||list.querySelector(vital+','+fast+',.dégâts,.titre,.combat-séparation')||unsafe([list]))return 0;
        last=list;
      }else label=null;
      const nodes=range(n,last);
      if(!nodes.length||unsafe(nodes)||nodes.some(v=>v.nodeType===1&&v.matches('.codebox,.spoiler,[hidden],blockquote'))||
         nodes.some(v=>v.nodeType===1&&v.querySelector?.('.codebox,.spoiler,[hidden],blockquote')))return 0;
      rows.push({name:n,health:h,fields:[sp,dm,type,es],nodes,parents:[],out:false,label,none:!list,list,noPortrait:true});
    }
    if(rows.length!==2||!rows[0].nodes.some(n=>n.compareDocumentPosition(separators[0])&4)||!rows[1].nodes.some(n=>n.compareDocumentPosition(separators[0])&2))return 0;
    try{
      const cards=rows.map(build);decorateTitle(title,cards);
      if(decorate(separators[0],'data-fdc-versus'))compactEdges(separators[0]);
      legend(root,cards.at(-1),markAbilities(cards),cards,false);refused.delete(root);return cards.length;
    }catch(error){restore(root);throw error}
  }

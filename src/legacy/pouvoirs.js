  // @include legacy/rubriques.js
  function coloredPowers(context){
    const {safeSkill,title,capLabel,archiveHealth}=context;
    // Une ligne de dé, suivie d’effets en italique sans rubrique. Exiger
    // des lignes complètes jusqu’à la prochaine limite du tour.
    function diePowers(seq,index,rowEnd){
      if(!/^utilise le dé [\p{L}’' -]{1,60}\.?$/iu.test(seq[index]?.text))return;
      const rows=[];
      let last;
      for(let j=index;j<seq.length;j++){
        const row=seq[j];
        if(!row.text||title(row)||archiveHealth(row)||/^[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$/i.test(row.text))break;
        const nodes=row.nodes.filter(n=>n.nodeType!==3||n.data.trim());
        const item=nodes[0];
        if(!is(item,'i,em')||nodes.length!==1||item.attributes.length||!row.nodes.every(safeSkill)||
           !Array.from(item.querySelectorAll('*')).every(n=>is(n,'span')&&!n.className)||rows.length>=24)
          return rows.length?{last:rowEnd,none:true,partial:true}:undefined;
        const entry=j===index?{note:true}:legacyTextEntry(row.text);
        if(!entry||entry.empty)return {last:rowEnd,none:true,partial:true};
        const {text:ignored,...flags}=entry;
        rows.push({...flags,parts:[archiveCopy(item)]});last=row.nodes.at(-1);
      }
      if(rows.length>1)return {last,none:false,label:capLabel(),rows};
    }
    // « Bonus : <i>Nom : effet<br>Autre : effet</i> ». Un simple retour
    // à la ligne, une suite par tour ou une statistique n'est pas une puce.
    function groupedBonus(row){
      if(row?.nodes.length!==2)return;
      const [heading,box]=row.nodes;
      if(heading.nodeType!==3||!/^\s*bonus\s*:\s*$/i.test(heading.data)||!is(box,'i,em')||box.attributes.length||
         !box.querySelector('br')||!row.nodes.every(safeSkill)||row.text.length>1800)return;
      const lines=[''];
      for(const node of box.childNodes){
        if(node.nodeType===3)lines[lines.length-1]+=node.data;
        else if(line(node)&&!node.attributes.length&&lines.length<24)lines.push('');
        else return;
      }
      const rows=[];
      for(const value of lines){
        const skill=legacyTextEntry(value);
        if(!skill||skill.note||/^\s*(?:(?:tour|t)\s*\d+|condition|effet|durée|coût|exemple|description|note|butin|rappel)s?\s*:/i.test(value))return;
        const {text:ignored,...flags}=skill;
        const item=box.cloneNode(false);item.textContent=value;
        rows.push({...flags,parts:[item]});
      }
      return {last:box,none:false,label:capLabel(),rows};
    }
    // Rubriques anciennes après un triplet confirmé. Le séparateur d’origine
    // reste visible et les spoilers de decks restent en dehors de la carte.
    function writtenPowers(seq,index,rowEnd){
      const first=seq[index],start=first?.nodes[0];
      const paired=pairedPowers(seq,index,rowEnd,context);
      if(paired)return paired;
      const die=diePowers(seq,index,rowEnd);
      if(die)return die;
      if(!seq[index+1]?.text||title(seq[index+1])||archiveHealth(seq[index+1])||/^(?:contre|versus|vs\.?)$/i.test(seq[index+1].text)){
        const grouped=groupedBonus(first);
        if(grouped)return grouped;
      }
      if(start?.nodeType!==3||!safeSkill(start))return;
      const literal=/^\s*capacités?\s*:\s*(\S.*)$/i.exec(start.data);
      const group=/^\s*pouvoirs?\s*[:;]\s*$/i.test(start.data);
      if(!literal&&!group)return;
      const partial={last:rowEnd,none:true,partial:true};
      const rows=[];
      let last;
      if(literal){
        const skill=legacyTextEntry(literal[1]);
        if(first.nodes.length!==1||!skill||skill.note)return;
        rows.push(skill);last=start;
      }else{
        for(let i=index;i<seq.length;i++){
          const nodes=seq[i].nodes.slice(i===index?1:0).filter(n=>n.nodeType!==3||n.data.trim());
          const line=nodes[0];
          if(!is(line,'i,em'))break;
          if(rows.length>=24||nodes.length!==1||line.attributes.length||line.children.length||!safeSkill(line))return partial;
          const original=line.textContent.trim();
          const skill=legacyTextEntry(original.replace(/^([^:;]{1,89});/u,'$1:'));
          if(!skill||skill.note)return partial;
          const {text:ignored,...flags}=skill;
          rows.push({...flags,parts:[archiveCopy(line)]});last=seq[i].nodes.at(-1);
        }
      }
      const next=seq[index+rows.length];
      if(!last||next?.text&&!title(next)&&!archiveHealth(next)&&
         !(next.nodes.length===1&&is(next.nodes[0],'dl.codebox.spoiler'))&&
         !/^(?:contre|versus|vs\.?)$/i.test(next.text))return partial;
      return {last,none:false,label:capLabel(),rows};
    }
    return writtenPowers;
  }

  function coloredPowers({safeSkill,title,capLabel,archiveHealth}){
    // Rubriques anciennes après un triplet confirmé. Le séparateur d’origine
    // reste visible et les spoilers de decks restent en dehors de la carte.
    function writtenPowers(seq,index,rowEnd){
      const first=seq[index],start=first?.nodes[0];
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

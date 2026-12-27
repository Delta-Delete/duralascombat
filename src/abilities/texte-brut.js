  function legacyPlainItem(n){
    return is(n,'li')&&!n.attributes.length&&n.textContent.trim()&&
      !Array.from(n.querySelectorAll('li,ul,ol,.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,blockquote,q,code,pre')).some(v=>!v.closest('dl.codebox.spoiler'))&&
      !unsafe([n]);
  }
  function legacyTextEntry(value){
    const text=value.trim().replace(/^:\s*/,''),placeholder=/^compétences?\s*:\s*(\/|\.{2,}|…|[-–—])\s*$/i.exec(text);
    if(placeholder)return {text,unknown:placeholder[1]!=='/',note:true,empty:placeholder[1]==='/'};
    if(!/^[\p{Lu}][\p{L}\p{N} ’'._,;()\[\]–—-]{0,88}\s*:\s*\S.{1,1500}$/u.test(text)||text.includes('\n')||/^[^:]*\b(?:vitalité|vitesse|dégâts?)\s*:/iu.test(text))return;
    return {text,...legacyStateFlags(text)};
  }
  function archiveTextRows(label,first,title){
    if(!/^capacités?(?: spéciales?)?$/.test(title)||!is(label,header)||!newFormatAllowed(label)||!line(label.previousSibling)||
       first?.nodeType!==3||first.previousSibling!==label)return;
    const rows=[];let last=label,tag=label;
    for(let i=0;i<60;i++){
      const value=tag.nextSibling;
      if(value?.nodeType!==3||!line(value.nextSibling)&&value.nextSibling)return;
      const a=legacyTextEntry(value.data);if(!a)return;
      rows.push(a);last=value;
      let next=step(last);
      if(next?.nodeType===3&&/^\s*compétences? débloquées?\s*:\s*(?:\.{2,}|…)?\s*$/i.test(next.data)&&line(next.nextSibling)&&is(step(next),header)&&trim(step(next).textContent)===title){
        rows.push({text:next.data.trim(),note:true});last=next;next=step(last);
      }
      if(is(next,header)&&trim(next.textContent)===title){tag=next;continue;}
      // Do not swallow RP, lists, hidden content or unrecognized headers.
      const peer=bareName(next)&&stat(step(next))==='vitalité';
      const end=!next||peer||boundary(next)||is(next,'.clear,.edited,.gensmall,.signature_div,.post-signature')||
        rows.length===1&&rows[0].note&&is(next,'dl.codebox')&&!is(next,'.spoiler')||is(next,header)&&lootHeading.test(next.textContent);
      if(!end||!rows.length)return;
      if(rows.length===1&&rows[0].empty)return {label,last,none:true};
      return {label,last,rows:rows.map(({empty,...r})=>r),none:false,legacyText:true};
    }
  }
  function archiveMixedRows(label,first,title,readNative){
    if(!/^capacités?(?: spéciales?)?$/.test(title)||!is(label,header)||!newFormatAllowed(label)||!line(label.previousSibling)||!first)return;
    function inline(n){
      if(n.nodeType===3)return !n.data.includes('\n');
      if(!is(n,'i,em,b,strong,span,font,s,strike,del,u')||n.closest('[hidden],[inert],.spoiler,.codebox,[data-fdc-ignore]')||
         !Array.from(n.attributes).every(a=>a.name==='color'&&n.localName==='font'&&/^(?:#[0-9a-f]{3,8}|[a-z]{3,24})$/i.test(a.value)||
           a.name==='style'&&/^\s*(?:color\s*:\s*(?:#[0-9a-f]{3,8}|[a-z]{3,24})|text-decoration(?:-line)?\s*:\s*line-through)\s*;?\s*$/i.test(a.value)))return false;
      return Array.from(n.childNodes).every(inline);
    }
    function row(start){
      const parts=[];for(let n=start;n&&!line(n);n=n.nextSibling){if(parts.length>=35||!inline(n))return;parts.push(n);}
      if(!parts.length)return;
      const plain=parts.map(n=>n.textContent).join('').trim(),clean=plain.replace(/^:\s*/,'').replace(/^(?:\*|[-–—])\s+/,'');
      const value=legacyTextEntry(clean);if(!value||value.empty)return;
      const copies=parts.map(n=>n.cloneNode(true));
      if(copies[0].nodeType===3){copies[0].data=copies[0].data.replace(/^\s*:\s*/,'').replace(/^\s*(?:\*|[-–—])\s+/,'');if(!copies[0].data.trim())copies.shift()}
      const {text,...entry}=value;entry.parts=copies;
      return {entry,last:parts.at(-1),formatted:parts.some(n=>n.nodeType===1)||/^(?:\*|[-–—])\s+/.test(plain)};
    }
    let next=first,last=label,formatted=false;const rows=[];
    for(let i=0;i<60&&next;i++){
      const r=row(next);if(!r)return;rows.push(r.entry);formatted=formatted||r.formatted;last=r.last;next=step(last);
      if(is(next,header)&&trim(next.textContent)===title){next=step(next);continue;}
      if(is(next,liSelector)&&formatted){
        const native=readNative(next,last);
        if(native&&!native.partial&&!native.none&&native.loose&&!native.rows&&!native.preface&&native.last&&
           Array.from(native.loose.filter(n=>is(n,liSelector))).every(n=>!n.querySelector(vital+','+fast+',.dégâts,.bestiaire-champ')))return {...native,label,rows};
        return;
      }
      const peer=bareName(next)&&stat(step(next))==='vitalité',end=!next||peer||boundary(next)||is(next,'.clear,.edited,.gensmall,.signature_div,.post-signature')||is(next,header)&&lootHeading.test(next.textContent);
      if(end)return formatted?{label,last,rows,none:false}:undefined;
    }
  }

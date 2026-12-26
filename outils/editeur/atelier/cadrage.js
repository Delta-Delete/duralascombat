function clearSteps(){
  gesture=null;drag=null;rangeOwner=null;steps.reset();
}
// Dans l’historique, null rétablit l’héritage. Dans le registre, on omet simplement le champ.
const frame=()=>({...draft,opacity:currentOpacity(),portraitOpacity:draft.portraitOpacity??null});
function adjust({opacity,portraitOpacity,...changes}){
  if(opacity!==undefined)opacityDraft=opacity;
  if(portraitOpacity===null)delete draft.portraitOpacity;
  else if(portraitOpacity!==undefined)draft.portraitOpacity=portraitOpacity;
  Object.assign(draft,changes);controls();changed();
  hud.tune($('preview'),draft.name,frame());
}
function tune(changes){
  if(viewingSite||!draft||busy)return;
  const current=frame();
  if(!Object.entries(changes).some(([k,v])=>v!==current[k]))return;
  if(!gesture?.recorded){
    steps.push(current);
    if(gesture)gesture.recorded=true;
  }
  adjust(changes);
}
function navigateStep(action){
  if(!draft||busy||viewingSite)return;
  gesture=null;rangeOwner=null;drag=null;
  const state=steps[action](frame());
  if(state)adjust(state);
}
$('backStep').onclick=()=>navigateStep('undo');
$('forwardStep').onclick=()=>navigateStep('redo');
for(const k of [...coords,'opacity','portraitOpacity']){
  const slider=$(k);
  slider.onpointerdown=()=>{gesture={};rangeOwner=slider};
  slider.oninput=()=>{if(!slider.disabled)tune({[k]:Number(slider.value)})};
  slider.onchange=slider.onpointercancel=slider.onpointerup=slider.onblur=()=>{
    if(rangeOwner===slider){gesture=null;rangeOwner=null}
  };
}
for(const k of flags)$(k).onchange=()=>tune({[k]:$(k).checked});
$('reset').onclick=()=>tune({x:50,y:50,zoom:100});
$('opacityReset').onclick=()=>tune({opacity:R.opacity()});
$('opacitySite').onclick=()=>tune({opacity:siteOpacity()});
$('useGlobalOpacity').onchange=()=>tune({portraitOpacity:$('useGlobalOpacity').checked?null:currentOpacity()});
const plane=$('plane');
function position(e){
  const r=$('source').getBoundingClientRect();
  if(!r.width||!r.height)return;
  const bounded=t=>Math.max(0,Math.min(100,Math.round(t*200)/2));
  tune({x:bounded((e.clientX-r.left)/r.width),y:bounded((e.clientY-r.top)/r.height)});
}
plane.onpointerdown=e=>{if(viewingSite||e.button!==0||!e.isPrimary)return;gesture={};plane.setPointerCapture(e.pointerId);position(e)};
plane.onpointermove=e=>{if(e.isPrimary&&plane.hasPointerCapture(e.pointerId))position(e)};
plane.onpointerup=plane.onpointercancel=plane.onlostpointercapture=e=>{
  gesture=null;if(plane.hasPointerCapture(e.pointerId))plane.releasePointerCapture(e.pointerId);
};
const scene=$('scene');
function place(active){
  placing=active;drag=null;gesture=null;refreshControls();
  if(active)scene.focus({preventScroll:true});
}
$('place').onclick=()=>{if(!viewingSite&&draft&&!missing(draft))place(!placing)};
const bound=n=>Math.min(100,Math.max(0,Math.round(n*2)/2));
scene.onpointerdown=e=>{
  if(!placing||!e.isPrimary||e.button!==0)return;
  const img=scene.querySelector('.fdc-art img');
  if(!img)return;
  const box=img.getBoundingClientRect(),frame=img.parentElement.getBoundingClientRect();
  if(!box.width||!box.height)return;
  gesture={};scene.setPointerCapture(e.pointerId);
  drag={x:draft.x,y:draft.y,left:e.clientX,top:e.clientY,width:box.width,height:box.height,
    anchor:100*(frame.height*(draft.paper ? .60 : .47)+(draft.overflow?9:0))/box.height};
};
scene.onpointermove=e=>{
  if(!placing||!drag||!scene.hasPointerCapture(e.pointerId))return;
  const dx=e.clientX-drag.left,dy=e.clientY-drag.top;
  // Le HUD maintient le bord supérieur dans la fenêtre. Compenser cette butée
  // quand on remonte l’image, et inverser uniquement l'axe horizontal en miroir.
  const x=dx===0?drag.x:bound(drag.x+(draft.mirror?1:-1)*dx*100/drag.width);
  const y=dy===0||dy>0&&drag.y<drag.anchor?drag.y:
    bound(Math.max(Math.min(drag.anchor,drag.y),Math.max(drag.y,drag.anchor)-dy*100/drag.height));
  tune({x,y});
};
scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=e=>{
  if(!drag)return;
  gesture=null;drag=null;
  if(scene.hasPointerCapture(e.pointerId))scene.releasePointerCapture(e.pointerId);
};
scene.onkeydown=e=>{
  if(!placing)return;
  if(e.key==='Escape'){place(false);$('place').focus();return}
  const d=e.shiftKey?2:.5,x=d*(draft.mirror?1:-1);
  const options={ArrowRight:{x:bound(draft.x+x)},ArrowLeft:{x:bound(draft.x-x)},
    ArrowUp:{y:bound(draft.y+d)},ArrowDown:{y:bound(draft.y-d)}};
  if(Object.hasOwn(options,e.key)){e.preventDefault();tune(options[e.key])}
};
global.addEventListener('keydown',e=>{
  if(!draft||busy||e.defaultPrevented||!(e.ctrlKey||e.metaKey)||e.altKey||document.querySelector('dialog[open]')||
    e.target?.closest?.('textarea,[contenteditable],select,input:not([type=range],[type=checkbox])'))return;
  const k=e.key.toLowerCase();
  if(k==='s'){e.preventDefault();if(unsaved())$('save').click()}
  if((k==='z'||k==='y')&&!viewingSite){e.preventDefault();navigateStep(k==='y'||e.shiftKey?'redo':'undo')}
});
function segments(id,action){
  const buttons=$(id).querySelectorAll('button');
  for(const btn of buttons)btn.onclick=()=>{
    for(const other of buttons)other.setAttribute('aria-pressed',String(other===btn));
    action(btn.dataset);
  };
}
segments('abilityCount',d=>{count=Number(d.count);preview()});
segments('viewport',d=>$('scene').classList.toggle('mobile',d.device==='mobile'));

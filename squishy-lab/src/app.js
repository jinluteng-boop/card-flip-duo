(function(){
'use strict';
const C=window.SquishyCatalog,E=window.SquishyEngine;
const $=id=>document.getElementById(id);
const STORE='squishy-lab-collection-v1';
const LIMIT=18;
let design=C.sanitize(C.defaults),step='material',screen='craft',squeezeCount=0,toastTimer=0;
let preview=null,play=null,saved=[],soundEnabled=false,collectionError=false;
let audio=null,context=null,notesLast=0;
let drawing=[],drawingPointer=null,drawingUndo=[],lastDrawn=null;
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const escape=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const material=()=>C.materials.find(m=>m.id===design.material)||C.materials[0];
function svg(content,cls){return '<svg '+(cls?'class="'+cls+'" ':'')+'viewBox="0 0 64 64" fill="none" aria-hidden="true">'+content+'</svg>';}
function shapeIcon(id,color){
 const shape=C.shapes.find(s=>s.id===id);
 const path=shape?shape.path:'M8 32 Q4 9 27 13 Q40 2 51 19 Q67 31 53 48 Q41 67 25 52 Q1 57 8 32 Z';
 return svg('<path d="'+path+'" fill="'+(color||'#dccaf1')+'" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="25" cy="34" r="2" fill="currentColor"/><circle cx="39" cy="34" r="2" fill="currentColor"/><path d="M29 41q3 3 6 0" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>');
}
function materialIcon(m){
 const b='<ellipse cx="32" cy="53" rx="23" ry="5" fill="#5b4161" opacity=".08"/>';
 if(m.id==='foam')return svg(b+'<rect x="9" y="15" width="46" height="37" rx="16" fill="'+m.color+'"/><path d="M14 29q18 9 36 0" stroke="#fff5e7" stroke-width="5" stroke-linecap="round"/><circle cx="21" cy="42" r="2" fill="#bf825c" opacity=".4"/>');
 if(m.id==='jelly')return svg(b+'<path d="M16 21q16-20 32 0l8 24q-24 16-48 0z" fill="'+m.color+'"/><ellipse cx="32" cy="22" rx="16" ry="10" fill="#eee2ff" opacity=".8"/><path d="M16 29l-3 12" stroke="white" stroke-width="4" stroke-linecap="round"/>');
 if(m.id==='slime')return svg(b+'<path d="M9 39Q2 20 20 20q13 2 18-9 11-8 17 6 7 17-10 22-8 4-8 12-21 12-28-12" fill="'+m.color+'"/><path d="M13 30q2-7 10-5" stroke="white" stroke-width="4" stroke-linecap="round"/>');
 return svg(b+'<path d="M13 29Q6 13 23 15q10-20 21-1 18-2 13 17 14 15-7 21H17Q-3 48 8 35z" fill="'+m.color+'"/><path d="M14 30q1-7 8-6" stroke="white" stroke-width="4" stroke-linecap="round"/>');
}
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2600);}
function announce(message){$('live-status').textContent=message;}
function loadSaved(){
 try{const raw=JSON.parse(localStorage.getItem(STORE)||'[]');if(Array.isArray(raw))saved=raw.slice(0,LIMIT).filter(x=>x&&typeof x==='object').map(C.sanitize).filter(x=>x.id);}
 catch(_){saved=[];collectionError=true;}
}
function writeSaved(next){
 try{localStorage.setItem(STORE,JSON.stringify(next));saved=next;return true;}
 catch(_){toast('当前浏览器无法保存，请先继续试玩。');return false;}
}
function options(){
 $('material-options').innerHTML=C.materials.map(m=>'<button type="button" class="option-card material-card" data-material="'+m.id+'" aria-pressed="'+(design.material===m.id)+'">'+materialIcon(m)+'<span class="option-copy"><strong>'+m.name+'</strong><small>'+m.tag+'</small></span><span class="selection-dot" aria-hidden="true"></span></button>').join('');
 $('shape-options').innerHTML=C.shapes.map(s=>'<button type="button" class="shape-option" data-shape="'+s.id+'" aria-pressed="'+(design.shape===s.id)+'">'+shapeIcon(s.id)+'<span>'+s.name+'</span></button>').join('');
 if(lastDrawn||design.customPoints)$('shape-options').insertAdjacentHTML('beforeend','<button type="button" class="shape-option" data-shape="custom" aria-pressed="'+(design.shape==='custom')+'">'+shapeIcon('custom','#b7dfcc')+'<span>我的奇思妙形</span></button>');
 $('color-options').innerHTML=C.colors.map(c=>'<button type="button" class="color-swatch" style="--swatch:'+c.hex+'" data-color="'+c.hex+'" aria-label="'+c.name+'" aria-pressed="'+(design.color.toLowerCase()===c.hex)+'"><span aria-hidden="true"></span></button>').join('');
 for(const [id,list,key] of [['pattern-options',C.patterns,'pattern'],['face-options',C.faces,'face'],['decoration-options',C.decorations,'decoration']]){
  $(id).innerHTML=list.map(item=>'<button type="button" class="chip" data-'+key+'="'+item.id+'" aria-pressed="'+(design[key]===item.id)+'">'+(item.symbol?'<span class="face-symbol" aria-hidden="true">'+item.symbol+'</span>':'')+item.name+'</button>').join('');
 }
 syncLabels();
}
function syncLabels(){
 const m=material();
 $('preview-name').textContent=design.name;
 $('material-badge').textContent=m.short;
 $('preview-hint').textContent=m.feel+' · 可以先戳戳看';
 $('softness').value=design.softness;
 $('softness-value').textContent=design.softness>=75?'超软乎':design.softness<35?'有点韧':'软软刚好';
 $('softness').setAttribute('aria-valuetext',$('softness-value').textContent);
 $('custom-color').value=design.color;$('accent-color').value=design.accent;
 if(document.activeElement!==$('name-input'))$('name-input').value=design.name;
 document.querySelectorAll('[aria-pressed]').forEach(b=>b.classList.toggle('selected',b.getAttribute('aria-pressed')==='true'));
 $('play-name').textContent=design.name;$('play-material').textContent=m.name;
}
function updateDesign(change,full=true){
 design={...design,...change};
 if(full)options();else syncLabels();
 if(preview)preview.setDesign(design);
 if(play&&screen==='play')play.setDesign(design);
}
function selectStep(next){
 step=next;
 document.querySelectorAll('[data-step]').forEach(b=>{const active=b.dataset.step===next;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));});
 for(const name of ['material','shape','style'])$('panel-'+name).hidden=name!==next;
}
function ensureAudio(){
 if(!audio&&window.CardFlipAudio)audio=window.CardFlipAudio.create({musicSrc:'../assets/bgm.mp3',volume:.12,effectSrcs:[]});
 if(audio){audio.setMuted(!soundEnabled);audio.unlock();audio.setPlaying(soundEnabled);}
 if(soundEnabled&&!context){try{context=new (window.AudioContext||window.webkitAudioContext)();}catch(_){}}
 if(context&&soundEnabled&&context.state==='suspended')context.resume().catch(()=>{});
}
function plop(){
 if(!soundEnabled||!context||context.state!=='running'||performance.now()-notesLast<110)return;
 notesLast=performance.now();
 try{
  const osc=context.createOscillator(),gain=context.createGain(),time=context.currentTime;
  osc.type=design.material==='jelly'?'sine':'triangle';
  osc.frequency.setValueAtTime(design.material==='slime'?240:420,time);osc.frequency.exponentialRampToValueAtTime(95,time+.16);
  gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(.085,time+.012);gain.gain.exponentialRampToValueAtTime(.0001,time+.2);
  osc.connect(gain);gain.connect(context.destination);osc.start(time);osc.stop(time+.21);osc.onended=()=>{osc.disconnect();gain.disconnect();};
 }catch(_){}
}
function onSqueeze(){
 ensureAudio();plop();
 if(screen!=='play')return;
 squeezeCount++;$('squeeze-count').textContent=String(squeezeCount);
 const messages=['软乎乎的，心情也松了一点。','试着按住，再慢慢松开。','往旁边拖一拖，会变成什么呢？','这是你亲手做的小快乐。','两根手指一起捏，也很好玩。'];
 $('play-message').textContent=messages[Math.floor((squeezeCount-1)/3)%messages.length];
}
function createPreview(){if(preview)preview.destroy();preview=E.create($('preview-canvas'),{design,mode:'craft',onSqueeze,reducedMotion});}
function enterPlay(){
 design=C.sanitize(design);if(design.customPoints)lastDrawn=design.customPoints;
 screen='play';squeezeCount=0;
 if(preview){preview.destroy();preview=null;}
 $('workshop').hidden=true;$('play-room').hidden=false;
 $('squeeze-count').textContent='0';$('play-message').textContent='按住压扁 · 拖动拉长 · 松手回弹';
 $('save-button').textContent=design.id&&saved.some(item=>item.id===design.id)?'保存这次修改':'收进捏捏架';
 if(play)play.destroy();play=E.create($('play-canvas'),{design,mode:'play',onSqueeze,reducedMotion});
 syncLabels();ensureAudio();
 requestAnimationFrame(()=>{play.resize();$('play-room').scrollIntoView({block:'start',behavior:'instant'});$('poke-button').focus({preventScroll:true});});
 announce(design.name+'做好啦！现在可以按压和拉伸。');
}
function enterCraft(){
 screen='craft';if(play){play.destroy();play=null;}
 $('play-room').hidden=true;$('workshop').hidden=false;options();createPreview();
 requestAnimationFrame(()=>preview&&preview.resize());
 announce('回到工坊，继续修改你的捏捏。');
}
function saveDesign(){
 design=C.sanitize(design);
 const existing=design.id&&saved.findIndex(x=>x.id===design.id);
 if((existing===false||existing===undefined||existing<0)&&saved.length>=LIMIT){toast('捏捏架装满了，先移走一个作品再收进来吧。');return;}
 if(!design.id)design.id='soft-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
 const next=saved.filter(x=>x.id!==design.id);next.unshift(C.sanitize(design));
 if(writeSaved(next)){toast('已经收进捏捏架，下次还可以接着玩。');$('save-button').textContent='已收藏 · 再次保存';}
}
function thumbnail(d){
 let p=C.shapes.find(s=>s.id===d.shape)?.path;
 if(d.shape==='custom'&&d.customPoints)p=d.customPoints.map((point,i)=>(i?'L':'M')+(32+point.x*25).toFixed(1)+' '+(32+point.y*25).toFixed(1)).join(' ')+'Z';
 return svg('<path d="'+(p||C.shapes[0].path)+'" fill="'+d.color+'" stroke="#604769" stroke-width="1.5"/><ellipse cx="26" cy="23" rx="9" ry="4" fill="white" opacity=".28"/>'+(d.face==='none'?'':'<circle cx="25" cy="34" r="2" fill="#49354c"/><circle cx="39" cy="34" r="2" fill="#49354c"/><path d="M29 41q3 3 6 0" stroke="#49354c" stroke-width="2" stroke-linecap="round"/>'));
}
function showCollection(){
 $('collection-empty').hidden=saved.length>0;
 $('collection-empty').textContent=collectionError?'这次没有读到已保存的作品。你仍可以制作新的捏捏。':'这里等着你的第一只捏捏。做好后，点「收进捏捏架」。';
 $('collection-list').innerHTML=saved.map(d=>'<article class="collection-card"><div class="collection-thumb">'+thumbnail(d)+'</div><h3>'+escape(d.name)+'</h3><p>'+escape(C.materials.find(m=>m.id===d.material).name)+'</p><div class="collection-actions"><button type="button" class="primary small" data-load="'+d.id+'">拿来捏</button><button type="button" class="ghost small" data-edit="'+d.id+'">改一改</button><button type="button" class="icon-button delete-button" data-delete="'+d.id+'" aria-label="移走'+escape(d.name)+'">×</button></div></article>').join('');
 if(!$('collection-dialog').open)$('collection-dialog').showModal();
}
function resetDraw(){drawing=[];drawingUndo=[];drawingPointer=null;$('draw-message').removeAttribute('data-kind');renderDrawing();$('draw-message').textContent='一笔画出轮廓，最后会自动合上。';}
function renderDrawing(){
 const canvas=$('draw-canvas'),ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#fffaf4';ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#ded1e2';for(let x=24;x<w;x+=24)for(let y=24;y<h;y+=24){ctx.beginPath();ctx.arc(x,y,1.1,0,Math.PI*2);ctx.fill();}
 if(!drawing.length){ctx.fillStyle='#9b82a2';ctx.font='18px sans-serif';ctx.textAlign='center';ctx.fillText('画一个属于你的轮廓',w/2,h/2-6);ctx.font='14px sans-serif';ctx.fillText('圆圆的、尖尖的，都可以',w/2,h/2+22);return;}
 ctx.beginPath();drawing.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
 if(drawingPointer===null){ctx.closePath();ctx.fillStyle=design.color+'66';ctx.fill();}
 ctx.strokeStyle='#86639e';ctx.lineWidth=5;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();
 const a=drawing[0];ctx.beginPath();ctx.arc(a.x,a.y,6,0,Math.PI*2);ctx.fillStyle='#f09ab8';ctx.fill();
}
function drawPosition(event){const r=$('draw-canvas').getBoundingClientRect();return {x:Math.max(14,Math.min(466,(event.clientX-r.left)*480/r.width)),y:Math.max(14,Math.min(466,(event.clientY-r.top)*480/r.height))};}
function drawError(message){$('draw-message').textContent=message;$('draw-message').dataset.kind='error';}
function normalizeDrawing(){
 if(drawing.length<8){drawError('再画长一点，画出一个完整轮廓吧。');return null;}
 const xs=drawing.map(p=>p.x),ys=drawing.map(p=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 if(maxX-minX<40||maxY-minY<40){drawError('轮廓太细了，画得胖乎乎一点会更好捏。');return null;}
 const cx=(minX+maxX)/2,cy=(minY+maxY)/2,scale=Math.max(maxX-minX,maxY-minY)/1.8;
 const stride=Math.max(1,Math.ceil(drawing.length/140));
 const points=drawing.filter((_,i)=>i%stride===0).map(p=>({x:(p.x-cx)/scale,y:(p.y-cy)/scale}));
 const clean=C.cleanPoints(points);
 if(!clean){drawError('轮廓还没围出一块软团，试着画一个大一点的形状。');return null;}
 return clean;
}
function bind(){
 $('step-tabs').addEventListener('click',event=>{const b=event.target.closest('[data-step]');if(b)selectStep(b.dataset.step);});
 $('editor').addEventListener('click',event=>{
  const b=event.target.closest('button');if(!b)return;
  for(const key of ['material','shape','color','pattern','face','decoration'])if(b.dataset[key]){
   const change={[key]:b.dataset[key]};if(key==='shape'&&change.shape==='custom')change.customPoints=lastDrawn||design.customPoints;
   updateDesign(change);if(key==='material')toast(material().description);return;
  }
 });
 $('softness').addEventListener('input',event=>updateDesign({softness:Number(event.target.value)},false));
 $('custom-color').addEventListener('input',event=>updateDesign({color:event.target.value}));
 $('accent-color').addEventListener('input',event=>updateDesign({accent:event.target.value}));
 $('name-input').addEventListener('input',event=>{design.name=event.target.value;$('preview-name').textContent=design.name||'还没起名的软团';});
 $('name-input').addEventListener('change',()=>{design=C.sanitize(design);syncLabels();});
 $('surprise-button').addEventListener('click',()=>{design=C.surprise();updateDesign({});toast('叮！灵感来啦：'+design.name);preview.poke();});
 $('make-button').addEventListener('click',enterPlay);
 $('poke-button').addEventListener('click',()=>{ensureAudio();if(play)play.poke();});
 $('reset-button').addEventListener('click',()=>{if(play)play.reset();toast('恢复成刚做好的样子啦。');});
 $('edit-button').addEventListener('click',()=>{enterCraft();$('make-button').focus({preventScroll:true});});
 $('new-button').addEventListener('click',()=>{design=C.sanitize(C.defaults);lastDrawn=null;selectStep('material');$('save-button').textContent='收进捏捏架';enterCraft();toast('新的软乎乎灵感，开始吧。');});
 $('save-button').addEventListener('click',saveDesign);
 $('collection-button').addEventListener('click',showCollection);
 $('collection-close').addEventListener('click',()=>$('collection-dialog').close());
 $('collection-list').addEventListener('click',event=>{
  const b=event.target.closest('button');if(!b)return;
  if(b.dataset.load||b.dataset.edit){const found=saved.find(x=>x.id===(b.dataset.load||b.dataset.edit));if(!found)return;design=C.sanitize(found);lastDrawn=design.customPoints||null;$('collection-dialog').close();$('save-button').textContent='保存这次修改';if(b.dataset.load)enterPlay();else enterCraft();}
  if(b.dataset.delete){const found=saved.find(x=>x.id===b.dataset.delete);if(!found)return;if(writeSaved(saved.filter(x=>x.id!==found.id))){showCollection();toast('已从捏捏架移走，当前试玩作品不会消失。');}}
 });
 $('sound-toggle').addEventListener('click',()=>{soundEnabled=!soundEnabled;$('sound-toggle').setAttribute('aria-label',soundEnabled?'关闭音乐和音效':'打开音乐和音效');$('sound-toggle').setAttribute('aria-pressed',String(soundEnabled));const label=$('sound-toggle').querySelector('span');if(label)label.textContent=soundEnabled?'声音开':'声音关';else $('sound-toggle').textContent=soundEnabled?'声音开':'声音关';ensureAudio();});
 $('draw-shape-button').addEventListener('click',()=>{resetDraw();$('draw-dialog').showModal();});
 $('draw-close').addEventListener('click',()=>$('draw-dialog').close());
 $('draw-clear').addEventListener('click',()=>{if(drawing.length)drawingUndo.push(drawing.map(p=>({...p})));drawing=[];renderDrawing();});
 $('draw-undo').addEventListener('click',()=>{drawing=drawingUndo.pop()||[];renderDrawing();});
 $('draw-done').addEventListener('click',()=>{const points=normalizeDrawing();if(!points)return;lastDrawn=points;updateDesign({shape:'custom',customPoints:points,name:'我的奇思妙形'});$('draw-dialog').close();toast('独一份的造型做好了，再加点颜色吧。');});
 const dc=$('draw-canvas');
 dc.addEventListener('pointerdown',event=>{if(drawingPointer!==null)return;event.preventDefault();$('draw-message').removeAttribute('data-kind');if(drawing.length)drawingUndo.push(drawing.map(p=>({...p})));drawing=[drawPosition(event)];drawingPointer=event.pointerId;dc.setPointerCapture(event.pointerId);renderDrawing();});
 dc.addEventListener('pointermove',event=>{if(event.pointerId!==drawingPointer)return;event.preventDefault();const p=drawPosition(event),last=drawing[drawing.length-1];if(Math.hypot(p.x-last.x,p.y-last.y)>2&&drawing.length<1600)drawing.push(p);renderDrawing();});
 const finish=event=>{if(event.pointerId!==drawingPointer)return;drawingPointer=null;renderDrawing();$('draw-message').textContent=drawing.length?'轮廓会自动闭合，满意就把它变成捏捏。':'一笔画出轮廓，最后会自动合上。';};
 dc.addEventListener('pointerup',finish);dc.addEventListener('pointercancel',finish);dc.addEventListener('lostpointercapture',finish);
 document.addEventListener('keydown',event=>{if(event.code==='Space'&&screen==='play'&&!event.repeat&&!event.target.closest('button,input,dialog')){event.preventDefault();ensureAudio();play.poke();}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&context&&context.state==='running')context.suspend().catch(()=>{});});
}
loadSaved();options();selectStep('material');bind();createPreview();
})();

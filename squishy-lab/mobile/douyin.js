import {createGame} from './core.js';
import {createArchive} from './archive.js';
import {createAudio} from './audio.js';

// Requires the authentic official SDK from an authorized CLI template.
// Never assign window.dy, provide an SDK shim, or enter the browser edition here.
if(typeof dy==='undefined'||typeof dy.deferFeedReady!=='function')throw new Error('Official Douyin SDK is required. This source entry is not a standalone web preview.');
const ready=dy.deferFeedReady();
const canvas=document.getElementById('game');
const makeCanvas=(width,height)=>{const c=document.createElement('canvas');c.width=width;c.height=height;return c;};
const audio=createAudio({makeAudio:src=>new Audio(src),base:'./mobile/'});
let archive;
const game=createGame({canvas,makeCanvas,audio,onFirstFrame:ready,onChange:value=>archive?.update(value),
  requestFrame:fn=>requestAnimationFrame(fn),cancelFrame:id=>cancelAnimationFrame(id)});
archive=createArchive({load:()=>dy.loadArchive(),save:value=>dy.saveArchive(value),
  onRestore:value=>game.model.restore(value),onStatus:value=>{
    game.model.storageStatus(value);
    if(value==='read-error'||value==='write-error')console.warn('Archive unavailable; progress is retained in this session.');
  }});
let snapshot=null;
function resize(){game.resize(window.innerWidth,window.innerHeight,window.devicePixelRatio||1,snapshot);}
function onSafeArea(next){snapshot=next;resize();}
const safeHandle=typeof dy.watchSafeArea==='function'?dy.watchSafeArea(onSafeArea):null;
if(!safeHandle){dy.onSafeAreaChange(onSafeArea);onSafeArea(dy.getSafeArea());}
const pointerListeners=[];
for(const type of ['pointerdown','pointermove','pointerup','pointercancel']){
  const fn=event=>{
    const accepted=game.pointer(type,game.point(event,canvas.getBoundingClientRect()),event.pointerId);
    // Only consume accepted detail gestures; Feed swipes remain owned by the host.
    if(accepted&&game.getScene()==='detail'&&event.cancelable)event.preventDefault();
  };
  pointerListeners.push([type,fn]);canvas.addEventListener(type,fn);
}
function onResize(){dy.refreshSafeArea?.();resize();}
window.addEventListener('resize',onResize);
function onLifecycle(state){
  const scene=state.scene==='detail'?'detail':'feed';
  game.setVisible(!!state.visible);
  void game.setScene(scene);
  if(state.visible){dy.refreshSafeArea?.();resize();if(state.type==='show')archive.retry();}
}
dy.onLifecycleChange(onLifecycle);
const pause=()=>audio.pause(),resume=()=>audio.resume();
dy.onAudioInterruptionBegin?.(pause);dy.onAudioInterruptionEnd?.(resume);
// Native runtime does not rely on CSS @font-face. Use documented SDK/font APIs.
let nativeFont;
try{nativeFont=dy.loadFont?.('mobile/assets/squishy-sans.ttf');}catch(error){console.warn('Packaged font could not load synchronously',error);}
if(nativeFont)game.setFont(nativeFont+', sans-serif');
else if(typeof FontFace==='function'&&document.fonts){
  const face=new FontFace('SquishySans','url(mobile/assets/squishy-sans.ttf)');
  face.load().then(loaded=>{document.fonts.add(loaded);game.setFont('SquishySans, sans-serif');}).catch(()=>{});
}
archive.start();
window.addEventListener('pagehide',()=>{
  game.setVisible(false);
});
// SDK lifecycle controls hide/show. Cleanup is reserved for actual unloading.
window.addEventListener('unload',()=>{
  safeHandle?.unsubscribe();if(!safeHandle)dy.offSafeAreaChange(onSafeArea);
  dy.offLifecycleChange(onLifecycle);dy.offAudioInterruptionBegin?.(pause);dy.offAudioInterruptionEnd?.(resume);
  window.removeEventListener('resize',onResize);for(const [type,fn]of pointerListeners)canvas.removeEventListener(type,fn);
  archive.destroy();game.destroy();
});

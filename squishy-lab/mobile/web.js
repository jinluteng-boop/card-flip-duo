import {createGame} from './core.js';
import {createArchive} from './archive.js';
import {createAudio} from './audio.js';
import {defaults} from './catalog.js';

// Ordinary shareable browser edition. This file does not emulate a Douyin SDK.
const canvas=document.getElementById('game');
const makeCanvas=(width,height)=>{const c=document.createElement('canvas');c.width=width;c.height=height;return c;};
const audio=createAudio({makeAudio:src=>new Audio(src),base:new URL('.',import.meta.url).href});
const storageKey='squishy-lab-portrait-v2';
let archive;
const game=createGame({canvas,makeCanvas,audio,web:true,onChange:value=>archive?.update(value),
  requestFrame:fn=>requestAnimationFrame(fn),cancelFrame:id=>cancelAnimationFrame(id),
  reducedMotion:window.matchMedia('(prefers-reduced-motion: reduce)').matches});
archive=createArchive({
  async load(){
    try{
      const current=localStorage.getItem(storageKey);
      if(current)return{ok:true,exist:true,archive:current};
      const legacy=localStorage.getItem('squishy-lab-collection-v1');
      if(legacy){const collection=JSON.parse(legacy);if(!Array.isArray(collection))throw Error('Invalid previous collection');return{ok:true,exist:true,archive:JSON.stringify({version:2,design:collection[0]||defaults,collection,updatedAt:Date.now()})};}
      return{ok:true,exist:false};
    }catch{return{ok:false,code:'browser-storage-read'};}
  },
  async save(value){try{localStorage.setItem(storageKey,value);return{ok:true};}catch{return{ok:false,code:'browser-storage-write'};}},
  onRestore:value=>game.model.restore(value),onStatus:value=>game.model.storageStatus(value)
});
function resize(){const rect=canvas.getBoundingClientRect();game.resize(rect.width,rect.height,window.devicePixelRatio);}
for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])canvas.addEventListener(type,event=>{
  const accepted=game.pointer(type,game.point(event,canvas.getBoundingClientRect()),event.pointerId);
  if(accepted&&type==='pointerdown'){try{canvas.setPointerCapture(event.pointerId);}catch{}}
  if(accepted&&event.cancelable)event.preventDefault();
});
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{game.setVisible(!document.hidden);if(!document.hidden)archive.retry();});
window.addEventListener('pagehide',()=>game.setVisible(false));
window.addEventListener('pageshow',()=>{resize();game.setVisible(!document.hidden);});
// Keyboard-only browser access to the same Canvas actions.
canvas.addEventListener('keydown',event=>{
  if(event.key===' '&&game.model.state.stage==='play'){event.preventDefault();audio.unlock();game.toy.poke();}
});
const music=document.getElementById('web-music');
let musicEnabled=true;
music.addEventListener('click',()=>{musicEnabled=!musicEnabled;audio.setEnabled(musicEnabled);if(musicEnabled)audio.unlock();music.setAttribute('aria-pressed',String(musicEnabled));music.textContent=musicEnabled?'♪ 音乐开':'♪ 音乐关';});
async function start(){
  try{await document.fonts.load('28px SquishySans');}catch{}
  resize();await game.setScene('detail');game.setVisible(!document.hidden);archive.start();
  document.getElementById('loading').hidden=true;
}
start().catch(error=>{console.error(error);document.getElementById('loading').textContent='页面暂未加载完成，请刷新后再试。';});

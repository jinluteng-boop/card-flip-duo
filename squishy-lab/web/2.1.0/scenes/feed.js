import {contains,inBox} from '../geometry.js';
// Feed accepts an independent, short tap only; moving/holding never squeezes.
export function createFeed({getLayout,getBox,act,toy,unlock,clock}) {
  let tap=null;
  return {
    pointer(type,p,id) {
      if(type==='pointercancel'){tap=null;return false;}
      if(type==='pointerdown') {
        if(tap){tap=null;return false;}
        if(!inBox(getBox(),p))return false;
        const layout=getLayout(),hit=layout.hits.find(h=>contains(h,p));
        const target=hit?.id||(contains(layout.toy,p)?'squeeze':null);
        if(!target)return false;
        tap={id,p,target,at:clock(),moved:false};return true;
      }
      if(!tap||id!==tap.id)return false;
      if(type==='pointermove'){if(Math.hypot(p.x-tap.p.x,p.y-tap.p.y)>18)tap.moved=true;return false;}
      if(type==='pointerup') {
        const t=tap;tap=null;
        if(t.moved||Math.hypot(p.x-t.p.x,p.y-t.p.y)>18||clock()-t.at>650||!inBox(getBox(),p))return false;
        const layout=getLayout();
        const target=layout.hits.find(h=>contains(h,p))?.id||(contains(layout.toy,p)?'squeeze':null);
        if(target!==t.target)return false;
        unlock();if(target==='squeeze')toy.poke();else act(target);return true;
      }
      return false;
    },
    cancel(){tap=null;toy.releaseAll();}
  };
}

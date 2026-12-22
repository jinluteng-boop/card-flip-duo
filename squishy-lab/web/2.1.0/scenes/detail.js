import {contains,inBox} from '../geometry.js';
export function createDetail({getLayout,getBox,getView,model,act,toy,unlock,clock}) {
  const pointers=new Map();
  function sample(kind,p) {
    const layout=getLayout(),rect=kind==='draw'?layout.drawArea:kind==='hue'?layout.hueArea:layout.colorArea;
    if(!rect)return;
    const u=Math.max(0,Math.min(1,(p.x-rect.x-(kind==='hue'?12:0))/(rect.w-(kind==='hue'?24:0)))),v=Math.max(0,Math.min(1,(p.y-rect.y)/rect.h));
    if(kind==='draw')model.drawPoint({x:u,y:v});else model.pickColor(kind,u,v);
  }
  return {
    pointer(type,p,id) {
      const layout=getLayout();
      if(type==='pointerdown') {
        if(!inBox(getBox(),p))return false;
        const hit=layout.hits.find(h=>contains(h,p));
        if(hit){pointers.set(id,{kind:'button',target:hit.id,p,at:clock(),moved:false});unlock();return true;}
        let kind=null;
        if(getView().stage==='draw'&&contains(layout.drawArea,p))kind='draw';
        else if(contains(layout.colorArea,p))kind='color';
        else if(contains(layout.hueArea,p))kind='hue';
        if(kind) {
          if([...pointers.values()].some(x=>x.kind===kind))return false;
          pointers.set(id,{kind});unlock();
          if(kind==='draw')model.drawPoint({x:(p.x-layout.drawArea.x)/layout.drawArea.w,y:(p.y-layout.drawArea.y)/layout.drawArea.h},true);
          else sample(kind,p);
          return true;
        }
        if(contains(layout.toy,p)){
          unlock();
          if(toy.pointerDown(id,p)){pointers.set(id,{kind:'toy'});return true;}
        }
        return false;
      }
      const pointer=pointers.get(id);if(!pointer)return false;
      if(type==='pointercancel'){toy.pointerUp(id);pointers.delete(id);return true;}
      if(type==='pointermove') {
        if(pointer.kind==='button'){if(Math.hypot(pointer.p.x-p.x,pointer.p.y-p.y)>22)pointer.moved=true;return true;}
        // Release on entry into framework chrome; never drag under host buttons.
        if(!inBox(getBox(),p)){toy.pointerUp(id);pointers.delete(id);return true;}
        if(pointer.kind==='toy')toy.pointerMove(id,p);else sample(pointer.kind,p);
        return true;
      }
      if(type==='pointerup') {
        pointers.delete(id);
        if(pointer.kind==='toy')toy.pointerUp(id);
        else if(pointer.kind==='button'&&!pointer.moved&&clock()-pointer.at<900&&inBox(getBox(),p)) {
          const hit=layout.hits.find(h=>contains(h,p));
          if(hit?.id===pointer.target)act(hit.id);
        }
        return true;
      }
      return false;
    },
    cancel(){pointers.clear();toy.releaseAll();}
  };
}

import {createModel} from './model.js';
import {createToy} from './engine.js';
import {layout,renderBack,renderFront} from './view.js';
import {safeBox} from './geometry.js';
import {createFeed} from './scenes/feed.js';

// Shared application code: no SDK substitute and no browser-only scene branch.
export function createGame({canvas,makeCanvas,audio,onChange=()=>{},onFirstFrame=()=>{},requestFrame,cancelFrame,clock=()=>Date.now(),font='SquishySans, sans-serif',web=false,reducedMotion=false}) {
  const ctx=canvas.getContext('2d');
  const model=createModel({onChange});
  const back=makeCanvas(720,1280),front=makeCanvas(720,1280);
  let width=0,height=0,H=1280,dpr=1,cacheScale=1,box=null,positions=null,snapshot=null,compact=false;
  let active=null,detail=null,wanted='feed',visible=false,destroyed=false,frame=null,lastTime=null,ready=false,dirty=true;
  let detailRequest=null,designKey='',layoutKey='';
  const toy=createToy(model.state.design,{makeCanvas,reducedMotion,
    onSqueeze:({strength})=>{model.squeeze();if(model.state.design.material!=='crunch'||toy.getStats().crustBroken)audio?.squeeze(strength);},
    onCrack:event=>{model.crack(event);audio?.crack?.(event.strength);}
  });
  const getView=()=>{
    const stats=toy.getStats();
    return {...model.view(),crustProgress:stats.crustProgress||0,crustBroken:!!stats.crustBroken,...(compact?{scene:'feed',compact:true}:{})};
  };
  const env={getLayout:()=>{sync();return positions;},getBox:()=>box,getView,model,toy,clock,unlock:()=>audio?.unlock(),act};
  const feed=createFeed(env);active=feed;
  const unsubscribe=model.subscribe(()=>{dirty=true;request();});
  function act(id) {
    // Cancel held touches when a content stage or design changes.
    const effect=model.action(id);
    if(effect==='reset')toy.reset();
    sync();
    if(effect==='poke')toy.poke();
    request();
  }
  function background(target) {
    target.fillStyle='#faf6ef';target.fillRect(0,0,720,H);
    target.fillStyle='#f2eaf4';target.beginPath();target.ellipse(620,H*.26,390,470,-.25,0,Math.PI*2);target.fill();
    target.fillStyle='#f4ebdc';target.beginPath();target.ellipse(80,H*.88,410,240,.23,0,Math.PI*2);target.fill();
    target.fillStyle='#d9ccd24a';
    for(let y=20;y<H;y+=31)for(let x=17;x<720;x+=31){target.beginPath();target.arc(x+(y%2)*6,y,1.1,0,Math.PI*2);target.fill();}
  }
  function sync() {
    if(!dirty||!width||!height)return;
    box=safeBox(width,height,snapshot,{web,scene:wanted});
    const nextCompact=!!box&&wanted==='detail'&&(box.right-box.left<500||box.bottom-box.top<740);
    if(compact!==nextCompact){active?.cancel();compact=nextCompact;active=compact?feed:wanted==='detail'?detail:feed;}
    // Names and collection IDs do not change the physical recipe. Saving a
    // half-cracked creation must not silently restore its shell.
    const {name:designName,id:collectionId,...recipe}=model.state.design;
    const currentDesign=JSON.stringify(recipe);
    if(currentDesign!==designKey){toy.setDesign(model.state.design);designKey=currentDesign;}
    positions=box?layout(getView(),box):{hits:[],toy:{x:0,y:0,w:0,h:0}};
    const key=JSON.stringify([wanted,model.state.stage,positions.toy]);
    if(key!==layoutKey){active?.cancel();toy.setRect(positions.toy);layoutKey=key;}
    const b=back.getContext('2d'),f=front.getContext('2d');
    b.setTransform(cacheScale,0,0,cacheScale,0,0);f.setTransform(cacheScale,0,0,cacheScale,0,0);
    b.clearRect(0,0,720,H);f.clearRect(0,0,720,H);background(b);
    if(box){renderBack(b,getView(),box,font);renderFront(f,getView(),box,font);}
    dirty=false;
  }
  function paint(time=clock()) {
    if(destroyed||!visible||!width||!height)return;
    sync();
    const dt=lastTime===null?1/60:Math.max(.001,Math.min(.05,(time-lastTime)/1000));lastTime=time;
    toy.update(dt);
    ctx.setTransform(canvas.width/720,0,0,canvas.height/H,0,0);
    ctx.drawImage(back,0,0,720,H);
    if(box&&positions.toy.w>0&&positions.toy.h>0)toy.draw(ctx);
    ctx.drawImage(front,0,0,720,H);
    if(!ready&&active&&box){ready=true;onFirstFrame();}
  }
  function tick(time){frame=null;if(!visible||destroyed)return;paint(time);request();}
  function request(){if(!destroyed&&visible&&active&&width>0&&height>0&&frame===null&&requestFrame)frame=requestFrame(tick);}
  async function setScene(scene) {
    const next=scene==='detail'?'detail':'feed';
    if(wanted===next&&active){request();return;}
    wanted=next;active?.cancel();active=null;model.setScene(next);layoutKey='';dirty=true;lastTime=null;
    if(next==='feed'){active=feed;sync();request();return;}
    try {
      if(!detailRequest)detailRequest=import('./scenes/detail.js').then(({createDetail})=>{detail=createDetail(env);return detail;});
      const loaded=detail||await detailRequest;
      if(wanted==='detail'&&!destroyed){active=compact?feed:loaded;sync();request();}
    } catch(error) {
      detailRequest=null;
      console.error('Detail content could not load',error);
      // Keep the tap-only Feed usable if the detail chunk cannot be retrieved.
      if(wanted==='detail'){wanted='feed';active=feed;model.setScene('feed');model.message('详情加载失败，请稍后再试');sync();request();}
    }
  }
  return {
    model,toy,act,setScene,paint,
    resize(w,h,pixelRatio=1,nextSnapshot=snapshot) {
      if(!(w>0&&h>0))return;
      width=w;height=h;H=720*h/w;dpr=Math.max(1,Math.min(2,pixelRatio||1));snapshot=nextSnapshot;
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      cacheScale=Math.min(1,2048/Math.ceil(H));
      back.width=front.width=Math.round(720*cacheScale);back.height=front.height=Math.min(2048,Math.ceil(H*cacheScale));
      active?.cancel();layoutKey='';dirty=true;lastTime=null;sync();request();
    },
    setSafeArea(value){snapshot=value;active?.cancel();dirty=true;layoutKey='';sync();request();},
    setVisible(value){
      visible=!!value;lastTime=null;
      if(!visible){active?.cancel();if(frame!==null&&cancelFrame)cancelFrame(frame);frame=null;audio?.pause();}
      else{audio?.resume();request();}
    },
    pointer(type,p,id=1){if(destroyed||!visible||!active||!box)return false;const accepted=active.pointer(type,p,id);if(accepted)request();return accepted;},
    point(event,rect){return{x:(event.clientX-rect.left)*720/rect.width,y:(event.clientY-rect.top)*H/rect.height,pressure:event.pressure};},
    invalidate(){dirty=true;request();},
    setFont(value){if(typeof value==='string'&&value){font=value;dirty=true;request();}},
    getLayout(){sync();return positions;},
    getBox(){return box;},
    getScene(){return wanted;},
    destroy(){destroyed=true;active?.cancel();if(frame!==null&&cancelFrame)cancelFrame(frame);frame=null;unsubscribe();toy.destroy();audio?.destroy();back.width=front.width=1;back.height=front.height=1;}
  };
}

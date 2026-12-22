import {defaults, sanitize, surprise, shapes, cleanPoints} from './catalog.js';

const STYLES=['color','pattern','face','decoration','name'];
const clone=x=>JSON.parse(JSON.stringify(x));
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function hexToHsv(hex) {
  const a=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const max=Math.max(...a),min=Math.min(...a),d=max-min;
  let h=0;
  if(d) h=max===a[0]?((a[1]-a[2])/d)%6:max===a[1]?(a[2]-a[0])/d+2:(a[0]-a[1])/d+4;
  return {h:(h*60+360)%360,s:max===0?0:d/max,v:max};
}
export function hsvToHex(h,s,v) {
  h=((h%360)+360)%360;s=clamp(s);v=clamp(v);
  const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;
  const rgb=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return '#'+rgb.map(n=>Math.round((n+m)*255).toString(16).padStart(2,'0')).join('');
}
export function namesFor(d) {
  const shape=shapes.find(x=>x.id===d.shape)?.name||'小怪兽';
  if(d.material==='crunch')return [...new Set([d.name,'脆皮'+shape,'咔嚓小星球','奶油脆脆团','草莓夹心团','我的脆脆怪','糖壳小精灵'])].slice(0,6).map(x=>Array.from(x).slice(0,8).join(''));
  return [...new Set([d.name,'软乎乎'+shape,'奶油小星球','今天好开心','棉花糖朋友','我的小怪兽','云朵小精灵'])].slice(0,6).map(x=>Array.from(x).slice(0,8).join(''));
}
export function createModel({onChange=()=>{},now=()=>Date.now(),random=Math.random}={}) {
  let serial=0;
  const state={scene:'feed',stage:'material',design:sanitize(defaults),shapePage:0,stylePage:'color',colorTarget:'color',hue:hexToHsv(defaults.color).h,collection:[],collectionPage:0,drawPoints:[],message:'',squeezeCount:0,crustProgress:0,crustBroken:false,crustStage:'none',saveStatus:'未收藏',archiveStatus:'loading',archiveHint:''};
  let listeners=[];
  const snapshot=()=>({version:2,design:clone(state.design),collection:clone(state.collection),updatedAt:now()});
  function emit(persist=false) { for(const fn of listeners)fn(state);if(persist)onChange(snapshot()); }
  function freshCrust(){state.crustProgress=0;state.crustBroken=false;state.crustStage=state.design.material==='crunch'?'intact':'none';}
  function setDesign(next,persist=true) {state.design=sanitize(next);freshCrust();state.hue=hexToHsv(state.design[state.colorTarget]).h;state.saveStatus='未收藏';emit(persist);}
  function view() { return {...state,names:namesFor(state.design)}; }
  function action(id) {
    state.message='';
    let persist=false,effect=null;
    const [kind,value]=id.split(':');
    if(['material','softness','shape','pattern','face','decoration','color','crust'].includes(kind)) {
      const key=kind==='color'?state.colorTarget:kind;
      state.design=sanitize({...state.design,[key]:kind==='softness'?Number(value):value});
      if(kind==='material'&&value==='crunch'&&!state.design.id&&state.design.name===defaults.name)state.design.name='脆皮'+(shapes.find(s=>s.id===state.design.shape)?.name||'小怪兽');
      freshCrust();
      if(kind==='color')state.hue=hexToHsv(state.design[key]).h;
      state.saveStatus='未收藏';persist=true;effect='reset';
    } else if(kind==='name') {
      const name=namesFor(state.design)[Number(value)];
      if(name){state.design={...state.design,name};persist=true;state.saveStatus='未收藏';}
    } else if(id==='shape-next'||id==='shape-prev') {
      const pages=Math.ceil(shapes.length/6);
      state.shapePage=(state.shapePage+(id==='shape-next'?1:-1)+pages)%pages;
    } else if(id==='style-next'||id==='style-prev') {
      state.stylePage=STYLES[(STYLES.indexOf(state.stylePage)+(id==='style-next'?1:-1)+STYLES.length)%STYLES.length];
    } else if(id==='color-target') {
      state.colorTarget=state.colorTarget==='color'?'accent':'color';state.hue=hexToHsv(state.design[state.colorTarget]).h;
    } else if(id==='next') {
      state.stage=state.stage==='material'?'shape':'style';
    } else if(id==='prev') {
      state.stage=state.stage==='shape'?'material':state.stage==='style'?'shape':'play';
    } else if(id==='make') {
      state.stage='play';state.squeezeCount=0;freshCrust();state.message=state.design.material==='crunch'?'按碎外壳，再揉软芯':'按一按，拉一拉，松手会回弹';effect='reset';persist=true;
    } else if(id==='reset') {
      effect='reset';freshCrust();state.message=state.design.material==='crunch'?'新脆皮裹好啦，再来咔嚓一下':'又变回软乎乎的样子了';
    } else if(id==='save') {
      const d={...state.design,id:state.design.id||'sq_'+now().toString(36)+'_'+(++serial).toString(36)};
      state.design=d;state.collection=[clone(d),...state.collection.filter(x=>x.id!==d.id)].slice(0,18);
      state.saveStatus='已放入作品架';state.message='已放进作品架，可以继续捏着玩';persist=true;
    } else if(id==='edit') {
      state.stage='material';
    } else if(id==='new') {
      state.design=sanitize(defaults);freshCrust();state.stage='material';state.shapePage=0;state.stylePage='color';state.colorTarget='color';state.hue=hexToHsv(defaults.color).h;state.saveStatus='未收藏';state.drawPoints=[];persist=true;effect='reset';
    } else if(id==='random') {
      state.design=surprise(random);freshCrust();state.hue=hexToHsv(state.design[state.colorTarget]).h;state.saveStatus='未收藏';persist=true;effect='poke';
    } else if(id==='collection') {
      state.stage='collection';state.collectionPage=0;
    } else if(id==='collection-next'||id==='collection-prev') {
      const pages=Math.max(1,Math.ceil(state.collection.length/4));
      state.collectionPage=(state.collectionPage+(id==='collection-next'?1:-1)+pages)%pages;
    } else if(kind==='load') {
      const found=state.collection.find(x=>x.id===value);
      if(found){state.design=clone(found);freshCrust();state.stage='play';state.hue=hexToHsv(state.design[state.colorTarget]).h;state.saveStatus='已放入作品架';state.squeezeCount=0;persist=true;effect='reset';}
    } else if(id==='draw-open') {
      state.stage='draw';state.drawPoints=[];state.message='一笔画一个大轮廓，首尾会自动连起来';
    } else if(id==='draw-clear') {
      state.drawPoints=[];
    } else if(id==='draw-undo') {
      state.drawPoints=state.drawPoints.slice(0,Math.max(0,state.drawPoints.length-12));
    } else if(id==='draw-cancel') {
      state.stage='shape';
    } else if(id==='draw-done') {
      if(state.drawPoints.length<8){state.message='再画大一点，围出一个完整的形状';emit();return null;}
      const pts=state.drawPoints;
      const minX=Math.min(...pts.map(p=>p.x)),maxX=Math.max(...pts.map(p=>p.x));
      const minY=Math.min(...pts.map(p=>p.y)),maxY=Math.max(...pts.map(p=>p.y));
      const size=Math.max(maxX-minX,maxY-minY);
      if(size<.15){state.message='轮廓有点小，再画大一点吧';emit();return null;}
      const cx=(minX+maxX)/2,cy=(minY+maxY)/2;
      const customPoints=cleanPoints(pts.map(p=>({x:(p.x-cx)*1.7/size,y:(p.y-cy)*1.7/size})));
      if(!customPoints){state.message='把轮廓围起来，就能做成捏捏了';emit();return null;}
      state.design=sanitize({...state.design,shape:'custom',customPoints,name:state.design.material==='crunch'?'我的脆脆怪':'我的小怪兽'});freshCrust();state.stage='style';state.stylePage='color';state.saveStatus='未收藏';persist=true;
    }
    emit(persist);return effect;
  }
  function drawPoint(point,start=false) {
    if(start)state.drawPoints=[];
    const p={x:clamp(point.x),y:clamp(point.y)},last=state.drawPoints.at(-1);
    if(!last||Math.hypot(last.x-p.x,last.y-p.y)>.008){
      if(state.drawPoints.length>=150)state.drawPoints=state.drawPoints.filter((_,i)=>i%2===0);
      state.drawPoints.push(p);state.message='画好后，点「用这个形状」';emit();
    }
  }
  function pickColor(type,u,v=0) {
    const current=hexToHsv(state.design[state.colorTarget]);
    if(type==='hue')state.hue=clamp(u)*359.9;
    state.design={...state.design,[state.colorTarget]:hsvToHex(state.hue,type==='hue'?Math.max(.25,current.s):clamp(u),type==='hue'?Math.max(.3,current.v):1-clamp(v))};
    freshCrust();
    state.saveStatus='未收藏';emit(true);
  }
  return {
    state,view,snapshot,action,setDesign,drawPoint,pickColor,
    subscribe(fn){listeners.push(fn);return()=>{listeners=listeners.filter(x=>x!==fn);};},
    setScene(scene){state.scene=scene;state.message='';emit();},
    squeeze(){state.squeezeCount++;emit();},
    crack(value){state.crustProgress=clamp(Number(value.progress)||0);state.crustBroken=!!value.broken;state.crustStage=value.broken?'broken':state.crustProgress>.5?'breaking':'cracked';state.message='';emit();},
    restore(value){state.design=sanitize(value.design);freshCrust();state.collection=(value.collection||[]).slice(0,18).map(sanitize);state.hue=hexToHsv(state.design[state.colorTarget]).h;emit();},
    storageStatus(status){
      const labels={pending:'正在保存作品…','read-error':'暂未保存成功，作品仍在本次体验里','write-error':'暂未保存成功，作品仍在本次体验里'};
      state.archiveStatus=status;state.archiveHint=labels[status]||'';emit();
    },
    message(text){state.message=text;emit();}
  };
}

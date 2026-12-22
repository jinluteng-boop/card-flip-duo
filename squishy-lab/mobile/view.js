import C from './catalog.js';

const P={ink:'#51435d',muted:'#977f9e',paper:'#fcf9f2',line:'#ded0e4',lilac:'#dfd1f0',pink:'#f3cadb',mint:'#d3e9d8',yellow:'#f6e4aa'};
const FALLBACK_NAMES=['软乎小可爱','今天不烦啦','一朵好心情','奶冻星球','小小快乐团','奇思妙想家'];
const STYLE_ORDER=['color','pattern','face','decoration','name'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rect=(x,y,w,h)=>({x,y,w,h});
const current=(v,key,list)=>list.find(x=>x.id===v.design?.[key])||list[0];
const nameFor=(v,i)=>(v.names||FALLBACK_NAMES)[i]||FALLBACK_NAMES[i];
const MATERIAL_LABELS={foam:'慢回弹',jelly:'Q果冻',slime:'拉伸胶',cloud:'云朵棉',crunch:'脆皮'};
const CRUSTS=(C.crusts||[{id:'thin',name:'薄壳',taps:2},{id:'medium',name:'标准',taps:4},{id:'thick',name:'厚壳',taps:6}]).map(c=>({id:c.id,name:c.name,presses:c.taps}));
function crustState(view){const raw=Number(view.crustProgress),progress=Number.isFinite(raw)?clamp(raw,0,1):0,broken=Boolean(view.crustBroken)||progress>=1;return {progress,broken,percent:broken?100:Math.min(99,Math.floor(progress*100))};}
function crustChoice(design){return CRUSTS.find(c=>c.id===design?.crust)||CRUSTS[1];}

/** All coordinates are logical canvas pixels inside the current SDK-safe box. */
export function layout(view,box){
 const bx=Number(box?.left)||0,by=Number(box?.top)||0;
 const bw=Math.max(0,(Number(box?.right)||720)-bx),bh=Math.max(0,(Number(box?.bottom)||1280)-by);
 const pad=Math.min(12,bw*.022),x=bx+pad,w=Math.max(0,bw-pad*2),top=by+8,bottom=by+bh-8;
 const r={box:{left:bx,top:by,right:bx+bw,bottom:by+bh},inner:rect(x,top,w,bottom-top),hits:[],toy:rect(x,top,0,0),header:rect(x,top,w,76),stage:view.stage||'material'};
 const add=(id,label,a,kind='button',extra={})=>{const hit={id,label,...a,kind,...extra};r.hits.push(hit);return hit;};
 const row=(entries,y,h=88,gap=12,kind='button')=>{const cw=(w-gap*(entries.length-1))/entries.length;return entries.map((e,i)=>add(e[0],e[1],rect(x+i*(cw+gap),y,cw,h),kind,e[2]||{}));};
 const grid=(items,cols,y,h=88,gap=10,kind='option')=>{const cw=(w-gap*(cols-1))/cols;return items.map((e,i)=>add(e[0],e[1],rect(x+(i%cols)*(cw+gap),y+Math.floor(i/cols)*(h+gap),cw,h),kind,e[2]||{}));};
 if(view.scene!=='detail'){
  r.stage='feed';r.header.h=106;
  const randomY=bottom-88,captionY=randomY-90;
  r.toy=rect(x,top+108,w,Math.max(90,captionY-12-top-108));
  r.caption=rect(x,captionY,w,74);
  add('random','换个灵感',rect(x+(w-Math.min(w,280))/2,randomY,Math.min(w,280),88),'secondary');
  return r;
 }
 const stage=r.stage;
 if(stage==='draw'){
  const doneY=bottom-88,toolsY=doneY-100;
  const available=Math.max(88,toolsY-18-(top+90));
  const size=Math.min(w,available);
  r.drawArea=rect(x+(w-size)/2,top+90+(available-size)/2,size,size);
  row([['draw-undo','撤销'],['draw-clear','清空重画']],toolsY,88,12,'secondary');
  row([['draw-cancel','先不画了'],['draw-done','用这个形状',{primary:true}]],doneY);
  return r;
 }
 if(stage==='collection'){
  const actionsY=bottom-88,pagerY=actionsY-100;
  row([['make','继续捏这只'],['new','做个新的',{primary:true}]],actionsY);
  const items=Array.isArray(view.collection)?view.collection:[],pages=Math.max(1,Math.ceil(items.length/4));
  const page=clamp(Math.floor(view.collectionPage||0),0,pages-1);
  r.page={index:page,count:pages};
  add('collection-prev','上一页作品',rect(x,pagerY,88,88),'arrow-left');
  add('collection-next','下一页作品',rect(x+w-88,pagerY,88,88),'arrow-right');
  r.pagerLabel=rect(x+100,pagerY,w-200,88);
  const gy=top+88,gh=Math.max(88,(pagerY-14-gy-12)/2),cw=(w-12)/2;
  items.slice(page*4,page*4+4).forEach((d,i)=>add('load:'+d.id,'拿来捏：'+d.name,rect(x+(i%2)*(cw+12),gy+Math.floor(i/2)*(gh+12),cw,gh),'collection',{design:d}));
  r.empty=rect(x,gy,w,Math.max(80,pagerY-14-gy));
  return r;
 }
 if(stage==='play'){
  const row2=bottom-88,row1=row2-100;
  r.caption=rect(x,row1-75,w,61);
  r.toy=rect(x,top+90,w,Math.max(100,r.caption.y-10-top-90));
  row([['reset',view.design?.material==='crunch'?'再裹一层':'恢复原状'],['save',view.design?.id&&view.collection?.some(d=>d.id===view.design.id)?'更新收藏':'收藏起来',{primary:true}]],row1);
  row([['edit','改一改'],['collection','看看作品架']],row2,88,12,'secondary');
  return r;
 }
 const navY=bottom-88,controlY=navY-100,gridY=controlY-198;
 const bandTop=top+84,bandBottom=gridY-12;
 r.toy=rect(x,bandTop,w,Math.max(100,bandBottom-bandTop));
 r.choiceBand=rect(x,gridY,w,186);
 if(stage==='material'){
  grid(C.materials.slice(0,5).map(m=>['material:'+m.id,m.name,{item:m,selected:view.design?.material===m.id}]),3,gridY,88,10,'material');
  const cw=(w-20)/3;r.materialNote=rect(x+2*(cw+10),gridY+98,cw,88);
  if(view.design?.material==='crunch')row(CRUSTS.map(c=>['crust:'+c.id,c.name,{value:c.presses,selected:(view.design?.crust||'medium')===c.id}]),controlY,88,10,'crust');
  else row([["softness:35","韧一点",{value:35,selected:(view.design?.softness||0)<50}],["softness:65","软软的",{value:65,selected:(view.design?.softness||0)>=50&&(view.design?.softness||0)<80}],["softness:90","超软乎",{value:90,selected:(view.design?.softness||0)>=80}]],controlY,88,10,'softness');
  add('next','下一步，捏造型',rect(x,navY,w,88),'primary');
 }else if(stage==='shape'){
  const pages=Math.max(1,Math.ceil(C.shapes.length/6)),page=clamp(Math.floor(view.shapePage||0),0,pages-1);r.page={index:page,count:pages};
  grid(C.shapes.slice(page*6,page*6+6).map(s=>['shape:'+s.id,s.name,{item:s,selected:view.design?.shape===s.id}]),3,gridY,88,10,'shape');
  add('shape-prev','上一组造型',rect(x,controlY,88,88),'arrow-left');
  add('draw-open','自己画一个',rect(x+100,controlY,w-200,88),'secondary',{draw:true});
  add('shape-next','下一组造型',rect(x+w-88,controlY,88,88),'arrow-right');
  row([['prev','上一步'],['next','加点可爱',{primary:true}]],navY);
 }else{
  const style=STYLE_ORDER.includes(view.stylePage)?view.stylePage:'color';r.style=style;
  const data=style==='color'?C.colors:style==='name'?(view.names||FALLBACK_NAMES).slice(0,6).map((name,i)=>({id:String(i),name})):style==='pattern'?C.patterns:style==='face'?C.faces:C.decorations;
  const columns=style==='color'?4:style==='name'?3:2;
  grid(data.map((item,i)=>[(style==='color'?'color:'+item.hex:style+':'+item.id),item.name,{item,selected:style==='color'?view.design?.[view.colorTarget==='accent'?'accent':'color']?.toLowerCase()===item.hex:style==='name'?view.design?.name===nameFor(view,i):view.design?.[style]===item.id}]),columns,gridY,88,10,style);
  add('style-prev','上一种装饰',rect(x,controlY,88,88),'arrow-left');
  add('style-next','下一种装饰',rect(x+w-88,controlY,88,88),'arrow-right');
  r.category=rect(x+100,controlY,w-200,88);
  if(style==='color'){
   const targetLabel=view.design?.material==='crunch'?(view.colorTarget==='accent'?'脆皮色':'软芯色'):(view.colorTarget==='accent'?'搭配色':'主体色');
   add('color-target',targetLabel+' · 点此切换',r.category,'color-target');
   const half=(w-16)/2,band=r.toy,groupH=Math.min(band.h,half+128),groupY=band.y+(band.h-groupH)/2;
   r.toy=rect(x,groupY,half,groupH);
   const cx=x+half+16,cy=groupY+30,ch=Math.max(88,groupH-128);
   r.colorArea=rect(cx,cy,half,ch);
   r.hueArea=rect(cx,cy+ch+10,half,88);
   r.colorTitle=rect(cx,groupY,half,28);
  }
  row([['prev','上一步'],['make','做好开捏',{primary:true}]],navY);
 }
 return r;
}

function round(ctx,x,y,w,h,r=20){
 r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
}
function panel(ctx,a,fill,stroke=P.line,r=22,weight=2){round(ctx,a.x,a.y,a.w,a.h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=weight;ctx.stroke();}}
function fontName(font){return font||'SquishySans, "PingFang SC", sans-serif';}
function text(ctx,s,x,y,size=28,weight=500,color=P.ink,align='left',maxWidth=0,font){
 ctx.font=(Math.round(weight/100)*100)+' '+size+'px '+fontName(font);ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle=color;
 s=String(s??'');if(maxWidth>0&&ctx.measureText(s).width>maxWidth){while(s.length&&ctx.measureText(s+'…').width>maxWidth)s=Array.from(s).slice(0,-1).join('');s+='…';}
 ctx.fillText(s,x,y);
}
function ellipse(ctx,x,y,rx,ry,fill){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();}
function sparkle(ctx,x,y,r,fill){ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+3,y-3,x+r,y);ctx.quadraticCurveTo(x+3,y+3,x,y+r);ctx.quadraticCurveTo(x-3,y+3,x-r,y);ctx.quadraticCurveTo(x-3,y-3,x,y-r);ctx.fillStyle=fill;ctx.fill();}
function arrow(ctx,a,direction,color=P.ink){const cx=a.x+a.w/2,cy=a.y+a.h/2,s=direction==='left'?-1:1;ctx.strokeStyle=color;ctx.lineWidth=4;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(cx-s*14,cy);ctx.lineTo(cx+s*14,cy);ctx.moveTo(cx+s*3,cy-12);ctx.lineTo(cx+s*15,cy);ctx.lineTo(cx+s*3,cy+12);ctx.stroke();}
function check(ctx,x,y){ellipse(ctx,x,y,11,11,'#ac8fc1');ctx.beginPath();ctx.moveTo(x-5,y);ctx.lineTo(x-1,y+4);ctx.lineTo(x+6,y-4);ctx.strokeStyle='#fffafd';ctx.lineWidth=2.4;ctx.lineCap='round';ctx.stroke();}
function svgPath(ctx,path){
 const tokens=path.match(/[MLQZmlqz]|-?(?:\d*\.)?\d+/g)||[];let i=0,cmd='',x=0,y=0;ctx.beginPath();
 while(i<tokens.length){if(/[MLQZmlqz]/.test(tokens[i]))cmd=tokens[i++];const rel=cmd===cmd.toLowerCase();
  if(cmd.toUpperCase()==='Z'){ctx.closePath();cmd='';continue;}
  if(cmd.toUpperCase()==='M'||cmd.toUpperCase()==='L'){let a=Number(tokens[i++]),b=Number(tokens[i++]);if(rel){a+=x;b+=y;}if(cmd.toUpperCase()==='M')ctx.moveTo(a,b);else ctx.lineTo(a,b);x=a;y=b;cmd=rel?'l':'L';}
  else if(cmd.toUpperCase()==='Q'){let a=Number(tokens[i++]),b=Number(tokens[i++]),c=Number(tokens[i++]),d=Number(tokens[i++]);if(rel){a+=x;b+=y;c+=x;d+=y;}ctx.quadraticCurveTo(a,b,c,d);x=c;y=d;}
  else if(!cmd)break;else i++;
 }
}
function face(ctx,id,cx,cy,s=1){
 if(id==='none')return;ctx.save();ctx.translate(cx,cy);ctx.scale(s,s);ctx.strokeStyle='#66506c';ctx.fillStyle='#66506c';ctx.lineWidth=2.2;ctx.lineCap='round';
 const eye=(x,closed)=>{if(closed){ctx.beginPath();ctx.moveTo(x-3,0);ctx.quadraticCurveTo(x,2,x+3,0);ctx.stroke();}else ellipse(ctx,x,0,2.2,3.2,'#66506c');};
 eye(-8,id==='sleepy');eye(8,id==='sleepy'||id==='wink');ctx.beginPath();ctx.moveTo(-3,7);ctx.quadraticCurveTo(0,10,3,7);ctx.stroke();ellipse(ctx,-13,5,4,2,'#e8a0b599');ellipse(ctx,13,5,4,2,'#e8a0b599');ctx.restore();
}
function toyIcon(ctx,design,a){
 const path=C.shapes.find(s=>s.id===design.shape)?.path||C.shapes[3].path;
 const s=Math.min(a.w,a.h)/68,ox=a.x+(a.w-64*s)/2,oy=a.y+(a.h-64*s)/2;
 ctx.save();ctx.translate(ox,oy);ctx.scale(s,s);
 const crunchy=design.material==='crunch';
 const g=ctx.createLinearGradient(10,6,51,59);g.addColorStop(0,crunchy?(design.accent||'#efca86'):(design.color||'#e7c2db'));g.addColorStop(1,design.accent||design.color||'#cdb8e9');
 if(design.shape==='custom'&&design.customPoints?.length){ctx.beginPath();design.customPoints.forEach((p,i)=>i?ctx.lineTo(32+p.x*27,32+p.y*27):ctx.moveTo(32+p.x*27,32+p.y*27));ctx.closePath();}else svgPath(ctx,path);
 ctx.fillStyle=g;ctx.fill();ctx.lineWidth=crunchy?2.8:1.5;ctx.strokeStyle=crunchy?'#a4815688':'#af93b977';ctx.stroke();
 ctx.save();ctx.clip();ellipse(ctx,23,15,17,6,'#ffffff55');
 if(crunchy){
  ellipse(ctx,47,43,10,13,design.color||'#f5a9bc');
  ctx.strokeStyle='#94653e99';ctx.lineWidth=1.8;ctx.lineCap='round';ctx.lineJoin='round';
  for(const pts of [[[38,9],[33,19],[38,27],[33,38],[40,49],[36,60]],[[33,19],[23,21],[15,13]],[[33,38],[22,42],[18,54]],[[40,49],[49,53],[57,49]]]){ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();}
  ctx.fillStyle='#fff2cfaa';for(const q of [[17,26],[46,18],[26,51],[52,32]]){ctx.beginPath();ctx.moveTo(q[0]-2,q[1]-3);ctx.lineTo(q[0]+3,q[1]-1);ctx.lineTo(q[0]+1,q[1]+3);ctx.lineTo(q[0]-3,q[1]+1);ctx.closePath();ctx.fill();}
 }
 if(design.decoration==='stars'){sparkle(ctx,15,25,3,'#fff0b4');sparkle(ctx,44,45,3,'#fff0b4');}
 if(design.decoration==='pearls'){for(let i=0;i<5;i++)ellipse(ctx,11+i*9,20+(i%2)*27,2,2,'#fff9e2');}
 if(design.decoration==='sprinkles'){ctx.lineWidth=2;for(let i=0;i<7;i++){ctx.strokeStyle=i%2?'#f3d66b':'#c0a3df';ctx.beginPath();ctx.moveTo(9+i*7,16+(i%3)*15);ctx.lineTo(12+i*7,18+(i%3)*15);ctx.stroke();}}
 ctx.restore();face(ctx,design.face||'happy',32,33,.8);ctx.restore();
}
function materialIcon(ctx,id,a){
 if(id==='crunch'){toyIcon(ctx,{material:'crunch',shape:'heart',color:'#f4a3c5',accent:'#ecc581',face:'happy',decoration:'none'},a);return;}
 const colors={foam:'#ecc3a0',jelly:'#d4b8ef',slime:'#add8bd',cloud:'#c2d9f1'};
 const d={shape:id==='foam'?'toast':id==='jelly'?'blob':id==='slime'?'blob':'cloud',color:colors[id],accent:id==='foam'?'#fff0d6':'#faf5ff',face:'none'};toyIcon(ctx,d,a);
 if(id==='jelly'){ctx.strokeStyle='#fffdfabb';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x+a.w*.23,a.y+a.h*.35);ctx.lineTo(a.x+a.w*.18,a.y+a.h*.51);ctx.stroke();}
}
function button(ctx,h,font){
 const selected=h.selected,primary=h.primary||h.kind==='primary';
 const fill=primary?P.ink:selected?'#eadcf6':h.kind==='secondary'?'#f7edf5':'#fffdf8';
 panel(ctx,h,fill,primary?P.ink:selected?'#ab8bc0':P.line,22,selected?3:2);
 if(h.kind==='arrow-left'||h.kind==='arrow-right'){arrow(ctx,h,h.kind==='arrow-left'?'left':'right');return;}
 if(h.kind==='color-target'){
  text(ctx,h.label.split(' · ')[0],h.x+h.w/2,h.y+36,36,700,P.ink,'center',h.w-24,font);
  text(ctx,'点此切换',h.x+h.w/2,h.y+68,28,500,P.muted,'center',h.w-20,font);return;
 }
 const size=36;
 text(ctx,h.label,h.x+h.w/2,h.y+h.h/2+size*.34,size,650,primary?'#fffafd':P.ink,'center',h.w-26,font);
}
function choice(ctx,h,font){
 const warm=h.kind==='crust'||(h.kind==='material'&&h.item.id==='crunch');
 panel(ctx,h,h.selected?(warm?'#ffedbf':'#eee2f7'):(warm?'#fff7e4':'#fffaf8'),h.selected?(warm?'#c89a55':'#ab88c0'):(warm?'#e4c994':P.line),20,h.selected?3:2);
 if(h.kind==='material'){
  materialIcon(ctx,h.item.id,rect(h.x+(h.w-41)/2,h.y+3,41,41));
  text(ctx,MATERIAL_LABELS[h.item.id]||h.item.short||h.item.name,h.x+h.w/2,h.y+80,36,700,P.ink,'center',h.w-10,font);
  if(h.item.id==='crunch'){panel(ctx,rect(h.x+5,h.y+5,33,33),'#efd188',null,9);text(ctx,'新',h.x+21.5,h.y+32,28,700,'#8e652e','center',30,font);}
 }else if(h.kind==='crust'){
  text(ctx,'约 '+h.value+' 次',h.x+h.w/2,h.y+34,28,500,'#9b7c4b','center',h.w-14,font);
  text(ctx,h.label,h.x+h.w/2,h.y+73,36,700,P.ink,'center',h.w-14,font);
 }else if(h.kind==='shape'){
  toyIcon(ctx,{shape:h.item.id,color:h.selected?'#d8b7ed':'#dec9e7',accent:'#fae8ed',face:'happy'},rect(h.x+(h.w-38)/2,h.y+4,38,38));
  text(ctx,h.item.id==='blob'?'软团':h.label,h.x+h.w/2,h.y+80,36,600,P.ink,'center',h.w-10,font);
 }else if(h.kind==='softness'){
  text(ctx,'软度 '+h.value,h.x+h.w/2,h.y+34,28,500,P.muted,'center',h.w-14,font);
  text(ctx,h.label,h.x+h.w/2,h.y+73,36,700,P.ink,'center',h.w-14,font);
 }else if(h.kind==='color'){
  ellipse(ctx,h.x+h.w/2,h.y+28,16,16,h.item.hex);ctx.strokeStyle='#a58ab345';ctx.lineWidth=2;ctx.stroke();
  text(ctx,h.label,h.x+h.w/2,h.y+80,36,600,P.ink,'center',h.w-4,font);
 }else if(h.kind==='name'){
  const chars=Array.from(h.label).slice(0,8),split=chars.length>6?4:chars.length>3?Math.ceil(chars.length/2):3,a=chars.slice(0,split).join(''),b=chars.slice(split).join('');
  if(b){text(ctx,a,h.x+h.w/2,h.y+35,36,650,P.ink,'center',h.w-6,font);text(ctx,b,h.x+h.w/2,h.y+74,36,650,P.ink,'center',h.w-6,font);}else text(ctx,a,h.x+h.w/2,h.y+56,36,650,P.ink,'center',h.w-6,font);
 }else{
  const a=rect(h.x+13,h.y+18,53,53),cx=a.x+a.w/2,cy=a.y+a.h/2;
  if(h.kind==='face'){ellipse(ctx,cx,cy,25,25,'#f3d6e5');face(ctx,h.item.id,cx,cy-3,1.35);}
  else if(h.kind==='pattern'){
   const g=ctx.createLinearGradient(a.x,a.y,a.x+a.w,a.y+a.h);g.addColorStop(0,'#e8afc9');g.addColorStop(1,h.item.id==='plain'?'#e8afc9':'#b9a4e4');ellipse(ctx,cx,cy,24,24,g);
   if(h.item.id==='marble'){ctx.strokeStyle='#fff2d7';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(a.x+5,cy);ctx.bezierCurveTo(cx,cy-23,cx,cy+23,a.x+47,cy);ctx.stroke();}
   if(h.item.id==='rainbow'){['#f3c786','#c4e1bd','#bdc8ed'].forEach((c,i)=>{ctx.beginPath();ctx.arc(cx,cy+7,10+i*6,Math.PI,Math.PI*2);ctx.strokeStyle=c;ctx.lineWidth=5;ctx.stroke();});}
  }else{
   ellipse(ctx,cx,cy,24,24,'#f5e8ee');
   if(h.item.id==='stars'){sparkle(ctx,cx-9,cy-6,8,'#d8b6e8');sparkle(ctx,cx+10,cy+8,7,'#efd18d');}
   else if(h.item.id==='pearls'){ellipse(ctx,cx-8,cy-7,8,8,'#fff7d7');ellipse(ctx,cx+10,cy+6,7,7,'#d2bee9');}
   else if(h.item.id==='sprinkles'){ctx.lineCap='round';ctx.lineWidth=5;for(let j=0;j<4;j++){ctx.strokeStyle=['#bd9fd9','#e6b469','#a9ceb4','#e9a8c2'][j];ctx.beginPath();ctx.moveTo(cx-13+j*9,cy+(j%2)*12-9);ctx.lineTo(cx-8+j*9,cy+(j%2)*12-3);ctx.stroke();}}
   else{ctx.strokeStyle='#c5b1ce';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,11,0,Math.PI*2);ctx.stroke();}
  }
  text(ctx,h.label,h.x+80,h.y+56,36,600,P.ink,'left',h.w-90,font);
 }
}
function hsv(hex){
 const n=parseInt((hex||'#f5a9bc').replace('#',''),16),r=((n>>16)&255)/255,g=((n>>8)&255)/255,b=(n&255)/255,max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
 let h=0;if(d){h=max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4;h=(h*60+360)%360;}return {h,s:max===0?0:d/max,v:max};
}
function picker(ctx,v,l,font){
 const area=l.colorArea,hue=l.hueArea;if(!area)return;
 const chosen=v.design?.[v.colorTarget==='accent'?'accent':'color']||'#f5a9bc',value=hsv(chosen),h=Number.isFinite(v.hue)?v.hue:value.h;
 text(ctx,'自由调色',area.x,area.y-9,28,550,P.muted,'left',area.w,font);
 ctx.save();round(ctx,area.x,area.y,area.w,area.h,13);ctx.clip();ctx.fillStyle=`hsl(${h},100%,50%)`;ctx.fillRect(area.x,area.y,area.w,area.h);
 const white=ctx.createLinearGradient(area.x,0,area.x+area.w,0);white.addColorStop(0,'#fff');white.addColorStop(1,'#ffffff00');ctx.fillStyle=white;ctx.fillRect(area.x,area.y,area.w,area.h);
 const black=ctx.createLinearGradient(0,area.y,0,area.y+area.h);black.addColorStop(0,'#00000000');black.addColorStop(1,'#000');ctx.fillStyle=black;ctx.fillRect(area.x,area.y,area.w,area.h);ctx.restore();
 const px=clamp(area.x+value.s*area.w,area.x+7,area.x+area.w-7),py=clamp(area.y+(1-value.v)*area.h,area.y+7,area.y+area.h-7);
 ellipse(ctx,px,py,8,8,chosen);ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();
 panel(ctx,hue,'#fffaf9',P.line,15);const grad=ctx.createLinearGradient(hue.x+12,0,hue.x+hue.w-12,0);for(let i=0;i<=6;i++)grad.addColorStop(i/6,`hsl(${i*60},100%,60%)`);
 round(ctx,hue.x+12,hue.y+17,hue.w-24,34,12);ctx.fillStyle=grad;ctx.fill();
 const hx=hue.x+12+clamp(h/360,0,1)*(hue.w-24);ellipse(ctx,hx,hue.y+34,10,10,`hsl(${h},100%,60%)`);ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();
 text(ctx,'滑动换色相',hue.x+hue.w/2,hue.y+76,28,500,P.muted,'center',hue.w-16,font);
}
function clipBox(ctx,l){ctx.beginPath();ctx.rect(l.box.left,l.box.top,l.box.right-l.box.left,l.box.bottom-l.box.top);ctx.clip();}

export function renderBack(ctx,view,box,font){
 const l=layout(view,box);ctx.save();clipBox(ctx,l);
 const warm=view.design?.material==='crunch'&&!crustState(view).broken,t=l.toy;
 if(t.w>0&&t.h>0){
  const cx=t.x+t.w/2,cy=t.y+t.h/2,rr=Math.min(t.w,t.h)*.49;
  const g=ctx.createRadialGradient(cx,cy,rr*.1,cx,cy,rr*1.3);g.addColorStop(0,warm?'#fff0d6dd':'#f5e7f5dd');g.addColorStop(.7,warm?'#f3e7d899':'#eee6f299');g.addColorStop(1,warm?'#f3e9dc00':'#efe7f000');
  ellipse(ctx,cx,cy,Math.min(t.w*.49,rr*1.3),Math.min(t.h*.48,rr*1.1),g);
  ctx.strokeStyle=warm?'#d0b07c55':'#c7b3d440';ctx.lineWidth=1.7;ctx.setLineDash([4,8]);ctx.beginPath();ctx.ellipse(cx,cy,t.w*.37,t.h*.32,-.15,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  sparkle(ctx,t.x+t.w*.12,t.y+t.h*.22,12,warm?'#dab77c':'#d8b9d0');sparkle(ctx,t.x+t.w*.86,t.y+t.h*.68,9,'#bcd4bf');
 }
 if(l.drawArea){
  const a=l.drawArea;panel(ctx,a,'#fffcf8','#d4bfdf',24,2);ctx.save();round(ctx,a.x,a.y,a.w,a.h,24);ctx.clip();for(let yy=a.y+20;yy<a.y+a.h;yy+=24)for(let xx=a.x+20;xx<a.x+a.w;xx+=24)ellipse(ctx,xx,yy,1.4,1.4,'#dccde6');ctx.restore();
 }
 ctx.restore();return l;
}

export function renderFront(ctx,view,box,font){
 const l=layout(view,box),x=l.inner.x,w=l.inner.w,y=l.inner.y,center=x+w/2,d=view.design||C.defaults,crunchy=d.material==='crunch',crust=crustState(view);
 ctx.save();clipBox(ctx,l);
 if(l.stage==='feed'){
  text(ctx,'软乎乎捏捏工坊',center,y+25,30,600,P.muted,'center',w,font);
  text(ctx,'把快乐，捏成软软的',center,y+72,44,800,P.ink,'center',w,font);
  text(ctx,view.compact?'竖屏后继续制作':crunchy?(crust.broken?'轻点软芯，看它回弹':'轻点一下，咔嚓碎一块'):'轻点一下，看它回弹',center,y+106,28,500,P.muted,'center',w,font);
  text(ctx,d.name,center,l.caption.y+31,36,750,P.ink,'center',w-16,font);
  text(ctx,crunchy?(crust.broken?'咔嚓完了，软芯露出来啦':'脆皮捏捏 · 外壳已碎 '+crust.percent+'%'):current(view,'material',C.materials).short+' · 每一只都独一无二',center,l.caption.y+65,28,500,P.muted,'center',w-16,font);
  l.hits.forEach(h=>button(ctx,h,font));ctx.restore();return l;
 }
 const titles={material:'选一份软乎手感',shape:'把想象捏成模样',style:'再加一点点可爱',play:d.name,draw:'奇奇怪怪，也很可爱',collection:'我的捏捏架'};
 const categoryNames={color:'配上喜欢的颜色',pattern:'换一身好看花纹',face:'今天是什么表情',decoration:'撒上小小的可爱',name:'给它一个好听的名字'};
 let subtitle=l.stage==='material'?'1 / 3 · 选好材料，再调一点软度':l.stage==='shape'?'2 / 3 · 造型 '+(l.page.index+1)+' / '+l.page.count:l.stage==='style'?'3 / 3 · '+categoryNames[l.style]:l.stage==='play'?current(view,'material',C.materials).short+' · 已经捏了 '+(view.squeezeCount||0)+' 次':l.stage==='draw'?'画一圈，最后一笔会自动合上':'共 '+(view.collection?.length||0)+' 只 · 点一只拿来玩';
 if(l.stage==='material'&&crunchy)subtitle='1 / 3 · 先选壳厚，再捏造型';
 if(l.stage==='play'&&crunchy)subtitle=crust.broken?'脆皮 · 软芯已经露出来':'脆皮 · 外壳已碎 '+crust.percent+'%';
 if((l.stage==='draw'||l.stage==='collection')&&view.message)subtitle=view.message;
 text(ctx,titles[l.stage]||titles.material,x,y+35,38,800,P.ink,'left',w,font);
 text(ctx,subtitle,x,y+71,28,500,P.muted,'left',w,font);
 if(l.stage==='play'){
  const instruction=crunchy?(crust.broken?'软芯露出来啦，慢慢揉':'按碎外壳，再慢慢揉软芯'):(view.message||'按住压扁 · 拖动拉长');
  text(ctx,instruction,center,l.caption.y+27,28,550,P.muted,'center',w-12,font);
  const shell=crustChoice(d),restHint=crunchy?(crust.broken?'点「再裹一层」，重新咔嚓':shell.name+' · 约 '+shell.presses+' 次轻按碎开'):'松开手，让快乐慢慢回弹';
  const archiveHint=['pending','read-error','write-error'].includes(view.archiveStatus)&&view.archiveHint?view.archiveHint:restHint;
  text(ctx,archiveHint,center,l.caption.y+59,28,450,'#ae94b8','center',w-12,font);
 }else if(l.stage==='draw'){
  const a=l.drawArea,points=Array.isArray(view.drawPoints)?view.drawPoints:[];
  if(points.length){ctx.save();round(ctx,a.x,a.y,a.w,a.h,24);ctx.clip();ctx.beginPath();points.forEach((p,i)=>{const px=a.x+clamp(p.x,0,1)*a.w,py=a.y+clamp(p.y,0,1)*a.h;i?ctx.lineTo(px,py):ctx.moveTo(px,py);});if(points.length>2){ctx.closePath();ctx.fillStyle=d.color+'55';ctx.fill();}ctx.strokeStyle='#9a75b2';ctx.lineWidth=5;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.restore();}
  else{toyIcon(ctx,{shape:'cloud',color:'#f1e4f2',accent:'#fdf7f8',face:'happy'},rect(a.x+a.w*.25,a.y+a.h*.21,a.w*.5,a.h*.4));text(ctx,'按住画出你的奇思妙形',a.x+a.w/2,a.y+a.h*.72,28,550,'#b498bf','center',a.w-30,font);}
 }else if(l.stage==='collection'){
  if(!(view.collection?.length)){toyIcon(ctx,{shape:'cloud',color:'#eee0f2',accent:'#fff8ed',face:'sleepy'},rect(l.empty.x+l.empty.w*.2,l.empty.y+l.empty.h*.1,l.empty.w*.6,l.empty.h*.48));text(ctx,'这里等着第一只软乎乎',center,l.empty.y+l.empty.h*.75,30,650,P.muted,'center',w-14,font);text(ctx,'做好后，记得把它收藏起来',center,l.empty.y+l.empty.h*.75+39,28,450,'#b19abd','center',w-14,font);}
  text(ctx,(l.page.index+1)+' / '+l.page.count,l.pagerLabel.x+l.pagerLabel.w/2,l.pagerLabel.y+55,30,600,P.muted,'center',l.pagerLabel.w,font);
 }else if(l.style==='color'){picker(ctx,view,l,font);}
 if(l.category&&l.style!=='color'){
  const label={pattern:'花纹',face:'表情',decoration:'小装饰',name:'小名字'}[l.style];
  text(ctx,label,l.category.x+l.category.w/2,l.category.y+37,36,700,P.ink,'center',l.category.w-8,font);
  text(ctx,'点箭头继续搭配',l.category.x+l.category.w/2,l.category.y+70,28,450,P.muted,'center',l.category.w-8,font);
 }
 if(l.materialNote){const a=l.materialNote;
  text(ctx,'先碎壳',a.x+a.w/2,a.y+31,28,650,'#b2905b','center',a.w-12,font);
  ctx.strokeStyle='#d8bd89';ctx.lineWidth=2.6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x+a.w/2-6,a.y+42);ctx.lineTo(a.x+a.w/2,a.y+47);ctx.lineTo(a.x+a.w/2+6,a.y+42);ctx.stroke();
  text(ctx,'再揉芯',a.x+a.w/2,a.y+79,28,550,P.muted,'center',a.w-12,font);
 }
 for(const h of l.hits){
  if(['material','shape','softness','crust','color','pattern','face','decoration','name'].includes(h.kind))choice(ctx,h,font);
  else if(h.kind==='collection'){
   panel(ctx,h,'#fffaf7','#ddcde4',24,2);
   toyIcon(ctx,h.design,rect(h.x+16,h.y+9,h.w-32,Math.max(65,h.h-128)));
   const chars=Array.from(h.design.name).slice(0,8),split=chars.length>6?4:Math.ceil(chars.length/2),first=chars.slice(0,split).join(''),second=chars.slice(split).join('');
   text(ctx,first,h.x+h.w/2,h.y+h.h-81,36,700,P.ink,'center',h.w-20,font);
   text(ctx,second,h.x+h.w/2,h.y+h.h-43,36,700,P.ink,'center',h.w-20,font);
   text(ctx,(C.materials.find(m=>m.id===h.design.material)||C.materials[0]).short,h.x+h.w/2,h.y+h.h-10,28,450,P.muted,'center',h.w-20,font);
  }else button(ctx,h,font);
 }
 if(view.message&&l.stage!=='play'&&l.stage!=='feed'){
  // Results stay in the current content, never in an overlay or a toast.
  const t=l.toy;if(t.w>280&&t.h>165)text(ctx,view.message,t.x+t.w/2,t.y+t.h-10,28,500,'#a085ad','center',t.w-20,font);
 }
 ctx.restore();return l;
}

export function render(ctx,view,box,font){renderBack(ctx,view,box,font);return renderFront(ctx,view,box,font);}
export {FALLBACK_NAMES,STYLE_ORDER};
export default {layout,renderBack,renderFront,render};

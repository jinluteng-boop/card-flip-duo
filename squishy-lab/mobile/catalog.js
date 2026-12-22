'use strict';
const materials=[
{id:'foam',name:'慢回弹海绵',short:'慢回弹',tag:'慢慢鼓起来',description:'软软压下去，松手后慢慢恢复。',color:'#f6c9a9',feel:'像一块刚出炉的软面包',icon:'foam'},
{id:'jelly',name:'Q 弹果冻',short:'Q 弹果冻',tag:'晃晃弹弹',description:'透亮又 Q 弹，松手还会轻轻晃。',color:'#d7b8f5',feel:'轻轻一戳，快乐晃两下',icon:'jelly'},
{id:'slime',name:'拉伸软胶',short:'拉伸软胶',tag:'拉长一点点',description:'跟着手指延展，拉成奇妙的样子。',color:'#bce6c9',feel:'往外拖一拖，看看能变多长',icon:'slime'},
{id:'cloud',name:'云朵棉',short:'云朵棉',tag:'蓬松软绵绵',description:'像捧住一团云，轻柔又有空气感。',color:'#c7dcf8',feel:'把一小团云捏在手心',icon:'cloud'},
{id:'crunch',name:'脆皮捏捏',short:'脆皮',tag:'咔嚓碎开壳',description:'先按裂脆脆的外壳，再揉里面软软的芯。',color:'#ecd0a1',feel:'咔嚓一下，露出软软的夹心',icon:'crunch'}
];
const crusts=[{id:'thin',name:'薄壳',taps:2},{id:'medium',name:'标准',taps:4},{id:'thick',name:'厚壳',taps:6}];
const shapes=[
{id:'cat',name:'猫猫团',path:'M12 25 L10 8 Q11 3 25 16 Q32 13 39 16 Q53 3 54 8 L52 25 Q62 51 43 57 Q32 61 21 57 Q2 51 12 25 Z'},
{id:'bunny',name:'兔兔团',path:'M17 27 Q8 2 18 2 Q27 1 28 24 L35 24 Q37 1 46 3 Q55 5 45 28 Q58 41 49 53 Q32 66 15 53 Q6 42 17 27 Z'},
{id:'bear',name:'小熊饼',path:'M12 25 Q0 17 9 8 Q18 1 25 15 Q32 12 39 15 Q46 1 55 8 Q64 17 52 25 Q62 51 44 58 Q32 62 20 58 Q2 51 12 25 Z'},
{id:'blob',name:'自由软团',path:'M9 20 Q21 3 39 10 Q58 8 57 29 Q64 43 49 54 Q31 65 13 52 Q0 42 9 20 Z'},
{id:'star',name:'小星星',path:'M32 5 Q35 3 38 20 L55 22 Q63 24 49 37 L50 54 Q50 61 32 50 L16 58 Q10 60 14 38 L3 27 Q0 21 24 20 Z'},
{id:'heart',name:'心动团',path:'M32 17 Q15 -2 5 15 Q-1 29 15 44 L32 59 L49 44 Q65 29 59 15 Q49 -2 32 17 Z'},
{id:'toast',name:'吐司枕',path:'M14 24 Q2 20 8 10 Q17 -2 32 5 Q47 -2 56 10 Q62 20 50 24 L51 51 Q51 59 44 59 L20 59 Q13 59 13 51 Z'},
{id:'cloud',name:'一朵云',path:'M14 29 Q10 13 24 14 Q31 -1 43 15 Q59 12 56 31 Q70 43 55 52 L12 52 Q-5 44 6 33 Z'},
{id:'flower',name:'软软花',path:'M24 17 Q17 1 32 2 Q47 1 40 17 Q60 8 61 25 Q63 38 47 36 Q64 50 49 59 Q38 65 32 48 Q26 65 15 59 Q0 50 17 36 Q1 38 3 25 Q4 8 24 17 Z'},
{id:'mushroom',name:'小蘑菇',path:'M21 36 Q0 36 5 25 Q15 2 32 4 Q49 2 59 25 Q64 36 43 36 L46 52 Q47 61 32 61 Q17 61 18 52 Z'},
{id:'planet',name:'小行星',path:'M12 23 Q13 5 32 5 Q51 5 53 25 Q66 29 60 38 L51 43 Q45 61 28 58 Q14 56 11 42 Q-5 39 5 30 Z'}
];
const colors=[{hex:'#f5a9bc',name:'草莓粉'},{hex:'#b5a1ee',name:'芋泥紫'},{hex:'#a1d9b7',name:'薄荷绿'},{hex:'#9ecff1',name:'天空蓝'},{hex:'#f3d47a',name:'奶油黄'},{hex:'#f2aa86',name:'蜜桃橙'},{hex:'#f2e5cb',name:'奶油白'},{hex:'#b79480',name:'可可棕'}];
const patterns=[{id:'plain',name:'纯色'},{id:'gradient',name:'双色奶冻'},{id:'marble',name:'奶油漩涡'},{id:'rainbow',name:'彩虹糖'}];
const faces=[{id:'happy',name:'开心脸',symbol:'◡'},{id:'sleepy',name:'困困脸',symbol:'−'},{id:'wink',name:'眨眨眼',symbol:'⌣'},{id:'none',name:'不要表情',symbol:'○'}];
const decorations=[{id:'none',name:'干干净净'},{id:'sprinkles',name:'彩色糖针'},{id:'stars',name:'星星碎片'},{id:'pearls',name:'珍珠颗粒'}];
const defaults={name:'草莓奶冻猫',material:'foam',shape:'cat',color:'#f5a9bc',accent:'#f8e5b2',pattern:'gradient',face:'happy',decoration:'sprinkles',softness:65,crust:'medium',seed:317};
const has=(array,id)=>array.some(x=>x.id===id);
const isHex=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
function cleanPoints(points){
 if(!Array.isArray(points))return null;
 const clean=points.filter(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)).slice(0,160).map(p=>({x:Math.max(-1,Math.min(1,p.x)),y:Math.max(-1,Math.min(1,p.y))}));
 if(clean.length<8)return null;
 let area=0; for(let i=0;i<clean.length;i++){const a=clean[i],b=clean[(i+1)%clean.length];area+=a.x*b.y-b.x*a.y;}
 if(Math.abs(area)<.12)return null;
 return clean;
}
function sanitize(raw){
 raw=raw&&typeof raw==='object'?raw:{}; const d={...defaults};
 for(const key of ['material','pattern','face','decoration','crust']){const list={material:materials,pattern:patterns,face:faces,decoration:decorations,crust:crusts}[key];if(has(list,raw[key]))d[key]=raw[key];}
 if(has(shapes,raw.shape))d.shape=raw.shape;
 const points=cleanPoints(raw.customPoints);if(raw.shape==='custom'&&points){d.shape='custom';d.customPoints=points;}
 if(isHex(raw.color))d.color=raw.color;if(isHex(raw.accent))d.accent=raw.accent;
 if(Number.isFinite(raw.softness))d.softness=Math.max(0,Math.min(100,Math.round(raw.softness)));
 if(Number.isFinite(raw.seed))d.seed=Math.abs(Math.floor(raw.seed))%1000000;
 if(typeof raw.name==='string'&&raw.name.trim())d.name=Array.from(raw.name.trim().replace(/[<>\u0000-\u001f]/g,'')).slice(0,16).join('')||defaults.name;
 if(typeof raw.id==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(raw.id))d.id=raw.id;
 return d;
}
function surprise(random){
 const r=typeof random==='function'?random:Math.random;const pick=a=>a[Math.min(a.length-1,Math.max(0,Math.floor(r()*a.length)))];
 const material=pick(materials),shape=pick(shapes),color=pick(colors),accent=pick(colors);
 return sanitize({name:color.name.replace(/粉|紫|绿|蓝|黄|橙|白|棕$/,'')+(material.id==='crunch'?'脆皮':'')+shape.name,material:material.id,shape:shape.id,color:color.hex,accent:accent.hex,pattern:pick(patterns).id,face:pick(faces).id,decoration:pick(decorations).id,crust:pick(crusts).id,softness:Math.round(35+r()*60),seed:Math.floor(r()*999999)});
}
export {materials,crusts,shapes,colors,patterns,faces,decorations,defaults,sanitize,surprise,cleanPoints};
export default {materials,crusts,shapes,colors,patterns,faces,decorations,defaults,sanitize,surprise,cleanPoints};

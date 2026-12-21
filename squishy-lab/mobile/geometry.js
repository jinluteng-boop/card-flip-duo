const valid=r=>r&&['left','top','right','bottom'].every(k=>Number.isFinite(r[k]))&&r.right>r.left&&r.bottom>r.top;
export function contains(r,p) {return !!r&&p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h;}
export function inBox(b,p) {return !!b&&p.x>=b.left&&p.x<=b.right&&p.y>=b.top&&p.y<=b.bottom;}
export function subtract(rect,avoid) {
  const left=Math.max(rect.left,avoid.left),top=Math.max(rect.top,avoid.top),right=Math.min(rect.right,avoid.right),bottom=Math.min(rect.bottom,avoid.bottom);
  if(left>=right||top>=bottom)return[rect];
  return [{...rect,right:left},{...rect,left:right},{...rect,bottom:top},{...rect,top:bottom}].filter(valid);
}
// Rectangle members follow the supplied official canvas2d-selftest/stage.js.
// Real device coordinates remain subject to SDK/device acceptance.
export function safeBox(width,height,snapshot,{web=false,scene='feed'}={}) {
  const scale=720/width,H=height*scale;
  if(web)return{left:24,top:32,right:696,bottom:H-32};
  const fallback={left:width*.08,top:height*.17,right:width*(scene==='detail'?.88:.8),bottom:height*(scene==='detail'?.86:.75)};
  const safe=valid(snapshot?.safeArea)?snapshot.safeArea:fallback;
  let boxes=[{left:Math.max(0,safe.left),top:Math.max(0,safe.top),right:Math.min(width,safe.right),bottom:Math.min(height,safe.bottom)}].filter(valid);
  for(const rect of snapshot?.avoidAreas||[])if(valid(rect))boxes=boxes.flatMap(b=>subtract(b,rect));
  const area=b=>(b.right-b.left)*(b.bottom-b.top);
  const box=boxes.filter(b=>(b.right-b.left)*scale>=320&&(b.bottom-b.top)*scale>=520).sort((a,b)=>area(b)-area(a))[0];
  if(!box)return null;
  return Object.fromEntries(Object.entries(box).map(([k,v])=>[k,v*scale]));
}

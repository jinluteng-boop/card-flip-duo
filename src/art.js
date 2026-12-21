/* Original Canvas artwork for 双人拍圆卡. No images, text, or network assets.
 * Card coordinates are centres; hand coordinates are the palm centre.
 * A positive cosine shows the front. Explicit shadow:true adds a soft projection.
 */
(function(root,factory){
  var api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.CardArt=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  var TAU=Math.PI*2;
  var COLORS=[
    {rim:'#287daf',edge:'#205f88',light:'#d9f3fa',mid:'#87cfe9',ink:'#256787',back:'#215b86',accent:'#49a7db'},
    {rim:'#dd7c39',edge:'#9c522e',light:'#ffecd3',mid:'#ffc08a',ink:'#9a522f',back:'#a9512e',accent:'#ff9653'}
  ];
  function ellipse(c,x,y,rx,ry,fill,stroke,width){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width||1;c.stroke();}
  }
  function path(c,fn,fill,stroke,width){
    c.beginPath();fn(c);
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width||1.5;c.lineJoin='round';c.lineCap='round';c.stroke();}
  }
  function stroke(c,points,color,width){
    path(c,function(q){q.moveTo(points[0],points[1]);for(var i=2;i<points.length;i+=2)q.lineTo(points[i],points[i+1]);},null,color,width);
  }
  function gradient(c,x,y,xx,yy,a,b){
    var g=c.createLinearGradient(x,y,xx,yy);g.addColorStop(0,a);g.addColorStop(1,b);return g;
  }
  function star(c,x,y,r,fill,rotation,outline,width){
    path(c,function(q){
      for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5+(rotation||0),d=i%2?r*.47:r;
        if(i)q.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);else q.moveTo(x+Math.cos(a)*d,y+Math.sin(a)*d);}
      q.closePath();
    },fill,outline,width);
  }
  function dinosaur(c){
    var blue=gradient(c,-35,-42,40,57,'#6bc8df','#3b9fc1'),edge='#287891';
    // A curled tail, round toes and soft back plates keep the dinosaur friendly.
    path(c,function(q){q.moveTo(-21,32);q.bezierCurveTo(-55,32,-65,16,-67,-2);q.bezierCurveTo(-48,18,-36,3,-21,12);q.closePath();},'#5ab7ce',edge,1.8);
    [[-47,16,-54,5,-39,10],[-29,7,-40,-3,-23,-5],[-18,-6,-29,-18,-13,-17]].forEach(function(p){
      path(c,function(q){q.moveTo(p[0],p[1]);q.lineTo(p[2],p[3]);q.lineTo(p[4],p[5]);q.closePath();},'#9ed7b1',edge,1.1);
    });
    ellipse(c,-8,24,28,31,blue,edge,1.8);
    ellipse(c,-3,30,17,22,'#bce9dc');
    ellipse(c,-22,49,15,8,'#54b3cd',edge,1.6);ellipse(c,14,49,15,8,'#54b3cd',edge,1.6);
    stroke(c,[-28,51,-28,54],'#bbe6df',1.8);stroke(c,[-20,52,-20,55],'#bbe6df',1.8);
    stroke(c,[10,52,10,55],'#bbe6df',1.8);stroke(c,[18,51,18,54],'#bbe6df',1.8);
    path(c,function(q){q.moveTo(-25,12);q.quadraticCurveTo(-32,-4,-21,-26);q.quadraticCurveTo(-5,-48,21,-36);q.quadraticCurveTo(44,-29,36,-7);q.lineTo(13,13);q.closePath();},blue,edge,1.8);
    ellipse(c,29,-13,25,17,'#76cfe0',edge,1.8);
    ellipse(c,20,-28,11,12,'#f6fff8');ellipse(c,24,-27,4.8,6.5,'#204d65');ellipse(c,25,-29,1.5,2,'#fffaf0');
    ellipse(c,45,-17,1.8,2,'#3986a1');ellipse(c,37,-8,4.5,3,'#f6b7a0');
    path(c,function(q){q.moveTo(22,-7);q.quadraticCurveTo(31,-1,40,-6);},null,'#347e98',1.7);
    path(c,function(q){q.moveTo(-10,10);q.quadraticCurveTo(8,13,15,5);q.quadraticCurveTo(20,1,22,7);q.quadraticCurveTo(20,21,3,22);},'#70c8db',edge,1.5);
    ellipse(c,-16,-2,3,4,'rgba(225,250,229,.45)');ellipse(c,-21,9,2.5,3,'rgba(225,250,229,.4)');
    path(c,function(q){q.moveTo(-3,-31);q.quadraticCurveTo(1,-35,7,-34);},null,'rgba(236,255,245,.7)',2.6);
  }
  function cat(c){
    var orange=gradient(c,-35,-42,30,58,'#ffbc76','#ec9353'),ink='#a86640';
    path(c,function(q){q.moveTo(23,38);q.bezierCurveTo(51,52,63,28,50,15);q.bezierCurveTo(41,5,32,13,39,20);q.bezierCurveTo(49,28,37,33,26,26);q.closePath();},'#efa05f',ink,1.8);
    ellipse(c,0,28,25,29,orange,ink,1.7);ellipse(c,0,31,14,21,'#fff0cc');
    ellipse(c,-17,49,13,7,'#ffb574',ink,1.4);ellipse(c,17,49,13,7,'#ffb574',ink,1.4);
    path(c,function(q){q.moveTo(-29,-16);q.lineTo(-32,-48);q.quadraticCurveTo(-15,-44,-8,-27);q.closePath();},'#ffb675',ink,1.7);
    path(c,function(q){q.moveTo(8,-27);q.quadraticCurveTo(16,-44,32,-48);q.lineTo(29,-15);q.closePath();},'#ffb675',ink,1.7);
    path(c,function(q){q.moveTo(-25,-22);q.lineTo(-26,-39);q.lineTo(-13,-27);q.closePath();},'#e99583');
    path(c,function(q){q.moveTo(25,-22);q.lineTo(26,-39);q.lineTo(13,-27);q.closePath();},'#e99583');
    ellipse(c,0,-13,35,28,orange,ink,1.7);
    path(c,function(q){q.moveTo(-7,-39);q.lineTo(-4,-29);q.moveTo(1,-40);q.lineTo(1,-29);q.moveTo(9,-38);q.lineTo(6,-29);},null,'#d88149',3);
    ellipse(c,-8,-3,11,9,'#fff0d4');ellipse(c,8,-3,11,9,'#fff0d4');
    ellipse(c,-15,-16,3.6,4.6,'#624c43');ellipse(c,15,-16,3.6,4.6,'#624c43');
    ellipse(c,-14,-17,1,1.2,'#fff7dd');ellipse(c,16,-17,1,1.2,'#fff7dd');
    path(c,function(q){q.moveTo(-4,-7);q.quadraticCurveTo(0,-10,4,-7);q.lineTo(0,-2);q.closePath();},'#d27874');
    path(c,function(q){q.moveTo(0,-3);q.lineTo(0,2);q.quadraticCurveTo(-5,7,-8,2);q.moveTo(0,2);q.quadraticCurveTo(5,7,8,2);},null,'#9c6959',1.5);
    ellipse(c,-25,-4,4.5,3,'#f3a089');ellipse(c,25,-4,4.5,3,'#f3a089');
    stroke(c,[-22,-1,-37,-3],'#b47a54',1.4);stroke(c,[-23,4,-37,7],'#b47a54',1.4);
    stroke(c,[22,-1,37,-3],'#b47a54',1.4);stroke(c,[23,4,37,7],'#b47a54',1.4);
    ellipse(c,-23,28,6,11,'#ffbd7b',ink,1.3);ellipse(c,23,28,6,11,'#ffbd7b',ink,1.3);
  }
  function drawCard(c,o){
    o=o||{};var x=o.x||0,y=o.y||0,r=Math.max(1,o.r||60),owner=o.owner===1?1:0,p=COLORS[owner];
    var hasTilt=typeof o.tilt==='number'&&Number.isFinite(o.tilt),cs=hasTilt?Math.cos(o.tilt):1;
    var sy=hasTilt?Math.max(.045,Math.abs(cs)):1,face=hasTilt?(cs>=0?'front':'back'):(o.face==='back'?'back':'front');
    c.save();c.translate(x,y);c.rotate(o.rotation||0);
    if(o.shadow===true)ellipse(c,0,r*.105,r*.99,r*(sy*.79+.08),'rgba(65,48,29,.17)');
    // The lower ellipse remains uncompressed in depth, like stacked cardstock.
    var depth=Math.max(1.7,r*.055);
    ellipse(c,0,depth,r,r*sy,p.edge);
    ellipse(c,0,depth*.45,r*.99,r*sy,gradient(c,0,-r*sy,0,r*sy,p.rim,p.edge));
    c.scale(1,sy);c.scale(r/100,r/100);
    ellipse(c,0,0,100,100,gradient(c,-70,-80,70,80,'#fff8dc',p.rim),p.edge,1.1);
    ellipse(c,0,0,96,96,p.rim);ellipse(c,0,0,91.5,91.5,'#fff5db');
    ellipse(c,0,0,86.5,86.5,face==='front'?gradient(c,-60,-80,50,80,p.light,p.mid):gradient(c,-70,-80,60,80,p.back,p.rim),p.ink,1.2);
    // Printed rings, tiny paper flecks and a thin worn highlight.
    for(var i=0;i<28;i++){
      var a=i*TAU/28,rad=88.8;ellipse(c,Math.cos(a)*rad,Math.sin(a)*rad,.65,.65,p.rim);
    }
    for(var j=0;j<34;j++){
      var aa=j*2.39996,rr=Math.sqrt((j+.5)/34)*82;
      ellipse(c,Math.cos(aa)*rr,Math.sin(aa)*rr,.4+j%3*.16,.4+j%3*.16,face==='front'?'rgba(255,255,237,.4)':'rgba(255,243,212,.13)');
    }
    if(face==='front'){
      ellipse(c,0,5,66,66,'rgba(255,250,230,.26)');
      star(c,-57,-43,7,'#fff3c8',-.2);star(c,58,30,5,'#fff3c8',.2);
      ellipse(c,53,-47,3,3,'rgba(255,251,224,.8)');ellipse(c,-54,38,2.8,2.8,'rgba(255,251,224,.7)');
      if(owner===0)dinosaur(c);else cat(c);
      path(c,function(q){q.moveTo(-37,67);q.quadraticCurveTo(0,76,37,67);},null,p.rim,2);
    }else{
      ellipse(c,0,0,67,67,null,'rgba(255,233,185,.35)',1.5);
      ellipse(c,0,0,59,59,null,'rgba(255,233,185,.2)',1);
      star(c,1,4,54,'rgba(21,34,45,.22)',0);
      star(c,0,0,54,gradient(c,-35,-45,30,43,'#fff6ca','#ffd083'),0,'#ffe9b2',1.8);
      star(c,0,0,35,p.back,0);star(c,0,0,25,p.accent,0);
      for(var k=0;k<5;k++){var t=k*TAU/5-Math.PI/2;ellipse(c,Math.cos(t)*75,Math.sin(t)*75,2,2,'#ffe7ab');}
    }
    path(c,function(q){q.arc(0,0,97,-2.8,-.75);},null,'rgba(255,255,236,.76)',1.9);
    c.restore();
  }
  function drawHand(c,o){
    o=o||{};var s=o.scale==null?1:o.scale;
    c.save();c.translate(o.x||0,o.y||0);c.rotate(o.rotation||0);c.scale(s,s);
    c.globalAlpha*=o.alpha==null?1:Math.max(0,Math.min(1,o.alpha));
    var skin=gradient(c,-30,-35,30,57,'#ffe1b9','#f3b98f'),edge='#d3997e';
    // Fingers are extended, separated and softly rounded: an open palm, no fist.
    [[-22,13,-24,42,8],[-6,17,-7,56,8.5],[10,16,12,54,8],[25,10,29,42,7]].forEach(function(f){
      path(c,function(q){q.moveTo(f[0]-f[4],f[1]);q.lineTo(f[2]-f[4],f[3]);q.quadraticCurveTo(f[2],f[3]+15,f[2]+f[4],f[3]);q.lineTo(f[0]+f[4],f[1]);q.closePath();},skin,edge,1.7);
    });
    path(c,function(q){q.moveTo(-21,-9);q.bezierCurveTo(-36,-14,-42,-2,-52,7);q.bezierCurveTo(-61,18,-50,28,-40,20);q.lineTo(-21,9);q.closePath();},skin,edge,1.7);
    path(c,function(q){q.moveTo(-18,-46);q.lineTo(17,-46);q.lineTo(20,-25);q.bezierCurveTo(35,-17,39,3,32,21);q.quadraticCurveTo(20,38,-4,34);q.bezierCurveTo(-30,32,-36,11,-28,-9);q.lineTo(-19,-25);q.closePath();},skin,edge,1.8);
    path(c,function(q){q.moveTo(-18,3);q.quadraticCurveTo(-1,14,16,3);q.moveTo(-13,20);q.quadraticCurveTo(-3,14,11,20);q.moveTo(-18,-8);q.quadraticCurveTo(-9,-2,-10,11);},null,'rgba(198,130,107,.55)',1.5);
    path(c,function(q){q.moveTo(-20,-43);q.lineTo(-20,-57);q.lineTo(19,-57);q.lineTo(19,-43);q.closePath();},'#edf4f0','#b9d0cc',1.5);
    stroke(c,[-15,-47,14,-47],'#d8e7e1',1.4);ellipse(c,11,-51,1.5,1.5,'#b1cbc5');
    c.restore();
  }
  function drawDust(c,o){
    o=o||{};var p=Math.max(0,Math.min(1,o.progress||0)),r=o.r||55,x=o.x||0,y=o.y||0;
    if(p>=1)return;c.save();c.globalAlpha*=Math.pow(1-p,1.5);var reach=r*(.65+p*.9);
    for(var j=0;j<3;j++)path(c,function(q){q.ellipse(x,y,reach,reach*.36,0,j*2.1+.1,j*2.1+1.5);},null,'#c6a77a',Math.max(1,3*(1-p)));
    for(var i=0;i<9;i++){var a=i*TAU/9+.25,rr=reach*(.72+(i%3)*.11);ellipse(c,x+Math.cos(a)*rr,y+Math.sin(a)*rr*.38,2.2+(i%3)*1.2,1.8+(i%2),i%2?'#dcc39b':'#ead8b8');}
    c.restore();
  }
  function drawSpark(c,o){
    o=o||{};c.save();c.globalAlpha*=o.alpha==null?1:Math.max(0,Math.min(1,o.alpha));
    star(c,o.x||0,o.y||0,o.r||8,o.color||'#ffd679',o.rotation||0);c.restore();
  }
  return Object.freeze({drawCard:drawCard,drawHand:drawHand,drawDust:drawDust,drawSpark:drawSpark});
});

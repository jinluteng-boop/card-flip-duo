(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./art.js'),require('./model.js'));else root.CardFlipUI=factory(root.CardArt,root.CardFlipModel);})(typeof globalThis!=='undefined'?globalThis:this,function(Art,Model){
  'use strict';
  const C={ink:'#203D46',sub:'#698080',blue:'#268CC8',blueLight:'#DDF0FB',orange:'#DD7851',orangeLight:'#FDE8DA',green:'#39A983',mint:'#DCEFE3',yellow:'#F6D45C',cream:'#F8F5EB',white:'#FFFEF8',line:'#D7E0D6'};
  const names=['蓝方','橙方'], teams=['小恐龙队','小橘猫队'];
  const TAU=Math.PI*2;
  function clamp(x){return Math.max(0,Math.min(1,x));}
  function ease(x){x=clamp(x);return 1-Math.pow(1-x,3);}
  function rgba(hex,a){return hex+Math.round(clamp(a)*255).toString(16).padStart(2,'0');}
  function rect(c,x,y,w,h,r,fill,stroke,width){c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.lineWidth=width||2;c.strokeStyle=stroke;c.stroke();}}
  function text(c,s,x,y,size,color,weight,align,max){c.fillStyle=color||C.ink;c.textAlign=align||'center';c.textBaseline='middle';c.font=(weight||500)+' '+size+'px CardSans, sans-serif';if(max){while(c.measureText(s).width>max&&size>14){size--;c.font=(weight||500)+' '+size+'px CardSans, sans-serif';}}c.fillText(s,x,y);}
  function circle(c,x,y,r,fill,stroke,width){c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.lineWidth=width||2;c.strokeStyle=stroke;c.stroke();}}
  function ellipse(c,x,y,rx,ry,color){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=color;c.fill();}
  function line(c,points,color,width){c.beginPath();c.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.strokeStyle=color;c.lineWidth=width||3;c.lineCap='round';c.lineJoin='round';c.stroke();}
  function paper(c,x,y,w,h,r,fill,stroke,depth){rect(c,x,y+(depth||6),w,h,r,stroke||C.ink);rect(c,x,y,w,h,r,fill,stroke||C.ink,2.5);}
  function pill(c,s,x,y,w,h,fill,color,size,stroke){rect(c,x,y,w,h,h/2,fill,stroke,stroke?2:0);text(c,s,x+w/2,y+h/2,size||22,color||C.ink,700,'center',w-24);}
  function sparkle(c,x,y,r,color,rotation){Art.drawSpark(c,{x,y,r,color,rotation:rotation||0});}
  function cross(c,x,y,r,color){line(c,[x-r,y,x+r,y],color,3);line(c,[x,y-r,x,y+r],color,3);}
  function layout(h){const table={x:28,y:292,w:664,h:Math.max(330,h-694)};return{table,cx:360,cy:table.y+table.h*.49,r:Math.min(172,table.h*.29),meter:{x:60,y:h-323,w:600,h:54},primary:{x:44,y:h-220,w:632,h:96},secondary:{x:224,y:h-106,w:272,h:62}};}
  function background(c,h){
    c.fillStyle=C.cream;c.fillRect(0,0,720,h);
    c.save();c.globalAlpha=.7;circle(c,-63,375,154,'#E6EEDB');circle(c,767,h-250,180,'#F8E3C9');c.restore();
    c.strokeStyle='#E4E7DB';c.lineWidth=1.2;for(let x=32;x<720;x+=56){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}
    c.save();c.setLineDash([2,10]);c.lineWidth=1.4;c.strokeStyle='#DCE3D7';c.beginPath();c.moveTo(0,h-43);c.lineTo(720,h-43);c.stroke();c.restore();
    for(let j=0;j<3;j++)for(let k=0;k<3;k++){circle(c,19+j*10,102+k*10,1.4,'#B8CDBB');circle(c,682+j*10,h-347+k*10,1.4,'#D9BDA8');}
  }
  function homeIcon(c,x,y){line(c,[x-12,y+1,x,y-10,x+12,y+1],C.ink,3);line(c,[x-9,y-1,x-9,y+13,x+9,y+13,x+9,y-1],C.ink,3);}
  function soundIcon(c,x,y,active){
    line(c,[x-12,y-5,x-6,y-5,x+2,y-11,x+2,y+11,x-6,y+5,x-12,y+5,x-12,y-5],C.ink,2.5);
    if(active){c.strokeStyle=C.ink;c.lineWidth=2.5;c.beginPath();c.arc(x+2,y,9,-.75,.75);c.stroke();c.beginPath();c.arc(x+2,y,15,-.75,.75);c.stroke();}
    else{line(c,[x+8,y-6,x+18,y+6],C.ink,2.5);line(c,[x+18,y-6,x+8,y+6],C.ink,2.5);}
  }
  function header(c,hits,view,setup){
    if(setup){
      c.save();c.translate(52,56);c.rotate(-.16);rect(c,-17,-19,32,36,10,C.yellow,C.ink,2);c.rotate(.32);rect(c,-8,-14,32,36,10,C.mint,C.ink,2);c.restore();
      text(c,'拍卡俱乐部',89,57,23,C.ink,800,'left');
    }else{
      paper(c,30,29,57,54,18,C.white,C.ink,3);homeIcon(c,58,54);hits.push({id:'home',label:'设置开局卡数',x:30,y:29,w:57,h:57});
      text(c,'双人拍圆卡',360,56,29,C.ink,800);
    }
    paper(c,552,29,138,54,21,view.muted?'#EEEDE5':C.white,C.ink,3);soundIcon(c,578,56,!view.muted);text(c,view.muted?'声音关':'声音开',633,56,21,C.ink,700);hits.push({id:'sound',label:view.muted?'打开声音':'关闭声音',x:552,y:29,w:138,h:57});
  }
  function arrow(c,x,y,color){line(c,[x-11,y,x+10,y,x+3,y-7],color,3);line(c,[x+10,y,x+3,y+7],color,3);}
  function button(c,hits,id,label,b,kind,disabled){
    const primary=kind==='primary';const fill=disabled?'#E2E4DB':primary?C.yellow:C.white;
    paper(c,b.x,b.y,b.w,b.h,primary?27:23,fill,disabled?'#AAB9AF':C.ink,primary?7:4);
    if(primary&&!disabled){rect(c,b.x+13,b.y+8,b.w-26,5,2,'#FFF5B0');circle(c,b.x+31,b.y+b.h/2,3.5,'#DFAF39');circle(c,b.x+b.w-31,b.y+b.h/2,3.5,'#DFAF39');}
    text(c,label,b.x+b.w/2,b.y+b.h/2,primary?(label==='拍！'?55:36):26,disabled?'#7B8E84':C.ink,800,'center',b.w-(primary?96:36));
    if(primary&&!disabled&&label!=='拍！')arrow(c,b.x+b.w-57,b.y+b.h/2,C.ink);
    if(!disabled)hits.push({id,label,x:b.x,y:b.y,w:b.w,h:b.h+5});
  }
  function chip(c,hits,id,label,x,y,w,selected,color){
    rect(c,x,y+3,w,50,17,selected?C.ink:'#D4DED3');rect(c,x,y,w,50,17,selected?(color||C.mint):C.white,selected?C.ink:'#C9D6CC',selected?2.5:1.8);text(c,label,x+w/2,y+25,22,C.ink,700,'center',w-14);hits.push({id,label,x,y,w,h:53});
  }
  function countButton(c,hits,side,plus,x,y,disabled){
    rect(c,x,y+4,64,66,20,disabled?'#D6DDD7':C.ink);rect(c,x,y,64,66,20,disabled?'#E7ECE4':C.white,disabled?'#CCD5CC':C.ink,2);
    const color=disabled?'#ADBAAF':side?C.orange:C.blue;line(c,[x+20,y+32,x+44,y+32],color,4);if(plus)line(c,[x+32,y+20,x+32,y+44],color,4);
    if(!disabled)hits.push({id:'count-'+side+'-'+(plus?'plus':'minus'),label:names[side]+(plus?'加':'减')+'1张',x,y,w:64,h:70});
  }
  function heroCards(c,view,h){
    const ticketY=h-576,space=ticketY-299,cy=299+space*.5,r=Math.min(173,space*.44),t=view.reducedMotion?0:view.now*.001;
    ellipse(c,228,cy+r*.87,r*.78,20,'#B3CDC42C');ellipse(c,492,cy+r*.87,r*.78,20,'#D4B59E30');
    c.save();c.translate(224,cy);c.rotate(-.15);rect(c,-r-10,-r-12,r*2+20,r*2+20,44,'#DDEDF1');c.restore();
    c.save();c.translate(496,cy+8);c.rotate(.14);rect(c,-r-9,-r-10,r*2+18,r*2+18,44,'#FBE3CE');c.restore();
    Art.drawCard(c,{x:228,y:cy+(view.reducedMotion?0:Math.sin(t*1.1)*5),r,owner:0,rotation:-.14,shadow:true});
    Art.drawCard(c,{x:492,y:cy+5+(view.reducedMotion?0:Math.sin(t*1.1+1.4)*5),r,owner:1,rotation:.13,shadow:true});
    circle(c,360,cy+5,35,C.ink);circle(c,360,cy+2,33,C.white,C.ink,2);text(c,'VS',360,cy+4,23,C.ink,800);
    sparkle(c,84,cy-84,16,C.yellow,-.2);sparkle(c,627,cy+71,14,C.green,.2);cross(c,607,cy-124,8,C.orange);cross(c,112,cy+110,7,C.blue);
    line(c,[143,cy-r-29,157,cy-r-45],C.blue,3);line(c,[171,cy-r-38,175,cy-r-56],C.blue,3);
    line(c,[564,cy+r*.6,580,cy+r*.65],C.orange,3);line(c,[557,cy+r*.73,566,cy+r*.85],C.orange,3);
  }
  function renderSetup(c,view,h){
    const hits=[],L=layout(h);background(c,h);header(c,hits,view,true);
    pill(c,'两个人 · 一起玩',239,116,242,42,C.mint,C.ink,22,C.ink);
    text(c,'啪！翻过来',360,212,68,C.ink,800);text(c,'瞄准小绿区，赢走对方一张卡',360,272,26,C.sub,500);
    heroCards(c,view,h);
    const ticketY=h-576;
    for(let side=0;side<2;side++){
      const x=side?372:36,w=312,color=side?C.orange:C.blue,fill=side?C.orangeLight:C.blueLight,count=view.setupCounts[side];
      paper(c,x,ticketY,w,214,27,fill,C.ink,5);circle(c,x+27,ticketY+36,5,color);
      text(c,names[side]+' · '+teams[side],x+49,ticketY+36,25,C.ink,800,'left',w-69);
      line(c,[x+21,ticketY+68,x+w-21,ticketY+68],rgba(C.ink,.13),1.5);text(c,'开局卡数',x+w/2,ticketY+94,20,C.sub,500);
      countButton(c,hits,side,false,x+24,ticketY+121,count===1);countButton(c,hits,side,true,x+w-88,ticketY+121,count===20);
      text(c,String(count),x+w/2,ticketY+153,53,C.ink,800);text(c,'张',x+w/2+42,ticketY+161,19,C.sub,600);
    }
    text(c,'选一场你们喜欢的小对决',360,h-326,24,C.sub,600);
    const equal=view.setupCounts[0]===view.setupCounts[1];[[3,'3 张 · 快玩'],[5,'5 张 · 经典'],[10,'10 张 · 尽兴']].forEach((v,i)=>chip(c,hits,'preset-'+v[0],v[1],58+i*206,h-287,192,equal&&view.setupCounts[0]===v[0],C.mint));
    button(c,hits,'start',view.canReturn?'按新卡数开一局':'开始小对决',{x:44,y:h-194,w:632,h:88},'primary',false);
    button(c,hits,view.canReturn?'return':'practice',view.canReturn?'继续刚才的对局':'先练习一拍',{x:218,y:h-96,w:284,h:52},'secondary',false);
    text(c,'每人 1–20 张 · 共用一台手机 · 轻轻点一下',360,h-19,19,C.sub,500);
    return{hits,position:0,quality:'miss'};
  }
  function scoreCards(c,g,fun){
    for(let side=0;side<2;side++){
      const x=side?388:32,w=300,color=side?C.orange:C.blue,active=g.phase!=='result'&&g.actor===side;
      paper(c,x,114,w,110,24,active?(side?C.orangeLight:C.blueLight):C.white,active?color:'#BFCFC5',4);
      Art.drawCard(c,{x:x+43,y:164,r:29,owner:side,rotation:side?.08:-.08});
      text(c,names[side],x+92,145,23,color,800,'left');text(c,String(g.cards[side]),x+w-65,166,48,C.ink,800);text(c,'张',x+w-28,178,18,C.sub,600);
      const streak=fun&&fun.streaks?fun.streaks[side]:0;let sub=active?'轮到你啦':'等你一拍';if(streak>=2)sub='连续翻面 '+streak+' 次';if(g.phase==='result')sub=g.winner===side?'这局小冠军':'下局再挑战';
      text(c,sub,x+91,181,18,C.sub,500,'left',112);
      rect(c,x+19,204,w-38,5,3,'#DBE3D8');rect(c,x+19,204,(w-38)*g.cards[side]/Math.max(1,g.totalCards),5,3,color);
      if(g.lastTransfer){const changed=g.lastTransfer.to===side?'+1':'−1';pill(c,changed,x+w-60,104,60,29,g.lastTransfer.to===side?C.green:C.ink,C.white,19);}
    }
    circle(c,360,168,20,C.cream);text(c,'VS',360,169,18,C.sub,800);
  }
  function arena(c,L,practice){
    const b=L.table;paper(c,b.x,b.y,b.w,b.h,39,practice?'#E6EFF4':C.mint,C.ink,7);
    c.save();c.beginPath();c.roundRect(b.x+3,b.y+3,b.w-6,b.h-6,36);c.clip();
    const grad=c.createLinearGradient(0,b.y,0,b.y+b.h);grad.addColorStop(0,'#FFFFFF55');grad.addColorStop(1,'#A5CFB622');rect(c,b.x+4,b.y+4,b.w-8,b.h-8,34,grad);
    c.strokeStyle='#B5D2BF';c.lineWidth=2;c.setLineDash([5,9]);c.beginPath();c.ellipse(L.cx,L.cy+11,Math.min(265,b.w*.4),Math.min(218,b.h*.37),0,0,TAU);c.stroke();c.setLineDash([]);
    c.strokeStyle='#FFFFFF55';c.lineWidth=2;c.beginPath();c.ellipse(L.cx,L.cy+11,Math.min(220,b.w*.33),Math.min(180,b.h*.30),0,0,TAU);c.stroke();
    for(let i=0;i<4;i++){const x=b.x+29+(i%2)*(b.w-58),y=b.y+28+Math.floor(i/2)*(b.h-56);circle(c,x,y,3.5,'#93B8A1');}
    c.restore();
  }
  function littleHistory(c,g,fun,L){
    pill(c,g.practice?'练习时间':'第 '+String(g.turn).padStart(2,'0')+' 拍',L.table.x+23,L.table.y+23,135,34,C.white,C.ink,19);
    const hist=fun&&Array.isArray(fun.history)?fun.history.slice(-6):[];
    if(hist.length){const sx=L.table.x+L.table.w-29-hist.length*23;for(let i=0;i<hist.length;i++){const p=hist[i],color=p.actor===1?C.orange:C.blue;circle(c,sx+i*23,L.table.y+40,6,p.quality==='flip'?color:'#FFFFFF33',p.quality==='flip'?null:rgba(C.ink,.25),1.5);}}
    else{text(c,'轻轻点，不用拍屏幕',L.table.x+L.table.w-24,L.table.y+40,17,C.sub,500,'right');}
  }
  function confetti(c,L,now,at,reduced,full){
    const age=Math.max(0,now-(at||now));if(!full&&age>1450)return;
    const colors=[C.yellow,C.orange,C.blue,C.green,'#FEFBEE'];const n=full?29:18;
    c.save();c.beginPath();c.roundRect(L.table.x+4,L.table.y+4,L.table.w-8,L.table.h-8,35);c.clip();
    for(let i=0;i<n;i++){
      const a=i*2.399963,progress=reduced?.55:Math.min(1,age/(full?3300:1450));const spread=(80+progress*140)*(full?1.3:1),x=L.cx+Math.cos(a)*spread*(.55+(i%4)*.17),y=L.cy-L.r*.43+Math.sin(a)*spread*.8+progress*progress*85;
      c.save();c.translate(x,y);c.rotate(reduced?a:a+progress*(i%2?2:-2));c.globalAlpha=full?.78:Math.max(0,1-progress*.74);rect(c,-3,-7,6+(i%2)*3,10+(i%3)*3,2,colors[i%colors.length]);c.restore();
    }
    c.restore();
  }
  function motionLines(c,x,y,r,color,alpha){c.save();c.globalAlpha=alpha;for(let i=0;i<9;i++){const a=i*TAU/9+.3;line(c,[x+Math.cos(a)*r,y+Math.sin(a)*r*.75,x+Math.cos(a)*(r+17),y+Math.sin(a)*(r+17)*.75],color,3);}c.restore();}
  function cardOnTable(c,view,L){
    const g=view.game,now=g.paused?g.pausedAt:view.now;let actor=g.actor,owner=1-actor,angle=0,lift=0,rotation=-.04,hand=0,t=0,showDust=false;
    if(g.phase==='striking'){
      actor=g.lastActor;owner=1-actor;t=clamp((now-g.strikeAt)/Model.STRIKE_MS);const flight=clamp((t-.14)/.68),q=g.lastAttempt.quality;
      lift=(q==='flip'?108:q==='near'?57:16)*Math.sin(Math.PI*flight);angle=q==='flip'?Math.PI*ease(flight):(q==='near'?1.25:.28)*Math.sin(Math.PI*flight);rotation+=(q==='miss'?.055:.09)*Math.sin(Math.PI*flight);
      if(t>.82)lift+=Math.sin((t-.82)/.18*Math.PI)*8*(1-(t-.82)/.18);hand=t<.34?Math.max(0,1-(t-.2)/.14):0;showDust=t>.13&&t<.55;
      if(!view.reducedMotion&&t>.14&&t<.54)motionLines(c,L.cx,L.cy,L.r+29,q==='flip'?C.yellow:C.green,Math.sin((t-.14)/.4*Math.PI));
    }else if((g.practice&&g.phase==='result')||g.phase==='handoff'){
      actor=g.lastActor;owner=1-actor;angle=g.lastAttempt.success?Math.PI:0;
      if(!view.reducedMotion&&!g.lastAttempt.success&&g.settledAt!==null){const age=now-g.settledAt;if(age<480)rotation+=Math.sin(age*.037)*.045*(1-age/480);}
    }
    if(view.reducedMotion){lift=0;rotation=-.04;hand=0;}
    ellipse(c,L.cx+5,L.cy+L.r*.77,L.r*.83,L.r*.18,'#54786A24');
    if(g.phase==='handoff'&&g.lastTransfer){
      const age=now-g.lastTransfer.at,u=view.reducedMotion?1:ease(age/680);const dx=(g.lastTransfer.to?1:-1)*42*u;
      Art.drawCard(c,{x:L.cx+dx,y:L.cy-(view.reducedMotion?0:36*Math.sin(Math.PI*u)),r:L.r*(1-.07*u),owner,tilt:Math.PI,rotation:(g.lastTransfer.to?.09:-.09),shadow:false});
      confetti(c,L,now,g.lastTransfer.at,view.reducedMotion,false);
      c.save();c.translate(L.cx+(g.lastTransfer.to?-1:1)*(L.r*.88),L.cy-L.r*.75);c.rotate(g.lastTransfer.to?-.11:.11);paper(c,-44,-27,88,54,19,C.yellow,C.ink,4);text(c,'+1',0,0,34,C.ink,800);c.restore();return;
    }
    Art.drawCard(c,{x:L.cx,y:L.cy-lift,r:L.r,owner,tilt:angle,rotation,shadow:false});
    if(showDust&&!view.reducedMotion)Art.drawDust(c,{x:L.cx,y:L.cy+L.r*.45,r:L.r*.9,progress:(t-.13)/.42});
    if(hand>0){const d=clamp(t/.14),rise=t>.18?(t-.18)/.16:0;Art.drawHand(c,{x:L.cx+L.r*.64+rise*90,y:L.cy+L.r*.66-125*(1-d)-rise*160,scale:.9,rotation:-.35,alpha:hand});}
    if(g.phase==='aiming')Art.drawHand(c,{x:L.cx+L.r*.82,y:L.cy+L.r*.68,scale:.52,rotation:-.4,alpha:.46});
  }
  function feedbackSticker(c,view,L){
    const g=view.game,f=view.fun&&view.fun.last;
    if(g.phase==='aiming'){
      const lastCard=!g.practice&&g.cards[1-g.actor]===1;
      if(lastCard)pill(c,'关键一拍！',L.cx-88,L.table.y+73,176,38,C.yellow,C.ink,23,C.ink);
      else if(view.fun&&view.fun.streaks&&view.fun.streaks[g.actor]>=2)pill(c,'连翻 '+view.fun.streaks[g.actor]+' 次，继续加油！',L.cx-157,L.table.y+73,314,38,C.white,C.ink,22);
      return;
    }
    if(g.phase!=='handoff'&&!(g.practice&&g.phase==='result'))return;
    const q=g.lastAttempt.quality,success=q==='flip',title=f&&f.tag?f.tag:success?'翻面成功':q==='near'?'差一点点':'下次再来';
    c.save();c.translate(L.cx,L.table.y+94);c.rotate(success?-.045:.025);paper(c,-127,-23,254,46,17,success?C.yellow:q==='near'?'#FBE2B7':C.white,C.ink,4);text(c,title,0,0,25,C.ink,800,'center',230);c.restore();
  }
  function crown(c,x,y,scale){c.save();c.translate(x,y);c.scale(scale,scale);c.beginPath();c.moveTo(-40,17);c.lineTo(-48,-22);c.lineTo(-19,-7);c.lineTo(0,-36);c.lineTo(20,-7);c.lineTo(48,-22);c.lineTo(40,17);c.closePath();c.fillStyle=C.yellow;c.fill();c.strokeStyle=C.ink;c.lineWidth=3;c.lineJoin='round';c.stroke();rect(c,-40,16,80,12,5,'#F3BA47',C.ink,3);circle(c,0,-36,4.5,C.white,C.ink,2);circle(c,-48,-22,4.5,C.white,C.ink,2);circle(c,48,-22,4.5,C.white,C.ink,2);c.restore();}
  function resultBoard(c,g,L,now,reduced){
    const r=Math.min(154,L.r),cy=L.cy+10;
    confetti(c,L,now,g.settledAt,reduced,true);
    circle(c,L.cx,cy,r+25,'#FFFAE5AA');
    Art.drawCard(c,{x:L.cx,y:cy,r,owner:g.winner,rotation:g.winner?.07:-.07,shadow:true});crown(c,L.cx,cy-r-23,.82);
    sparkle(c,L.cx-r-45,cy-40,17,C.yellow,.2);sparkle(c,L.cx+r+45,cy+35,13,C.green,-.2);
  }
  function meter(c,L,p,active){
    const b=L.meter;paper(c,b.x-9,b.y-9,b.w+18,b.h+18,23,C.white,C.ink,4);rect(c,b.x,b.y,b.w,b.h,16,'#E7EBE0');
    rect(c,b.x+b.w*Model.NEAR_MIN,b.y,b.w*(Model.NEAR_MAX-Model.NEAR_MIN),b.h,10,'#F7D783');
    const gx=b.x+b.w*Model.GREEN_MIN,gw=b.w*(Model.GREEN_MAX-Model.GREEN_MIN);rect(c,gx,b.y,gw,b.h,8,C.green);
    line(c,[gx+2,b.y+8,gx+2,b.y+b.h-8],'#FFFFFF6B',1.5);line(c,[gx+gw-2,b.y+8,gx+gw-2,b.y+b.h-8],'#FFFFFF6B',1.5);
    const x=b.x+p*b.w;c.fillStyle=active?C.ink:'#71877C';c.beginPath();c.moveTo(x-12,b.y-25);c.lineTo(x+12,b.y-25);c.lineTo(x,b.y-10);c.closePath();c.fill();
    line(c,[x,b.y-3,x,b.y+b.h+3],active?C.ink:'#71877C',4);
  }
  function resultStats(c,g,fun,L){
    const flips=fun&&fun.flips?fun.flips[g.winner]:0,best=fun&&fun.bestStreaks?fun.bestStreaks[g.winner]:0;
    [[220,'翻面 '+flips+' 次'],[500,'最佳连翻 '+best+' 次']].forEach(v=>{rect(c,v[0]-131,L.meter.y-7,262,67,21,C.white,C.ink,2);text(c,v[1],v[0],L.meter.y+27,24,C.ink,700,'center',236);});
  }
  function render(c,view,h,practice){
    const hits=[],g=view.game,L=layout(h),clock=g.paused?g.pausedAt:view.now,p=Model.position(g,view.now),fun=view.fun||{};
    background(c,h);header(c,hits,view,false);
    if(practice){pill(c,'先试一拍，找到手感',192,137,336,61,C.blueLight,C.ink,27,C.ink);}else scoreCards(c,g,fun);
    let head=practice?'瞄准绿区，轻轻一拍':names[g.actor]+'，轮到你啦',caption=practice?'先把眼睛放在小绿区':'翻过来，就能带走这张卡',label='指针进绿区时，轻点一下',primary='拍！',action='strike',secondary=practice?'设置卡数，双人玩':'暂停一下',secondaryAction=practice?'duel':'pause',disabled=false;
    if(g.phase==='striking'){head='这一拍，能翻过来吗？';caption=g.lastAttempt.quality==='near'?'差一点点，再看它能不能站稳':'小圆卡，飞起来！';label='看看这一拍的落点';primary='等它落地';disabled=true;}
    if(g.phase==='handoff'){
      const a=g.lastAttempt,last=fun.last;head=last&&last.title?last.title:a.success?'漂亮！翻过来啦':a.quality==='near'?'差一点点，就翻过来啦':'没关系，下拍再挑战';
      caption=last&&last.subtitle?last.subtitle:a.success?names[g.lastActor]+'赢得 1 张，'+names[g.actor]+'来接招':'卡数不变，轮到'+names[g.actor]+'啦';
      label='把手机交给下一位小选手';primary=names[g.actor]+'准备好了';action='next';
    }
    if(g.phase==='ready'){label='先盯绿区，再轻轻点一下';primary=names[g.actor]+'开始';action='begin';}
    if(g.phase==='result'){
      if(practice){const a=g.lastAttempt;head=a.success?'漂亮！你找到手感了':a.quality==='near'?'就差一点点，再试试':'再试一拍，慢慢找感觉';caption=a.success?'卡片背面朝上，成功啦':'只要看准绿区，轻点一次';primary='再练一拍';label='刚才这一拍的落点';}
      else{head=names[g.winner]+'获胜，击个掌吧！';caption='收下全部 '+g.totalCards+' 张圆卡';primary='再战一局';label='小小拍卡手，今天很出色';secondary='重新设置卡数';secondaryAction='home';}
      action='again';
    }
    if(g.paused){head='小选手，休息一下';caption='卡片都在，回来接着玩';label='指针和音乐都已暂停';primary='继续这场对决';action='resume';disabled=false;secondary='设置开局卡数';secondaryAction='home';}
    text(c,head,360,262,31,C.ink,800,'center',650);arena(c,L,practice);
    if(!practice&&g.phase==='result')resultBoard(c,g,L,clock,view.reducedMotion);else cardOnTable(c,view,L);
    littleHistory(c,g,fun,L);if(!(g.phase==='result'&&!practice)&&!g.paused)feedbackSticker(c,view,L);
    if(g.paused){pill(c,'暂停中',L.cx-83,L.table.y+79,166,44,C.white,C.ink,25,C.ink);}
    pill(c,caption,69,L.table.y+L.table.h-68,582,43,C.white,C.ink,23);
    text(c,label,360,L.meter.y-55,24,C.sub,600,'center',650);
    if(!practice&&g.phase==='result')resultStats(c,g,fun,L);else meter(c,L,p,g.phase==='aiming'&&!g.paused);
    button(c,hits,action,primary,L.primary,'primary',disabled);button(c,hits,secondaryAction,secondary,L.secondary,'secondary',false);
    text(c,practice?'小绿区很短，看准再出手':'翻面赢 1 张 · 每拍换人 · 输光结束',360,h-20,20,C.sub,500);
    return{hits,position:p,quality:Model.qualityFor(p)};
  }
  return{render,renderSetup,layout,colors:C};
});

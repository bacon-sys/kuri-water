// 栗子的畫法：跟手機小工具是同一隻
(()=>{
const RAMP=[[128,82,46],[172,118,72],[208,157,106],[230,189,141],[241,209,167],[248,224,188]];
const clamp=(v,a=0,b=1)=> Math.max(a,Math.min(b,v));
const ramp=t=>{const p=clamp(t)*(RAMP.length - 1),i=Math.min(RAMP.length - 2,Math.floor(p)),f=p - i;return 'rgb(' + RAMP[i].map((v,k)=> Math.round(v +(RAMP[i + 1][k]- v)*f)).join(',')+ ')';};
const ell=(c,x,y,a,b,r=0)=>{c.beginPath();c.ellipse(x,y,a,b,r,0,7);};
const rad=(c,a,...stops)=> grad(c.createRadialGradient(...a),...stops),lin=(c,a,...stops)=> grad(c.createLinearGradient(...a),...stops);
const grad=(g,...stops)=>{stops.forEach(([at,col])=> g.addColorStop(at,col));return g;};

function fur(c,{x,y,rx,ry,rot=0,n,len=8,lift=0,dir,lw=1.1,fluff=1.02}){
 c.save();c.translate(x,y);c.rotate(rot);
 c.fillStyle=rad(c,[-rx*.35,-ry*.5,2,0,0,Math.max(rx,ry)*1.15],[0,ramp(.86 + lift)],[.55,ramp(.68 + lift)],[1,ramp(.4 + lift)]);
 ell(c,0,0,rx,ry);c.fill();
 const T=12,tones=Array.from({length:T},()=> new Path2D());
 for(let i=0;i < n;i++){
  const a=c.random()*6.2832,r=Math.sqrt(c.random())*fluff,u=Math.cos(a)*r,v=Math.sin(a)*r;
  const l=.7 - .13*u - .2*v - .3*r**5 + lift +(c.random()- .5)*.3;
  const g=dir(u,v)+(c.random()- .5)*.55,k=len*(.65 + c.random()*.7),px=u*rx,py=v*ry,b=(c.random()- .5)*2.4;
  const p=tones[Math.floor(clamp(l,0,.999)*T)];
  p.moveTo(px,py);p.quadraticCurveTo(px + Math.cos(g)*k*.5 - Math.sin(g)*b,py + Math.sin(g)*k*.5 + Math.cos(g)*b,px + Math.cos(g)*k,py + Math.sin(g)*k);
 }
 c.lineCap='round';c.lineWidth=lw;c.globalAlpha=.8;
 tones.forEach((p,i)=>{c.strokeStyle=ramp((i + .5)/ T);c.stroke(p);});
 c.restore();
}
const out=(u,v)=> Math.atan2(v + .25,u),down=(u,v)=> 1.57 - u*.7;

function ear(c,x,y,r,side){
 c.save();c.translate(x,y);c.rotate(side*.42);
 c.fillStyle=lin(c,[0,-r,0,r],[0,'#A79C98'],[1,'#7D716D']);ell(c,0,0,r*.92,r*1.08);c.fill();
 c.fillStyle=rad(c,[0,r*.2,1,0,r*.2,r],[0,'#B98F86'],[.7,'#A9908A'],[1,'#8E827E']);ell(c,side*-1,r*.16,r*.62,r*.78);c.fill();
 c.strokeStyle='rgba(196,182,174,.7)';c.lineWidth=1.2;c.beginPath();c.arc(0,0,r*.9,3.6,5.6);c.stroke();
 c.restore();
}
function eye(c,x,y,r){
 c.fillStyle='rgba(120,76,42,.55)';ell(c,x,y + .6,r*1.24,r*1.2);c.fill();
 c.fillStyle=rad(c,[x - r*.2,y + r*.45,0,x,y,r],[0,'#5A3522'],[.55,'#23130C'],[1,'#120906']);ell(c,x,y,r,r*1.03);c.fill();
 c.fillStyle='#FBEBD2';ell(c,x - r*.34,y - r*.4,r*.3,r*.26);c.fill();
 c.fillStyle='rgba(251,235,210,.45)';ell(c,x + r*.36,y + r*.42,r*.15,r*.13);c.fill();
}
function shut(c,x,y,r,up){
 c.strokeStyle='#3A2114';c.lineWidth=2.6;c.lineCap='round';c.beginPath();
 if(up)c.arc(x,y + r*.5,r,3.5,5.92);else c.arc(x,y - r*.5,r,.36,2.78);
 c.stroke();
}
function hand(c,x,y,r,a){
 c.save();c.translate(x,y);c.rotate(a);
 c.fillStyle='#D98F80';for(let i=0;i < 4;i++){ell(c,(i - 1.5)*r*.5,r*.72,r*.23,r*.5,(1.5 - i)*.16);c.fill();}
 c.fillStyle=rad(c,[-r*.3,-r*.3,0,0,0,r*1.1],[0,'#F4BFAF'],[1,'#DE9A8A']);ell(c,0,0,r,r*.78);c.fill();
 c.restore();
}
function seed(c,x,y,s,a){
 c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
 const p=new Path2D('M0 -11 C5 -5 6.4 3 4.4 7.6 C3 11 -3 11 -4.4 7.6 C-6.4 3 -5 -5 0 -11 Z');
 c.fillStyle='#3B332E';c.fill(p);c.save();c.clip(p);
 c.strokeStyle='#E8DCC4';c.lineWidth=1.3;c.beginPath();c.moveTo(0,-11);c.quadraticCurveTo(-5.5,0,-3,11);c.moveTo(0,-11);c.lineTo(.4,11);c.moveTo(0,-11);c.quadraticCurveTo(5.8,0,3.6,11);c.stroke();
 c.restore();c.strokeStyle='rgba(30,20,12,.6)';c.lineWidth=.7;c.stroke(p);c.restore();
}
function whiskers(c){
 c.strokeStyle='rgba(112,78,50,.55)';c.lineWidth=.9;c.beginPath();
 for(const s of[-1,1])for(let i=0;i < 4;i++){c.moveTo(s*15,6 + i*3);c.quadraticCurveTo(s*44,-2 + i*7,s*(68 - i*3),4 + i*11);}
 c.stroke();
}
function muzzle(c,chew){
 fur(c,{x:0,y:11,rx:24,ry:15,n:240,len:6,lift:.2,dir:(u,v)=> Math.atan2(v + .5,u*1.4)});
 c.strokeStyle='#7C4A33';c.lineWidth=1.9;c.lineCap='round';c.beginPath();c.moveTo(0,6);c.lineTo(0,12);c.moveTo(-9,14);c.quadraticCurveTo(-4,18,0,12);c.quadraticCurveTo(4,18,9,14);c.stroke();
 if(chew){c.fillStyle='#8C4A40';ell(c,0,18,4,3);c.fill();}
 c.fillStyle=rad(c,[-1.5,-1,0,0,1,8],[0,'#F9B9B2'],[.6,'#E98D8A'],[1,'#C66A68']);
 c.beginPath();c.moveTo(-6.5,-1);c.quadraticCurveTo(0,-5,6.5,-1);c.quadraticCurveTo(5,5,0,7);c.quadraticCurveTo(-5,5,-6.5,-1);c.fill();
 whiskers(c);
}
function shades(c){
 c.save();c.lineCap='round';c.strokeStyle='#1C1F24';c.lineWidth=4;
 c.beginPath();c.moveTo(-47,-15);c.lineTo(-57,-20);c.moveTo(47,-15);c.lineTo(57,-20);c.stroke();
 c.lineWidth=4.4;c.beginPath();c.moveTo(-9,-13);c.quadraticCurveTo(0,-18,9,-13);c.stroke();
 for(const k of[-1,1]){
  c.save();c.scale(k,1);const lens=new Path2D('M7 -19 C18 -23 38 -23 49 -19 C51 -6 45 9 30 9 C15 9 7 -2 7 -19 Z');
  c.fillStyle=lin(c,[0,-22,0,10],[0,'#15181D'],[1,'#4A5563']);c.fill(lens);c.strokeStyle='#101216';c.lineWidth=2.6;c.stroke(lens);c.restore();
  c.save();c.translate(k*28,-7);c.strokeStyle='rgba(226,238,246,.75)';c.lineWidth=3.2;c.beginPath();c.moveTo(-12,2);c.lineTo(-3,-9);c.stroke();c.lineWidth=1.8;c.beginPath();c.moveTo(-5,3);c.lineTo(2,-6);c.stroke();c.restore();
 }
 c.restore();
}
function hat(c){
 const dome=new Path2D('M-37 -38 C-38 -66 -20 -80 0 -80 C20 -80 38 -66 37 -38 Z');c.fillStyle=lin(c,[-37,0,37,0],[0,'#C9503C'],[.4,'#D2604A'],[1,'#93301F']);c.fill(dome);
 c.save();c.clip(dome);c.strokeStyle='rgba(110,30,18,.4)';c.lineWidth=1.6;c.beginPath();for(let i=-4;i < 5;i++){c.moveTo(i*9,-38);c.quadraticCurveTo(i*8,-64,i*2,-82);}c.stroke();c.fillStyle='#F2DDB4';c.fillRect(-40,-58,80,5);c.restore();
 c.fillStyle='#F2DDB4';c.beginPath();c.roundRect(-41,-46,82,13,6);c.fill();c.strokeStyle='rgba(150,110,60,.5)';c.lineWidth=1.4;c.beginPath();for(let i=-7;i < 8;i++){c.moveTo(i*5.4,-45);c.lineTo(i*5.4,-34);}c.stroke();
 fur(c,{x:0,y:-85,rx:10,ry:10,n:110,len:5,lift:.25,dir:out});
}
function scarf(c){
 const RED='#B4432F',band=new Path2D('M-57 -86 C-40 -62 40 -62 57 -86 C62 -74 60 -66 54 -62 C34 -44 -34 -44 -54 -62 C-60 -66 -62 -74 -57 -86 Z');
 const tail=new Path2D('M-34 -60 L-14 -55 L-19 -20 L-41 -24 Z');
 for(const q of[band,tail]){c.fillStyle=RED;c.fill(q);c.save();c.clip(q);c.strokeStyle='#F0D6A6';c.lineWidth=5;c.beginPath();if(q===band)for(let i=-3;i < 4;i++){c.moveTo(i*17 - 3,-92);c.lineTo(i*15 + 3,-40);}else{c.moveTo(-44,-45);c.lineTo(-10,-39);c.moveTo(-44,-33);c.lineTo(-10,-27);}c.stroke();c.strokeStyle='rgba(80,20,10,.28)';c.lineWidth=1;c.beginPath();for(let i=0;i < 9;i++){c.moveTo(-60,-90 + i*8);c.lineTo(60,-86 + i*8);}c.stroke();c.restore();c.strokeStyle='rgba(90,28,14,.55)';c.lineWidth=1.3;c.stroke(q);}
 c.strokeStyle='#F0D6A6';c.lineWidth=1.8;c.lineCap='round';c.beginPath();for(let i=0;i < 6;i++){c.moveTo(-40 + i*4,-23 + i*.7);c.lineTo(-41 + i*4,-16 + i*.7);}c.stroke();
}
function head(c,d,puff,happy,shutEyes){
 const g=d;
 ear(c,-44,-44,18,-1);ear(c,44,-44,18,1);
 fur(c,{x:0,y:-8,rx:59,ry:47,n:1150,len:9,dir:out});
 for(const s of[-1,1])fur(c,{x:s*35*(1 +(puff - 1)*.5),y:14,rx:27*puff,ry:25*puff,n:Math.round(360*puff),len:8,lift:.1,dir:(u,v)=> Math.atan2(v + .5,u + s*.5)});
 // The darker blaze between the ears, soft
 c.fillStyle=rad(c,[0,-48,2,0,-44,30],[0,'rgba(176,118,68,.42)'],[1,'rgba(176,118,68,0)']);ell(c,0,-42,30,18);c.fill();
 for(const s of[-1,1])shutEyes?shut(c,s*28,-8,9,happy):eye(c,s*28,-9,d.face==='wide'?11.8:9.6);
 if(d.face==='blush'){for(const s of[-1,1]){c.fillStyle=rad(c,[s*37,10,1,s*37,10,17],[0,'rgba(226,104,88,.62)'],[1,'rgba(226,104,88,0)']);ell(c,s*37,10,17,13);c.fill();}}
 muzzle(c,d.pose===3 && !d.asleep);
 if(d.pose===9 && !d.asleep){c.fillStyle='#7A2F2A';ell(c,0,22,10,12);c.fill();c.fillStyle='#E58F8D';ell(c,0,28,7,5.5);c.fill();c.fillStyle='#F7E6C4';c.fillRect(-3.6,10,3.2,5.5);c.fillRect(.4,10,3.2,5.5);}
 if(g.hat)hat(c);if(g.shades)shades(c);
 if(g.raised){c.save();c.translate(0,g.hat?-42:-30);c.scale(.86,.86);shades(c);c.restore();}
}
const chin=(c,y,a=62)=>{c.fillStyle=rad(c,[0,y - 6,8,0,y - 6,a],[0,'rgba(176,104,52,.5)'],[1,'rgba(190,120,66,0)']);ell(c,0,y,a,28);c.fill();};
const heart=(c,x,y,k,a)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);c.fillStyle='#E8736B';c.fill(new Path2D('M0 8 C-14 -2 -9 -12 0 -5 C9 -12 14 -2 0 8 Z'));c.fillStyle='rgba(255,240,225,.7)';ell(c,-4,-4,1.8,1.4);c.fill();c.restore();};
function stand(c,d){
 for(const s of[-1,1]){fur(c,{x:s*29,y:-27,rx:30,ry:27,n:330,len:8,dir:down});hand(c,s*27,-5,14,s*-.2);}
 fur(c,{x:0,y:-86,rx:49,ry:76,n:1400,len:8,lift:-.04,dir:down});fur(c,{x:0,y:-78,rx:30,ry:58,n:560,len:7,lift:.14,dir:down});chin(c,-144,50);
 if(d.scarf){c.save();c.translate(0,-76);c.scale(.86,.86);scarf(c);c.restore();}
 c.save();c.translate(0,-178);c.scale(.92,.92);head(c,d,1,true,false);c.restore();
 for(const s of[-1,1]){fur(c,{x:s*25,y:-122,rx:9,ry:17,rot:s*.4,n:120,len:6,lift:.03,dir:()=> 1.6});hand(c,s*17,-107,8.5,s*.15);}
}
function sit(c,d){
 const g=d,p=d.pose,belly=p===1;
 if(belly){c.translate(16,0);c.rotate(-.16);}
 fur(c,{x:0,y:-58,rx:68,ry:57,n:1400,len:8,lift:-.05,dir:down});
 for(const s of[-1,1])fur(c,{x:s*46,y:-28,rx:31,ry:27,n:330,len:9,dir:down});
 fur(c,{x:0,y:-46,rx:belly?52:41,ry:42,n:620,len:8,lift:.14,dir:down});
 for(const s of[-1,1])if(belly){hand(c,s*38,-20,13,3.14 + s*.5);}else hand(c,s*32,-5,12,s*-.25);
 chin(c,-80);
 if(g.scarf)scarf(c);
 c.save();c.translate(0,-112);c.rotate(p===4?.17:p===12?.1:p===1?-.06:p===2?-.07:0);
 head(c,d,d.puff?d.puff:p===5?1.34:p===3?1.1:1 + Math.min(d.seeds,10)*.008,!d.asleep && p !==2 && p !==9,d.asleep ||[1,2,9,10,12].includes(p)||d.face==='shut');
 if(p===2){hand(c,-25,14,10,2.6);if(true)hand(c,25,14,10,-2.6);}
 c.restore();
 const arm=(x,y,a)=> fur(c,{x,y,rx:10,ry:17,rot:a,n:130,len:6,lift:.03,dir:()=> 1.6});
 if(d.hold){for(const s of[-1,1])arm(s*30,-64,s*.75);const[im,w,h]=d.hold;c.drawImage(im,-w/2,-44-h*.62,w,h);hand(c,-w*.42,-52,8.8,-1.25);hand(c,w*.42,-52,8.8,1.25);if(d.steam)steam(c,0,-50-h*.6);return;}
 if(p===12){arm(26,-78,.95);arm(-23,-62,-.45);hand(c,-13,-50,8.5,-.2);hand(c,38,-86,8.8,1.3);return;}
 if(p===3){arm(-24,-68,-.7);arm(24,-68,.7);seed(c,0,-80,1.7,.12);hand(c,-11,-74,8,-1);hand(c,11,-74,8,1);}
 else if(p===4){arm(-24,-62,-.5);hand(c,-15,-52,8.5,-.3);arm(58,-86,-.9);hand(c,70,-100,9.5,3.5);}
 else if(p===5){arm(-26,-66,-.8);arm(26,-66,.8);hand(c,-12,-72,8.5,2.7);hand(c,12,-72,8.5,-2.7);}
 else if(p===1){hand(c,-24,-76,9.5,.5);hand(c,24,-76,9.5,-.5);}
 else if(p===9)for(const s of[-1,1]){arm(s*62,-116,s*-.5 + 3.14);hand(c,s*71,-136,9.5,3.14 + s*.3);}
 else if(p===0 || p===10){if(p===10){heart(c,-76,-156,1.5,-.25);heart(c,80,-146,1.3,.3);heart(c,-88,-128,1,.1);}arm(-23,-62,-.45);arm(23,-62,.45);hand(c,-13,-50,8.5,-.2);hand(c,13,-50,8.5,.2);}
}
function blanket(c){
 const q=new Path2D('M4 -98 C44 -106 88 -86 98 -50 C104 -28 100 -10 92 0 L30 0 C16 -14 8 -28 10 -46 C12 -64 0 -80 4 -98 Z');
 c.fillStyle='#B4432F';c.fill(q);c.save();c.clip(q);c.strokeStyle='rgba(240,214,166,.9)';c.lineWidth=5;c.beginPath();for(let i=0;i < 5;i++){c.moveTo(12 + i*22,-110);c.quadraticCurveTo(30 + i*22,-50,24 + i*20,6);}c.stroke();c.strokeStyle='rgba(240,214,166,.55)';c.beginPath();for(let i=0;i < 4;i++){c.moveTo(-4,-80 + i*25);c.quadraticCurveTo(50,-94 + i*25,108,-62 + i*25);}c.stroke();
 c.fillStyle=lin(c,[0,-100,0,0],[0,'rgba(60,16,8,0)'],[1,'rgba(60,16,8,.4)']);c.fillRect(-10,-110,130,115);c.restore();c.strokeStyle='rgba(90,28,14,.6)';c.lineWidth=1.5;c.stroke(q);
}
function asleep(c,d){
 const g=d;
 fur(c,{x:18,y:-48,rx:78,ry:49,n:1500,len:10,dir:(u,v)=> .35 + v*.7});
 fur(c,{x:62,y:-30,rx:34,ry:29,n:340,len:9,lift:.02,dir:(u,v)=> .8 + v*.5});
 hand(c,34,-7,11,.9);
 if(g.scarf && d.asleep)blanket(c);
 ear(c,-66,-76,16,-1);ear(c,-12,-84,16,1);
 c.fillStyle=rad(c,[-30,-36,34,-30,-36,62],[0,'rgba(150,88,42,.5)'],[1,'rgba(170,104,56,0)']);ell(c,-30,-40,62,44);c.fill();
 c.save();c.translate(-38,-44);c.rotate(-.12);
 fur(c,{x:0,y:0,rx:49,ry:38,n:950,len:9,dir:out});
 for(const s of[-1,1]){fur(c,{x:s*25,y:15,rx:22,ry:18,n:260,len:7,lift:.1,dir:(u,v)=> Math.atan2(v + .4,u + s*.5)});d.asleep?shut(c,s*22,-1,8,false):eye(c,s*22,-4,8.4);}
 c.save();c.translate(0,6);c.scale(.86,.86);muzzle(c);c.restore();
 if(g.shades || g.raised){c.save();c.translate(0,6);c.scale(.8,.8);shades(c);c.restore();}
 if(g.hat){c.save();c.scale(.82,.82);hat(c);c.restore();}
 c.restore();
 hand(c,-46,-8,10,.1);hand(c,-26,-7,10,-.1);
}
function shavings(c,x0,x1,fit,n){
 const tones=[['#F1D6A4','#B98A52'],['#E6C28A','#A67642'],['#D7AC70','#946536'],['#F6E2B8','#C39A62']].map(([a,b])=>({a,b,face:new Path2D(),edge:new Path2D()}));
 for(const wave of[0,1,2]){
  for(let i=0;i < n / 3;i++){
   const o=tones[Math.floor(c.random()*4)],x=x0 + c.random()*(x1 - x0),[ya,yb]=fit(x + 8),yy=ya +(yb - ya)*(wave + c.random())/ 3,len=11 + c.random()*15,a=(c.random()- .5)*1.5,k=2.4 + c.random()*3,b=(c.random()< .5?-1:1)*(4 + c.random()*7);
   const ux=Math.cos(a),uy=Math.sin(a),P=(t,s)=>[x + ux*t - uy*s,yy + uy*t + ux*s];
   o.face.moveTo(...P(0,0));o.face.quadraticCurveTo(...P(len / 2,b),...P(len,0));o.face.lineTo(...P(len - 1,k));o.face.quadraticCurveTo(...P(len / 2,b + k*1.2),...P(1,k));o.face.closePath();
   o.edge.moveTo(...P(1,k));o.edge.quadraticCurveTo(...P(len / 2,b + k*1.2),...P(len - 1,k));
   if(c.random()< .16){const q=P(len,k / 2);o.edge.moveTo(q[0]+ 4,q[1]);o.edge.arc(q[0],q[1],4,0,5);}
  }
  for(const o of tones){c.fillStyle=o.a;c.fill(o.face);c.strokeStyle=o.b;c.lineWidth=.9;c.stroke(o.edge);o.face=new Path2D();o.edge=new Path2D();}
 }
}

function steam(c,x,y){c.strokeStyle='rgba(255,250,238,.85)';c.lineWidth=3;c.lineCap='round';c.beginPath();for(const q of[-9,0,9]){c.moveTo(x+q,y);c.bezierCurveTo(x+q-6,y-7,x+q+6,y-12,x+q,y-20);}c.stroke();}
const rng=n=>()=>{n|=0;n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
function open2d(cv,w,h){const k=Math.min(3,self.devicePixelRatio||1);cv.width=Math.round(w*k);cv.height=Math.round(h*k);cv.style.width=w+'px';cv.style.height=h+'px';const c=cv.getContext('2d');c.scale(k,k);c.random=rng(7);return c;}
// The hamster in a box of 250 x 262, feet at (125, 238)
const cache=new Map();
function draw(cv,d){
 const key=JSON.stringify({...d,hold:d.hold&&d.hold[3]});
 let im=cache.get(key);
 if(!im){im=document.createElement('canvas');const c=open2d(im,250,262);c.fillStyle='rgba(70,40,14,.16)';ell(c,125,238,84,9);c.fill();c.translate(125,238);
  if(d.asleep||d.pose===11)asleep(c,d);
  else if(d.pose===8){c.save();c.translate(0,-40);head(c,d,1.05,true,false);c.restore();hand(c,-44,-20,10,.2);hand(c,44,-20,10,-.2);}
  else if(d.pose===6){c.scale(.9,.9);stand(c,d);}
  else sit(c,d);
  if(cache.size>24)cache.delete(cache.keys().next().value);cache.set(key,im);}
 cv.width=im.width;cv.height=im.height;cv.style.width='250px';cv.style.height='262px';cv.getContext('2d').drawImage(im,0,0);
}
// What can stand in the nest. (x, y) is the middle of its foot
const DECOR={
 plant(c,x,y){c.strokeStyle='#5B8A3C';c.lineWidth=3;c.lineCap='round';for(const[a,l]of[[-.55,46],[-.2,60],[.18,56],[.55,42]]){c.save();c.translate(x,y-32);c.rotate(a);c.fillStyle=lin(c,[0,-l,0,0],[0,'#93BE62'],[1,'#4F7D35']);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-13,-l*.55,0,-l);c.quadraticCurveTo(13,-l*.55,0,0);c.fill();c.strokeStyle='rgba(50,90,30,.5)';c.lineWidth=1.2;c.beginPath();c.moveTo(0,0);c.lineTo(0,-l*.85);c.stroke();c.restore();}
  c.fillStyle=lin(c,[x-22,0,x+22,0],[0,'#D27A4C'],[1,'#9C4E2A']);c.beginPath();c.moveTo(x-21,y-34);c.lineTo(x+21,y-34);c.lineTo(x+15,y);c.lineTo(x-15,y);c.fill();c.fillStyle='#E08E60';c.beginPath();c.roundRect(x-24,y-40,48,10,4);c.fill();},
 wheel(c,x,y){const r=50,cy=y-r-8;c.lineCap='round';c.strokeStyle='#8F5E31';c.lineWidth=7;c.beginPath();c.moveTo(x,cy);c.lineTo(x-30,y);c.moveTo(x,cy);c.lineTo(x+30,y);c.stroke();c.strokeStyle='#B47C45';c.lineWidth=11;ell(c,x,cy,r,r);c.stroke();c.strokeStyle='#DDB27A';c.lineWidth=5;ell(c,x,cy,r,r);c.stroke();c.strokeStyle='#A87240';c.lineWidth=3;c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4;c.moveTo(x,cy);c.lineTo(x+Math.cos(a)*r,cy+Math.sin(a)*r);}c.stroke();c.fillStyle='#8F5E31';ell(c,x,cy,7,7);c.fill();},
 hut(c,x,y){c.fillStyle=lin(c,[0,y-70,0,y],[0,'#D9A768'],[1,'#AD7638']);c.fillRect(x-42,y-66,84,66);c.strokeStyle='rgba(110,66,24,.4)';c.lineWidth=1.6;c.beginPath();for(let i=1;i<5;i++){c.moveTo(x-42,y-66+i*13.2);c.lineTo(x+42,y-66+i*13.2);}c.stroke();c.fillStyle='#4A2A12';c.beginPath();c.arc(x,y-26,19,Math.PI,0);c.lineTo(x+19,y);c.lineTo(x-19,y);c.fill();c.fillStyle='#A8502F';c.beginPath();c.moveTo(x-56,y-60);c.lineTo(x,y-108);c.lineTo(x+56,y-60);c.lineTo(x+48,y-52);c.lineTo(x,y-92);c.lineTo(x-48,y-52);c.fill();c.fillStyle='#D9A768';c.beginPath();c.moveTo(x-42,y-60);c.lineTo(x,y-93);c.lineTo(x+42,y-60);c.fill();},
 lantern(c,x,y){c.strokeStyle='#7A4E28';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(x-22,y);c.lineTo(x-22,y-112);c.quadraticCurveTo(x-20,y-124,x+8,y-120);c.stroke();c.fillStyle=rad(c,[x+8,y-82,4,x+8,y-82,62],[0,'rgba(255,214,120,.6)'],[1,'rgba(255,214,120,0)']);ell(c,x+8,y-82,62,62);c.fill();c.fillStyle='#7A4E28';c.fillRect(x-6,y-112,28,6);c.fillRect(x-6,y-62,28,6);c.fillStyle=rad(c,[x+8,y-84,2,x+8,y-84,26],[0,'#FFF3C4'],[1,'#F3B04C']);c.beginPath();c.roundRect(x-10,y-107,36,46,10);c.fill();c.strokeStyle='rgba(140,80,20,.4)';c.lineWidth=1.4;c.beginPath();for(const q of[-1,8,17]){c.moveTo(x+q,y-106);c.lineTo(x+q,y-62);}c.stroke();},
};
const SKY={day:['#FBF0DA','#F3DDB4'],dusk:['#F6C9A0','#E9A877'],night:['#1F2A47','#3A4667']};
function scene(cv,front,w,h,tod,decor,floor){
 const c=open2d(cv,w,h);c.fillStyle=lin(c,[0,0,0,h],[0,SKY[tod][0]],[1,SKY[tod][1]]);c.fillRect(0,0,w,h);
 if(tod==='night'){c.fillStyle='rgba(255,240,200,.8)';for(let i=0;i<26;i++){ell(c,c.random()*w,c.random()*h*.6,.6+c.random(),.6+c.random());c.fill();}}
 const kx=w-190;c.fillStyle=rad(c,[kx,floor-90,20,kx,floor-90,190],[0,tod==='night'?'rgba(255,214,150,.3)':'rgba(255,250,232,.9)'],[1,'rgba(255,240,205,0)']);c.fillRect(0,0,w,h);
 const top=q=>floor-14-10*Math.sin(q/w*3.1+.2)+3*Math.sin(q*.05);
 c.fillStyle=lin(c,[0,floor-30,0,h],[0,'#D2A76C'],[1,'#A87643']);c.beginPath();c.moveTo(0,h);for(let q=0;q<=w;q+=8)c.lineTo(q,top(q));c.lineTo(w,h);c.fill();
 if(DECOR[decor])DECOR[decor](c,62,floor-6);
 shavings(c,-12,w,q=>[top(q)-5,h+4],Math.round(w*1.35));
 const f=open2d(front,w,h);f.random=rng(19);shavings(f,-12,w,()=>[floor+4,h+2],Math.round(w*.42));
 if(tod==='night')for(const g of[c,f]){g.save();if(g===f)g.globalCompositeOperation='source-atop';g.fillStyle='rgba(24,28,58,.34)';g.fillRect(0,floor-32,w,h);g.restore();}
}
function pile(cv,n,w,h){const c=open2d(cv,w,h),m=Math.min(n,120);c.random=rng(5);for(let i=0;i<m;i++){const row=Math.floor(i/14),x=16+(i%14)*(w-32)/13+(c.random()-.5)*9,y=h-13-row*13+(c.random()-.5)*5;seed(c,x,y,1.05,(c.random()-.5)*2.6);}}
function icon(cv,d={}){const c=open2d(cv,cv.clientWidth||64,cv.clientHeight||64),k=(cv.clientWidth||64)/150;c.scale(k,k);c.translate(75,90);if(d.hat){c.translate(0,14);c.scale(.86,.86);}head(c,{pose:0,...d},1,true,false);}
// 小工具圖檔用：擺飾單獨一張，125 單位見方，腳在底部中央
function prop(cv,id){const c=open2d(cv,125,125);c.translate(62.5,124);if(id==='lantern')c.scale(.84,.84);DECOR[id](c,0,0);}
self.Kuri={draw,scene,pile,icon,prop,DECOR,preview(cv,id,w,h){const c=open2d(cv,w,h);if(DECOR[id]){c.save();c.translate(w/2,h-6);c.scale(.62,.62);DECOR[id](c,0,0);c.restore();}else{c.save();c.translate(w/2,h*.62);c.scale(.5,.5);head(c,{pose:0,[id]:true},1,true,false);if(id==='scarf'){c.translate(0,112);c.scale(1,1);scarf(c);}c.restore();}}};
})();

/* ---- pictures made from the training log. Every shape stands for something logged; `rnd` only adds natural texture ---- */
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const FONT='system-ui,-apple-system,"SF Pro Display","Segoe UI",Roboto,sans-serif',mix=(a,b,t)=>{const x=hex(a),y=hex(b);return x.map((v,i)=>Math.round(v+(y[i]-v)*t))},rgba=(c,a)=>`rgba(${(Array.isArray(c)?c:hex(c)).join()},${a})`;
const say=(cx,s,x,y,size,w,c,al)=>{cx.font=`${w} ${size}px ${FONT}`;cx.fillStyle=c;cx.textAlign=al||'left';cx.fillText(s,x,y);return cx.measureText(s).width};

/* ---- periods: a week, a month or the last twelve months. Each is split into rows: days, weeks or months ---- */
const mon0=d=>d-((new Date(d*DAY).getUTCDay()+6)%7),dn=w=>dayNo(w.date),hourOf=w=>(parseInt(w.time)||12)+(parseInt(String(w.time).slice(3))||0)/60;
function periodsOf(k){const S=new Set();
  if(k==='year')return [dayStr(Math.floor(logEnd())).slice(0,7)];
  for(const w of wo)S.add(k==='week'?mon0(dn(w)):w.date.slice(0,7));return [...S].sort((a,b)=>a<b?-1:1)}
const span=(a,b)=>{const A=dayStr(a),B=dayStr(b),o={month:'long',year:undefined};return A.slice(0,7)===B.slice(0,7)?`${+A.slice(8)}–${fmtDate(B,o)}`:`${fmtDate(A,{month:'short',year:undefined})} – ${fmtDate(B,{month:'short',year:undefined})}`};
/* the sky follows the real average training time, weighted by minutes, in steps from afternoon gold to night */
const avgHour=L=>{const m=L.reduce((s,w)=>s+w.min,0);return m?L.reduce((s,w)=>s+hourOf(w)*w.min,0)/m:18.7},skyOf=h=>h<10?1:h<15?6:h<16.8?5:h<17.8?3:h<18.5?1:h<18.9?0:h<19.4?4:h<19.9?7:2;
function period(k,id){let a,n,rows=[],M=[],t,i;
  if(k==='week'){a=id;n=7;t=span(a,a+6);i=Math.round((a-4)/7);for(let d=0;d<7;d++)rows.push([a+d,1])}
  else{const [y,m]=id.split('-').map(Number);
    if(k==='month'){a=dayNo(id+'-01');n=new Date(Date.UTC(y,m,0)).getUTCDate();t=fmtDate(id+'-01',{day:undefined,month:'long'});i=y*12+m;for(let d=mon0(a);d<a+n;d+=7){const s=Math.max(a,d);rows.push([s,Math.min(a+n,d+7)-s])}}
    else{for(let j=11;j>=0;j--)M.push(new Date(Date.UTC(y,m-1-j,1)).toISOString().slice(0,7));a=dayNo(M[0]+'-01');M.forEach(x=>{const [p,q]=x.split('-').map(Number);rows.push([dayNo(x+'-01'),new Date(Date.UTC(p,q,0)).getUTCDate()])});n=rows[11][0]+rows[11][1]-a;t='My year';i=0}}
  const L=wo.filter(w=>{const d=dn(w);return d>=a&&d<a+n});
  return {k,id,a,n,M,t,L,seed:a*31+n,pal:calm(PAL[skyOf(avgHour(L))]),hour:avgHour(L),rows:rows.map(([s,c])=>({s,c,L:L.filter(w=>dn(w)>=s&&dn(w)<s+c)})),sets:L.reduce((q,w)=>q+lines(w).reduce((x,l)=>x+l.sets.length,0),0),min:L.reduce((q,w)=>q+w.min,0)}}
/* eight moods, so that no two weeks in a row look alike */
const PAL=[
  {sky:['#071318','#12363d','#3d6b68','#e39a78','#ffc79a'],sun:['#fff0d2','#ff9d7c'],far:'#8fae9f',mid:'#2c6e6e',near:'#061418',rim:'#ffc096',hot:'#ffa070',lit:'#5fe3c4'},
  {sky:['#140f2b','#46285c','#9d4f78','#f2937f','#ffd3a6'],sun:['#fff3da','#ff8f86'],far:'#cf96a4',mid:'#67456f',near:'#130c20',rim:'#ffcaa6',hot:'#ffb08a',lit:'#e58ac0'},
  {sky:['#040b18','#0b2440','#1c4f74','#5fa6b8','#cdeee6'],sun:['#ffffff','#cfe6ee'],far:'#a9cfd4',mid:'#33698a',near:'#050f1c',rim:'#e4fbf7',hot:'#f1fff4',lit:'#5fb9ea'},
  {sky:['#150910','#43161f','#93323a','#f2733f','#ffc870'],sun:['#fff2bf','#ff7a3c'],far:'#de9168',mid:'#793138',near:'#13070b',rim:'#ffd592',hot:'#ffd27a',lit:'#f0604a'},
  {sky:['#090a22','#232458','#57499b','#b886c9','#ffd4de'],sun:['#fff5fb','#f0a6d0'],far:'#b9a3d4',mid:'#4f4b94',near:'#0a0a20',rim:'#ffd9ea',hot:'#ffbfdc',lit:'#8f86f5'},
  {sky:['#0b1712','#1d4132','#63854f','#e0b862','#ffeaae'],sun:['#fffce4','#ffc14f'],far:'#b0bb80',mid:'#3a6a4e',near:'#06110c',rim:'#ffeaa6',hot:'#ffd76a',lit:'#6fcf83'},
  {sky:['#041c26','#0a4657','#159295','#7fe0c4','#efffe2'],sun:['#ffffff','#c8ffe0'],far:'#93dcc9',mid:'#1c8089',near:'#03141a',rim:'#efffe0',hot:'#e6ffb8',lit:'#3fd9d0'},
  {sky:['#0b0a16','#241f3d','#4d385f','#9a5268','#e98078'],sun:['#ffdfd0','#ef6a60'],far:'#a8748c',mid:'#5b4268',near:'#0c0a15',rim:'#ffa494',hot:'#ff8f7a',lit:'#b765b0'}];
const mute=(c,t)=>{const v=hex(c),g=v[0]*.3+v[1]*.59+v[2]*.11;return rgbHex(v.map(x=>Math.round(x+(g-x)*t)))},calm=P=>({...P,sky:P.sky.map(c=>mute(c,.28)),sun:P.sun.map(c=>mute(c,.22)),far:mute(P.far,.25),mid:mute(P.mid,.28),near:mute(P.near,.15),rim:mute(P.rim,.25),hot:mute(P.hot,.2),lit:mute(P.lit,.22)});
const GC={chest:'#ff8a75',back:'#5fb0ff',shoulders:'#b79bff',arms:'#54dfc0',legs:'#ffb35c',core:'#ffe48f'},HARD='#ff6b8b',EASY='#9cd3ff',SOFT='#cdb8ff';
const GN={chest:'Chest',back:'Back',shoulders:'Shoulders',arms:'Arms',legs:'Legs',core:'Core',hard:'Hard cardio',easy:'Easy cardio',soft:'Yoga and other',str:'Other strength'},PLAIN2='#c6d3d6',kindKey=w=>isHard(w)?'hard':isStr(w)?'str':w.kind==='Easy cardio'?'easy':'soft';
const rgbHex=c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');
function stars(cx,W,H,n,r,c){for(let i=0;i<n;i++){const x=r()*W,y=r()**1.3*H,s=.8+r()**4*2.6;cx.globalAlpha=(.35+r()*.65)*(1-y/H);cx.fillStyle=c||'#f1fffa';cx.beginPath();cx.arc(x,y,s,0,7);cx.fill()}cx.globalAlpha=1}
const vgrad=(cx,y0,y1,S)=>{const g=cx.createLinearGradient(0,y0,0,y1);S.forEach(([p,c])=>g.addColorStop(p,c));return g};
/* Peaks: a mountain for each workout (or each month of the year), left to right in time, the summit as high as it was long */
function sky(cx,W,H,hor,C,r,n,sx,sy,sr,seed,cl){cx.fillStyle=vgrad(cx,0,hor*1.06,[0,.40,.72,.90,1].map((p,i)=>[p,C.sky[i]]));cx.fillRect(0,0,W,H);stars(cx,W,hor*.8,n,r);
  cx.globalCompositeOperation='screen';for(const [q,a] of [[W*.95,.16],[W*.42,.15],[sr*2.0,.22]]){const g=cx.createRadialGradient(sx,sy,0,sx,sy,q);for(let i=0;i<=8;i++)g.addColorStop(i/8,rgba(C.sun[1],a*(1-i/8)**2.2));cx.fillStyle=g;cx.fillRect(0,0,W,H)}cx.globalCompositeOperation='source-over';
  {const s0=rgbHex(mix(C.sun[0],C.sky[3],.12)),s1=rgbHex(mix(C.sun[1],C.sky[2],.18));for(let i=0;i<4;i++){cx.globalAlpha=[.22,.4,.7,.94][i];cx.fillStyle=vgrad(cx,sy-sr,sy+sr,[[0,s0],[1,s1]]);cx.beginPath();cx.arc(sx,sy,sr+2.4-i*.8,0,7);cx.fill()}cx.globalAlpha=1}clouds(cx,W,hor*.30,hor*.98,rgbHex(mix(C.sky[2],C.sky[3],.4)),C.sky[4],sx,seed,cl||.42)}
async function artPeaks(cx,W,H,st,P){
  const r=rng(P.seed),C=P.pal,wk=P.k==='week',yr=P.k==='year',U=W>H?1000:1350,fb=H*(P.bare?(st?.885:.925):st?.80:.855),hor=fb-U*.23,day=w=>(new Date(dn(w)*DAY).getUTCDay()+6)%7;let M;
  if(yr){const R=P.rows.map(q=>q.L.reduce((s,w)=>s+w.min,0)),full=20*60;M=P.rows.map((q,i)=>({t:fmtDate(dayStr(q.s),{day:undefined,year:undefined}),x:W*(.07+.86*(i+.5)/12),S:U*.42*Math.min(1.1,R[i]/full),z:[8.8,7.4,9.6,8.0][i%4],w:.95,n:5,v:R[i]})).filter(m=>m.v)}
  else{const R=P.rows.length;M=P.L.map((w,i)=>{const same=P.L.filter(x=>x.date===w.date),k=same.indexOf(w),n=P.L.length,u=wk&&n===1?.5:(day(w)+.5+(same.length>1?(k-(same.length-1)/2)*.5:0))/7,row=P.rows.findIndex(x=>x.L.includes(w)),e=Math.min(1.25,w.min/60);
      return {w,t:fmtDate(w.date,{weekday:'short',day:undefined,month:undefined,year:undefined}),x:W*(.1+.8*u),n:lines(w).length,z:wk?[8.6,7.6,9.2,8.1,7.2,8.9,7.9][i%7]:9.9-3.3*(R>1?row/(R-1):.5),w:wk?.80:.86,S:U*(wk?.42*e:.15*(1-(R>1?row/(R-1):.5))+.21*e)}})}
  let sx=W*.74,best=-1;for(let u=.17;u<=.84;u+=.03){const g=Math.min(9,...M.map(m=>Math.hypot((m.x-W*u)/W*1.25,(hor-m.S-hor*.36)/U)));if(g>best){best=g;sx=W*u}}
  const sr=Math.min(W,1080)*Math.max(.018,.075*Math.sqrt(Math.min(1,P.min/60/(wk?6:yr?180:20)))),sy=hor*(.33+.07*r());sky(cx,W,H,hor,C,r,170,sx,sy,sr,P.seed);
  await terrain(cx,W,H,hor,M,C,sx,P.seed%1000,{stop:P.stop,bot:H,far:.75,top:.5+U*.42*8.2/(W*2.6)});
  /* mist in the valley, then the woods in front of it */
  const mc=rgbHex(mix(C.far,C.sky[3],.35));cx.fillStyle=vgrad(cx,fb-U*.2,fb+U*.02,[[0,rgba(mc,0)],[.6,rgba(mc,.34)],[1,rgba(mc,.62)]]);cx.fillRect(0,fb-U*.2,W,H);
  woods(cx,W,H,fb-U*.012,U*.02,rgbHex(mix(C.near,mc,.42)),r,74,13);cx.fillStyle=vgrad(cx,fb-U*.05,fb+U*.05,[[0,rgba(mc,0)],[1,rgba(mc,.32)]]);cx.fillRect(0,fb-U*.05,W,H);woods(cx,W,H,fb+U*.03,U*.03,rgbHex(mix(C.near,C.mid,.12)),r,120,19);
  finish(cx,W,H,.08,P.seed);
  if((wk||yr)&&!P.bare){const T=[...M].sort((a,b)=>b.S-a.S).filter((m,i,A)=>A.findIndex(o=>o.t===m.t)===i),put=[];T.forEach(m=>{const x=Math.max(46,Math.min(W-46,m.x)),y=hor-m.S-20;if(put.some(q=>Math.abs(q[0]-x)<54&&Math.abs(q[1]-y)<30))return;put.push([x,y]);cx.shadowColor=rgba(C.near,.7);cx.shadowBlur=10;say(cx,m.t,x,y,yr?23:26,500,'rgba(255,255,255,.95)','center');cx.shadowBlur=0})}return {n:M.length}}
/* Bloom: one flower of fine threads. Week and month: a ring of petals for each workout, a petal for each set (or four minutes of cardio). Year: a petal for each workout */
function silk(cx,len,wd,bend,n,c0,c1,a){ // one petal, drawn as n threads from edge to edge
  const g=cx.createLinearGradient(0,0,len,0);g.addColorStop(0,rgba(c0,0));g.addColorStop(.18,rgba(c0,a*.35));g.addColorStop(.7,rgba(c1,a*.8));g.addColorStop(1,rgba(mix(c1,'#ffffff',.45),a));cx.strokeStyle=g;
  for(let i=0;i<n;i++){const s=i/(n-1)*2-1,e=Math.abs(s);cx.globalAlpha=.45+.55*e**4;cx.beginPath();cx.moveTo(0,0);cx.bezierCurveTo(len*.3,wd*s*.55,len*.72,wd*s*1.25+bend*len*.4,len,bend*len);cx.stroke()}cx.globalAlpha=1}
function artBloom(cx,W,H,st,P){
  const r=rng(P.seed+5),C=P.pal,X=W/2,Y=H*(P.bare?.5:W>H?.46:st?.41:.415),R=Math.min(W*.47,H*.45),yr=P.k==='year',T=x=>x<.5?mix(C.hot,C.lit,x*2):mix(C.lit,rgbHex(mix(C.far,C.sky[2],.35)),x*2-1);
  let g=cx.createRadialGradient(X,Y,0,X,Y,H*.7);g.addColorStop(0,rgbHex(mix(C.near,C.mid,.6)));g.addColorStop(.45,rgbHex(mix(C.near,C.sky[1],.7)));g.addColorStop(1,C.near);cx.fillStyle=g;cx.fillRect(0,0,W,H);
  cx.globalCompositeOperation='lighter';cx.lineCap='round';const n=P.L.length,mx=Math.max(...P.L.map(w=>w.min),30);
  if(yr){const O=[...P.L].sort((a,b)=>b.min-a.min);O.forEach(w=>{const f=(dn(w)-P.a+hourOf(w)/24)/P.n,len=R*Math.min(1,w.min/65),c=isHard(w)?rgbHex(mix(C.hot,'#ff6a5a',.35)):isStr(w)?C.lit:'#6fb4ff';cx.save();cx.translate(X,Y);cx.rotate(f*Math.PI*2-Math.PI/2);cx.lineWidth=.9;silk(cx,len,len*.16,.2,13,c,c,.3);cx.restore()})}
  else{ /* every set is a petal, as long as its reps: 25 reps fill the ring, more reach out beyond it */
    const L=P.L.map((w,i)=>{const s=lines(w).flatMap(l=>l.sets.map(q=>Math.max(1,parseInt(q)||1))),c=Math.max(1,Math.round(w.min/4));return {w,i,m:n>1?i/(n-1):1,q:s.length?s:Array(c).fill(12.5),a:R*.84*(n===1?.12:.10+.90*i/n),b:R*.84*(n===1?1:.10+.90*(i+1)/n)}});
    const tot=L.reduce((q,l)=>q+l.q.length,0);let ph=r()*7;L.reverse().forEach(l=>{ph+=2.39996;const p=l.q.length,th=Math.max(9,Math.min(34,Math.round(1500/tot))),bend=(l.i%2?1:-1)*(.1+.18*r()),c0=rgbHex(T(Math.max(0,l.m-.18))),c1=rgbHex(isHard(l.w)?mix(C.hot,'#ff6a5a',.3):T(l.m)),al=Math.min(.62,.24+7/Math.sqrt(tot*th));
      l.q.forEach((x,k)=>{const len=Math.min(R,l.a+(l.b-l.a)*Math.min(x,100)/25);cx.save();cx.translate(X,Y);cx.rotate(ph+k/p*Math.PI*2);cx.lineWidth=n>12?.8:1.15;silk(cx,len,len*Math.min(.45,2.5/p),bend,th,c0,c1,al*(n>12?.7:1));cx.restore()})})}
  g=cx.createRadialGradient(X,Y,0,X,Y,R*.34);g.addColorStop(0,rgba(C.sun[0],.6));g.addColorStop(.12,rgba(C.sun[1],.24));g.addColorStop(1,rgba(C.sun[1],0));cx.fillStyle=g;cx.beginPath();cx.arc(X,Y,R*.34,0,7);cx.fill();
  for(let i=0;i<70;i++){const a=r()*7,d=R*(.2+r()*1.15),x=X+d*Math.cos(a),y=Y+d*Math.sin(a),z=.8+r()**3*2.6;g=cx.createRadialGradient(x,y,0,x,y,z*4);g.addColorStop(0,rgba(C.sun[0],.8));g.addColorStop(.3,rgba(C.sun[1],.3));g.addColorStop(1,rgba(C.sun[1],0));cx.fillStyle=g;cx.fillRect(x-z*4,y-z*4,z*8,z*8)}
  cx.globalCompositeOperation='source-over';finish(cx,W,H,.12,P.seed);return {n}}
/* Trails: stars turning through the night. Week and month: a trail for each set, or for every four minutes of cardio. Year: a trail for each workout. Each day has its own start */
/* the muscle group with the most sets in a workout */
const mainOf=w=>{const D={};lines(w).forEach(l=>{const g=muscleOf(l.n);if(g)D[g]=(D[g]||0)+l.sets.length});return Object.keys(D).sort((a,b)=>D[b]-D[a])[0]||'str'};
async function artTrails(cx,W,H,st,P){
  const r=rng(P.seed+9),C=P.pal,hor=H*((st?.74:.8)+(P.bare?.075:0)),side=r()<.5,ox=.22+.13*r(),X=W*(side?ox:1-ox),Y=hor*(.36+.24*r()),Rm=Math.hypot(Math.max(X,W-X),Math.max(Y,hor*.9-Y))*.95,
    /* where a trail starts is free, so each is put where the sky is in the picture; `u` keeps one day's trails together */
    spot=(R,L,u)=>{const n=180,V=[];for(let i=0;i<n*2;i++){const g=i/n*Math.PI*2,x=X+R*Math.cos(g),y=Y+R*Math.sin(g);V.push((V[i-1]||0)+(x>W*.02&&x<W*.98&&y>H*.015&&y<hor-H*.075?1:0))}const m=Math.max(1,Math.min(n-1,Math.round(L/Math.PI/2*n))),S=[];let top=0;for(let i=0;i<n;i++){const v=(V[i+m]-V[i])/m;S.push(v);if(v>top)top=v}const ok=S.map((v,i)=>v>=Math.min(.97,top-.01)?i:-1).filter(i=>i>=0);return ok[Math.floor(u*ok.length)%ok.length]/n*Math.PI*2};
  cx.fillStyle=vgrad(cx,0,hor,[[0,C.near],[.42,rgbHex(mix(C.near,C.sky[1],.85))],[.78,rgbHex(mix(C.sky[1],C.sky[2],.8))],[.93,rgbHex(mix(C.sky[2],C.sky[3],.62))],[1,rgbHex(mix(C.sky[3],C.sky[4],.3))]]);cx.fillRect(0,0,W,H);
  /* rings with more open sky hold more trails, so no part of the sky is crowded */
  const sky2=[0];for(let i=1;i<=120;i++){const R=Rm*(.04+.96*i/120);let v=0;for(let k=0;k<90;k++){const g=k/45*Math.PI,x=X+R*Math.cos(g),y=Y+R*Math.sin(g);if(x>0&&x<W&&y>0&&y<hor-H*.05)v++}sky2.push(sky2[i-1]+R*v+Rm*2)}
  const ringAt=u=>{const g=u*sky2[120];let i=1;while(i<120&&sky2[i]<g)i++;return Rm*(.04+.96*(i-1+(g-sky2[i-1])/(sky2[i]-sky2[i-1]))/120)};
  const A=[],yr=P.k==='year';/* length is data only, on one fixed scale: a quarter turn is 60 minutes of a workout, or 20 reps of a set (stopping just short of a full turn); a piece of cardio is 4 minutes */
  const Q=Math.PI/2;P.L.forEach(w=>{const l=lines(w),day=dn(w)-P.a,kd=kindKey(w);if(yr){A.push({day,L:Q*w.min/60,c:isStr(w)?mainOf(w):kd,q:0});return}if(l.length)l.forEach((e,q)=>e.sets.forEach(s=>A.push({day,L:Q*Math.min(76,parseInt(s)||1)/20,c:muscleOf(e.n)||'soft',q})));else for(let i=0;i<Math.ceil(w.min/4);i++)A.push({day,L:.30*Math.min(1,w.min/4-i),c:kd,q:i})});
  const N=A.length,lw=Math.max(yr?2.6:1.5,Math.min(4.2,W*.17/Math.sqrt(N*20)*1.25));cx.globalCompositeOperation='lighter';cx.lineCap='butt';const den=N>800?.5:1;
  A.forEach((a,i)=>{const R=ringAt((i+.5+(r()-.5)*.8)/N),L=a.L,s=spot(R,L,(a.day*.618034+a.q*.035+r()*.12)%1),col=mute(rgbHex(mix(COLS[a.c],C.sun[0],.14)),.12),w=lw,n=12,al=.5*den;
    /* long strokes laid over each other from the tail to the star, so even fine trails stay whole on every screen */
    for(let j=0;j<n;j++){cx.strokeStyle=rgba(col,al*(Math.pow((j+1)/n,1.5)-Math.pow(j/n,1.5)));cx.lineWidth=w*.85;cx.beginPath();cx.arc(X,Y,R,s+L*j/n,s+L);cx.stroke()}
    const x=X+R*Math.cos(s+L),y=Y+R*Math.sin(s+L),z=w*2.3,g=cx.createRadialGradient(x,y,0,x,y,z);g.addColorStop(0,rgba(mix(col,'#ffffff',.6),.8));g.addColorStop(.3,rgba(col,.3));g.addColorStop(1,rgba(col,0));cx.fillStyle=g;cx.beginPath();cx.arc(x,y,z,0,7);cx.fill()});
  cx.globalCompositeOperation='source-over';
  {const s=document.createElement('canvas');s.width=W;s.height=H;const x=s.getContext('2d');await terrain(x,W,H,hor*1.0,[.1,.36,.66,.92].map((u,i)=>({x:W*(u+(r()-.5)*.12),S:1350*(.05+.085*r()),z:7.6+i%2*.9,w:1.6,n:5})),{...C,sky:C.sky.map(v=>rgbHex(mix(v,C.near,.38))),far:rgbHex(mix(C.far,C.near,.4))},X>W/2?W*.2:W*.8,(P.seed+31)%1000,{stop:P.stop,bot:H,far:.3,nz:560});cx.drawImage(s,0,0)}
  woods(cx,W,H,H*((st?.82:.875)+(P.bare?.065:0)),H*.025,rgbHex(mix(C.near,C.mid,.1)),rng(P.seed+2),96,17);finish(cx,W,H,.10,P.seed);return {n:N}}
/* names beside their colours */
/* a point of light: a wide halo that fades out and a small bright heart with no hard edge */
function glowDot(cx,x,y,f,c){const orb=(r,S)=>{const g=cx.createRadialGradient(x,y,0,x,y,r);S.forEach(([p,v])=>g.addColorStop(p,v));cx.fillStyle=g;cx.beginPath();cx.arc(x,y,r,0,7);cx.fill()};
  orb(f*.9,[[0,rgba(c,.6)],[.3,rgba(c,.3)],[.6,rgba(c,.09)],[1,rgba(c,0)]]);orb(f*.31,[[0,rgba(mix(c,'#ffffff',.75),1)],[.45,rgba(mix(c,'#ffffff',.3),1)],[.78,rgba(c,.9)],[1,rgba(c,0)]])}
function colourKey(cx,W,H,st,K){let R,f=30;for(;f>=22;f-=2){cx.font=`400 ${f}px ${FONT}`;R=[[]];let kx=72;K.forEach(k=>{const w=cx.measureText(GN[k]).width+f*2.1;if(kx+w-f*.9>W-40){kx=72;R.push([])}R[R.length-1].push([k,kx]);kx+=w});if(R.length<3)break}R.forEach((q,i)=>{const ky=H-(st?270:84)-186-46*(R.length-1-i);q.forEach(([k,x])=>{glowDot(cx,x+9,ky-f/3,f,COLS[k]);say(cx,GN[k],x+28,ky,f,500,rgbHex(mix(COLS[k],'#ffffff',.42)))})})}
/* Aurora: a curtain of light for each muscle group and kind of cardio, brightest on the days it was trained */
async function artAurora(cx,W,H,st,P){
  const r=rng(P.seed+13),C=P.pal,hor=H*(P.bare&&st?.70:st?.66:W>H&&!P.bare?.58:.68),T=document.createElement('canvas');T.width=W;T.height=Math.ceil(hor);const c=T.getContext('2d');
  c.fillStyle=vgrad(c,0,hor,[[0,rgbHex(mix(C.near,'#02040a',.4))],[.6,rgbHex(mix(C.near,C.sky[1],.7))],[1,rgbHex(mix(C.sky[1],C.mid,.55))]]);c.fillRect(0,0,W,hor);stars(c,W,hor,330,r);
  const D={};P.L.forEach(w=>{const x=(dn(w)-P.a+.5)/P.n,l=lines(w),add=(k,v)=>(D[k]=D[k]||[]).push([x,v]);l.forEach(e=>{const g=muscleOf(e.n);if(g)add(g,e.sets.length)});if(!l.length||!isStr(w))add(kindKey(w),w.min/3)});
  const COL=COLS,K=Object.keys(D).sort((a,b)=>D[b].reduce((s,q)=>s+q[1],0)-D[a].reduce((s,q)=>s+q[1],0)),sg=P.k==='week'?.047:P.k==='month'?.04:.02;
  const I=K.map(k=>{const A=[];for(let i=0;i<=240;i++){let v=0;D[k].forEach(([x,q])=>{v+=q*Math.exp(-(((i/240-x)/sg)**2)/2)});A.push(v)}return A}),mx=P.k==='year'?60:20,V=document.createElement('canvas');V.width=W;V.height=T.height;const v2=V.getContext('2d');v2.globalCompositeOperation='lighter';
  /* the same curtains in both formats, measured up from the shore; a taller picture only gets more sky */
  const A9=Math.min(918,hor*1.02),lift=st?120:0;
  /* a curtain is a ribbon seen edge on: where it folds back over itself its rays crowd together and shine */
  K.forEach((k,j)=>{const col=COL[k],up=rgbHex(mix(col,'#7a5cff',.45)),a=r()*7,b=r()*7,e=r()*7,y0=hor-lift-A9*(.36-.22*(K.length>1?((j*.618)%1):.4)),N=1500,fo=W*(.0125+.0045*r());
    for(let i=0;i<N;i++){const t=i/N,x=W*(-.04+1.08*t)+fo*Math.sin(t*46+a)+fo*.8*Math.sin(t*19+b),u=Math.max(0,Math.min(239,x/W*240)),q=Math.min(1.1,(I[j][u|0]||0)/mx);if(q<.012)continue;
      const y=y0+A9*.045*Math.sin(t*6.5+e)+A9*.0045*Math.cos(t*46+a),fl=(.35+.9*vnoise(t*120+a*9,j*3.1))*(.55+.9*vnoise(t*420+b*9,j*1.7)),h=A9*.54*q*(.94+.12*vnoise(t*33+b*9,j)),al=.115*(.22+.78*q)*fl*(K.length>5?.66:1);
      const g=v2.createLinearGradient(0,y-h,0,y+22);g.addColorStop(0,rgba(up,0));g.addColorStop(.35,rgba(up,al*.30));g.addColorStop(.72,rgba(col,al*.75));g.addColorStop(.90,rgba(col,al*1.2));g.addColorStop(.95,rgba(mix(col,'#ffffff',.08),al*1.05));g.addColorStop(1,rgba(col,0));v2.fillStyle=g;v2.fillRect(x,y-h,3.4,h+22)}});
  /* a blurred copy underneath for the glow in the air */
  const Bz=document.createElement('canvas');Bz.width=W/12;Bz.height=T.height/12;const bz=Bz.getContext('2d');bz.imageSmoothingQuality='high';bz.drawImage(V,0,0,Bz.width,Bz.height);c.globalCompositeOperation='screen';c.imageSmoothingQuality='high';c.globalAlpha=.6;c.drawImage(Bz,0,0,W,T.height);c.globalAlpha=1;c.drawImage(V,0,0);
  c.globalCompositeOperation='source-over';
  {const s=document.createElement('canvas');s.width=W;s.height=H;const x=s.getContext('2d'),C2={...C,sky:C.sky.map(v=>rgbHex(mix(v,C.near,.62))),far:rgbHex(mix(C.far,C.near,.62)),sun:[C.lit,rgbHex(mix(C.lit,C.near,.35))],rim:rgbHex(mix(C.lit,C.near,.3))};
    await terrain(x,W,H,hor*1.0,[.02,.24,.47,.70,.95].map((u,i)=>({x:W*(u+(r()-.5)*.1),S:1350*(.030+.055*r()),z:8+i%2*.8,w:1.9,n:5})),C2,W*.7,(P.seed+77)%1000,{stop:P.stop,bot:hor,far:.45,nz:520,mist:6});c.drawImage(s,0,0);}
  woods(c,W,hor+40,hor-2,6,rgbHex(mix(C.near,'#000000',.42)),rng(P.seed+4),62,12);
  /* still water: a clear mirror at the shore that smears downwards with distance, under faint ripples */
  cx.drawImage(T,0,0);const lh=Math.ceil(H-hor),K2=1.25,flip=(w,h)=>{const s=document.createElement('canvas');s.width=w;s.height=h;const x=s.getContext('2d');x.imageSmoothingQuality='high';x.translate(0,h);x.scale(1,-1);x.drawImage(T,0,Math.max(0,hor-lh*K2),W,Math.min(hor,lh*K2),0,0,w,h);return s},sharp=flip(W,lh),
    soft=(()=>{let s=sharp;for(const [w,h] of [[W/2,lh/4],[W/5,lh/12],[W/9,lh/30]]){const n=document.createElement('canvas');n.width=Math.round(w);n.height=Math.max(4,Math.round(h));const x=n.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(s,0,0,n.width,n.height);s=n}return s})();
  cx.imageSmoothingQuality='high';cx.drawImage(soft,0,hor,W,lh);
  {const s=document.createElement('canvas');s.width=W;s.height=lh;const x=s.getContext('2d');for(let y=0;y<lh;y+=2){const p=y/lh;x.drawImage(sharp,0,y,W,2,(vnoise(y*.09/(.25+p),5.5)-.5)*(2+p*9),y,W,2)}x.globalCompositeOperation='destination-in';x.fillStyle=vgrad(x,0,lh,[[0,'rgba(0,0,0,.85)'],[.22,'rgba(0,0,0,.4)'],[.6,'rgba(0,0,0,.08)'],[1,'rgba(0,0,0,0)']]);x.fillRect(0,0,W,lh);cx.drawImage(s,0,hor)}
  for(let i=0;i<150;i++){const p=r()**.8,y=hor+4+p*lh,w=W*(.03+.16*r())*(.35+p),x=r()*W,g=cx.createLinearGradient(x-w,0,x+w,0),c=i%3?rgba(C.near,.20):rgba(mix(C.far,'#ffffff',.2),.05);g.addColorStop(0,rgba(C.near,0));g.addColorStop(.5,c);g.addColorStop(1,rgba(C.near,0));cx.fillStyle=g;cx.fillRect(x-w,y,2*w,1+p*1.8)}
  cx.fillStyle=vgrad(cx,hor-2,H,[[0,rgba(C.near,.30)],[.5,rgba(C.near,.46)],[1,rgba(C.near,.9)]]);cx.fillRect(0,hor,W,lh);
  finish(cx,W,H,.10,P.seed);
  const X=P.k==='week'?'Mon,Tue,Wed,Thu,Fri,Sat,Sun'.split(',').map((d,i)=>[d,(i+.5)/7]):P.k==='month'?[1,8,15,22,29].filter(d=>d<=P.n).map(d=>[String(d),(d-.5)/P.n]):P.rows.filter((_,i)=>i%2===0).map(q=>[fmtDate(dayStr(q.s),{day:undefined,year:undefined}),(q.s-P.a+q.c/2)/P.n]);
  if(!P.bare)X.forEach(([s,u])=>say(cx,s,Math.max(50,Math.min(W-50,W*u)),hor+52,28,500,'rgba(240,248,250,.9)','center'));
  if(!P.bare)colourKey(cx,W,H,st,K);return {n:K.length}}
/* Light: the body in threads of light, closest to where the work went; each spark is one set */
async function artLight(cx,W,H,st,P){
  const A=await img(),C=P.pal,V=PARTS.map(()=>0),r=rng(P.seed+11);P.L.forEach(w=>lines(w).forEach(l=>lightOf(l.n).forEach((v,j)=>{V[j]+=v*l.sets.length})));
  const box=(p,s)=>p[1].map(m=>MAP.at[m+'|'+s]).filter(q=>q&&q[2]*q[3]>5000),sum=s=>PARTS.reduce((q,p,j)=>q+(p[0]!=='Glutes'&&box(p,s).length?V[j]:0),0),s=sum('back')>sum('front')?'back':'front',mv=Math.max(1,...PARTS.map((p,j)=>box(p,s).length?V[j]:0));
  let g=cx.createRadialGradient(W*.5,H*.36,0,W*.5,H*.4,H*.72);g.addColorStop(0,rgbHex(mix(C.near,C.mid,.62)));g.addColorStop(.5,rgbHex(mix(C.near,C.mid,.24)));g.addColorStop(1,C.near);cx.fillStyle=g;cx.fillRect(0,0,W,H);
  const w=MAP.w,h=MAP.h,o=document.createElement('canvas');o.width=w;o.height=h;const c=o.getContext('2d',{willReadFrequently:true}),put=k=>{const q=MAP.at[k+'|'+s];if(!q)return null;c.clearRect(0,0,w,h);c.drawImage(A,q[0],q[1],q[2],q[3],q[4],q[5],q[2],q[3]);return c.getImageData(0,0,w,h).data};
  const B=put('base'),lum=new Float32Array(w*h),al=new Float32Array(w*h),wk=new Float32Array(w*h);for(let i=0;i<w*h;i++){al[i]=B[i*4+3]/255;lum[i]=(B[i*4]*.3+B[i*4+1]*.6+B[i*4+2]*.1)/140}
  PARTS.forEach((p,j)=>p[1].forEach(m=>{const d=put(m);if(d)for(let i=0;i<w*h;i++){const a=d[i*4+3]/255;if(a>.05){wk[i]=Math.max(wk[i],a*V[j]/mv);lum[i]=Math.max(lum[i],d[i*4]/255*a)}}}));
  let cy=0,cw=0;PARTS.forEach((p,j)=>box(p,s).forEach(q=>{const v=V[j]**1.5;cy+=(q[5]+q[3]/2)*v;cw+=v}));cy=cw?cy/cw:300;
  const wide=P.k==='year'||cy>h*.42,k=(wide?H*(st?.92:1.3):H*(st?1.12:1.72))/h,X0=W/2-w*k/2,Y0=wide?H*(st?.09:.04):Math.min(H*(st?.1:.045),Math.max(H*(st?.74:.8)-h*k*.93,H*.4-cy*k)),S=(F,x,y)=>{const i=(y|0)*w+(x|0);return x<0||y<0||x>=w||y>=h?0:F[i]};
  const dim=rgbHex(mix(C.mid,C.lit,.35));cx.globalCompositeOperation='lighter';
  for(let y=Math.max(0,Y0);y<Math.min(H,Y0+h*k);y+=7.2){const v=(y-Y0)/k;let px=null;for(let x=Math.max(0,X0);x<Math.min(W,X0+w*k);x+=3){const u=(x-X0)/k,a=S(al,u,v);if(a<.35){px=null;continue}
      const l=S(lum,u,v),t=S(wk,u,v),yy=y-(l-.35)*52,lo=H*(st?.7:.7),fade=(y>lo?Math.max(0,1-(y-lo)/(H*.2)):1)*Math.min(1,.25+y/(H*.12));
      if(px){cx.strokeStyle=rgba(t<.5?mix(dim,C.lit,t*2):mix(C.lit,C.hot,t*2-1),Math.min(1,(.10+l*l*.66)*(.55+t*.6))*fade);cx.lineWidth=1.1+l*2.1+t*1.2;cx.beginPath();cx.moveTo(px[0],px[1]);cx.lineTo(x,yy);cx.stroke()}px=[x,yy]}}
  const E=[];for(let i=0;i<9000&&E.length<1200;i++){const u=r()*w,v=r()*h,y=Y0+v*k;if(y>0&&y<H*.72&&S(al,u,v)>.5&&S(wk,u,v)>r()*.9)E.push([u,v])}
  for(let i=0;i<P.sets&&E.length;i++){const [u,v]=E[Math.floor(r()*E.length)],d=Math.pow(r(),1.5)*H*.2,dir=u<w/2?-1:1,x=X0+u*k+dir*d*(.35+r()*.9),y=Y0+v*k-d*(.3+r()*.7),z=(1.2+r()**3*4)*(P.sets<90?1.5:P.sets>700?.7:1);g=cx.createRadialGradient(x,y,0,x,y,z*4);const q=r()<.45?C.sun[1]:C.lit;g.addColorStop(0,rgba(mix(q,'#ffffff',.3),.8));g.addColorStop(.22,rgba(q,.26));g.addColorStop(1,rgba(q,0));cx.fillStyle=g;cx.beginPath();cx.arc(x,y,z*4,0,7);cx.fill()}
  cx.globalCompositeOperation='source-over';finish(cx,W,H,.10,P.seed);return {n:P.sets}}
const ROW={week:'day',month:'week',year:'month'},many=(n,s)=>`${n.toLocaleString('en-GB')} ${s}${n===1?'':'s'}`;
const dot=c=>`<i style="background:${c}"></i>`,wd3=w=>fmtDate(w.date,{weekday:'short',day:undefined,month:undefined,year:undefined}),per=P=>P.k==='week'?'this week':P.k==='month'?'this month':'this year';
/* sets by muscle group and minutes by kind of cardio, with the days they fell on */
function totals(P){const D={},add=(k,v,w,u)=>{const d=D[k]=D[k]||{k,v:0,u,days:new Set()};d.v+=v;d.days.add(wd3(w))};P.L.forEach(w=>{const l=lines(w);l.forEach(e=>{const g=muscleOf(e.n);if(g)add(g,e.sets.length,w,'set')});if(!l.length||!isStr(w))add(kindKey(w),w.min,w,'min')});return Object.values(D).sort((a,b)=>(a.u==='min')-(b.u==='min')||b.v-a.v)}
const COLS={...GC,hard:HARD,easy:EASY,soft:SOFT,str:PLAIN2},chips=A=>`<ul class="gkeys">${A.map(([c,a,b])=>`<li>${c?dot(c):''}<b>${a}</b><span>${b}</span></li>`).join('')}</ul>`;
const UNIT={week:['workout'],month:['week'],year:['month']};
const ART={peaks:{tip:P=>P.k==='year'?'A mountain per month, taller if busier':'A mountain per workout, taller if longer',n:'Peaks',draw:artPeaks,s:(o,P)=>P.k==='year'?`${many(P.L.length,'workout')}. Each mountain is a month.`:P.L.length===1?'One workout, one mountain.':`${P.L.length} mountains, one for each workout.`,
    read:P=>P.k==='year'?'<p>Each mountain is one month, from the first on the left to the last on the right. The height is the hours trained.</p>':`<p>Each mountain is one workout. ${P.k==='month'?'The first week is at the back and the last in front. Within a week, taller means longer.':'The height is the minutes, on the same scale every week, so you can compare weeks.'} Left is Monday, right is Sunday.</p>`+(P.k==='week'?chips(P.L.map(w=>['',wd3(w),`${Math.round(w.min)} min`])):'')},
  bloom:{tip:P=>P.k==='year'?'A petal per workout, longer for more time':'A petal per set, longer for more reps',n:'Bloom',draw:artBloom,s:(o,P)=>P.k==='year'?`${many(P.L.length,'petal')}, one for each workout.`:P.L.length===1?'One workout in bloom.':`${P.L.length} rings of petals, one for each workout.`,
    read:P=>P.k==='year'?'<p>Each petal is one workout, going round like a clock from the first month at the top. Longer petals are longer workouts. Hard cardio is the warmest colour.</p>':`<p>Each ring of petals is one workout, starting in the middle. Each petal is one set, and a longer petal means more reps. A workout with no sets logged gets a petal for every 4 minutes.</p>`+(P.k==='week'?chips(P.L.map(w=>{const s=lines(w).reduce((q,l)=>q+l.sets.length,0);return ['',wd3(w),s?many(s,'set'):`${Math.round(w.min)} min`]})):'')},
  trails:{tip:P=>P.k==='year'?'A trail per workout, longer for more time':'A trail per set, longer for more reps',n:'Trails',draw:artTrails,s:(o,P)=>P.k==='year'?`${many(o.n,'star trail')}, one for each workout.`:P.L.some(w=>!lines(w).length)?`${many(o.n,'star trail')} from ${many(P.L.length,'workout')}.`:`${many(o.n,'star trail')}, one for each set.`,
    read:P=>(P.k==='year'?'<p>Each star trail is one workout. Its length is the time you trained: a quarter turn is one hour. The first of the year is in the middle and the latest is at the outside. The colour is the muscle group with the most sets, or the kind of cardio.</p>':`<p>Each star trail is one set. Its length is your reps: a quarter turn is 20 reps. The first workout is in the middle and the latest is at the outside, so trails that sit together are from the same day. The colour is the muscle group.${P.L.some(w=>!lines(w).length)?' A workout with no sets logged leaves a short trail for every 4 minutes.':''}</p>`)+chips(totals(P).map(d=>[COLS[d.k],GN[d.k],d.u==='set'?many(d.v,'set'):Math.round(d.v)+' min']))},
  aurora:{tip:P=>P.k==='year'?'A colour per activity, taller for more':'A colour per activity, taller for more',n:'Aurora',draw:artAurora,s:(o,P)=>'Each colour lights up when I trained it.',
    read:P=>`<p>${P.k==='week'?'Read it from left to right, Monday to Sunday.':P.k==='month'?'Read it from left to right, from the 1st to the end of the month.':'Read it from left to right, from the first month to the last.'} Each colour is something you trained. It lights up on that day, and the height is how much you did: ${P.k==='year'?'60 sets, or 3 hours of cardio, around the same days':'20 sets, or an hour of cardio,'} gives full height. Dark sky is rest.</p>`+chips(totals(P).map(d=>[COLS[d.k],GN[d.k],`${d.u==='set'?many(d.v,'set'):Math.round(d.v)+' min'}${P.k==='week'?', '+[...d.days].join(', '):''}`]))},
  island:{tip:P=>'A hill per workout, bigger if longer',n:'Island',draw:artIsland,s:(o,P)=>P.L.length===1?'One workout, one small island.':`${P.L.length} hills, one for each workout.`,
    read:P=>`<p>Each hill is one workout, and a longer workout makes a bigger hill. So more training means more land. Each coast is the main muscle group of its workouts, or a kind of cardio, and is always on the same side. On each side, later workouts mostly lie closer to the sea.</p>`+chips(Object.entries(P.L.reduce((D,w)=>{const k=chiefOf(w);(D[k]=D[k]||[]).push(w.min);return D},{})).sort((a,b)=>b[1].length-a[1].length).map(([k,m])=>['',GN[k],`${many(m.length,'hill')}, ${Math.round(m.reduce((q,v)=>q+v,0))} min`]))},
  canyon:{tip:P=>`A summit per ${UNIT[P.k][0]}, taller for more sets`,n:'Canyon',draw:artCanyon,s:(o,P)=>o.n===1?`One summit, for one ${UNIT[P.k][0]}.`:`${o.n} summits, one for each ${UNIT[P.k][0]}.`,
    read:P=>{const D={};layersOf(P).forEach(l=>D[l.k]=(D[l.k]||0)+l.v);return `<p>Each summit is one ${UNIT[P.k][0]}, from left to right in time. Its height is the number of sets, always on the same scale. ${P.k==='week'?'':`A ${UNIT[P.k][0]} without training has no summit. `}Lower ones stand in front, so that none is hidden.</p><p>The bands in the rock run through every cliff, as in a real canyon. Each is one ${P.k==='week'?'exercise':'workout'}, with the first at the bottom. A thicker band means more sets, and 3 minutes of cardio count as one. The colour is the ${P.k==='week'?'muscle group':'main muscle group'}. The far rim is only scenery.</p>`+chips(towersOf(P).map(t=>['',t.t,many(Math.round(t.v),'set')]))+chips(Object.entries(D).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[STONE[k],GN[k],many(Math.round(v),'set')]))}},
  light:{tip:P=>P.k==='year'?'The brightest muscles did the most sets':'The brightest muscles did the most sets',n:'Light',draw:artLight,ok:P=>P.sets>0,s:(o,P)=>`${many(P.sets,'spark')}, one for each set.`,
    read:P=>{const V=PARTS.map(p=>[p[0],0]);P.L.forEach(w=>lines(w).forEach(l=>lightOf(l.n).forEach((v,j)=>V[j][1]+=v*l.sets.length)));return `<p>The glow follows the number of sets: the brightest muscle did the most ${per(P)}, and one with half the sets glows half as much. Each spark is one set.</p>`+chips(V.filter(v=>v[1]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(v=>['',v[0],`${+v[1].toFixed(1)} sets`]))}}};
/* the shapes a picture can have. Without words it is a wallpaper: the tall one then takes the shape of a phone screen, and more pixels */
const SHAPE=(f,bare)=>f==='wide'?[1920,1080,4/3]:f==='story'?bare?[1080,2340,1.2]:[1080,1920,1]:[1080,1350,bare?1.2:1];
async function paintArt(k,f,P,z,bare){f=f===true?'story':f||'post';const [W,H,q]=SHAPE(f,bare),st=f==='story',cv=document.createElement('canvas');z=z||q;cv.width=Math.round(W*z);cv.height=Math.round(H*z);P={...P,stop:P.stop,bare:!!bare};const cx=cv.getContext('2d');cx.scale(z,z);cx.imageSmoothingQuality='high';const o=await ART[k].draw(cx,W,H,st,P);cx.globalCompositeOperation='source-over';cx.globalAlpha=1;if(bare)return cv;
  const y=H-(st?270:f==='wide'?72:84);cx.fillStyle=vgrad(cx,y-330,y+60,[[0,rgba(P.pal.near,0)],[.62,rgba(P.pal.near,k==='peaks'?.5:k==='aurora'?.25:k==='island'||k==='canyon'?.12:.72)],[1,rgba(P.pal.near,k==='island'||k==='canyon'?.4:.94)]]);cx.fillRect(0,y-330,W,H);
  say(cx,ART[k].s(o,P),72,y,34,400,'rgba(226,236,236,.88)');say(cx,P.t,68,y-62,88,300,'#ffffff');say(cx,'FitAss',W-72,y,30,600,P.pal.rim,'right');return cv}

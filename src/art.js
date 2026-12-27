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
function period(k,id){let a,n,rows=[],M=[],t,i;
  if(k==='week'){a=id;n=7;t=span(a,a+6);i=Math.round((a-4)/7);for(let d=0;d<7;d++)rows.push([a+d,1])}
  else{const [y,m]=id.split('-').map(Number);
    if(k==='month'){a=dayNo(id+'-01');n=new Date(Date.UTC(y,m,0)).getUTCDate();t=fmtDate(id+'-01',{day:undefined,month:'long'});i=y*12+m;for(let d=mon0(a);d<a+n;d+=7){const s=Math.max(a,d);rows.push([s,Math.min(a+n,d+7)-s])}}
    else{for(let j=11;j>=0;j--)M.push(new Date(Date.UTC(y,m-1-j,1)).toISOString().slice(0,7));a=dayNo(M[0]+'-01');M.forEach(x=>{const [p,q]=x.split('-').map(Number);rows.push([dayNo(x+'-01'),new Date(Date.UTC(p,q,0)).getUTCDate()])});n=rows[11][0]+rows[11][1]-a;t='My year';i=0}}
  const L=wo.filter(w=>{const d=dn(w);return d>=a&&d<a+n});
  return {k,id,a,n,M,t,L,seed:a*31+n,pal:PAL[((i*(k==='month'?3:1))%8+8)%8],rows:rows.map(([s,c])=>({s,c,L:L.filter(w=>dn(w)>=s&&dn(w)<s+c)})),sets:L.reduce((q,w)=>q+lines(w).reduce((x,l)=>x+l.sets.length,0),0),min:L.reduce((q,w)=>q+w.min,0)}}
/* eight moods, so that no two weeks in a row look alike */
const PAL=[
  {sky:['#071318','#12363d','#3d6b68','#e39a78','#ffc79a'],sun:['#fff0d2','#ff9d7c'],far:'#8fae9f',mid:'#2c6e6e',near:'#061418',rim:'#ffc096',hot:'#ffa070',lit:'#5fe3c4'},
  {sky:['#140f2b','#46285c','#9d4f78','#f2937f','#ffd3a6'],sun:['#fff3da','#ff8f86'],far:'#cf96a4',mid:'#67456f',near:'#130c20',rim:'#ffcaa6',hot:'#ffb08a',lit:'#e58ac0'},
  {sky:['#040b18','#0b2440','#1c4f74','#5fa6b8','#cdeee6'],sun:['#ffffff','#cfe6ee'],far:'#a9cfd4',mid:'#33698a',near:'#050f1c',rim:'#e4fbf7',hot:'#f1fff4',lit:'#5fb9ea'},
  {sky:['#150910','#43161f','#93323a','#f2733f','#ffc870'],sun:['#fff2bf','#ff7a3c'],far:'#de9168',mid:'#793138',near:'#13070b',rim:'#ffd592',hot:'#ffd27a',lit:'#f0604a'},
  {sky:['#090a22','#232458','#57499b','#b886c9','#ffd4de'],sun:['#fff5fb','#f0a6d0'],far:'#b9a3d4',mid:'#4f4b94',near:'#0a0a20',rim:'#ffd9ea',hot:'#ffbfdc',lit:'#8f86f5'},
  {sky:['#0b1712','#1d4132','#63854f','#e0b862','#ffeaae'],sun:['#fffce4','#ffc14f'],far:'#b0bb80',mid:'#3a6a4e',near:'#06110c',rim:'#ffeaa6',hot:'#ffd76a',lit:'#6fcf83'},
  {sky:['#041c26','#0a4657','#159295','#7fe0c4','#efffe2'],sun:['#ffffff','#c8ffe0'],far:'#93dcc9',mid:'#1c8089',near:'#03141a',rim:'#efffe0',hot:'#e6ffb8',lit:'#3fd9d0'},
  {sky:['#08070f','#1a182b','#3a2b48','#7f4056','#df6c6c'],sun:['#ffdfd0','#ef5a54'],far:'#93607a',mid:'#3f2d4c',near:'#07060c',rim:'#ffa494',hot:'#ff8f7a',lit:'#b765b0'}];
const GC={chest:'#ff8a75',back:'#5fb0ff',shoulders:'#b79bff',arms:'#54dfc0',legs:'#ffb35c',core:'#ffe48f'},HARD='#ff6b8b',EASY='#9cd3ff',SOFT='#cdb8ff';
const GN={chest:'Chest',back:'Back',shoulders:'Shoulders',arms:'Arms',legs:'Legs',core:'Core',hard:'Hard cardio',easy:'Easy cardio',soft:'Yoga and other'};
const kindCol=w=>isHard(w)?HARD:isStr(w)?GC.arms:w.kind==='Easy cardio'?EASY:SOFT;
const ramp3=(P,t)=>t<.5?rgbHex(mix(P.far,P.mid,t*2)):rgbHex(mix(P.mid,P.near,t*2-1)),rgbHex=c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');
function stars(cx,W,H,n,r,c){for(let i=0;i<n;i++){const x=r()*W,y=r()**1.3*H,s=.8+r()**4*2.6;cx.globalAlpha=(.35+r()*.65)*(1-y/H);cx.fillStyle=c||'#f1fffa';cx.beginPath();cx.arc(x,y,s,0,7);cx.fill()}cx.globalAlpha=1}
const vgrad=(cx,y0,y1,S)=>{const g=cx.createLinearGradient(0,y0,0,y1);S.forEach(([p,c])=>g.addColorStop(p,c));return g};
/* Peaks: one ridge a day, week or month */
function artRange(cx,W,H,st,P){
  if(P.k!=='year')return artMassif(cx,W,H,st,P);
  const r=rng(P.seed),C=P.pal,hor=H*.4,N=360,wk=P.k==='week';
  const prof=P.rows.filter(x=>P.k!=='year'||x.L.length).map(x=>{const E=[];x.L.forEach((w,q)=>{const l=lines(w);
      if(wk){const off=x.L.length>1?(q-(x.L.length-1)/2)*.3:0;if(l.length>1){const av=l.reduce((s,e)=>s+e.sets.length,0)/l.length;l.forEach((e,i)=>E.push([.12+.76*(i+.5)/l.length+off*.4,w.min*(.45+.55*e.sets.length/av)*(.8+.2*Math.sin(i*2.4)),.045]))}else E.push([Math.max(.15,Math.min(.85,(hourOf(w)-5)/18)),w.min,.12])}
      else E.push([(dn(w)-x.s+(P.k==='month'?(new Date(x.s*DAY).getUTCDay()+6)%7:0)+.5+(P.k==='month'?0:1))/(P.k==='month'?7:x.c+3),w.min,P.k==='month'?.055:1.15/(x.c+3)])});
    const F=[];for(let i=0;i<N;i++){const u=i/(N-1);let v=0;for(const [c,h,s] of E){const d=Math.abs(u-c);v+=h*(.75*Math.exp(-d/s)+.25*Math.exp(-d*d/(s*s*7)))}F.push(v)}return F}),K=prof.length,top=Math.max(...prof.flat(),20);
  let bx=.5;prof.forEach(F=>F.forEach((v,j)=>{if(v===top)bx=j/(N-1)}));
  cx.fillStyle=vgrad(cx,0,hor*1.25,[0,.45,.75,.92,1].map((p,i)=>[p,C.sky[i]]));cx.fillRect(0,0,W,H);stars(cx,W,hor*.8,P.k==='year'?P.L.filter(isStr).length:Math.max(12,Math.min(260,P.sets)),r);
  const sx=W*Math.max(.18,Math.min(.82,bx)),hrs=P.min/60,sr=W*(P.k==='year'?.115:.075+.075*Math.min(1,hrs/(wk?7:22))),sy=hor*(wk?.72:.8)-(wk?r()*H*.05:0);let g=cx.createRadialGradient(sx,sy,sr*.4,sx,sy,W*.75);g.addColorStop(0,rgba(C.sun[1],.62));g.addColorStop(.2,rgba(C.sun[1],.2));g.addColorStop(.5,rgba(C.sun[1],.06));g.addColorStop(1,rgba(C.sun[1],0));
  cx.globalCompositeOperation='screen';cx.fillStyle=g;cx.fillRect(0,0,W,H);cx.globalCompositeOperation='source-over';cx.fillStyle=vgrad(cx,sy-sr,sy+sr,[[0,C.sun[0]],[1,C.sun[1]]]);cx.beginPath();cx.arc(sx,sy,sr,0,7);cx.fill();
  const y0=hor*1.02,y1=H*(st?.86:.9);
  prof.forEach((F,i)=>{const t=K>1?i/(K-1):1,base=y0+(y1-y0)*Math.pow(t,1.25),amp=H*((wk?.15:.125)+.12*t),q=rng(P.seed+100+i*17),oct=[...Array(6)].map((_,o)=>[2.2*2**o,q()*9,q()*9]);
    const Q=F.map((v,j)=>{const u=j/(N-1);let n=0;oct.forEach(([f,a,b],o)=>{n+=(1-Math.abs(Math.sin(u*f*Math.PI+a)+.5*Math.sin(u*f*2.3+b))/1.2)/2**(o*.92)});const h=v/top;return [u*W,base-amp*(Math.pow(h,.8)+n*(.05+.24*Math.sqrt(h))+.05*Math.sin(u*5+i))]});
    const c=ramp3(C,t);cx.beginPath();cx.moveTo(0,H);Q.forEach(p=>cx.lineTo(p[0],p[1]));cx.lineTo(W,H);cx.closePath();
    const yT=Math.min(...Q.map(p=>p[1]));cx.fillStyle=vgrad(cx,yT,base+H*.12,[[0,c],[1,rgba(mix(c,C.far,.4*(1-t)),1)]]);cx.fill();cx.save();cx.clip();
    /* light falls down the faces turned to the sun */
    for(let j=2;j<N;j+=2){const [x,y]=Q[j],[px,py]=Q[j-2],sl=(py-y)*Math.sign(sx-x+1e-6),f=sl<0?Math.min(1,-sl/7):0,d=1-Math.min(1,Math.abs(x-sx)/(W*.9));if(f*d<.03)continue;const ln=amp*(.16+.3*f),dir=x<sx?-1:1,lg=cx.createLinearGradient(x,y,x+dir*ln*.25,y+ln);lg.addColorStop(0,rgba(C.rim,.42*f*d*(1-.45*t)));lg.addColorStop(1,rgba(C.rim,0));cx.fillStyle=lg;cx.beginPath();cx.moveTo(px-.5,py);cx.lineTo(x+.5,y);cx.lineTo(x+.5+dir*ln*.25,y+ln);cx.lineTo(px-.5+dir*ln*.25,py+ln);cx.fill()}
    cx.lineWidth=1.3+2.2*t;for(let j=1;j<N;j++){const [x,y]=Q[j],[px,py]=Q[j-1],sl=(py-y)*Math.sign(sx-x+1e-6),f=sl<0?Math.min(1,-sl/2.2):0,d=1-Math.min(1,Math.abs(x-sx)/(W*.8));cx.strokeStyle=rgba(C.rim,(.1+.9*f*d)*(1-.35*t));cx.beginPath();cx.moveTo(px,py);cx.lineTo(x,y);cx.stroke()}
    cx.restore();if(i<K-1){cx.fillStyle=vgrad(cx,base-amp*.1,base+H*.07,[[0,rgba(C.far,0)],[1,rgba(C.far,.4*(1-t))]]);cx.fillRect(0,base-amp*.1,W,H)}});
  return {}}
/* Week and month: a mountain for each workout, left to right from Monday to Sunday, as high as the workout was long, with a spur for each exercise. The far hills are scenery */
function ridge(A,r,rough,n){let P=A;for(let k=0;k<n;k++){const Q=[P[0]];for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);Q.push([(a[0]+b[0])/2+(r()-.5)*l*rough*.35,(a[1]+b[1])/2+(r()-.5)*l*rough],b)}P=Q}return P}
function mountain(cx,X,B,h,w,C,col,sx,r,n,haze,W){
  const e=(r()-.5)*.22,L=[[X-w*(1+e),B],[X-w*(.60+.08*r()),B-h*(.27+.1*r())],[X-w*(.27+.06*r()),B-h*(.60+.1*r())],[X,B-h]],R=[[X,B-h],[X+w*(.22+.07*r()),B-h*(.64+.1*r())],[X+w*(.55+.1*r()),B-h*(.27+.12*r())],[X+w*(1-e),B]],l=ridge(L,r,.3,5),q=ridge(R,r,.3,5),s=sx>=X?1:-1,fill=()=>{cx.beginPath();l.forEach((p,i)=>cx[i?'lineTo':'moveTo'](p[0],p[1]));q.forEach(p=>cx.lineTo(p[0],p[1]));cx.closePath()};
  fill();cx.fillStyle=vgrad(cx,B-h,B,[[0,col],[.5,col],[.74,rgba(mix(col,C.far,haze*.8),.96)],[1,rgba(mix(col,C.far,haze),0)]]);cx.fill();cx.save();fill();cx.clip();
  /* a ridge line wanders down from a point; the side towards the sun is lit */
  const down=(x,y,len,lean,k)=>{const P=[[x,y]];let d=1;for(let i=1;i<=k;i++){const f=i/k;P.push([x+lean*len*f+d*len*.10*(.4+f)*(.5+r()),y+len*f]);d=-d}return ridge(P,r,.22,2)};
  const face=side=>side>0?q:[...l].reverse(),main=down(X,B-h,h*1.02,-s*.10+(r()-.5)*.12,6);
  cx.beginPath();face(s).forEach((p,i)=>cx[i?'lineTo':'moveTo'](p[0],p[1]));[...main].reverse().forEach(p=>cx.lineTo(p[0],p[1]));cx.closePath();cx.fillStyle=vgrad(cx,B-h,B,[[0,rgba(C.rim,.86)],[.22,rgba(C.rim,.52)],[.6,rgba(C.rim,.16)],[1,rgba(C.rim,.0)]]);cx.fill();
  const spur=(x,y,len,dir,c,a)=>{const p=down(x,y,len,dir*(.18+.2*r()),4),o=down(x,y,len*1.02,dir*(.62+.3*r()),4);cx.beginPath();p.forEach((v,i)=>cx[i?'lineTo':'moveTo'](v[0],v[1]));o.reverse().forEach(v=>cx.lineTo(v[0],v[1]));cx.closePath();cx.fillStyle=vgrad(cx,y,y+len,[[0,rgba(c,a)],[.5,rgba(c,a*.5)],[1,rgba(c,0)]]);cx.fill()};
  const m=Math.max(3,Math.min(14,n));for(let i=0;i<m;i++){const lit=i%2===0,E=lit?face(s):face(-s),p=E[Math.floor(E.length*(.05+.72*(i+.4*r())/m))],g=main[Math.floor(main.length*(.06+.6*i/m))],from=i%3===2?g:p,len=h*(.2+.3*r());spur(from[0],from[1],len,lit?-s*.2:s,lit?col:C.rim,lit?.72:.34)}
  cx.lineWidth=Math.max(1.2,h*.0045);cx.lineJoin='round';cx.strokeStyle=vgrad(cx,B-h,B,[[0,rgba(C.rim,.95)],[.5,rgba(C.rim,.3)],[1,rgba(C.rim,0)]]);cx.beginPath();face(s).forEach((p,i)=>cx[i?'lineTo':'moveTo'](p[0],p[1]));cx.stroke();cx.restore()}
function hills(cx,W,H,b,am,col,r,tr){const o=[...Array(7)].map((_,i)=>[1.1*1.95**i,r()*9]);const Y=[];cx.beginPath();cx.moveTo(-4,H);for(let x=0;x<=W;x+=3){let v=0;o.forEach(([f,a],i)=>v+=(1-Math.abs(Math.sin(x/W*f*2+a)))/1.85**i);Y.push([x,b-am*v*.6]);cx.lineTo(x,b-am*v*.6)}cx.lineTo(W+4,H);cx.closePath();cx.fillStyle=col;cx.fill();
  if(tr)Y.forEach(([x,y])=>{if(r()<tr){const h=16+r()**2*66,wd=h*.2;cx.beginPath();for(let k=0;k<4;k++){const yy=y+4-h*k/4.4,ww=wd*(1-k*.22);cx.moveTo(x-ww,yy);cx.lineTo(x,yy-h*.42);cx.lineTo(x+ww,yy)}cx.fill()}})}
function artMassif(cx,W,H,st,P){
  const r=rng(P.seed),C=P.pal,wk=P.k==='week',hor=H*(st?.5:.52),n=P.L.length,mx=Math.max(...P.L.map(w=>w.min),wk?45:40),col=w=>(new Date(dn(w)*DAY).getUTCDay()+6)%7;
  cx.fillStyle=vgrad(cx,0,hor*1.12,[0,.42,.72,.9,1].map((p,i)=>[p,C.sky[i]]));cx.fillRect(0,0,W,H);stars(cx,W,hor*.8,150,r);
  const M=P.L.map((w,i)=>{const same=P.L.filter(x=>x.date===w.date),k=same.indexOf(w),u=wk&&n===1?.5:(col(w)+.5+(same.length>1?(k-(same.length-1)/2)*.5:0))/7,row=wk?i:P.rows.findIndex(x=>x.L.includes(w)),R=wk?n:P.rows.length,f=R>1?row/(R-1):.6;
    return {w,x:W*(.1+.8*u),f,row,h:H*(wk?.40:.20)*(.42+.58*Math.pow(w.min/mx,.9))*(wk?1-.1*f:.8+.35*f),b:H*(wk?(st?.62:.66)+.14*f:(st?.50:.53)+.29*f),n:lines(w).length||3}});
  /* in a week every summit is measured from one level, so the longest workout is the highest whatever its depth */
  if(wk)M.forEach(m=>{m.h=m.b-(H*(st?.62:.66)-H*.41*(.4+.6*Math.pow(m.w.min/mx,.9)))});
  /* the sun stands in the widest gap in the sky */
  let sx=W*.72,best=-1;for(let u=.2;u<=.81;u+=.03){const g=Math.min(...M.map(m=>Math.abs(m.x-W*u)/W+(m.b-m.h)/H*.5),9);if(g>best){best=g;sx=W*u}}
  const sr=W*(.075+.05*Math.min(1,P.min/60/(wk?6:22))),sy=hor*(.50+.1*r());let g=cx.createRadialGradient(sx,sy,sr*.4,sx,sy,W*.75);g.addColorStop(0,rgba(C.sun[1],.62));g.addColorStop(.2,rgba(C.sun[1],.2));g.addColorStop(.5,rgba(C.sun[1],.06));g.addColorStop(1,rgba(C.sun[1],0));cx.globalCompositeOperation='screen';cx.fillStyle=g;cx.fillRect(0,0,W,H);cx.globalCompositeOperation='source-over';cx.fillStyle=vgrad(cx,sy-sr,sy+sr,[[0,C.sun[0]],[1,C.sun[1]]]);cx.beginPath();cx.arc(sx,sy,sr,0,7);cx.fill();
  hills(cx,W,H,hor+H*.03,H*.085,rgbHex(mix(C.far,C.sky[3],.45)),r);hills(cx,W,H,hor+H*.07,H*.07,rgbHex(mix(C.far,C.mid,.2)),r);
  const mist=(y,a)=>{cx.fillStyle=vgrad(cx,y-H*.13,y+H*.02,[[0,rgba(C.far,0)],[1,rgba(C.far,a)]]);cx.fillRect(0,y-H*.13,W,H)};mist(hor+H*.1,.35);
  const rows=[...new Set(M.map(m=>m.row))].sort((a,b)=>a-b);rows.forEach(q=>{const A=M.filter(m=>m.row===q).sort((a,b)=>b.h-a.h),f=A[0].f;A.forEach(m=>{const c=ramp3(C,wk?.22+.5*f:.12+.62*f);mountain(cx,m.x,m.b,m.h,m.h*(wk?.82:.88)+W*.02,C,c,sx,rng(P.seed+dn(m.w)*3+m.w.min*7|0),m.n,.55*(1-f*.6),W)});mist(A[0].b,(wk?.34:.26)*(1-.65*f))});
  const fb=H*(st?.80:.85);hills(cx,W,H,fb,H*.035,rgbHex(mix(C.near,C.mid,.38)),r,.35);hills(cx,W,H,fb+H*.045,H*.03,rgbHex(mix(C.near,C.mid,.1)),r,.5);
  if(wk)M.filter(m=>!M.some(o=>o.w.date===m.w.date&&(o.b-o.h<m.b-m.h||o.b-o.h===m.b-m.h&&M.indexOf(o)<M.indexOf(m)))).forEach(m=>{const s=fmtDate(m.w.date,{weekday:'short',day:undefined,month:undefined,year:undefined});say(cx,s,m.x,m.b-m.h-20,26,500,rgba(mix(C.sun[0],'#ffffff',.4),.92),'center')});return {n}}
/* Bloom: one flower of fine threads. Week and month: a ring of petals for each workout, a petal for each set (or four minutes of cardio). Year: a petal for each workout */
function silk(cx,len,wd,bend,n,c0,c1,a){ // one petal, drawn as n threads from edge to edge
  const g=cx.createLinearGradient(0,0,len,0);g.addColorStop(0,rgba(c0,0));g.addColorStop(.18,rgba(c0,a*.35));g.addColorStop(.7,rgba(c1,a*.8));g.addColorStop(1,rgba(mix(c1,'#ffffff',.45),a));cx.strokeStyle=g;
  for(let i=0;i<n;i++){const s=i/(n-1)*2-1,e=Math.abs(s);cx.globalAlpha=.45+.55*e**4;cx.beginPath();cx.moveTo(0,0);cx.bezierCurveTo(len*.3,wd*s*.55,len*.72,wd*s*1.25+bend*len*.4,len,bend*len);cx.stroke()}cx.globalAlpha=1}
function artBloom(cx,W,H,st,P){
  const r=rng(P.seed+5),C=P.pal,X=W/2,Y=H*(st?.41:.415),R=W*.47,yr=P.k==='year',T=x=>x<.5?mix(C.hot,C.lit,x*2):mix(C.lit,rgbHex(mix(C.far,C.sky[2],.35)),x*2-1);
  let g=cx.createRadialGradient(X,Y,0,X,Y,H*.7);g.addColorStop(0,rgbHex(mix(C.near,C.mid,.6)));g.addColorStop(.45,rgbHex(mix(C.near,C.sky[1],.7)));g.addColorStop(1,C.near);cx.fillStyle=g;cx.fillRect(0,0,W,H);
  cx.globalCompositeOperation='lighter';cx.lineCap='round';const n=P.L.length,mx=Math.max(...P.L.map(w=>w.min),30);
  if(yr){const O=[...P.L].sort((a,b)=>b.min-a.min);O.forEach(w=>{const f=(dn(w)-P.a+hourOf(w)/24)/P.n,len=R*(.3+.7*Math.pow(w.min/mx,.55)),c=isHard(w)?rgbHex(mix(C.hot,'#ff6a5a',.35)):isStr(w)?C.lit:'#6fb4ff';cx.save();cx.translate(X,Y);cx.rotate(f*Math.PI*2-Math.PI/2);cx.lineWidth=.9;silk(cx,len,len*.16,.2,13,c,c,.3);cx.restore()})}
  else{const L=P.L.map((w,i)=>{const s=lines(w).reduce((q,l)=>q+l.sets.length,0),m=n>1?i/(n-1):1;return {w,i,m,p:Math.max(5,Math.min(36,s||Math.round(w.min/4))),len:R*(n===1?1:(.36+.64*Math.pow(m,.85)))*(.86+.14*Math.sqrt(w.min/mx))}});
    const tot=L.reduce((q,l)=>q+l.p,0);let ph=r()*7;L.reverse().forEach(l=>{ph+=2.39996;const th=Math.max(9,Math.min(34,Math.round(1500/tot))),wd=l.len*Math.min(.62,2.5/l.p),bend=(l.i%2?1:-1)*(.1+.18*r()),c0=rgbHex(T(Math.max(0,l.m-.18))),c1=rgbHex(isHard(l.w)?mix(C.hot,'#ff6a5a',.3):T(l.m)),al=Math.min(.62,.24+7/Math.sqrt(tot*th));
      for(let k=0;k<l.p;k++){cx.save();cx.translate(X,Y);cx.rotate(ph+k/l.p*Math.PI*2);cx.lineWidth=n>12?.8:1.15;silk(cx,l.len*(.96+.04*r()),wd,bend,th,c0,c1,al*(n>12?.7:1));cx.restore()}})}
  g=cx.createRadialGradient(X,Y,0,X,Y,R*.34);g.addColorStop(0,rgba(C.sun[0],.95));g.addColorStop(.12,rgba(C.sun[1],.5));g.addColorStop(1,rgba(C.sun[1],0));cx.fillStyle=g;cx.beginPath();cx.arc(X,Y,R*.34,0,7);cx.fill();
  for(let i=0;i<70;i++){const a=r()*7,d=R*(.2+r()*1.15),x=X+d*Math.cos(a),y=Y+d*Math.sin(a),z=.8+r()**3*2.6;g=cx.createRadialGradient(x,y,0,x,y,z*4);g.addColorStop(0,rgba(C.sun[0],.8));g.addColorStop(.3,rgba(C.sun[1],.3));g.addColorStop(1,rgba(C.sun[1],0));cx.fillStyle=g;cx.fillRect(x-z*4,y-z*4,z*8,z*8)}
  cx.globalCompositeOperation='source-over';return {n}}
/* Trails: stars turning through the night. A trail for each set, or for every four minutes of cardio; each day has its own band and its own start */
function artTrails(cx,W,H,st,P){
  const r=rng(P.seed+9),C=P.pal,hor=H*(st?.74:.8),X=W*(.3+.4*r()),Y=H*(.30+.12*r()),Rm=Math.hypot(Math.max(X,W-X),hor-Y)*1.02;
  cx.fillStyle=vgrad(cx,0,hor,[[0,C.near],[.42,rgbHex(mix(C.near,C.sky[1],.85))],[.78,rgbHex(mix(C.sky[1],C.sky[2],.8))],[.93,rgbHex(mix(C.sky[2],C.sky[3],.62))],[1,rgbHex(mix(C.sky[3],C.sky[4],.3))]]);cx.fillRect(0,0,W,H);
  const A=[];P.L.forEach(w=>{const l=lines(w),day=dn(w)-P.a,c=isHard(w)?rgbHex(mix(C.hot,'#ff7a6a',.35)):null;if(l.length)l.forEach((e,q)=>e.sets.forEach(s=>A.push({day,len:Math.min(30,parseInt(s)||10)/12,c,q})));else for(let i=0;i<Math.max(2,Math.round(w.min/4));i++)A.push({day,len:.75+r()*.5,c:c||C.far,q:i})});
  const N=A.length,lw=Math.max(.7,Math.min(4.2,W*.17/Math.sqrt(N*20)*1.25));cx.globalCompositeOperation='lighter';cx.lineCap='butt';const den=N>800?.5:1;
  A.forEach((a,i)=>{const R=Rm*(.045+.955*Math.pow((i+.5+(r()-.5)*.8)/N,.62)),s=a.day*2.39996+a.q*.16+r()*.5,L=Math.min(5.4,(1.0+1.25*a.len)*(.8+.5*r())),k=r(),col=a.c||rgbHex(k<.5?mix(C.sun[0],C.lit,k*1.5):mix(C.lit,C.hot,(k-.5)*2)),w=lw*(.55+r()*.9),n=22,al=(.4+.5*r())*den;
    for(let j=0;j<n;j++){cx.strokeStyle=rgba(col,al*Math.pow((j+1)/n,1.5));cx.lineWidth=w*(.5+.5*j/n);cx.beginPath();cx.arc(X,Y,R,s+L*j/n,s+L*(j+1)/n);cx.stroke()}
    const x=X+R*Math.cos(s+L),y=Y+R*Math.sin(s+L),z=w*3.4,g=cx.createRadialGradient(x,y,0,x,y,z);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.25,rgba(col,.55));g.addColorStop(1,rgba(col,0));cx.fillStyle=g;cx.beginPath();cx.arc(x,y,z,0,7);cx.fill()});
  cx.globalCompositeOperation='source-over';
  const hill=(b,am,col,q)=>{const o=[...Array(7)].map((_,i)=>[1.3*1.9**i,q()*9]);cx.beginPath();cx.moveTo(0,H);for(let x=0;x<=W;x+=3){let v=0;o.forEach(([f,a],i)=>v+=(1-Math.abs(Math.sin(x/W*f*2+a)))/1.8**i);cx.lineTo(x,b-am*v)}cx.lineTo(W,H);cx.closePath();cx.fillStyle=col;cx.fill()};
  hill(hor+H*.03,H*.05,rgbHex(mix(C.near,C.mid,.5)),rng(P.seed+1));hill(hor+H*.075,H*.05,rgbHex(mix(C.near,C.mid,.16)),rng(P.seed+2));return {n:N}}
/* Aurora: a curtain of light for each muscle group and kind of cardio, brightest on the days it was trained */
function artAurora(cx,W,H,st,P){
  const r=rng(P.seed+13),C=P.pal,hor=H*(st?.66:.68),T=document.createElement('canvas');T.width=W;T.height=Math.ceil(hor);const c=T.getContext('2d');
  c.fillStyle=vgrad(c,0,hor,[[0,rgbHex(mix(C.near,'#02040a',.4))],[.6,rgbHex(mix(C.near,C.sky[1],.7))],[1,rgbHex(mix(C.sky[1],C.mid,.55))]]);c.fillRect(0,0,W,hor);stars(c,W,hor,260,r);
  const D={};P.L.forEach(w=>{const x=(dn(w)-P.a+.5)/P.n,l=lines(w),add=(k,v)=>(D[k]=D[k]||[]).push([x,v]);l.forEach(e=>{const g=muscleOf(e.n);if(g)add(g,e.sets.length)});if(!l.length||!isStr(w))add(isHard(w)?'hard':isStr(w)?'arms':w.kind==='Easy cardio'?'easy':'soft',w.min/4)});
  const COL={...GC,hard:HARD,easy:EASY,soft:SOFT},K=Object.keys(D).sort((a,b)=>D[b].reduce((s,q)=>s+q[1],0)-D[a].reduce((s,q)=>s+q[1],0)),sg=P.k==='week'?.047:P.k==='month'?.04:.02;c.globalCompositeOperation='screen';
  const I=K.map(k=>{const A=[];for(let i=0;i<=180;i++){let v=0;D[k].forEach(([x,q])=>{v+=q*Math.exp(-(((i/180-x)/sg)**2)/2)});A.push(v)}return A}),mx=Math.max(...I.flat(),1);
  K.forEach((k,j)=>{const col=COL[k],a=r()*9,b=r()*9,f=1.1+r()*1.5,y0=hor*(.5+.34*((j*.618+r()*.2)%1)),am=hor*(.05+.07*r());let nz=0;
    for(let x=-8;x<W+8;x+=3){const u=x/W,y=y0+am*Math.sin(u*f*6.28+a)+am*.4*Math.sin(u*f*15+b),i=Math.max(0,Math.min(180,u*180)),v=Math.pow(I[j][Math.floor(i)]/mx,.62);nz=nz*.72+r()*.28;const e=(v<.04?0:v)*(.62+1.0*Math.abs(nz-.5)*2+.25*Math.sin(u*90+a)),h=hor*(.13+.5*v)*(.75+nz*.6);if(e<.02)continue;
      const g=c.createLinearGradient(0,y-h,0,y+hor*.035);g.addColorStop(0,rgba(col,0));g.addColorStop(.5,rgba(col,.2*e));g.addColorStop(.9,rgba(col,.46*e));g.addColorStop(.955,rgba(mix(col,'#ffffff',.22),.6*e));g.addColorStop(1,rgba(col,0));c.fillStyle=g;c.fillRect(x,y-h,4.4,h+hor*.035)}});
  P.L.filter(isHard).slice(0,40).forEach(w=>{const x=(dn(w)-P.a+.5)/P.n*W,y=hor*(.04+r()*.3),l=60+w.min*2;const g=c.createLinearGradient(x,y,x-l,y-l*.42);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');c.strokeStyle=g;c.lineWidth=2.6;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x-l,y-l*.42);c.stroke()});
  c.globalCompositeOperation='source-over';
  const hill=(b,am,col,s,tr)=>{const q=rng(P.seed+s),o=[...Array(5)].map((_,i)=>[1.6*2**i,q()*9]);c.fillStyle=col;c.beginPath();c.moveTo(0,hor);const y=[];for(let x=0;x<=W;x+=4){let n=0;o.forEach(([f,a],i)=>n+=Math.sin(x/W*f*4+a)/2**i);const v=b-am*(.6+n*.45);y.push([x,v]);c.lineTo(x,v)}c.lineTo(W,hor);c.fill();if(tr)y.forEach(([x,v],i)=>{if(q()<.62){const h=14+q()**2*62,wd=h*.2;c.beginPath();for(let k=0;k<4;k++){const yy=v+4-h*k/4.4,ww=wd*(1-k*.22);c.moveTo(x-ww,yy);c.lineTo(x,yy-h*.42);c.lineTo(x+ww,yy)}c.fill()}})};
  hill(hor-H*.012,H*.055,rgbHex(mix(C.near,C.mid,.32)),3);hill(hor+2,H*.018,rgbHex(mix(C.near,'#000000',.35)),4,true);
  cx.drawImage(T,0,0);const lh=H-hor;for(let y=0;y<lh;y+=2){const p=y/lh,sy=Math.max(0,hor-2-y*1.35),sw=Math.sin(y*.32/(.35+p)+r()*.5)*(1+p*13);cx.globalAlpha=.74*(1-p*.72);cx.drawImage(T,0,sy,W,2,sw-14,hor+y,W+28,2.4)}cx.globalAlpha=1;
  cx.fillStyle=vgrad(cx,hor-2,H,[[0,rgba(C.near,.1)],[1,rgba(C.near,.8)]]);cx.globalCompositeOperation='multiply';cx.fillRect(0,hor,W,lh);cx.globalCompositeOperation='source-over';
  const X=P.k==='week'?'Mon,Tue,Wed,Thu,Fri,Sat,Sun'.split(',').map((d,i)=>[d,(i+.5)/7]):P.k==='month'?[1,8,15,22,29].filter(d=>d<=P.n).map(d=>[String(d),(d-.5)/P.n]):P.rows.filter((_,i)=>i%2===0).map(q=>[fmtDate(dayStr(q.s),{day:undefined,year:undefined}),(q.s-P.a+q.c/2)/P.n]);
  X.forEach(([s,u])=>say(cx,s,Math.max(50,Math.min(W-50,W*u)),hor+52,28,500,'rgba(240,248,250,.9)','center'));
  /* names beside their colours */
  let kx=72,ky=H-(st?270:84)-(K.length>5?232:186);cx.font=`400 30px ${FONT}`;K.slice(0,9).forEach(k=>{const w=cx.measureText(GN[k]).width+64;if(kx+w>W-40){kx=72;ky+=46}cx.fillStyle=COL[k];cx.beginPath();cx.arc(kx+9,ky-10,9,0,7);cx.fill();say(cx,GN[k],kx+28,ky,30,400,'rgba(240,248,250,.92)');kx+=w});return {n:K.length}}
/* Light: the body in threads of light, closest to where the work went; each spark is one set */
async function artLight(cx,W,H,st,P){
  const A=await img(),C=P.pal,V=PARTS.map(()=>0),r=rng(P.seed+11);P.L.forEach(w=>lines(w).forEach(l=>lightOf(l.n).forEach((v,j)=>{V[j]+=v*l.sets.length})));
  const box=(p,s)=>p[1].map(m=>MAP.at[m+'|'+s]).filter(q=>q&&q[2]*q[3]>5000),sum=s=>PARTS.reduce((q,p,j)=>q+(p[0]!=='Glutes'&&box(p,s).length?V[j]:0),0),s=sum('back')>sum('front')?'back':'front',mv=Math.max(1,...PARTS.map((p,j)=>box(p,s).length?V[j]:0));
  let g=cx.createRadialGradient(W*.5,H*.36,0,W*.5,H*.4,H*.72);g.addColorStop(0,rgbHex(mix(C.near,C.mid,.62)));g.addColorStop(.5,rgbHex(mix(C.near,C.mid,.24)));g.addColorStop(1,C.near);cx.fillStyle=g;cx.fillRect(0,0,W,H);
  const w=MAP.w,h=MAP.h,o=document.createElement('canvas');o.width=w;o.height=h;const c=o.getContext('2d',{willReadFrequently:true}),put=k=>{const q=MAP.at[k+'|'+s];if(!q)return null;c.clearRect(0,0,w,h);c.drawImage(A,q[0],q[1],q[2],q[3],q[4],q[5],q[2],q[3]);return c.getImageData(0,0,w,h).data};
  const B=put('base'),lum=new Float32Array(w*h),al=new Float32Array(w*h),wk=new Float32Array(w*h);for(let i=0;i<w*h;i++){al[i]=B[i*4+3]/255;lum[i]=(B[i*4]*.3+B[i*4+1]*.6+B[i*4+2]*.1)/140}
  PARTS.forEach((p,j)=>p[1].forEach(m=>{const d=put(m);if(d)for(let i=0;i<w*h;i++){const a=d[i*4+3]/255;if(a>.05){wk[i]=Math.max(wk[i],a*Math.pow(V[j]/mv,.7));lum[i]=Math.max(lum[i],d[i*4]/255*a)}}}));
  let cy=0,cw=0;PARTS.forEach((p,j)=>box(p,s).forEach(q=>{const v=V[j]**1.5;cy+=(q[5]+q[3]/2)*v;cw+=v}));cy=cw?cy/cw:300;
  const wide=P.k==='year'||cy>h*.42,k=(wide?H*(st?.92:1.3):H*(st?1.12:1.72))/h,X0=W/2-w*k/2,Y0=wide?H*(st?.09:.04):Math.min(H*(st?.1:.045),Math.max(H*(st?.74:.8)-h*k*.93,H*.4-cy*k)),S=(F,x,y)=>{const i=(y|0)*w+(x|0);return x<0||y<0||x>=w||y>=h?0:F[i]};
  const dim=rgbHex(mix(C.mid,C.lit,.35));cx.globalCompositeOperation='lighter';
  for(let y=Math.max(0,Y0);y<Math.min(H,Y0+h*k);y+=7.2){const v=(y-Y0)/k;let px=null;for(let x=Math.max(0,X0);x<Math.min(W,X0+w*k);x+=3){const u=(x-X0)/k,a=S(al,u,v);if(a<.35){px=null;continue}
      const l=S(lum,u,v),t=S(wk,u,v),yy=y-(l-.35)*52,lo=H*(st?.7:.7),fade=(y>lo?Math.max(0,1-(y-lo)/(H*.2)):1)*Math.min(1,.25+y/(H*.12));
      if(px){cx.strokeStyle=rgba(t<.5?mix(dim,C.lit,t*2):mix(C.lit,C.hot,t*2-1),Math.min(1,(.12+l*l*.85)*(.55+t*.75))*fade);cx.lineWidth=1.1+l*2.1+t*1.2;cx.beginPath();cx.moveTo(px[0],px[1]);cx.lineTo(x,yy);cx.stroke()}px=[x,yy]}}
  const E=[];for(let i=0;i<9000&&E.length<1200;i++){const u=r()*w,v=r()*h,y=Y0+v*k;if(y>0&&y<H*.72&&S(al,u,v)>.5&&S(wk,u,v)>r()*.9)E.push([u,v])}
  for(let i=0;i<P.sets&&E.length;i++){const [u,v]=E[Math.floor(r()*E.length)],d=Math.pow(r(),1.5)*H*.2,dir=u<w/2?-1:1,x=X0+u*k+dir*d*(.35+r()*.9),y=Y0+v*k-d*(.3+r()*.7),z=(1.2+r()**3*4)*(P.sets<90?1.5:P.sets>700?.7:1);g=cx.createRadialGradient(x,y,0,x,y,z*4);const q=r()<.45?C.sun[1]:C.lit;g.addColorStop(0,rgba(mix(q,'#ffffff',.4),.95));g.addColorStop(.22,rgba(q,.45));g.addColorStop(1,rgba(q,0));cx.fillStyle=g;cx.beginPath();cx.arc(x,y,z*4,0,7);cx.fill()}
  cx.globalCompositeOperation='source-over';return {n:P.sets}}
const ROW={week:'day',month:'week',year:'month'},many=(n,s)=>`${n.toLocaleString('en-GB')} ${s}${n===1?'':'s'}`;
const dot=c=>`<i style="background:${c}"></i>`,wd3=w=>fmtDate(w.date,{weekday:'short',day:undefined,month:undefined,year:undefined}),per=P=>P.k==='week'?'this week':P.k==='month'?'this month':'this year';
/* sets by muscle group and minutes by kind of cardio, with the days they fell on */
function totals(P){const D={},add=(k,v,w,u)=>{const d=D[k]=D[k]||{k,v:0,u,days:new Set()};d.v+=v;d.days.add(wd3(w))};P.L.forEach(w=>{const l=lines(w);l.forEach(e=>{const g=muscleOf(e.n);if(g)add(g,e.sets.length,w,'set')});if(!l.length||!isStr(w))add(isHard(w)?'hard':w.kind==='Easy cardio'?'easy':isStr(w)?'arms':'soft',w.min,w,'min')});return Object.values(D).sort((a,b)=>(a.u==='min')-(b.u==='min')||b.v-a.v)}
const COLS={...GC,hard:HARD,easy:EASY,soft:SOFT},chips=A=>`<ul>${A.map(([c,a,b])=>`<li>${c?dot(c):''}<b>${a}</b> ${b}</li>`).join('')}</ul>`;
const ART={peaks:{n:'Peaks',draw:artRange,s:(o,P)=>P.k==='year'?`${many(P.L.length,'workout')}. Each ridge is a month.`:P.L.length===1?'One workout, one mountain.':`${P.L.length} mountains, one for each workout.`,
    read:P=>P.k==='year'?'<p>Each ridge is a month, the oldest at the back. High peaks are days with long workouts, valleys are rest.</p>':`<p>Each mountain is one workout. ${P.k==='month'?'The first week is at the back and the last in front. Within a week, taller means longer.':'Taller means longer.'} Left is Monday, right is Sunday.</p>`+(P.k==='week'?chips(P.L.map(w=>['',wd3(w),`${Math.round(w.min)} min`])):'')},
  bloom:{n:'Bloom',draw:artBloom,s:(o,P)=>P.k==='year'?`${many(P.L.length,'petal')}, one for each workout.`:P.L.length===1?'One workout in bloom.':`${P.L.length} rings of petals, one for each workout.`,
    read:P=>P.k==='year'?'<p>Each petal is one workout, going round like a clock from the first month at the top. Longer petals are longer workouts. Hard cardio is the warmest colour.</p>':`<p>Each ring of petals is one workout, starting in the middle. More petals means more sets. Cardio gets a petal for every 4 minutes.</p>`+(P.k==='week'?chips(P.L.map(w=>{const s=lines(w).reduce((q,l)=>q+l.sets.length,0);return ['',wd3(w),s?many(s,'set'):`${Math.round(w.min)} min`]})):'')},
  trails:{n:'Trails',draw:artTrails,s:(o,P)=>P.L.some(w=>!lines(w).length)?`${many(o.n,'star trail')} from ${many(P.L.length,'workout')}.`:`${many(o.n,'star trail')}, one for each set.`,
    read:P=>`<p>Each line is one set. A longer line means more reps. The first workout is in the middle and the latest is outside, so lines that sit together are from the same day.${P.L.some(w=>!lines(w).length)?' Cardio leaves a line for every 4 minutes.':''}</p>`},
  aurora:{n:'Aurora',draw:artAurora,s:(o,P)=>'Each colour lights up when I trained it.',
    read:P=>`<p>${P.k==='week'?'Read it from left to right, Monday to Sunday.':P.k==='month'?'Read it from left to right, from the 1st to the end of the month.':'Read it from left to right, from the first month to the last.'} Each colour is something you trained. It lights up on that day, and taller light means more work. Dark sky is rest.${P.L.some(isHard)?' Shooting stars are hard cardio.':''}</p>`+chips(totals(P).map(d=>[COLS[d.k],GN[d.k],`${d.u==='set'?many(d.v,'set'):Math.round(d.v)+' min'}${P.k==='week'?', '+[...d.days].join(', '):''}`]))},
  light:{n:'Light',draw:artLight,ok:P=>P.sets>0,s:(o,P)=>`${many(P.sets,'spark')}, one for each set.`,
    read:P=>{const V=PARTS.map(p=>[p[0],0]);P.L.forEach(w=>lines(w).forEach(l=>lightOf(l.n).forEach((v,j)=>V[j][1]+=v*l.sets.length)));return `<p>The brightest muscles did the most sets ${per(P)}. Dim ones did little or nothing. Each spark is one set.</p>`+chips(V.filter(v=>v[1]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(v=>['',v[0],`${+v[1].toFixed(1)} sets`]))}}};
async function paintArt(k,st,P,z){const W=1080,H=st?1920:1350,cv=document.createElement('canvas');z=z||1;cv.width=W*z;cv.height=H*z;const cx=cv.getContext('2d');cx.scale(z,z);cx.imageSmoothingQuality='high';const o=await ART[k].draw(cx,W,H,st,P);cx.globalCompositeOperation='source-over';cx.globalAlpha=1;
  const y=H-(st?270:84);cx.fillStyle=vgrad(cx,y-330,y+60,[[0,rgba(P.pal.near,0)],[.62,rgba(P.pal.near,k==='peaks'?.5:k==='aurora'?.25:.72)],[1,rgba(P.pal.near,.94)]]);cx.fillRect(0,y-330,W,H);
  say(cx,ART[k].s(o,P),72,y,34,400,'rgba(226,236,236,.88)');say(cx,P.t,68,y-62,88,300,'#ffffff');say(cx,'FitAss',W-72,y,30,600,P.pal.rim,'right');return cv}

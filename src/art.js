/* ---- pictures made from the training log. Every shape stands for something logged; `rnd` only adds natural texture ---- */
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const FONT='system-ui,-apple-system,"SF Pro Display","Segoe UI",Roboto,sans-serif',mix=(a,b,t)=>{const x=hex(a),y=hex(b);return x.map((v,i)=>Math.round(v+(y[i]-v)*t))},rgba=(c,a)=>`rgba(${(Array.isArray(c)?c:hex(c)).join()},${a})`;
const say=(cx,s,x,y,size,w,c,al)=>{cx.font=`${w} ${size}px ${FONT}`;cx.fillStyle=c;cx.textAlign=al||'left';cx.fillText(s,x,y);return cx.measureText(s).width};
/* the last twelve calendar months up to the end of the log */
function yearSpan(){const e=dayStr(Math.floor(logEnd())),[y,m]=e.split('-').map(Number),M=[];for(let i=11;i>=0;i--){const d=new Date(Date.UTC(y,m-1-i,1));M.push(d.toISOString().slice(0,7))}return {M,L:wo.filter(w=>w.date>=M[0]+'-01'),end:e}}
/* Range: one ridge a month, as high as the minutes trained that week. The sun stands over the biggest week; each star is a strength session */
function artRange(cx,W,H,st){
  const {M,L}=yearSpan(),r=rng(7),hor=H*(st?.40:.40),N=360;
  const R=M.map(m=>{const n=new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).getUTCDate(),D=Array(n).fill(0);L.forEach(w=>{if(w.date.startsWith(m))D[+w.date.slice(8)-1]+=w.min});return {m,n,D,sum:D.reduce((a,b)=>a+b,0)}});
  const used=R.filter(x=>x.sum>0),K=used.length,prof=used.map(x=>{const F=[];for(let i=0;i<N;i++){const d=(i/(N-1))*(x.n+3)-1.5;let v=0;x.D.forEach((q,j)=>{v+=q*(.75*Math.exp(-Math.abs(d-j)/1.15)+.25*Math.exp(-((d-j)**2)/9))});F.push(v)}return F}),top=Math.max(...prof.flat())||1;
  let bi=0,bx=.5;prof.forEach((F,i)=>F.forEach((v,j)=>{if(v===top){bi=i;bx=j/(N-1)}}));
  const sky=cx.createLinearGradient(0,0,0,hor*1.25);sky.addColorStop(0,'#071318');sky.addColorStop(.45,'#12363d');sky.addColorStop(.75,'#3d6b68');sky.addColorStop(.92,'#e39a78');sky.addColorStop(1,'#ffc79a');cx.fillStyle=sky;cx.fillRect(0,0,W,H);
  const ns=L.filter(isStr).length;for(let i=0;i<ns;i++){const x=r()*W,y=r()**1.3*hor*.8,s=.8+r()**4*2.6;cx.globalAlpha=(.35+r()*.65)*(1-y/hor);cx.fillStyle='#eafff8';cx.beginPath();cx.arc(x,y,s,0,7);cx.fill()}cx.globalAlpha=1;
  const sx=W*Math.max(.2,Math.min(.8,bx)),sy=hor*.80,sr=W*.115;let g=cx.createRadialGradient(sx,sy,sr*.4,sx,sy,W*.75);g.addColorStop(0,'rgba(255,190,146,.7)');g.addColorStop(.2,'rgba(255,150,120,.24)');g.addColorStop(.5,'rgba(226,130,120,.07)');g.addColorStop(1,'rgba(255,150,120,0)');cx.globalCompositeOperation='screen';cx.fillStyle=g;cx.fillRect(0,0,W,H);cx.globalCompositeOperation='source-over';
  g=cx.createLinearGradient(0,sy-sr,0,sy+sr);g.addColorStop(0,'#fff0d2');g.addColorStop(1,'#ff9d7c');cx.fillStyle=g;cx.beginPath();cx.arc(sx,sy,sr,0,7);cx.fill();
  const y0=hor*1.02,y1=H*(st?.86:.9);
  prof.forEach((F,i)=>{const t=K>1?i/(K-1):1,base=y0+(y1-y0)*Math.pow(t,1.25),amp=(H*.125)+(H*.12)*t,q=rng(100+i*17),oct=[...Array(6)].map((_,o)=>[2.2*2**o,q()*9,q()*9]);
    const P=F.map((v,j)=>{const u=j/(N-1);let n=0;oct.forEach(([f,a,b],o)=>{n+=(1-Math.abs(Math.sin(u*f*Math.PI+a)+.5*Math.sin(u*f*2.3+b))/1.2)/2**(o*.92)});const h=v/top;return [u*W,base-amp*(Math.pow(h,.8)*1.0+n*(.05+.24*Math.sqrt(h))+.05*Math.sin(u*5+i))]});
    const c=hex(mix2(t));
    cx.beginPath();cx.moveTo(0,H);P.forEach(p=>cx.lineTo(p[0],p[1]));cx.lineTo(W,H);cx.closePath();
    const yT=Math.min(...P.map(p=>p[1]));g=cx.createLinearGradient(0,yT,0,base+H*.12);g.addColorStop(0,rgba(c,1));g.addColorStop(1,rgba(mix(rgbHex(c),'#8fbdb0',.34*(1-t)),1));cx.fillStyle=g;cx.fill();
    cx.save();cx.clip();/* light falls down the faces turned to the sun */
    for(let j=2;j<N;j+=2){const [x,y]=P[j],[px,py]=P[j-2],sl=(py-y)*Math.sign(sx-x+1e-6),f=sl<0?Math.min(1,-sl/7):0,d=1-Math.min(1,Math.abs(x-sx)/(W*.9));if(f*d<.03)continue;const ln=amp*(.16+.3*f),dir=x<sx?-1:1;const lg=cx.createLinearGradient(x,y,x+dir*ln*.25,y+ln);lg.addColorStop(0,`rgba(255,186,140,${.42*f*d*(1-.45*t)})`);lg.addColorStop(1,'rgba(255,186,140,0)');cx.fillStyle=lg;cx.beginPath();cx.moveTo(px-.5,py);cx.lineTo(x+.5,y);cx.lineTo(x+.5+dir*ln*.25,y+ln);cx.lineTo(px-.5+dir*ln*.25,py+ln);cx.fill()}
    cx.lineWidth=1.3+2.2*t;for(let j=1;j<N;j++){const [x,y]=P[j],[px,py]=P[j-1],sl=(py-y)*Math.sign(sx-x+1e-6),face=sl<0?Math.min(1,-sl/2.2):0,d=1-Math.min(1,Math.abs(x-sx)/(W*.8));const a=(.10+.95*face*d)*(1-.35*t);cx.strokeStyle=`rgba(255,${190+20*(1-t)|0},150,${a})`;cx.beginPath();cx.moveTo(px,py);cx.lineTo(x,y);cx.stroke()}
    cx.restore();
    if(i<K-1){g=cx.createLinearGradient(0,base-amp*.1,0,base+H*.07);g.addColorStop(0,'rgba(255,205,175,0)');g.addColorStop(1,`rgba(190,222,208,${.42*(1-t)})`);cx.fillStyle=g;cx.fillRect(0,base-amp*.1,W,H)}});
  g=cx.createLinearGradient(0,H*.72,0,H);g.addColorStop(0,'rgba(4,11,14,0)');g.addColorStop(1,'rgba(4,11,14,.94)');cx.fillStyle=g;cx.fillRect(0,H*.7,W,H*.3);
  return {n:L.length,h:Math.round(L.reduce((s,w)=>s+w.min,0)/60),L,big:used[bi]}}
const mix2=t=>{const S=['#c4a08e','#86a59a','#478884','#1f5a5c','#123c42','#0a2228','#061418'],p=Math.min(S.length-1.001,t*(S.length-1)),i=Math.floor(p);return rgbHex(mix(S[i],S[i+1],p-i))},rgbHex=c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');
/* Bloom: one petal a workout, set around the circle by its day of the year and as long as it lasted */
function artBloom(cx,W,H,st){
  const {L,M}=yearSpan(),r=rng(3),X=W/2,Y=H*(st?.44:.45),R=W*.455,a0=dayNo(M[0]+'-01'),mx=Math.max(...L.map(w=>w.min),1);
  let g=cx.createRadialGradient(X,Y,0,X,Y,H*.62);g.addColorStop(0,'#17464a');g.addColorStop(.5,'#0e262c');g.addColorStop(1,'#081216');cx.fillStyle=g;cx.fillRect(0,0,W,H);
  const C=w=>isHard(w)?['#ff7d6b','#ffc08a']:isStr(w)?['#18a390','#9df7de']:w.kind==='Easy cardio'?['#2f7fb0','#a5dcff']:['#8f7fd0','#d9ccff'];
  const O=[...L].sort((a,b)=>b.min-a.min);O.forEach(w=>{const a=(dayNo(w.date)+(parseInt(w.time)||12)/24-a0)/366*Math.PI*2-Math.PI/2,len=R*(.3+.7*Math.pow(w.min/mx,.55)),wd=len*(.12+.06*r()),[c0,c1]=C(w),tw=.16+.05*(r()-.5);
    cx.save();cx.translate(X,Y);cx.rotate(a);const q=cx.createLinearGradient(len*.08,0,len,0);const z=1-len/R;q.addColorStop(0,rgba(mix(c0,'#04161a',.86),.96));q.addColorStop(.38,rgba(mix(c0,'#06262a',.5),.94));q.addColorStop(.8,rgba(mix(c0,c1,.4+z*.3),.92));q.addColorStop(1,rgba(c1,.97));cx.fillStyle=q;
    const e=[len*Math.cos(tw),len*Math.sin(tw)];cx.beginPath();cx.moveTo(0,0);cx.bezierCurveTo(len*.35,-wd*.5,len*.72,-wd*1.15+e[1]*.25,e[0],e[1]);cx.bezierCurveTo(len*.66,wd*1.3+e[1]*.55,len*.32,wd*.7,0,0);cx.fill();
    cx.strokeStyle='rgba(4,20,24,.38)';cx.lineWidth=1.6;cx.stroke();cx.strokeStyle=rgba(c1,.42);cx.lineWidth=1.1;cx.beginPath();cx.moveTo(len*.12,0);cx.quadraticCurveTo(len*.6,0,e[0],e[1]);cx.stroke();
    cx.fillStyle=rgba('#ffffff',.9);cx.beginPath();cx.arc(e[0],e[1],2.4,0,7);cx.fill();cx.restore()});
  cx.globalCompositeOperation='screen';g=cx.createRadialGradient(X,Y,0,X,Y,R*.3);g.addColorStop(0,'rgba(255,240,214,.95)');g.addColorStop(.16,'rgba(255,214,170,.5)');g.addColorStop(1,'rgba(255,190,150,0)');cx.fillStyle=g;cx.beginPath();cx.arc(X,Y,R*.3,0,7);cx.fill();
  for(let i=0;i<M.length;i++){const n=L.filter(w=>w.date.startsWith(M[i])).length;for(let k=0;k<n;k++){const a=(i+k/n)/12*Math.PI*2-Math.PI/2,d=R*(.055+.075*r());cx.fillStyle=rgba('#fff3d8',.85);cx.beginPath();cx.arc(X+d*Math.cos(a),Y+d*Math.sin(a),1.4+r()*1.8,0,7);cx.fill()}}
  cx.globalCompositeOperation='source-over';
  for(let i=0;i<12;i++){const a=(i+.5)/12*Math.PI*2-Math.PI/2;say(cx,new Date(M[i]+'-01').toLocaleDateString('en-GB',{month:'short',timeZone:'UTC'}),X+R*1.045*Math.cos(a),Y+R*1.045*Math.sin(a)+8,22,400,'rgba(190,215,214,.6)','center')}
  return {n:L.length,h:Math.round(L.reduce((s,w)=>s+w.min,0)/60),L}}
/* Light: the body drawn in threads of light, brightest where the last four weeks went; each spark is one set */
async function artLight(cx,W,H,st){
  const A=await img(),at=logEnd(),H4=hits(at,28),V=H4.map(h=>h.reduce((s,x)=>s+x.v,0)),mv=Math.max(...V,1),r=rng(11),side=[0,1].map(s=>PARTS.reduce((q,p,j)=>q+(p[1].some(m=>{const k=MAP.at[m+'|'+(s?'back':'front')];return k&&k[2]*k[3]>5000})?V[j]:0),0)),s=side[1]>side[0]?'back':'front';
  let g=cx.createRadialGradient(W*.5,H*.36,0,W*.5,H*.4,H*.7);g.addColorStop(0,'#123b40');g.addColorStop(.5,'#0b2026');g.addColorStop(1,'#060e12');cx.fillStyle=g;cx.fillRect(0,0,W,H);
  const w=MAP.w,h=MAP.h,o=document.createElement('canvas');o.width=w;o.height=h;const c=o.getContext('2d',{willReadFrequently:true}),put=k=>{const q=MAP.at[k+'|'+s];if(!q)return null;c.clearRect(0,0,w,h);c.drawImage(A,q[0],q[1],q[2],q[3],q[4],q[5],q[2],q[3]);return c.getImageData(0,0,w,h).data};
  const B=put('base'),lum=new Float32Array(w*h),al=new Float32Array(w*h),wk=new Float32Array(w*h);for(let i=0;i<w*h;i++){al[i]=B[i*4+3]/255;lum[i]=(B[i*4]*.3+B[i*4+1]*.6+B[i*4+2]*.1)/140}
  PARTS.forEach((p,j)=>p[1].forEach(m=>{const d=put(m);if(d)for(let i=0;i<w*h;i++){const a=d[i*4+3]/255;if(a>wk[i]*0+.05){wk[i]=Math.max(wk[i],a*Math.pow(V[j]/mv,.7));lum[i]=Math.max(lum[i],d[i*4]/255*a)}}}));
  const k=(st?H*.92:H*1.3)/h,X0=W/2-w*k/2,Y0=st?H*.09:H*.04,S=(F,x,y)=>{const i=(y|0)*w+(x|0);return x<0||y<0||x>=w||y>=h?0:F[i]};
  cx.globalCompositeOperation='lighter';const step=W/1080*7.2;
  for(let y=Y0;y<Math.min(H,Y0+h*k);y+=step){const v=(y-Y0)/k;let px=null;for(let x=X0;x<X0+w*k;x+=3){const u=(x-X0)/k,a=S(al,u,v);if(a<.35){px=null;continue}
      const l=S(lum,u,v),t=S(wk,u,v),yy=y-(l-.35)*44,fade=y>H*.72?Math.max(0,1-(y-H*.72)/(H*.2)):1;
      if(px){const col=t<.5?mix('#2c7f86','#6df0d2',t*2):mix('#5fe3c4','#ffa070',(t-.5)*2);cx.strokeStyle=rgba(col,Math.min(1,(.12+l*l*.85)*(.55+t*.75))*fade);cx.lineWidth=1.1+l*2.1+t*1.2;cx.beginPath();cx.moveTo(px[0],px[1]);cx.lineTo(x,yy);cx.stroke()}px=[x,yy]}}
  const n=wo.filter(x=>{const q=stamp(x.date,x.time);return q<=at&&q>at-28}).reduce((q,x)=>q+lines(x).reduce((a,l)=>a+l.sets.length,0),0),E=[];for(let i=0;i<4000&&E.length<900;i++){const u=r()*w,v=r()*h*.62;if(S(al,u,v)>.5&&S(wk,u,v)>r()*.9)E.push([u,v])}
  for(let i=0;i<n&&E.length;i++){const [u,v]=E[Math.floor(r()*E.length)],d=Math.pow(r(),1.5)*H*.2,dir=u<w/2?-1:1,x=X0+u*k+dir*d*(.35+r()*.9),y=Y0+v*k-d*(.3+r()*.7),z=1.2+r()**3*4;g=cx.createRadialGradient(x,y,0,x,y,z*4);const q=r()<.45?'#ffd9a8':'#8ff5dc';g.addColorStop(0,rgba(q,.95));g.addColorStop(.22,rgba(q,.45));g.addColorStop(1,rgba(q,0));cx.fillStyle=g;cx.beginPath();cx.arc(x,y,z*4,0,7);cx.fill()}
  cx.globalCompositeOperation='source-over';return {n}}
const ART={range:{n:'Mountains',t:'The range I built',draw:artRange,s:o=>`${o.n} workouts, ${o.h} hours. Each ridge is a month.`,
    why:'<p>One ridge for each month, the earliest at the back. A peak is a stretch of days with many minutes trained, a valley is rest.</p><p>The sun stands over the peak with the most training. Each star is one strength session.</p>'},
  bloom:{n:'Bloom',t:'My year in bloom',draw:artBloom,s:o=>`${o.n} petals, one for each workout.`,
    why:'<p>One petal for each workout, placed around the circle by its day of the year. The longer the workout, the longer the petal.</p><ul class="plain"><li><b>Mint</b><span>Strength</span></li><li><b>Coral</b><span>Hard cardio</span></li><li><b>Blue</b><span>Easy cardio</span></li><li><b>Violet</b><span>Core, yoga and mobility</span></li></ul>'},
  light:{n:'Light',t:'Four weeks of light',draw:artLight,s:o=>`${o.n} sparks, one for each set.`,
    why:'<p>The last four weeks, drawn on the body. The muscles with the most sets glow brightest and warmest, the rest stay dim. It shows the front or the back, whichever did more.</p><p>Each spark is one set.</p>'}};
async function paintArt(k,st){const W=1080,H=st?1920:1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d'),o=await ART[k].draw(cx,W,H,st);cx.globalCompositeOperation='source-over';cx.globalAlpha=1;
  const y=H-(st?270:84);say(cx,ART[k].s(o),72,y,34,400,'rgba(214,230,229,.82)');say(cx,ART[k].t,68,y-62,88,300,'#ffffff');say(cx,'FitAss',W-72,y,30,600,'#8fe9d3','right');return cv}

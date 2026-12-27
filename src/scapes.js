/* ---- two pictures in daylight: an island seen from above, and a canyon with its layers of rock ---- */
/* what a workout is mostly made of, and how much it was: sets, or a set for every three minutes when none were logged */
const chiefOf=w=>isStr(w)?mainOf(w):kindKey(w),amount=w=>lines(w).reduce((q,l)=>q+l.sets.length,0)||w.min/3;
const pacer=stop=>{let t=performance.now();return async()=>{if(performance.now()-t<14)return;await new Promise(ok=>setTimeout(ok,0));if(stop&&stop())throw new Error('stopped');t=performance.now()}};
/* daylight keeps a trace of the hour you usually train */
const dayTint=(P,c,t)=>mix2(c,P.pal.sun[1],t);

/* Island: a hill for each workout, as wide and high as it was long. Hills of one muscle group lie on the same side; the first are inland, the latest by the sea */
const SIDE=['chest','shoulders','back','easy','core','legs','str','soft','arms','hard'];
function hillsOf(P,W){const base=W*({week:.150,month:.078,year:.0262}[P.k]),M=[],r=rng(P.seed+21);
  P.L.forEach(w=>{const k=chiefOf(w),a0=SIDE.indexOf(k)/SIDE.length*Math.PI*2-Math.PI/2+.2,s=base*Math.sqrt(Math.max(6,Math.min(150,w.min))/45);let best=null;
    /* as near to the middle as there is room, within its own side */
    for(let i=0;i<14;i++){const a=a0+(r()-.5)*(P.k==='week'?.5:1.15);for(let R=i?s*.35:s*.5;R<W;R+=s*.16){const x=R*Math.cos(a),y=R*Math.sin(a);if(M.every(m=>Math.hypot(m.x-x,m.y-y)>(m.s+s)*.60)){if(!best||R<best.R)best={R,x,y};break}}}
    M.push({w,k,s,x:best.x,y:best.y})});return M}
/* a height field seen from a height, like a photograph from a plane: `hf` gives the land, `paint` its colour; far slopes sink into the air */
async function relief(cx,W,H,o,rest){
  const q=Math.min(1.12,(cx.getTransform().a||1)*1.3),w=Math.round(W*q),h=Math.round(H*q),{hor,F,cam,z0,z1,nz,side}=o,Z=new Float32Array(nz),hs=new Float32Array(w*nz);
  for(let k=0;k<nz;k++)Z[k]=z0*Math.pow(z1/z0,k/(nz-1));
  for(let k=0;k<nz;k++){await rest();const z=Z[k];for(let i=0;i<w;i++)hs[k*w+i]=o.hf((i/q-W/2)*z/F,z)}
  const T=document.createElement('canvas');T.width=w;T.height=h;const g=T.getContext('2d'),im=g.createImageData(w,h),D=im.data,L=o.L,s0=new Float32Array(w),s1=new Float32Array(w),yT=new Float32Array(w).fill(h+1),pl=new Float32Array(w*3),out=[0,0,0],p={};
  for(let k=0;k<nz-1;k++){if(k%4===0)await rest();const z=Z[k],dz=Z[k+1]-z,dx=z/F/q,sl=dx*o.sl;let m=-9;
    if(side>0)for(let i=w-1;i>=0;i--){m-=sl;s1[i]=m;m=Math.max(m,hs[k*w+i])}else for(let i=0;i<w;i++){m-=sl;s1[i]=m;m=Math.max(m,hs[k*w+i])}
    {const e=Math.max(1,Math.min(14,Math.round(.035/dx))),f=k?Math.min(1,dz/.05):1;let a=0,c=0;for(let i=-e;i<w;i++){const b=i+e,d=i-e-1;if(b<w){a+=Math.max(-2,s1[b]);c++}if(d>=0){a-=Math.max(-2,s1[d]);c--}if(i>=0)s0[i]+=(a/c-s0[i])*f}}
    for(let i=0;i<w;i++){const id=k*w+i,v=hs[id],y=(hor-(v-cam)*F/z)*q;if(y>=yT[i]&&k)continue;
      const i0=i?i-1:i,i1=i<w-1?i+1:i,nx=-(hs[k*w+i1]-hs[k*w+i0])/((i1-i0)*dx),n2=-(hs[id+w]-v)/dz,cap=Math.min(1,2.6/(Math.hypot(nx,n2)+1e-6)),ax=nx*cap,az=n2*cap,il=1/Math.sqrt(ax*ax+az*az+1),lit=Math.max(0,(ax*L[0]+L[1]+az*L[2])*il),x=(i/q-W/2)*z/F,hh=s0[i];
      const a=Math.max(0,Math.ceil(y)),b=Math.min(h-1,Math.ceil(yT[i])-1),ln=Math.max(1,yT[i]-y),l0=k?pl[i*3]:lit,u0=k?pl[i*3+1]:il,h0=k?pl[i*3+2]:hh;p.x=x;p.z=z;p.v=v;p.nx=ax;p.nz=az;o.pre&&o.pre(p);
      for(let Y=b;Y>=a;Y--){const u=ln<2?1:(yT[i]-Y)/ln;p.alt=cam-(Y/q-hor)*z/F;p.lit=l0+(lit-l0)*u;p.up=u0+(il-u0)*u;p.sh=h0+(hh-h0)*u;p.y=Y/q;p.px=i/q;o.paint(p,out);const d=(Y*w+i)*4;D[d]=255*Math.min(1,out[0]);D[d+1]=255*Math.min(1,out[1]);D[d+2]=255*Math.min(1,out[2]);D[d+3]=255}
      pl[i*3]=lit;pl[i*3+1]=il;pl[i*3+2]=hh;yT[i]=y}}
  g.putImageData(im,0,0);cx.imageSmoothingQuality='high';cx.drawImage(T,0,0,W,H)}
const unit=c=>hex(c).map(v=>v/255);
/* rain runs down the slopes, cuts valleys and drops what it carries */
async function erode(E,n,drops,r,rest,m0,o){const N2=m0||n,O=o||{},CAP=O.cap||5.5,STEPS=O.steps||44;const R=3,B=[];let tw=0;for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){const v=Math.max(0,R-Math.hypot(x,y));if(v){B.push([y*n+x,v]);tw+=v}}B.forEach(b=>b[1]/=tw);
  for(let t=0;t<drops;t++){if(t%600===0)await rest();let x=R+1+r()*(n-2*R-3),y=R+1+r()*(N2-2*R-3),dx=0,dy=0,sp=1,wa=1,sd=0;if(E[(y|0)*n+(x|0)]<=0)continue;
    for(let s=0;s<STEPS;s++){const i=x|0,j=y|0,u=x-i,v=y-j,k=j*n+i,a=E[k],b=E[k+1],c=E[k+n],d=E[k+n+1],gx=(b-a)*(1-v)+(d-c)*v,gy=(c-a)*(1-u)+(d-b)*u,h0=a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v;
      dx=dx*.08-gx*.92;dy=dy*.08-gy*.92;const l=Math.hypot(dx,dy);if(l<1e-9)break;dx/=l;dy/=l;x+=dx;y+=dy;if(x<R+1||y<R+1||x>n-R-2||y>N2-R-2)break;
      const p=x|0,o=y|0,e=x-p,f=y-o,m=o*n+p,h1=E[m]*(1-e)*(1-f)+E[m+1]*e*(1-f)+E[m+n]*(1-e)*f+E[m+n+1]*e*f,dh=h1-h0,cp=Math.max(-dh,.0006)*sp*wa*CAP;
      if(sd>cp||dh>0){const q=dh>0?Math.min(dh,sd):(sd-cp)*.25;sd-=q;E[k]+=q*(1-u)*(1-v);E[k+1]+=q*u*(1-v);E[k+n]+=q*(1-u)*v;E[k+n+1]+=q*u*v}
      else{const q=Math.min((cp-sd)*.28,-dh);for(const [z,g] of B)E[k+z]-=q*g;sd+=q}
      sp=Math.sqrt(Math.max(.01,sp*sp-dh*60));wa*=.985;if(h1<=0)break}}}
/* the same sky as the other pictures, by day: quiet, and pale where it meets the land */
const daySky=P=>({top:mix2(P.pal.sky[1],'#5f7f97',.66),mid:mix2(P.pal.sky[2],'#9db2c0',.70),low:mix2(P.pal.sky[4],'#e6ddd2',.62)});
async function artIsland(cx,W,H,st,P){
  const rest=pacer(P.stop),Wm=Math.min(W,1080),M=hillsOf(P,Wm),r=rng(P.seed+77),yr=P.k==='year',S=daySky(P),seed=P.seed%97,side=-1;
  /* the island on its own map, 1 unit wide, worn by rain */
  let a=1e9,b=-1e9,c=1e9,d=-1e9;M.forEach(m=>{a=Math.min(a,m.x-m.s);b=Math.max(b,m.x+m.s);c=Math.min(c,m.y-m.s);d=Math.max(d,m.y+m.s)});
  const n=400,span=Wm*1.02,f=Math.min(1,Wm*.74/(b-a),Wm*.80/(d-c)),E=new Float32Array(n*n),U=span/n,big=Math.max(...M.map(m=>m.s))*f;M.forEach(m=>{m.x=((m.x-(a+b)/2)*f+span/2)/U;m.y=((m.y-(c+d)/2)*f+span/2)/U;m.s*=f/U});
  const wob=Math.max(9,big/U*.55),fr=1/Math.max(16,Math.min(46,big/U*1.15)),B=new Float32Array(n*n),K=new Float32Array(n*n);
  for(const m of M){const R=m.s*2.6,hi=.55+.45*m.s*U/big,x0=Math.max(0,Math.floor(m.x-R)),x1=Math.min(n-1,Math.ceil(m.x+R)),y0=Math.max(0,Math.floor(m.y-R)),y1=Math.min(n-1,Math.ceil(m.y+R));for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const t=((x-m.x)**2+(y-m.y)**2)/(m.s*m.s),e=hi*Math.exp(-t*1.05),p=hi*Math.exp(-t*2.6),k=y*n+x;B[k]+=e*e;if(p>K[k])K[k]=p}}
  await rest();const bi=(A,x,y)=>{x=Math.max(0,Math.min(n-1.01,x));y=Math.max(0,Math.min(n-1.01,y));const i=x|0,j=y|0,u=x-i,v=y-j,k=j*n+i;return (A[k]*(1-u)+A[k+1]*u)*(1-v)+(A[k+n]*(1-u)+A[k+n+1]*u)*v};
  for(let y=0;y<n;y++){if(y%20===0)await rest();for(let x=0;x<n;x++){const X=x*fr+seed,Y=y*fr+seed*.7,w1=vnoise(X*.9,Y*.9)-.5+.5*(vnoise(X*2.1,Y*2.1+9)-.5)+.28*(vnoise(X*4.7,Y*4.7+3)-.5)+.16*(vnoise(X*10,Y*10+3)-.5),w2=vnoise(X*.9+31,Y*.9+17)-.5+.5*(vnoise(X*2.1+7,Y*2.1+40)-.5)+.28*(vnoise(X*4.7+5,Y*4.7+60)-.5)+.16*(vnoise(X*10+5,Y*10+60)-.5),e=Math.sqrt(bi(B,x+w1*wob*1.7,y+w2*wob*1.7))-.36,p=bi(K,x+w1*wob*.8,y+w2*wob*.8);
    E[y*n+x]=e<=0?e*.5:sstep(0,.34,e)*(Math.min(e,.5)*.30+p*(.40+.62*ridged(X*.8+w1*.5,Y*.8+w2*.5,5)))+e*.05}}
  await erode(E,n,yr?52000:60000,r,rest);
  /* seen from the south, from a plane */
  const F=Wm*1.75*(W>H?1.12:1),cam=P.bare&&st?10.4:7.4,zc=14,sc=9.7/n,hor=H*(P.bare?.5:st?.41:W>H?.39:.415)-cam*F/zc,up=(yr?.36:.74)*Math.min(1.2,.62+big/Wm*2.6),mx=(x,z)=>[(x/sc)+n/2,n/2-(z-zc)/sc];
  const sun=unit(dayTint(P,'#ffe7c6',.22)),amb=unit(mix2(S.mid,'#8fa3b8',.4)),hz=unit(mix2(S.low,S.mid,.45)),low=unit(S.low),deep=unit('#17394a'),shal=unit('#4f8583'),forest=unit('#36472f'),wood2=unit('#4d5b3a'),dry=unit('#8b8560'),rock=unit('#7d7466'),sand=unit('#c4b28f'),L=[side*.76,.52,.24],nt=[0,0,0],mw=Math.ceil(W/6)+2,MK=new Uint8Array(mw*(Math.ceil(H/6)+2));let q0,q1,n1,n2,n3,sea,shore,dep,rug;
  const paint=(p,o)=>{const f1=1-Math.exp(-Math.max(0,p.z-11)*.030);
    if(sea){const fres=Math.min(1,Math.max(0,.10+.62*Math.pow(sstep(9,46,p.z),.9))),gl=1+.10*(n1-.5)+.16*(n3-.5);for(let c=0;c<3;c++){let v=(deep[c]+(shal[c]-deep[c])*dep)*(.80+.25*n2)*gl;v+=(hz[c]-v)*fres*(.86+.28*(n3-.5));v+=(.90-v)*shore;v+=(hz[c]-v)*f1*.75;o[c]=v}return}
    MK[(p.y/6|0)*mw+(p.px/6|0)]=1;const shd=1-.80*sstep(-.02,.16,p.sh-p.alt),li=p.lit*shd,st0=1-p.up,bare=sstep(.30,.56,st0+.22*(n1-.5)+.14*(n2-.5))*.9,be=1-sstep(.012,.035,p.v+.016*(n2-.5)),dr=sstep(.42,.74,n1*.55+n2*.45)*.62;
    for(let c=0;c<3;c++){let al=forest[c]+(wood2[c]-forest[c])*n2;al+=(dry[c]-al)*dr;al+=(rock[c]*(.86+.3*n2)-al)*bare*.72;al+=(sand[c]-al)*be;al*=1+(1-bare)*(1-be)*.62*(rug-.5);let v=al*(amb[c]*(.46+.34*p.up)+sun[c]*li*1.22);v+=(hz[c]-v)*Math.min(1,f1*1.0+.05);o[c]=v}};
  const pre=p=>{const [u,t]=mx(p.x,p.z);q0=u;q1=t;const x=p.x,z=p.z;n1=.6*vnoise(x*1.7+seed,z*1.7)+.4*vnoise(x*4.1+3,z*4.1+seed);n2=.6*vnoise(x*8+z*3,z*8-x*3)+.4*vnoise(x*17-z*6,z*17+x*6);const e=u>1&&t>1&&u<n-2&&t<n-2?bi(E,u,t):-.2;sea=p.v<=0;
    if(sea){n3=.55*vnoise(x*6+z*1.2,z*22)+.45*vnoise(x*15,z*48+7);dep=sstep(-.075,-.004,e)*.62*(.7+.6*(n2-.2));const dd=-e+.010*(n1-.5);shore=(sstep(.0115,.001,dd)*sstep(.28,.62,n2)*.85+.30*sstep(.004,.0,Math.abs(dd-.022-.010*n1))*sstep(.5,.75,n1))}
    else rug=.5*vnoise(x*34+z*11,z*34-x*11)+.5*vnoise(x*71-z*20,z*71+x*20)};
  cx.fillStyle=S.low;cx.fillRect(0,0,W,H);
  await relief(cx,W,H,{hor,F,cam,z0:cam*F/(H*1.01-hor),z1:hor<-H*.17?44:cam*F/-hor*1.03,nz:900,side,sl:.62,L,pre,paint,hf:(x,z)=>{const [u,t]=mx(x,z);if(u<1||t<1||u>n-3||t>n-3)return 0;const e=bi(E,u,t);return e<=0?0:e*up+(sstep(.03,.09,e)*.020*(vnoise(x*30,z*30)+.6*vnoise(x*61+4,z*61)-.8))}},rest);
  /* the distance melts into the air, and thin mist lies on the water around the island */
  cx.fillStyle=vgrad(cx,0,H*.30,[[0,rgba(S.low,.55)],[.5,rgba(S.low,.16)],[1,rgba(S.low,0)]]);cx.fillRect(0,0,W,H*.30);
  const at=(u,t,v)=>{const x=(u-n/2)*sc,z=zc-(t-n/2)*sc;return [W/2+x*F/z,hor+(cam-(v||0))*F/z]},[,yb]=at(n/2,n*.16),[,yf]=at(n/2,n*.80);clouds(cx,W,-H*.08,Math.max(H*.10,yb),mix2(S.low,'#ffffff',.3),'#ffffff',W*.3,P.seed+31,.42);
  const dk=mix2('#0c2530',P.pal.near,.3);cx.fillStyle=vgrad(cx,H*.60,H,[[0,rgba(dk,0)],[.5,rgba(dk,P.bare?.12:.55)],[1,rgba(dk,P.bare?.3:.93)]]);cx.fillRect(0,H*.60,W,H);finish(cx,W,H,.10,P.seed);
  /* the names stand in the water, off their own coast */
  const by={};M.forEach(m=>{const o=by[m.k]=by[m.k]||{k:m.k,x:0,y:0,v:0},v=m.s*m.s;o.x+=m.x*v;o.y+=m.y*v;o.v+=v});const put=[],land=(x,y)=>MK[(y/6|0)*mw+(x/6|0)];
  if(!P.bare)Object.values(by).sort((a,b)=>b.v-a.v).forEach(o=>{cx.font=`500 27px ${FONT}`;const tw=cx.measureText(GN[o.k]).width,aa=SIDE.indexOf(o.k)/SIDE.length*Math.PI*2-Math.PI/2+.2;let best=null;
    const [x0,y0]=at(o.x/o.v,o.y/o.v),fl=cam/zc;
    for(const da of [0,.25,-.25,.5,-.5,.8,-.8,1.15,-1.15])for(let R=0;R<W;R+=8){const x=x0+R*Math.cos(aa+da),y=y0+R*Math.sin(aa+da)*fl*1.3;if(x-tw/2<34||x+tw/2>W-34||y<54||y>H*(st?.68:.735))break;let hit=false;
      for(let k=0;k<=8&&!hit;k++)for(const dy of [-26,-13,0,11])if(land(x-tw/2-8+(tw+16)*k/8,y+9+dy)){hit=true;break}
      if(hit||put.some(p=>Math.abs(p.x-x)<(p.w+tw)/2+22&&Math.abs(p.y-y)<44))continue;const cost=R+Math.abs(da)*90;if(!best||cost<best.cost)best={x,y,w:tw,cost};break}
    if(best){put.push(best);cx.shadowColor='rgba(8,34,46,.6)';cx.shadowBlur=10;say(cx,GN[o.k],best.x,best.y+9,27,500,'rgba(246,248,244,.94)','center');cx.shadowBlur=0}});
  return {n:M.length}}

/* Canyon: a summit for each workout (or week, or month), as high as its sets. The rock itself is laid down in order: a layer for each exercise (or workout), the oldest at the bottom, as thick as its sets */
function towersOf(P){const short=(d,o)=>fmtDate(dayStr(d),{year:undefined,...o});let T;
  if(P.k==='week')T=P.L.map(w=>({t:wd3(w),v:amount(w)}));
  else T=P.rows.map((q,i)=>({i,t:P.k==='year'?short(q.s,{day:undefined,month:'short'}):q.c>1?`${+dayStr(q.s).slice(8)}–${+dayStr(q.s+q.c-1).slice(8)}`:String(+dayStr(q.s).slice(8)),v:q.L.reduce((a,w)=>a+amount(w),0)}));
  return T.filter(t=>t.v>0)}
const layersOf=P=>(P.k==='week'?P.L.flatMap(w=>{const l=lines(w).filter(e=>e.sets.length);return l.length?l.map(e=>({v:e.sets.length,k:muscleOf(e.n)||'soft'})):[{v:w.min/3,k:chiefOf(w)}]}):P.L.map(w=>({v:amount(w),k:chiefOf(w)}))).filter(l=>l.v>0);
/* the muscle groups as natural stone: rust, slate, mauve, sage, ochre and cream, all close to one another */
const STONE={chest:'#a06a54',back:'#7f7a78',shoulders:'#8c6f6b',arms:'#8b8a70',legs:'#c29a6c',core:'#d9c8a4',hard:'#875848',easy:'#c0b6a2',soft:'#a3958a',str:'#ad9b82'};
async function artCanyon(cx,W,H,st,P){
  const rest=pacer(P.stop),A=towersOf(P),n=A.length,slots=P.k==='week'?n:P.rows.length,r=rng(P.seed+41),S=daySky(P),sd=(P.seed*3.7)%180,wide=W>H,side=r()<.5?-1:1;
  /* a long lens from the rim: far things stand close behind one another */
  const F=1080*2.55,cam=4.75,hor=H*(P.bare?(st?.34:.27):st?.27:wide?.20:.235),full={week:28,month:140,year:480}[P.k],TOP=3.75,room=W*.88/slots;
  const T=A.map((t,j)=>{const i=t.i??j,h=.55+(TOP-.55)*Math.min(1.1,t.v/full),z=17.4+(n>6?9.4:6.2)*h/TOP+(r()-.5)*1.1;/* the low ones stand in front, so none is hidden */return {t:t.t,z,h,x:(W*.06+room*(i+.5)-W/2+(r()-.5)*room*.12)*z/F,r:Math.max(1.0,Math.min(3.0,room*z/F*.60+h*(n>6?.27:.40))),a:r()*6.28}});
  /* hard and soft beds: water cuts cliffs in the first and slopes in the second, at the same level everywhere */
  const BED=[0];while(BED[BED.length-1]<5.2)BED.push(BED[BED.length-1]+.30+.42*r());
  const terr=h=>{if(h<=0)return h;let i=0;while(h>BED[i+1])i++;const a=BED[i],b=BED[i+1],f=(h-a)/(b-a);return a+(b-a)*(f<.62?.40*Math.pow(f/.62,1.15):f<.80?.40+.56*sstep(.60,.82,f):.96+.04*(f-.80)/.20)},raw=v=>{let a=0,b=6;for(let i=0;i<24;i++){const m=(a+b)/2;if(terr(m)<v)a=m;else b=m}return b};
  /* the land on a map, then a long time of rain */
  const C=wide?26:32,XW=wide?25:15,z0=(cam-1.75)*F/(H*1.01-hor),zN=z0-.4,zF=35,gw=Math.round(XW*C),gh=Math.round((zF-zN)*C),E=new Float32Array(gw*gh),riv=z=>.75*Math.sin(z*.62+sd)+.45*Math.sin(z*1.3+sd*2)+side*.4;
  T.forEach(t=>t.q=raw(t.h));
  for(let j=0;j<gh;j++){if(j%16===0)await rest();const z=zN+j/C;for(let i=0;i<gw;i++){const x=(i-gw/2)/C,wx=vnoise(x*.42+sd,z*.42)-.5+.5*(vnoise(x*.95+7,z*.95+sd)-.5),wz=vnoise(x*.42+40,z*.42+sd)-.5+.5*(vnoise(x*.95+50,z*.95+9)-.5),rg=ridged(x*.30+sd+wx*.5,z*.30+wz*.5,5);
      /* low spurs everywhere, falling to the river */
      let v=.12+1.15*Math.max(0,rg-.18)*sstep(.1,1.9,Math.abs(x-riv(z)))+.10*vnoise(x*1.7,z*1.7);
      for(const t of T){const dx=x-t.x+wx*1.15,dz=(z-t.z+wz*1.15)*.88,d=Math.hypot(dx,dz)/t.r;if(d>1.9)continue;const an=Math.atan2(dz,dx),sp=1+.30*Math.cos(an*3+t.a+d*1.3)*Math.min(1,d*2)+.16*Math.cos(an*5+t.a*2)*Math.min(1,d*2),e=Math.min(t.q,t.q*1.10*Math.exp(-Math.pow(d/sp,1.45)*1.55)+.42*(rg-.42)*Math.min(1,d*3));if(e>v)v=e+(v*.10)*(1-e/t.q)}
      const e=Math.abs(x-riv(z));E[j*gw+i]=v*(1-.90*(1-sstep(.04,.62,e))*(1-sstep(14.6,16.4,z)))}}
  await erode(E,gw,wide?72000:52000,r,rest,gh,{cap:8.5,steps:56});
  const G=(M,x,z)=>{let u=x*C+gw/2,t=(z-zN)*C;u=u<0?0:u>gw-1.01?gw-1.01:u;t=t<0?0:t>gh-1.01?gh-1.01:t;const i=u|0,j=t|0,f=u-i,g=t-j,k=j*gw+i;return (M[k]*(1-f)+M[k+1]*f)*(1-g)+(M[k+gw]*(1-f)+M[k+gw+1]*f)*g};
  /* smoother than the grid */
  const G3=(x,z)=>{const o=.32/C;return .4*G(E,x,z)+.15*(G(E,x-o*2,z)+G(E,x+o*2,z)+G(E,x,z-o*2)+G(E,x,z+o*2))};
  /* low sun from the side and a little behind: long shadows over the whole map; and how closed in each place is */
  const V=new Float32Array(gw*gh),SH=new Float32Array(gw*gh),AO=new Float32Array(gw*gh);for(let k=0;k<V.length;k++)V[k]=terr(E[k]);await rest();
  const kz=.42,sl=.40/C*Math.hypot(1,kz);for(let q=0;q<gw;q++){const i=side>0?gw-1-q:q,p=i+side;for(let j=0;j<gh;j++){let m=-1;if(q){const t=Math.min(gh-1.01,j+kz),b=t|0,f=t-b,k=b*gw+p;m=Math.max(V[k]*(1-f)+V[k+gw]*f,SH[k]*(1-f)+SH[k+gw]*f)-sl}SH[j*gw+i]=m}if(q%60===0)await rest()}
  {const B=Float32Array.from(V),t=new Float32Array(Math.max(gw,gh)),R=Math.round(C*.55),pass=(s,d,n)=>{let a=0,c=0;for(let i=-R;i<n;i++){if(i+R<n){a+=B[s+(i+R)*d];c++}if(i-R-1>=0){a-=B[s+(i-R-1)*d];c--}if(i>=0)t[i]=a/c}for(let i=0;i<n;i++)B[s+i*d]=t[i]};for(let u=0;u<2;u++){for(let j=0;j<gh;j++)pass(j*gw,1,gw);await rest();for(let i=0;i<gw;i++)pass(i,gw,gh);await rest()}for(let k=0;k<V.length;k++)AO[k]=Math.max(0,Math.min(1,(B[k]-V[k])*.85+.18))}
  /* the layers of the rock */
  const L=layersOf(P),tot=L.reduce((a,l)=>a+l.v,0),N=1400,LU=new Float32Array(N*3),cap=Math.max(...T.map(t=>t.h))*1.01;{let u=0;L.forEach((l,q)=>{const a=u/tot,b=(u+=l.v)/tot,c=mix(STONE[l.k]||STONE.str,'#a5795c',.38),lift=.90+.20*((q*.618)%1);for(let m=Math.floor(a*N);m<Math.min(N,Math.ceil(b*N));m++){const e=lift*(.80+.40*vnoise(m*.06,q*3.3))*(.92+.16*vnoise(m*.3,q));for(let k=0;k<3;k++)LU[m*3+k]=c[k]/255*e}})}
  const inside=(x,z)=>z<zF-.1&&Math.abs(x)<XW/2-.1;
  const hf=(x,z)=>{if(inside(x,z)){const g=(ridged(x*2.1+sd,z*2.1,4)-.45)*.17+(vnoise(x*9,z*9)-.5)*.030,h=G3(x,z),e=h+g*sstep(.05,.5,h);let v=terr(Math.max(.02,e));if(z>zF-3)v*=1-.5*sstep(zF-3,zF,z);return v}
    /* the far rim: only scenery, pale and level */
    const rg=ridged(x*.085+sd,z*.075,5);return .30+terr(3.05*sstep(.0,.55,(z-39)*.055+(rg-.42)*1.5)*sstep(35.4,41.5,z))};
  const sun=unit(dayTint(P,'#ffc68c',.30)),amb=unit(mix2('#7d92b8',S.mid,.35)),hz=unit(mix2(S.mid,mix2(S.low,'#8ea3c4',.45),.62)),glow=unit(mix2(S.low,dayTint(P,'#ffdcb4',.2),.5)),scrub=unit('#5f6246'),dust=unit('#9c7b5e'),pool=unit(mix2(S.mid,'#6c8790',.5)),LD=[side*.78,.36,.33];let sh,ao,far,tilt,k1,k2,ru,bush,wet,bank,rip;
  const pre=p=>{const {x,z}=p;far=!inside(x,z);sh=far?-9:G(SH,x,z);ao=far?.25:G(AO,x,z);tilt=.05*(vnoise(x*.18+sd,z*.18)-.5)+.012*(vnoise(x*1.9,z*1.9)-.5);k1=vnoise(x*7+sd,z*7);k2=vnoise(x*23,z*23+sd);ru=.5*vnoise(x*15+z*6,z*15-x*6)+.5*vnoise(x*47-z*9,z*47+x*9);bush=sstep(.50,.66,.45*vnoise(x*12+5,z*12)+.55*vnoise(x*39,z*39));{const e=Math.abs(x-riv(z)+.16*(vnoise(z*2.3,1)-.5)+.07*(vnoise(z*7,x*5)-.5)),w=.022+.085*vnoise(z*1.9+sd,3)**1.3+.018*vnoise(x*11,z*11);wet=!far&&z<16.6?sstep(w,w*.72,e)*sstep(16.6,15.4,z):0;bank=!far&&z<17?sstep(.34,.07,e+.20*(k1-.5))*(1-wet):0;rip=.6*vnoise(x*9,z*30)+.4*vnoise(x*26,z*80)}};
  const paint=(p,o)=>{const t=(p.alt+tilt)/cap+.006*(vnoise(p.x*4+p.z*3,p.alt*6)-.5),q=(Math.max(0,Math.min(.999,t))*N|0)*3,ta=sstep(.50,.84,p.up),al0=p.x*.75+p.z*.65,tx=1+(1-ta)*(.26*(vnoise(al0*9+sd,p.alt*4)-.5)+.34*(vnoise(al0*29+p.alt*9,p.alt*21-al0*8)-.5))+ta*.42*(ru-.5)+.14*(k1-.5),
      sd1=1-.96*sstep(-.02,.16,sh-p.alt),li=p.lit*sd1,sky=(.30+.42*p.up)*(1-.62*ao),air=1-Math.exp(-(Math.max(0,p.z-15.5)*.030+Math.max(0,p.z-34)*.050)*(1+.75*sstep(2.6,0,p.alt)));
    for(let c=0;c<3;c++){let al=LU[q+c];al+=(dust[c]*.62-al*.62)*ta*.55;al+=(scrub[c]*.72-al)*bush*ta*.62;let v=al*tx*(amb[c]*sky*1.05+sun[c]*li*1.72+sun[c]*.05*(1-ao));if(p.alt<.34){v+=(scrub[c]*(.30+.30*ru)*(sky+li*1.1)-v)*bank*.75;if(wet)v+=((pool[c]*.35+glow[c]*(.16+.42*rip))*(.34+.66*sd1)*.86-v)*wet}v+=(hz[c]+(glow[c]-hz[c])*sstep(30,60,p.z)-v)*air;o[c]=v}};
  cx.fillStyle=vgrad(cx,0,hor*1.04,[[0,S.top],[.55,S.mid],[1,rgbHex(glow.map(v=>Math.round(v*255)))]]);cx.fillRect(0,0,W,H);clouds(cx,W,-hor*.1,hor*.95,mix2(S.low,'#ffffff',.1),dayTint(P,'#fff1e0',.2),side>0?W*.8:W*.2,P.seed+8,.55);
  await relief(cx,W,H,{hor,F,cam,z0,z1:88,nz:940,side,sl:.40,L:LD,pre,paint,hf},rest);
  const dk=mix2('#17141c',P.pal.near,.4),z=P.bare?.45:1;cx.fillStyle=vgrad(cx,H*.56,H,[[0,rgba(dk,0)],[.5,rgba(dk,.55*z)],[1,rgba(dk,.94*z)]]);cx.fillRect(0,H*.56,W,H);
  {const g=cx.createRadialGradient(W/2,H*.42,Math.min(W,H)*.45,W/2,H*.45,Math.hypot(W,H)*.62);g.addColorStop(0,rgba(dk,0));g.addColorStop(1,rgba(dk,.34));cx.fillStyle=g;cx.fillRect(0,0,W,H)}finish(cx,W,H,.13,P.seed);
  if(!P.bare){const put=[];T.forEach(t=>{const x=Math.max(50,Math.min(W-50,W/2+t.x*F/t.z));let y=hor+(cam-t.h)*F/t.z-24;while(put.some(q=>Math.abs(q[0]-x)<66&&Math.abs(q[1]-y)<30))y-=30;put.push([x,y]);cx.shadowColor='rgba(28,26,40,.75)';cx.shadowBlur=11;say(cx,t.t,x,y,P.k==='year'?24:27,500,'rgba(255,252,246,.96)','center');cx.shadowBlur=0})}
  return {n}}

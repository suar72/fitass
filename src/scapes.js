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
async function erode(E,n,drops,r,rest){const R=3,B=[];let tw=0;for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){const v=Math.max(0,R-Math.hypot(x,y));if(v){B.push([y*n+x,v]);tw+=v}}B.forEach(b=>b[1]/=tw);
  for(let t=0;t<drops;t++){if(t%600===0)await rest();let x=R+1+r()*(n-2*R-3),y=R+1+r()*(n-2*R-3),dx=0,dy=0,sp=1,wa=1,sd=0;if(E[(y|0)*n+(x|0)]<=0)continue;
    for(let s=0;s<44;s++){const i=x|0,j=y|0,u=x-i,v=y-j,k=j*n+i,a=E[k],b=E[k+1],c=E[k+n],d=E[k+n+1],gx=(b-a)*(1-v)+(d-c)*v,gy=(c-a)*(1-u)+(d-b)*u,h0=a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v;
      dx=dx*.08-gx*.92;dy=dy*.08-gy*.92;const l=Math.hypot(dx,dy);if(l<1e-9)break;dx/=l;dy/=l;x+=dx;y+=dy;if(x<R+1||y<R+1||x>n-R-2||y>n-R-2)break;
      const p=x|0,o=y|0,e=x-p,f=y-o,m=o*n+p,h1=E[m]*(1-e)*(1-f)+E[m+1]*e*(1-f)+E[m+n]*(1-e)*f+E[m+n+1]*e*f,dh=h1-h0,cp=Math.max(-dh,.0006)*sp*wa*5.5;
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

/* Canyon: a tower of rock for each workout (or week, or month), as high as its sets. Its layers are the exercises (or workouts), the oldest at the bottom, on one scale throughout */
function towersOf(P){const short=(d,o)=>fmtDate(dayStr(d),{year:undefined,...o}),sum=A=>A.reduce((q,l)=>q+l.v,0);let T;
  if(P.k==='week')T=P.L.map(w=>{const l=lines(w).filter(e=>e.sets.length);return {t:wd3(w),L:l.length?l.map(e=>({v:e.sets.length,k:muscleOf(e.n)||'soft'})):[{v:w.min/3,k:chiefOf(w)}]}});
  else T=P.rows.map((q,i)=>({i,t:P.k==='year'?short(q.s,{day:undefined,month:'short'}):q.c>1?`${+dayStr(q.s).slice(8)}–${+dayStr(q.s+q.c-1).slice(8)}`:String(+dayStr(q.s).slice(8)),L:q.L.map(w=>({v:amount(w),k:chiefOf(w)}))}));
  return T.map(t=>({...t,L:t.L.filter(l=>l.v>0)})).map(t=>({...t,v:sum(t.L)})).filter(t=>t.v>0)}
/* the muscle groups as natural stone: rust, slate, mauve, sage, ochre and cream, all close to one another */
const STONE={chest:'#a06a54',back:'#7f7a78',shoulders:'#8c6f6b',arms:'#8b8a70',legs:'#c29a6c',core:'#d9c8a4',hard:'#875848',easy:'#c0b6a2',soft:'#a3958a',str:'#ad9b82'};
async function artCanyon(cx,W,H,st,P){
  const rest=pacer(P.stop),A=towersOf(P),n=A.length,r=rng(P.seed+41),S=daySky(P),sd=(P.seed*3.7)%180,wide=W>H,side=r()<.5?-1:1,Wb=Math.min(W,1180),F=Wb*1.42,cam=2.35,hor=H*(P.bare?(wide?.55:st?.60:.50):wide?.46:st?.435:.43),N=512;
  /* height on a fixed scale, so that two weeks, months or years can be compared */
  const full={week:28,month:140,year:480}[P.k],slots=P.k==='week'?n:P.rows.length,room=W*.90/slots,tall=(P.k==='year'?wide?.44:.31:wide?.50:.38)*Math.min(H,1350);
  const T=A.map((t,j)=>{const i=t.i??j,z=slots<4?[12.2,11.2,12.6][i%3]:[11.4,13.4,12.1,14.2][i%4],x=(W*(.05)+room*(i+.5)-W/2+(r()-.5)*room*.10)*z/F,h=Math.max(.07,Math.min(1.12,t.v/full))*tall*z/F,R=Math.min(2.0,Math.max(.50,room*z/F*(slots<4?.68:slots<7?.84:1.12))),LU=new Float32Array(N*3);let u=0;
    t.L.forEach((l,q)=>{const a=u/t.v,b=(u+=l.v)/t.v,c=mix(STONE[l.k]||STONE.str,'#a58c76',P.k==='year'?.46:.28),lift=.92+.16*((q*.618+i*.31)%1);for(let m=Math.floor(a*N);m<Math.min(N,Math.ceil(b*N));m++){const e=lift*(.82+.36*vnoise(m*h*.10,q*3.3+i*7))*(.90+.20*vnoise(m*h*.42,q+i*5));for(let k=0;k<3;k++)LU[m*3+k]=c[k]/255*e}});
    return {x,z,h,R,LU,t:t.t,a:r()*6.28,j:(r()-.5)*.08,k:3+Math.floor(r()*3)}});
  /* rubble at the foot, then cliffs with a ledge between them, and a flat top */
  const prof=(d,j)=>d<=0?0:d<.40?.27*Math.pow(d/.40,1.35):d<.50?.27+(.33+j)*sstep(.40,.50,d):d<.62?.60+j+.06*(d-.50)/.12:d<.71?.66+j+(.31-j)*sstep(.62,.71,d):.97+.03*Math.min(1,(d-.71)/.2);
  const riv=x=>7.7+.62*Math.sin(x*.85+sd)+.28*Math.sin(x*2.1+sd*2)-side*x*.12;let who=-1;
  const hf=(x,z)=>{const wx=vnoise(x*.8+sd,z*.8)-.5,wz=vnoise(x*.8+40,z*.8+sd)-.5,plain=.05*(vnoise(x*.7+sd,z*.7)-.3)+.018*(vnoise(x*3.1,z*3.1)-.5);let v=plain,g=null;who=-1;
    for(let i=0;i<n;i++){const t=T[i],dx=x-t.x,dz=(z-t.z)/1.35;if(Math.abs(dx)>t.R*1.35||Math.abs(dz)>t.R*1.35)continue;const px=dx+wx*t.R*.55,pz=dz+wz*t.R*.55,l=Math.hypot(px,pz)/t.R;if(l>1.12)continue;
      if(!g)g=[ridged(x*1.05+wx+sd,z*1.05+wz,4)-.45,(ridged(x*3.1+sd,z*3.1,3)-.45)*(.45+.55*sstep(24,10,z)),vnoise(x*9,z*9)-.5];
      const d=(1-l)*1.42+.13*Math.cos(Math.atan2(pz,px)*t.k+t.a)*l+g[0]*(slots>6?.42:.27)+g[1]*(slots>6?.11:.085)+g[2]*.03,h=t.h*prof(d,t.j)+(d>0&&d<.45?.05*g[1]:0);if(h>v){v=h;who=i}}
    const e=Math.abs(z-riv(x));if(who<0)v-=.05*sstep(.5,.15,e);
    /* only scenery: low land very far away */
    if(z>26)v=Math.max(v,sstep(26,40,z)*(.25+1.0*sstep(.42,.62,ridged(x*.045+sd,z*.05,4))+.12*ridged(x*.3,z*.3,3)));return v};
  const sun=unit(dayTint(P,'#ffdfb8',.26)),amb=unit(mix2(S.mid,'#8d9fb8',.5)),hz=unit(mix2(S.low,S.mid,.55)),glow=unit(S.low),scrub=unit('#6f7258'),dust=unit('#a58a70'),green=unit('#5d6b48'),pool=unit(mix2(S.mid,'#8fa3a8',.5)),L=[side*.84,.42,-.12];let LU,th,tilt,cr,sc1,k1,k2,ru,wet,bank,ripple;
  const pre=p=>{const {x,z}=p;hf(x,z);LU=who<0?null:T[who].LU;th=who<0?1:T[who].h;tilt=.030*(vnoise(x*.8+sd,z*.8)-.5)+.012*(vnoise(x*2.6,z*2.6)-.5);k1=vnoise(x*6+sd,z*6);k2=vnoise(x*19,z*19+sd);cr=.5*k1+.5*k2;sc1=sstep(.52,.74,.5*vnoise(x*9+5,z*9)+.5*vnoise(x*31,z*31));ru=.5*vnoise(x*13+z*5,z*13-x*5)+.5*vnoise(x*43-z*9,z*43+x*9);
    const e=Math.abs(z-riv(x)+.10*(vnoise(x*3.1,z)-.5)),w=.13+.05*vnoise(x*1.1,4);wet=who<0?sstep(w,w-.035,e):0;bank=who<0?sstep(.75,.12,e+.35*(k1-.5)):0;ripple=.5*vnoise(x*7,z*40)+.5*vnoise(x*22,z*95)};
  const paint=(p,o)=>{const shade=1-.90*sstep(-.05,.30,p.sh-p.alt),li=p.lit*shade,air=1-Math.exp(-(Math.max(0,p.z-7)*.026+Math.max(0,p.z-19)*.055)*(1+.4*sstep(1.2,0,p.alt)));
    if(wet>.02||!LU){for(let c=0;c<3;c++){let al=dust[c]*(.80+.40*ru)*(.90+.22*k1);al+=(scrub[c]*.80-al)*sc1*.55;al+=(green[c]*(.7+.5*ru)-al)*bank*.8;let v=al*(amb[c]*(.50+.26*p.up)+sun[c]*li*1.18);
        /* water mirrors the sky, and is as dark as the ground where a cliff shades it */
        const wv=pool[c]*(.66+.30*ripple)*(.36+.64*shade);v+=(wv-v)*wet;v+=(hz[c]+(glow[c]-hz[c])*air*.5-v)*air;o[c]=v}return}
    const t=p.alt/th+tilt+.010*(vnoise(p.x*3.1+p.z*2.3,p.alt*5)-.5),n0=(Math.max(0,Math.min(.998,t))*N|0)*3,ta=sstep(.46,.80,p.up),along=p.x*.7+p.z*.7,tx=1+.34*(vnoise(along*8+sd,p.alt*7)-.5)*(1-ta)+.30*(vnoise(along*27,p.alt*34)-.5)*(1-ta*.5)+.40*(ru-.5)*ta-.22*sstep(.60,.80,cr)*(1-ta);
    for(let c=0;c<3;c++){let al=LU[n0+c];al+=(dust[c]*.55-al*.55)*ta*.50;al+=(scrub[c]*.8-al)*sc1*ta*.45;let v=al*tx*(amb[c]*(.50+.26*p.up)+sun[c]*li*1.26);v+=(hz[c]+(glow[c]-hz[c])*air*.5-v)*air;o[c]=v}};
  cx.fillStyle=vgrad(cx,0,hor*1.04,[[0,S.top],[.55,S.mid],[1,S.low]]);cx.fillRect(0,0,W,H);clouds(cx,W,hor*.02,hor*.92,mix2(S.low,'#ffffff',.2),'#ffffff',side>0?W*.8:W*.2,P.seed+8,.50);
  await relief(cx,W,H,{hor,F,cam,z0:cam*F/(H*1.01-hor),z1:80,nz:960,side,sl:.46,L,pre,paint,hf},rest);
  const dk=mix2('#1d1715',P.pal.near,.35),z=P.bare?.35:1;cx.fillStyle=vgrad(cx,H*.60,H,[[0,rgba(dk,0)],[.5,rgba(dk,.52*z)],[1,rgba(dk,.93*z)]]);cx.fillRect(0,H*.60,W,H);finish(cx,W,H,.10,P.seed);
  if(!P.bare){const put=[];T.forEach(t=>{const x=Math.max(50,Math.min(W-50,W/2+t.x*F/t.z)),y=hor+(cam-t.h*1.02)*F/t.z-20;let Y=y;if(put.some(q=>Math.abs(q[0]-x)<62&&Math.abs(q[1]-Y)<28))Y-=30;put.push([x,Y]);cx.shadowColor='rgba(40,34,44,.55)';cx.shadowBlur=10;say(cx,t.t,x,Y,P.k==='year'?24:27,500,'rgba(255,252,246,.96)','center');cx.shadowBlur=0})}
  return {n}}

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
async function artIsland(cx,W,H,st,P){
  const rest=pacer(P.stop),M=hillsOf(P,W),q=Math.min(1,(cx.getTransform().a||1)*1.15),w=Math.round(W*q),h=Math.round(H*q),seed=P.seed%97,yr=P.k==='year',cy=H*(st?.40:.395);
  /* the whole island in view, in the middle of the open water */
  let a=1e9,b=-1e9,c=1e9,d=-1e9;M.forEach(m=>{a=Math.min(a,m.x-m.s);b=Math.max(b,m.x+m.s);c=Math.min(c,m.y-m.s);d=Math.max(d,m.y+m.s)});const f=Math.min(1,W*.74/(b-a),H*.50/(d-c));M.forEach(m=>{m.x=W/2+(m.x-(a+b)/2)*f;m.y=cy+(m.y-(c+d)/2)*f;m.s*=f});
  /* the shape of the land on a coarse grid */
  const G=9,gw=Math.ceil(W/G)+3,gh=Math.ceil(H/G)+3,E=new Float32Array(gw*gh),K=new Float32Array(gw*gh),big=Math.max(...M.map(m=>m.s));
  for(const m of M){const R=m.s*2.6,x0=Math.max(0,Math.floor((m.x-R)/G)),x1=Math.min(gw-1,Math.ceil((m.x+R)/G)),y0=Math.max(0,Math.floor((m.y-R)/G)),y1=Math.min(gh-1,Math.ceil((m.y+R)/G)),hi=.55+.45*m.s/big;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const e=hi*Math.exp(-((x*G-m.x)**2+(y*G-m.y)**2)/(m.s*m.s)*1.05);E[y*gw+x]+=e*e;const p=hi*Math.exp(-((x*G-m.x)**2+(y*G-m.y)**2)/(m.s*m.s)*3.4);if(p>K[y*gw+x])K[y*gw+x]=p}}
  for(let i=0;i<E.length;i++)E[i]=Math.sqrt(E[i]);
  const at=(x,y,E)=>{x=Math.max(0,Math.min(gw-2.01,x/G));y=Math.max(0,Math.min(gh-2.01,y/G));const i=x|0,j=y|0,u=x-i,v=y-j,k=j*gw+i;return (E[k]*(1-u)+E[k+1]*u)*(1-v)+(E[k+gw]*(1-u)+E[k+gw+1]*u)*v};
  const wob=Math.max(26,Math.min(80,big*.62)),fr=1/Math.max(70,Math.min(190,big*1.5)),Z=new Float32Array(w*h),SEA=.34;
  for(let j=0;j<h;j++){if(j%6===0)await rest();const y=j/q;for(let i=0;i<w;i++){const x=i/q,e0=at(x,y,E);if(e0<.004){Z[j*w+i]=-1;continue}
      const X=(x+400)*fr+seed,Y=(y-cy+900)*fr+seed*.7,wx=vnoise(X*1.3,Y*1.3)-.5+.5*(vnoise(X*3.1,Y*3.1+9)-.5)+.25*(vnoise(X*7,Y*7+3)-.5),wy=vnoise(X*1.3+31,Y*1.3+17)-.5+.5*(vnoise(X*3.1+7,Y*3.1+40)-.5)+.25*(vnoise(X*7+5,Y*7+60)-.5),e=at(x+wx*wob*1.5,y+wy*wob*1.5,E)-SEA;
      if(e<=0){Z[j*w+i]=e;continue}const R=ridged(X*.95+wx*.4,Y*.95+wy*.4,yr?4:5),pk=at(x+wx*wob*.7,y+wy*wob*.7,K);Z[j*w+i]=e*.12+sstep(-.02,.24,e)*(Math.min(e,.5)*(.20+.55*R)+pk*(.34+.52*R)*(yr?.62:1))}}
  /* light from the upper left: slopes, long soft shadows, and hollows a little darker */
  const T=document.createElement('canvas');T.width=w;T.height=h;const g=T.getContext('2d'),im=g.createImageData(w,h),D=im.data,C=s=>hex(s),sand=C('#e3d0a6'),grass=C('#8d9f63'),wood=C('#476b4a'),dark=C('#2c4d3c'),rock=C('#94897a'),pale=C('#cfc6b6'),s0=C('#93c9bf'),s1=C('#4a98a0'),s2=C('#1f637a'),s3=C('#0f3f59'),sun=C(dayTint(P,'#fff0d8',.28)).map(v=>v/255),amb=C('#9fbcd6').map(v=>v/255),up=.98*Math.max(yr?58:90,big)*q,sh=new Float32Array(w*h),mx=(A,B,t)=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t];
  for(let j=0;j<h;j++){if(j%8===0)await rest();for(let i=0;i<w;i++){const k=j*w+i,z=Z[k],zz=Math.max(0,z);sh[k]=i&&j?Math.max(zz,(sh[k-w-1]*.7+sh[k-1]*.18+sh[k-w]*.12)-1.05/up):zz;
      const x=i/q,y=j/q,n1=vnoise(x*.021+seed,y*.021),n2=.6*vnoise(x*.112+y*.078,y*.112-x*.078+seed)+.4*vnoise(x*.19-y*.16+7,y*.19+x*.16),n3=.45*vnoise(x*.27+y*.21+9,y*.27-x*.21)+.35*vnoise(x*.41-y*.33,y*.41+x*.33+5)+.2*vnoise(x*.83+y*.4,y*.83-x*.4);let col;
      if(z<=0){/* the sea floor falls away; reefs and sandbanks show through */
        const t=Math.min(1,-z/SEA),v=t+.10*(n1-.5)+.05*(n2-.5)*(1-t);col=v<.16?mx(s0,s1,Math.max(0,v)/.16):v<.55?mx(s1,s2,(v-.16)/.39):mx(s2,s3,Math.min(1,(v-.55)/.45));
        const rip=1+.035*(vnoise(x*.05+y*.018,y*.16)-.5)+.05*(vnoise(x*.012,y*.03+4)-.5),foam=sstep(.030+.022*n1,0,-z)*sstep(.30,.75,n2*.55+n3*.45+.18),sd=1-.18*sstep(0,.12,sh[k]);
        col=mx(col,[238,246,240],foam*.62);D[k*4]=col[0]*rip*sd;D[k*4+1]=col[1]*rip*sd;D[k*4+2]=col[2]*rip*sd;D[k*4+3]=255;continue}
      const l=i?Z[k-1]:z,r=i<w-1?Z[k+1]:z,u=j?Z[k-w]:z,o=j<h-1?Z[k+w]:z,nx=(Math.max(-.01,l)-Math.max(-.01,r))*up*.5,ny=(Math.max(-.01,u)-Math.max(-.01,o))*up*.5,il=1/Math.sqrt(nx*nx+ny*ny+1),steep=1-il;
      const lit=Math.max(0,(-nx*.52-ny*.52+.68)*il)*(1-.58*sstep(.004,.10,sh[k]-z)),bare=sstep(.36,.70,steep+.30*(z-.42)+.16*(n1-.5)),gl=sstep(.38,.62,n1*.6+n2*.4);
      col=mx(sand,grass,sstep(.018,.045,z+.012*(n2-.5)));col=mx(col,mx(wood,dark,sstep(.36,.64,n3)),sstep(.035,.085,z+.03*(n1-.5))*(1-.55*gl));col=mx(col,mx(rock,pale,sstep(.35,.85,z+.2*(n2-.5))),bare);
      const tx=1+.42*(n3-.5)*(1-bare*.4),ao=.62+.38*il;for(let m=0;m<3;m++)D[k*4+m]=Math.min(255,col[m]*tx*(amb[m]*.56*ao+sun[m]*lit*1.12));D[k*4+3]=255}}
  g.putImageData(im,0,0);cx.drawImage(T,0,0,W,H);
  /* thin cloud at the edges, with its shadow on the water */
  clouds(cx,W,H*(st?.0:-.02),H*.17,'#dfeaee','#ffffff',W*.5,P.seed+3,.30);
  cx.fillStyle=vgrad(cx,H*.52,H,[[0,rgba('#082a3d',0)],[.6,rgba('#082a3d',.55)],[1,rgba('#061d2b',.95)]]);cx.fillRect(0,H*.52,W,H);
  finish(cx,W,H,.06,P.seed);
  /* the names stand in the water, off their own coast */
  const by={};M.forEach(m=>{const o=by[m.k]=by[m.k]||{k:m.k,x:0,y:0,v:0};const v=m.s*m.s;o.x+=m.x*v;o.y+=m.y*v;o.v+=v});const put=[],land=(x,y)=>{const i=Math.round(x*q),j=Math.round(y*q);return i>=0&&j>=0&&i<w&&j<h&&Z[j*w+i]>-.06};
  Object.values(by).sort((a,b)=>b.v-a.v).forEach(o=>{const x0=o.x/o.v,y0=o.y/o.v,tw=(cx.font=`500 27px ${FONT}`,cx.measureText(GN[o.k]).width),aa=SIDE.indexOf(o.k)/SIDE.length*Math.PI*2-Math.PI/2+.2;let best=null;
    for(const da of [0,.25,-.25,.5,-.5,.8,-.8,1.15,-1.15]){for(let R=0;R<W;R+=10){const x=x0+R*Math.cos(aa+da),y=y0+R*Math.sin(aa+da),L=x-tw/2,q2=x+tw/2;if(L<40||q2>W-40||y<60||y>H*(st?.66:.70))break;let hit=false;for(let u=0;u<=6&&!hit;u++)hit=land(L+tw*u/6,y-22)||land(L+tw*u/6,y+6);if(hit||put.some(p=>Math.abs(p.x-x)<(p.w+tw)/2+22&&Math.abs(p.y-y)<44))continue;const cost=R+Math.abs(da)*90;if(!best||cost<best.cost)best={x,y,w:tw,cost};break}}
    if(best){put.push(best);cx.shadowColor='rgba(6,40,56,.55)';cx.shadowBlur=9;say(cx,GN[o.k],best.x,best.y,27,500,'rgba(244,250,247,.94)','center');cx.shadowBlur=0}});
  return {n:M.length}}

/* Canyon: layers of rock, the oldest at the bottom. A layer is an exercise in a week, a workout in a month and a week in a year; its thickness is the sets, its colour the main muscle group */
function layersOf(P){const A=[];
  if(P.k==='week')P.L.forEach(w=>{const l=lines(w).filter(e=>e.sets.length);if(l.length)l.forEach(e=>A.push({v:e.sets.length,k:muscleOf(e.n)||'soft'}));else A.push({v:w.min/3,k:chiefOf(w)})});
  else if(P.k==='month')P.L.forEach(w=>A.push({v:amount(w),k:chiefOf(w)}));
  else{const S=new Map();P.L.forEach(w=>{const m=mon0(dn(w));S.set(m,[...(S.get(m)||[]),w])});[...S].sort((a,b)=>a[0]-b[0]).forEach(([,L])=>{const D={};let v=0;L.forEach(w=>{const l=lines(w);let n=0;l.forEach(e=>{const g=muscleOf(e.n)||'soft';D[g]=(D[g]||0)+e.sets.length;n+=e.sets.length});if(!n){n=w.min/3;const g=chiefOf(w);D[g]=(D[g]||0)+n}v+=n});A.push({v,k:Object.keys(D).sort((a,b)=>D[b]-D[a])[0]})})}
  return A.filter(l=>l.v>0)}
/* the colours of the muscle groups, as pigments in sandstone */
const STONE={chest:'#a9604a',back:'#7d8288',shoulders:'#8d7078',arms:'#84917d',legs:'#c89862',core:'#dcc79d',hard:'#8c4640',easy:'#b9b3a6',soft:'#a8958f',str:'#a99a86'};
async function artCanyon(cx,W,H,st,P){
  const rest=pacer(P.stop),A=layersOf(P),r=rng(P.seed+41),q=Math.min(1.1,(cx.getTransform().a||1)*1.25),w=Math.round(W*q),h=Math.round(H*q),hor=H*(st?.44:.455),F=W*1.02,TT=3.1,cam=1.02,z0=st?.98:1.42,z1=46,nz=860,sd=(P.seed*3.7)%180,side=r()<.5?-1:1;
  /* colour by height: fine bedding inside each layer, a thin dark seam between two */
  const N=2048,tot=A.reduce((s,l)=>s+l.v,0),LU=new Float32Array(N*3);{let u=0;A.forEach((l,i)=>{const a=u/tot,b=(u+=l.v)/tot,c=mix(STONE[l.k]||STONE.str,'#b08e70',.26),lift=.93+.14*((i*.618)%1);for(let n=Math.floor(a*N);n<Math.min(N,Math.ceil(b*N));n++){const t=(n/N-a)/(b-a),edge=Math.min(t*(b-a),(1-t)*(b-a))*N,s=lift*(.86+.28*vnoise(n*.085,i*3.3+7))*(.94+.12*vnoise(n*.33,i+2))*(edge<3&&A.length<90?.74+.08*edge:1);for(let m=0;m<3;m++)LU[n*3+m]=c[m]/255*s}})}
  /* the land: a winding river, walls that step back, and free-standing buttes further out */
  const steps=[0,.16,.34,.55,.78,1].map((v,i)=>i&&i<5?v+(r()-.5)*.07:v),prof=t=>{t=t<0?0:t>1?1:t;let i=0;while(i<4&&t>(i+1)/5)i++;const f=t*5-i;return steps[i]+(steps[i+1]-steps[i])*(.22*f+.78*sstep(.52,.80,f))},riv=z=>(.55*Math.sin(z*.42+sd)+.5*Math.sin(z*.17+sd*2))*sstep(1.5,9,z)*(1+z*.035);
  const hs=new Float32Array(w*nz),df=new Float32Array(w*nz),Z=new Float32Array(nz);for(let k=0;k<nz;k++)Z[k]=z0*Math.pow(z1/z0,k/(nz-1));
  for(let k=0;k<nz;k++){await rest();const z=Z[k],rx=riv(z),open=.80+z*.052;for(let i=0;i<w;i++){const x=(i/q-W/2)*z/F,X=x*.42+sd,Y=z*.36+sd*.6,wx=vnoise(X,Y)-.5,wy=vnoise(X+40,Y+20)-.5,spur=ridged(X*.9+wx*.8,Y*.9+wy*.8,4),fine=vnoise(x*2.6,z*2.2+5)-.5,fin2=vnoise(x*7+3,z*6)-.5;
      let d=(Math.abs(x-rx)-open)/(1.55+z*.02)+(.62-spur)*.95+fine*.13+fin2*.045;
      const bt=(vnoise(x*.55+sd+9,z*.40+3)-.63)*7+fine*.35+fin2*.08;if(z>8&&bt>0&&Math.abs(x-rx)>.6)d=Math.max(d,Math.min(1,bt)*sstep(8,10,z)*.98);
      d=Math.min(d,(Math.abs(x-rx)-.34-.03*z)*1.3+fine*.1);df[k*w+i]=d;hs[k*w+i]=TT*prof(d)+(d<=0?.02*fine:d>=1?.05*(spur-.4)+.03*fine:0)}}
  /* the sky of the day */
  const skyT=dayTint(P,'#7fa9c4',.10),skyL=dayTint(P,'#f6e3c8',.30),hz=hex(mix2(skyL,'#c9c4c4',.35)).map(v=>v/255);cx.fillStyle=vgrad(cx,0,hor*1.02,[[0,mix2(skyT,'#4f7f9f',.35)],[.55,skyT],[1,skyL]]);cx.fillRect(0,0,W,H);
  clouds(cx,W,hor*.06,hor*.80,mix2(skyL,'#ffffff',.35),'#ffffff',side>0?W*.8:W*.2,P.seed+8,.55);
  const T=document.createElement('canvas');T.width=w;T.height=h;const g=T.getContext('2d'),im=g.createImageData(w,h),D=im.data,sun=hex(dayTint(P,'#ffe9c9',.30)).map(v=>v/255),amb=hex('#93a6c4').map(v=>v/255),L=[side*.80,.50,-.33],sh=new Float32Array(w),s1=new Float32Array(w),yT=new Float32Array(w).fill(h+1),pl=new Float32Array(w*3),scrub=hex('#7c8460').map(v=>v/255),water=hex(mix2(skyT,'#6d8a86',.45)).map(v=>v/255);
  for(let k=0;k<nz-1;k++){if(k%8===0)await rest();const z=Z[k],dz=Z[k+1]-z,dx=z/F/q,sl=dx*.62,fz=1-Math.exp(-Math.max(0,z-3.5)*.055);let m=-9;
    const sweep=i=>{m-=sl;s1[i]=m;m=Math.max(m,hs[k*w+i])};if(side>0)for(let i=w-1;i>=0;i--)sweep(i);else for(let i=0;i<w;i++)sweep(i);
    /* the edge of a shadow is soft */
    {const e=Math.max(1,Math.min(26,Math.round(.05/dx)));let a=0,n=0;for(let i=-e;i<w;i++){const p=i+e,o=i-e-1;if(p<w){a+=s1[p];n++}if(o>=0){a-=s1[o];n--}if(i>=0)sh[i]=a/n}}
    for(let i=0;i<w;i++){const id=k*w+i,v=hs[id],y=(hor-(v-cam)*F/z)*q;if(y>=yT[i]&&k)continue;
      const e=Math.max(2,Math.min(9,Math.round(.03/dx))),i0=Math.max(0,i-e),i1=Math.min(w-1,i+e),k1=Math.min(nz-1,k+3),nx=-(hs[k*w+i1]-hs[k*w+i0])/((i1-i0)*dx),nz1=-(hs[k1*w+i]-v)/(Z[k1]-z),cap=Math.min(1,3.2/(Math.hypot(nx,nz1)+1e-6)),ax=nx*cap,az=nz1*cap,il=1/Math.sqrt(ax*ax+az*az+1);
      const lit=Math.max(0,(ax*L[0]+L[1]+az*L[2])*il),ao=.50+.50*sstep(-.05,.55,df[id])*.6+.2*il,x=(i/q-W/2)*z/F,flute=1+.26*(vnoise(x*9,z*7)-.5)+.16*(vnoise(x*24,z*18)-.5),flat=sstep(.80,.97,il),wet=df[id]<=.0?sstep(.17+z*.008,.12+z*.006,Math.abs(x-riv(z)+.10*(vnoise(z*1.6,3)-.5))):0,tilt=.026*(vnoise(x*.35+sd,z*.3)-.5)+.007*(vnoise(x*2.6,z*2.6)-.5);
      const a=Math.max(0,Math.ceil(y)),b=Math.min(h-1,Math.ceil(yT[i])-1),ln=Math.max(1,yT[i]-y),n0=k?pl[i*3]:lit,o0=k?pl[i*3+1]:ao,h0=k?pl[i*3+2]:sh[i],along=x*.8+z*.75,glint=(.42+.62*sstep(2.2,15,z))*(1+.20*(vnoise(x*3.2+z*.4,z*7)-.5)),gr=flat*(df[id]<.06?.55:df[id]>=.98?.5:.22)*sstep(.35,.7,vnoise(x*4,z*4));
      for(let Yp=b;Yp>=a;Yp--){const u=ln<3?1:(yT[i]-Yp)/ln,alt=cam-(Yp/q-hor)*z/F,t=Math.max(0,Math.min(.9995,alt/TT+tilt)),n=(t*N|0)*3,hh=h0+(sh[i]-h0)*u,li=(n0+(lit-n0)*u)*(1-.88*sstep(-.10,.55,hh-alt)),tex=1+.26*(vnoise(along*5.5+sd,alt*9)-.5)+.20*(vnoise(along*17,alt*30+sd)-.5)+.10*(vnoise(along*46,alt*70)-.5),ac=o0+(ao-o0)*u,p=(Yp*w+i)*4;
        for(let c=0;c<3;c++){let al=LU[n+c]*flute*tex;al+=(scrub[c]-al)*gr;let v2=al*(amb[c]*ac*.88+sun[c]*li*1.0);if(wet)v2+=(water[c]*glint-v2)*wet*.88;v2+=(hz[c]-v2)*fz;D[p+c]=255*Math.min(1,v2)}D[p+3]=255}
      pl[i*3]=lit;pl[i*3+1]=ao;pl[i*3+2]=sh[i];yT[i]=y}}
  g.putImageData(im,0,0);cx.drawImage(T,0,0,W,H);
  const dk=rgbHex(mix('#1a1410',P.pal.near,.35));cx.fillStyle=vgrad(cx,H*.54,H,[[0,rgba(dk,0)],[.25,rgba(dk,.12)],[.6,rgba(dk,.58)],[1,rgba(dk,.92)]]);cx.fillRect(0,H*.54,W,H);
  finish(cx,W,H,.06,P.seed);return {n:A.length}}

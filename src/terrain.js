/* ---- mountains with real relief: a height field seen in perspective, lit from the side, with snow, cast shadow and mist ---- */
const NT=(()=>{const r=rng(20260101),a=new Float32Array(65536);for(let i=0;i<65536;i++)a[i]=r();return a})();
function vnoise(x,y){const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*f*(f*(f*6-15)+10);g=g*g*g*(g*(g*6-15)+10);const a=i&255,b=(i+1)&255,c=(j&255)<<8,d=((j+1)&255)<<8,p=NT[c|a],q=NT[c|b],s=NT[d|a],t=NT[d|b];return p+(q-p)*f+(s-p)*g+(p-q-s+t)*f*g}
/* ridged noise: sharp crests, smooth valleys, finer detail kept to the crests */
function ridged(x,y,o){let s=0,a=.5,w=1;for(let i=0;i<o;i++){let n=1-Math.abs(2*vnoise(x,y)-1);n*=n*w;s+=n*a;w=n*2.1;if(w>1)w=1;a*=.52;const t=x*1.62-y*1.18+17.3;y=x*1.18+y*1.62+9.1;x=t}return s}
const sstep=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
/* M: {x: place on the picture, S: height of the summit above the horizon in picture units, z: distance, n: spurs, w: width} */
async function terrain(cx,W,H,hor,M,C,sx,seed,o){
  const q=Math.min(1.15,(cx.getTransform().a||1)*1.3),w=Math.round(W*q),h=Math.round(H*q),F=W*2.6,z0=4.6,zf=11.2,z1=17,nz=o.nz||860,cam=(o.cam||.5),hs=new Float32Array(w*nz),hid=new Uint8Array(w*nz),Z=new Float32Array(nz),s=sx<W/2?-1:1,ox=(seed*7.31)%200,oy=(seed*3.17)%200;
  const P=M.map((m,i)=>({x:(m.x-W/2)*m.z/F,z:m.z,h:cam+m.S*m.z/F,r:(m.S*m.w+W*.05)*m.z/F,n:Math.max(3,Math.min(9,m.n||4)),a:(seed+i*2.1)%6.28}));
  /* most of the samples go to the near mountains, few to the far range */
  const nn=Math.round(nz*.86);for(let k=0;k<nz;k++)Z[k]=k<nn?z0+(zf-z0)*k/nn:zf+(z1-zf)*(k-nn)/(nz-1-nn);
  const oc=P.length>9?7:9,DP=1.6;
  /* slide the rock texture under each mountain until a crest lies under its summit */
  P.forEach((p,i)=>{const wx=vnoise(p.x*1.1+ox,p.z*1.1+oy)-.5,wz=vnoise(p.x*1.1+ox+40,p.z*1.1+oy+70)-.5,K=2.5/p.r;p.q=-1;for(let n=0;n<160;n++){const u=(seed*.37+i*11.3+n*2.71)%90,v=(seed*.53+i*7.9+n*1.93)%90,Q=ridged(p.x*K+u+wx*.8,p.z/DP*K+v+wz*.8,oc);if(Q>p.q){p.q=Q;p.u=u;p.v=v}}});
  const ye=new Float32Array(w).fill(h+1);
  /* pause often, so the page stays usable; stop if the picture is no longer wanted */
  let tick=performance.now();const rest=async()=>{if(performance.now()-tick<14)return;await new Promise(ok=>setTimeout(ok,0));if(o.stop&&o.stop())throw new Error('stopped');tick=performance.now()};
  for(let k=0;k<nz;k++){await rest();const z=Z[k],A=P.filter(p=>Math.abs(z-p.z)<p.r*1.15*DP),far=sstep(9.6,13,z);for(let i=0;i<w;i++){const x=(i/q-W/2)*z/F;
      /* a smooth guess first; ground that a nearer slope surely hides needs no detail */
      let g0=.10+far*1.1*(o.far||1);for(const p of A){const d=Math.hypot(x-p.x,(z-p.z)/DP)/p.r;if(d<1.12){const e=p.h*(Math.pow(Math.max(0,1-d*.9),1.1)+.2);if(e>g0)g0=e}}
      if((hor-(g0-cam)*F/z)*q>ye[i]+3){hs[k*w+i]=Math.max(.05,g0*.8);hid[k*w+i]=1;continue}
      const wx=vnoise(x*1.1+ox,z*1.1+oy)-.5,wz=vnoise(x*1.1+ox+40,z*1.1+oy+70)-.5;let v=.03+.13*ridged(x*1.1+ox+wx*.6,z*1.1+oy+wz*.6,5)*sstep(4.8,6.4,z);if(far>0)v+=far*(o.far||1)*(.12+.95*ridged(x*.55+oy,z*.42+ox,7));
      for(const p of A){const rx=x-p.x,rz=(z-p.z)/DP,d0=Math.hypot(rx,rz)/p.r;if(d0>1.15)continue;const near=sstep(0,.30,d0),dx=rx+wx*p.r*.5*near,dz=rz+wz*p.r*.5*near,d=Math.hypot(dx,dz)/p.r,K=2.5/p.r,Q=ridged(x*K+p.u+wx*.8,z/DP*K+p.v+wz*.8,oc),sp=Math.cos(Math.atan2(dz,dx)*p.n+p.a+d*2.2),t=Math.max(0,1-d*(1-.09*sp*near));let e=p.h*(Math.pow(t,1.02)+.34*(Q-(p.q+(.42-p.q)*sstep(.04,.5,d0)))*Math.min(1,t*3.4));const cap=p.h*(1.003-.80*d0);if(e>cap)e=cap-(e-cap)*.35;e*=sstep(4.7,6.1,z);if(e>v)v=e}
      hs[k*w+i]=v;const y=(hor-(v-cam)*F/z)*q;if(y<ye[i])ye[i]=y}}
  /* shade */
  const T=document.createElement('canvas');T.width=w;T.height=h;const g=T.getContext('2d'),im=g.createImageData(w,h),D=im.data,mn=c=>hex(typeof c==='string'?c:rgbHex(c)).map(v=>v/255),top=o.top||Math.max(.6,...P.map(p=>p.h)),
    sun=mn(mix(mix2(C.sun[1],C.rim,.55),C.far,.25)),amb=mn(mix(mix2(C.sky[1],C.sky[2],.6),'#8fa8d8',.22)),rock=mn(mix(C.near,C.mid,.66)),snow=mn(mix('#ffffff',C.far,.42)),haze=mn(mix(C.sky[2],C.sky[3],.55)),mist=mn(mix(C.far,C.sky[3],.35)),L=[s*.76,.46,-.46],sh=new Float32Array(w),yT=new Float32Array(w).fill(h+1),pc=new Float32Array(w*3),bot=o.bot*q;
  for(let k=0;k<nz-1;k++){if(k%8===0)await rest();const z=Z[k],dzw=Z[k+1]-z,dxw=z/F/q,sl=dxw*.55;let m=-9;
    if(s>0)for(let i=w-1;i>=0;i--){const v=hs[k*w+i];m=Math.max(m-sl,v);sh[i]=m-v}else for(let i=0;i<w;i++){const v=hs[k*w+i];m=Math.max(m-sl,v);sh[i]=m-v}
    const fz=1-Math.exp(-Math.max(0,z-6.6)*(o.haze||.20));
    for(let i=0;i<w;i++){const id0=k*w+i,v=hs[id0],y=(hor-(v-cam)*F/z)*q;if((y>=yT[i]&&k)||hid[id0])continue;
      const i0=i>1&&!hid[id0-2]?i-2:i,i1=i<w-2&&!hid[id0+2]?i+2:i,nx=-(hs[k*w+i1]-hs[k*w+i0])/(Math.max(1,i1-i0)*dxw)+(vnoise(i/q*.05*z+50,z*52)-.5)*.30,nzv=-(!hid[id0+w]?(hs[id0+w]-v)/dzw:k&&!hid[id0-w]?(v-hs[id0-w])/(z-Z[k-1]):0)+(vnoise(i/q*.045*z,z*46)-.5)*.30,il=1/Math.sqrt(nx*nx+1+nzv*nzv),ny=il,dif=Math.max(0,(nx*L[0]+L[1]+nzv*L[2])*il),lit=dif*(1-.8*sstep(0,.20,sh[i]));
      const wob=NT[((i*3)&255)|((k*5&255)<<8)]*.06,sn=.9*sstep(.22,.66,v/top+wob*.6+.22*ridgeAt(i/q*.004,z*.5))*sstep(.38,.74,ny+.16*ridgeAt(i/q*.03,z*2)+.05),ao=.40+.60*ny,al=j=>rock[j]*.8+(snow[j]-rock[j]*.8)*sn;
      const rim=sstep(.0,1.2,-nx*s*-1)*.0,mst=Math.exp(-Math.max(0,v-.10)*(o.mist||2.7))*(.55+.45*vnoise(i/q*.006+z,z*1.1+oy))*sstep(5,6.6,z),f=Math.min(1,fz+mst*(1-fz)*.92);
      const c0=(al(0)*(amb[0]*ao*1.38+sun[0]*lit*.86))*(1-f)+(mst>fz?mist[0]:haze[0])*f,c1=(al(1)*(amb[1]*ao*1.38+sun[1]*lit*.86))*(1-f)+(mst>fz?mist[1]:haze[1])*f,c2=(al(2)*(amb[2]*ao*1.38+sun[2]*lit*.86))*(1-f)+(mst>fz?mist[2]:haze[2])*f;
      const a=Math.max(0,Math.ceil(y)),b=Math.min(h-1,Math.ceil(yT[i])-1),ln=Math.max(1,yT[i]-y),near=k&&ln<60;
      for(let Y=b;Y>=a;Y--){const u=near?(yT[i]-Y)/ln:1,id=(Y*w+i)*4;D[id]=255*Math.min(1,pc[i*3]+(c0-pc[i*3])*u);D[id+1]=255*Math.min(1,pc[i*3+1]+(c1-pc[i*3+1])*u);D[id+2]=255*Math.min(1,pc[i*3+2]+(c2-pc[i*3+2])*u);D[id+3]=255}
      pc[i*3]=c0;pc[i*3+1]=c1;pc[i*3+2]=c2;yT[i]=y}}
  g.putImageData(im,0,0);cx.save();cx.imageSmoothingQuality='high';cx.drawImage(T,0,0,W,H);cx.restore();return T}
const ridgeAt=(v,z)=>vnoise(v*9,z*7)-.5,mix2=(a,b,t)=>rgbHex(mix(a,b,t));
/* soft light around everything bright, then fine grain so that skies do not band */
function finish(cx,W,H,a,seed){const s=cx.canvas,A=document.createElement('canvas'),B=document.createElement('canvas');A.width=W/8;A.height=H/8;B.width=W/40;B.height=H/40;const x=A.getContext('2d'),y=B.getContext('2d');[x,y].forEach(c=>c.imageSmoothingQuality='high');x.drawImage(s,0,0,A.width,A.height);x.globalCompositeOperation='multiply';x.drawImage(A,0,0);y.drawImage(A,0,0,B.width,B.height);
  cx.save();cx.globalCompositeOperation='screen';cx.imageSmoothingQuality='high';cx.globalAlpha=a;cx.drawImage(A,0,0,W,H);cx.globalAlpha=a*.9;cx.drawImage(B,0,0,W,H);cx.restore();
  const n=document.createElement('canvas');n.width=n.height=256;const g=n.getContext('2d'),d=g.createImageData(256,256),r=rng(seed);for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=r()*255;d.data[i+3]=8}g.putImageData(d,0,0);cx.save();cx.globalCompositeOperation='overlay';cx.fillStyle=cx.createPattern(n,'repeat');cx.fillRect(0,0,W,H);cx.restore()}
/* thin cloud, lit from the sun's side */
function clouds(cx,W,y0,y1,c0,c1,sx,seed,a){const w=270,h=Math.round((y1-y0)/4),T=document.createElement('canvas');T.width=w;T.height=h;const g=T.getContext('2d'),im=g.createImageData(w,h),A=hex(c0),B=hex(c1),o=seed%200;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=i/w*3.2+o,y=j/h*7+o*.7,q=vnoise(x*.8,y*.6);let v=0,m=.5,X=x+q*1.4,Y=y+q*.8;for(let k=0;k<5;k++){v+=m*vnoise(X,Y);X=X*2.03+5.2;Y=Y*2.4+1.3;m*=.5}const e=sstep(.50,.80,v)*Math.sin(Math.PI*(j+.5)/h)*a,l=Math.max(0,1-Math.abs(i/w*W-sx)/(W*.6)),d=(j*w+i)*4;for(let k=0;k<3;k++)im.data[d+k]=A[k]+(B[k]-A[k])*l;im.data[d+3]=255*e}g.putImageData(im,0,0);cx.drawImage(T,0,y0,W,y1-y0)}
/* a pine with uneven boughs */
function pine(cx,x,y,h,r){const w=h*(.17+.05*r()),n=Math.max(6,Math.round(h/9));cx.beginPath();cx.moveTo(x,y-h);for(let i=1;i<=n;i++){const f=i/n;cx.lineTo(x+w*f*(.75+.45*r()),y-h*(1-f)+h*.03);cx.lineTo(x+w*f*.42,y-h*(1-f))}cx.lineTo(x+w*.08,y+6);cx.lineTo(x-w*.08,y+6);for(let i=n;i>=1;i--){const f=i/n;cx.lineTo(x-w*f*.42,y-h*(1-f));cx.lineTo(x-w*f*(.75+.45*r()),y-h*(1-f)+h*.03)}cx.closePath();cx.fill()}
function woods(cx,W,H,b,am,col,r,hmax,step){const o=[...Array(4)].map((_,i)=>[.7*1.9**i,r()*9]),Y=x=>{let v=0;o.forEach(([f,a],i)=>v+=Math.sin(x/W*f*5+a)/1.9**i);return b-am*(.5+v*.5)};cx.fillStyle=col;cx.beginPath();cx.moveTo(-5,H);for(let x=-5;x<=W+5;x+=6)cx.lineTo(x,Y(x));cx.lineTo(W+5,H);cx.fill();for(let x=-10;x<W+10;x+=step*(.5+r())){const c=vnoise(x*.006+b,3.3);pine(cx,x,Y(x)+4,hmax*(.28+.72*r()**1.6)*(.45+.8*c),r)}}

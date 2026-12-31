/* The muscles one by one, in 3D (ANATOMY, made by tools/anatomy/make.py from human-muscle-rig). Plain WebGL, drawn only when something changes.
   Anatomy3D(host, onpick) gives {names, colours(base => '#rrggbb' or null), layer(0 to 3: muscles lift off and go, surface first), gone(base), select(base or null), zoom(times), turn(angle), stretch(name, still) and stop()}. stretch() bends the figure and needs STRETCHRIG (stretches.js) */
window.Anatomy3D=function(host,onpick){
  const D=window.ANATOMY,cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');host.prepend(cv);
  const gl=cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});if(!gl){cv.remove();throw new Error('no webgl')}
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),P0=new Int16Array(bytes(D.v).buffer),I0=new Uint16Array(bytes(D.i).buffer),S0=bytes(D.s),A0=bytes(D.a),names=D.names;
  // the left side is the right side in a mirror
  const twin=new Int32Array(D.n).fill(-1);let n=D.n;for(let i=0;i<D.n;i++)if(names[S0[i]][5])twin[i]=n++;
  const pos=new Float32Array((n+700)*3),nor=new Float32Array((n+700)*3),id=new Uint8Array(n+700),ao=new Uint8Array((n+700)*2);
  for(let i=0;i<D.n;i++)for(const j of [i,twin[i]]){if(j<0)continue;pos[j*3]=P0[i*3]*(j===i?1:-1);pos[j*3+1]=P0[i*3+1];pos[j*3+2]=P0[i*3+2];id[j]=S0[i];ao[j*2]=A0[i*2];ao[j*2+1]=A0[i*2+1]}
  /* layers: 0 surface, 1 middle, 2 deep, 3 bones. Our own grouping. A muscle leaves away from its bone, or from the spine on the trunk */
  const DEEP=/^(transversus_abdominis|quadratus_lumborum|deep_spinal|intercostals|scalenes|semispinalis|infrahyoid|subscapularis|coracobrachialis|supinator|pronator_quadratus|flexor_digitorum_profundus|flexor_pollicis|adductor_pollicis|interossei|gluteus_minimus|deep_hip|iliacus|psoas|pelvic_floor|adductor_brevis|vastus_intermedius|popliteus|tibialis_posterior|flexor_digitorum_longus|flexor_hallucis|adductor_hallucis|quadratus_plantae|long_plantar)/,
    lay=names.map(x=>x[4]?0:x[3]==='b'||/^(patellar_lig|larynx)/.test(x[0])?3:DEEP.test(x[0])?2:1),f0=D.scale/32767,sum=names.map(()=>[0,0,0,0]),B=[];
  for(let i=0;i<D.n;i++){const s=S0[i],p=[P0[i*3]*f0,P0[i*3+1]*f0,P0[i*3+2]*f0];p.forEach((v,k)=>sum[s][k]+=v);sum[s][3]++;if(/^(humerus|radius|ulna|femur|tibia|fibula|hand_b|foot_b)/.test(names[s][0]))B.push(p)}
  const way=names.map((x,i)=>{if(lay[i]===3||x[0]==='head')return [0,0,0];const [X,Y,Z]=sum[i].slice(0,3).map(v=>v/sum[i][3]);let a=0,b=0,w=0;if(X<-.13||Y<-.03){for(const q of B){const g=Math.exp(-((q[0]-X)**2+(q[1]-Y)**2+(q[2]-Z)**2)/.0072);a+=q[0]*g;b+=q[2]*g;w+=g}a/=w;b/=w}else b=.07;
    let dx=X-a,dz=Z-b;if(dx>0)dx*=.25;const l=Math.hypot(dx,dz)||1;return [dx/l,0,dz/l]});
  const body=n;n+=700;   // room for a wall, a door frame or a roller
  const all=[];for(let t=0;t<I0.length;t+=3){const [a,b,c]=[I0[t],I0[t+1],I0[t+2]],x=names[S0[a]],T=[a,b,c];if(x[5])T.push(twin[a],twin[c],twin[b]);all.push(...T)}
  for(let t=0;t<all.length;t+=3){const [a,b,c]=[all[t]*3,all[t+1]*3,all[t+2]*3],ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const k of [a,b,c]){nor[k]+=x;nor[k+1]+=y;nor[k+2]+=z}}
  const buf=new ArrayBuffer(n*12),Sh=new Int16Array(buf),By=new Int8Array(buf),Ub=new Uint8Array(buf);   // position 6, normal 3, structure 1, light 2
  for(let i=0;i<n;i++){const l=127/(Math.hypot(nor[i*3],nor[i*3+1],nor[i*3+2])||1);for(let k=0;k<3;k++){Sh[i*6+k]=pos[i*3+k];By[i*12+6+k]=nor[i*3+k]*l}Ub[i*12+9]=id[i];Ub[i*12+10]=ao[i*2];Ub[i*12+11]=ao[i*2+1]}
  const off=new Int8Array(n*4);for(let i=0;i<body;i++){const s=id[i],m=pos[i*3]>0&&names[s][5]?-1:1,w=way[s];off[i*4]=w[0]*127*m;off[i*4+1]=0;off[i*4+2]=w[2]*127;off[i*4+3]=lay[s]*40}for(let i=body;i<n;i++)off[i*4+3]=120;
  const VS=`attribute vec4 o;uniform float peel;varying float G;attribute vec3 p,n;attribute float s;attribute vec2 a;uniform vec2 rot,size,mid;uniform float unit;varying vec3 N;varying vec2 A;varying float S;
void main(){mat2 m=mat2(rot.x,rot.y,-rot.y,rot.x);float u=clamp(peel-floor(o.w*127./40.+.5),0.,1.);G=smoothstep(.5,1.,u);vec3 q=p*unit+o.xyz*.16*u*(2.-u)*.858;if(o.w>.9)G=0.;q.xz=m*q.xz;N=n;N.xz=m*n.xz;A=a;S=s;float z=1.-q.z*.3;gl_Position=vec4((q.x-mid.x*z)/size.x,(q.y-mid.y*z)/size.y,-q.z*.8*z,z);}`;
  const FS=`precision highp float;varying vec3 N;varying vec2 A;varying float S;uniform sampler2D pal;uniform float pick,deep;varying float G;
float bay(vec2 c){vec2 a=mod(c,2.),b=mod(floor(c*.5),2.);return (4.*mod(3.*a.x+2.*a.y,4.)+mod(3.*b.x+2.*b.y,4.)+.5)/16.;}
void main(){if(G>(pick>.5?.5:bay(floor(gl_FragCoord.xy))))discard;
if(pick>.5){gl_FragColor=vec4((S*255.+1.)/255.,0.,0.,1.);return;}
vec4 c=texture2D(pal,vec2((S*255.+.5)/256.,.5));vec3 n=normalize(N);float l=mix(A.x,A.y,min(deep,1.));l=smoothstep(.0,.92,l);l=mix(l,1.,.4*clamp(deep-1.,0.,1.));
float d=clamp((dot(n,normalize(vec3(-.4,.5,.77)))+.25)/1.25,0.,1.),r=clamp(1.-n.z,0.,1.),h=pow(max(dot(n,normalize(vec3(-.25,.38,.89))),.0001),22.);
vec3 k=c.rgb*(.10+.98*d)*(.22+.78*l)+vec3(.30,.62,.60)*pow(max(r,.0001),3.)*.26*l+vec3(.75,1.,.95)*h*.09*l;
gl_FragColor=vec4(mix(vec3(.050,.095,.110),k,c.a),1.);}`;
  const prog=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(prog,h)}
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error('link');gl.useProgram(prog);
  const put=(t,d)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW);return b};const vb=put(gl.ARRAY_BUFFER,buf);
  for(const [k,c,t,z,o] of [['p',3,gl.SHORT,true,0],['n',3,gl.BYTE,true,6],['s',1,gl.UNSIGNED_BYTE,true,9],['a',2,gl.UNSIGNED_BYTE,true,10]]){const a=gl.getAttribLocation(prog,k);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,c,t,z,12,o)}
  put(gl.ARRAY_BUFFER,off);{const a=gl.getAttribLocation(prog,'o');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,4,gl.BYTE,true,4,0)}
  const IB=[put(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(all)),all.length],u={};['peel','rot','size','mid','pal','pick','deep','unit'].forEach(k=>u[k]=gl.getUniformLocation(prog,k));
  const pal=new Uint8Array(1024);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.enable(gl.DEPTH_TEST);
  let rot=0,zoom=1,mx=0,my=0,peel=0,sel=null,raf=0,colour=()=>null,shown=[1,1],unit=1,fit=[1.1,.5],prop=null;
  function paint(){names.forEach((x,i)=>{const v=parseInt((/[mc]/.test(x[3])&&colour(x[0])||{m:'#47666f',b:'#7e9598',c:'#5d7b80',s:'#3d5963'}[x[3]]).slice(1),16),on=sel===x[0];pal.set([v>>16,v>>8&255,v&255].map(c=>on?Math.round(c+(255-c)*.34):c),i*4);pal[i*4+3]=sel===null||on?255:112});
    pal.set([38,60,67,255],1016);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,1,0,gl.RGBA,gl.UNSIGNED_BYTE,pal)}
  function scene(pick){const w=cv.width,h=cv.height,s=Math.max(fit[0],fit[1]*h/w)/zoom;shown=[s*w/h,s];gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(u.rot,Math.cos(rot),Math.sin(rot));gl.uniform2f(u.size,...shown);gl.uniform2f(u.mid,mx,my);gl.uniform1f(u.pick,pick?1:0);gl.uniform1f(u.deep,peel);gl.uniform1f(u.peel,peel);gl.uniform1i(u.pal,0);gl.uniform1f(u.unit,unit);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,IB[0]);gl.drawElements(gl.TRIANGLES,IB[1],gl.UNSIGNED_SHORT,0);
    if(prop&&!pick){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,prop[0]);gl.drawElements(gl.TRIANGLES,prop[1],gl.UNSIGNED_SHORT,0)}}
  const draw=()=>{raf=0;if(cv.width&&cv.height)scene(false)},ask=()=>{if(!raf)raf=requestAnimationFrame(draw)};
  /* what is under this point: each structure is drawn in a colour of its own, and the nearest one to the finger wins */
  function at(cx,cy){const r=cv.getBoundingClientRect(),k=cv.width/r.width,x=Math.round((cx-r.left)*k),y=Math.round((r.bottom-cy)*k),R=Math.round(9*k),w=2*R+1,px=new Uint8Array(w*w*4);if(raf){cancelAnimationFrame(raf);raf=0}
    scene(true);gl.readPixels(x-R,y-R,w,w,gl.RGBA,gl.UNSIGNED_BYTE,px);scene(false);let best=null,bd=1e9;
    for(let j=0;j<w;j++)for(let i=0;i<w;i++){const q=(j*w+i)*4;if(px[q+3]!==255||!px[q])continue;const d=(i-R)**2+(j-R)**2,x=names[px[q]-1];if(x&&x[3]!=='s'&&d<bd){bd=d;best=x[0]}}return best}
  const keepIn=()=>{const a=1-1/zoom;mx=Math.max(-.42*a,Math.min(.42*a,mx));my=Math.max(-1*a,Math.min(1*a,my));cv.style.touchAction=zoom>1.02?'none':'pan-y'};
  function zoomTo(z,cx,cy){z=Math.max(1,Math.min(6,z));const r=cv.getBoundingClientRect(),fx=cx==null?0:(cx-r.left)/r.width*2-1,fy=cy==null?0:1-(cy-r.top)/r.height*2,k=1-zoom/z;mx+=fx*shown[0]*k;my+=fy*shown[1]*k;zoom=z;keepIn();ask()}
  const F=new Map();let speed=0,spin=0,moved=0,gap=0;const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  const glide=()=>{if(F.size||Math.abs(speed)<.0015){spin=0;return}rot+=speed;speed*=.93;ask();spin=requestAnimationFrame(glide)};
  cv.addEventListener('pointerdown',e=>{F.set(e.pointerId,[e.clientX,e.clientY]);speed=0;if(F.size===1)moved=0;else moved=99;gap=0;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener('pointermove',e=>{const f=F.get(e.pointerId);if(!f)return;const dx=e.clientX-f[0],dy=e.clientY-f[1];f[0]=e.clientX;f[1]=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
    if(F.size>1){const [a,b]=[...F.values()],g=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)zoomTo(zoom*g/gap,(a[0]+b[0])/2,(a[1]+b[1])/2);gap=g;return}
    if(moved<6)return;speed=-dx*.011/Math.sqrt(zoom);rot+=speed;if(zoom>1.02){my+=dy/cv.clientHeight*2*shown[1];keepIn()}ask()});
  const up=e=>{if(!F.delete(e.pointerId))return;gap=0;if(F.size)return;if(e.type==='pointerup'&&moved<6){speed=0;const k=at(e.clientX,e.clientY);onpick(k)}else if(!spin&&!calm())spin=requestAnimationFrame(glide)};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();zoomTo(zoom*Math.exp(-e.deltaY*.01),e.clientX,e.clientY)},{passive:false});
  host.tabIndex=0;host.addEventListener('keydown',e=>{const k=e.key;if(k==='ArrowLeft'||k==='ArrowRight')rot+=k==='ArrowLeft'?.25:-.25;else if(k==='+'||k==='=')zoomTo(zoom*1.4);else if(k==='-')zoomTo(zoom/1.4);else return;ask();e.preventDefault()});
  const size=()=>{const r=Math.min(2.5,devicePixelRatio||1),w=Math.round(host.clientWidth*r),h=Math.round(host.clientHeight*r);if(!w||!h)return;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}ask()};
  new ResizeObserver(size).observe(host);cv.addEventListener('webglcontextlost',()=>{cv.style.visibility='hidden'});
  /* ---- stretches: joints turn, the skin follows. Lengths in metres until they are written to the buffer */
  let rig=null,play=0;const U=1.7;
  function setUp(){const T=window.STRETCHRIG,k=bytes(T.k),w=bytes(T.w),J=T.pos.length,f=D.scale/32767;
    rig={T,J,at:new Float32Array(body*3),n0:new Float32Array(body*3),k:new Uint8Array(body*4),w:new Float32Array(body*4),R:new Float32Array(J*9),O:new Float32Array(J*3),out:new Float32Array(body*3)};
    for(let i=0;i<D.n;i++)for(const j of [i,twin[i]]){if(j<0)continue;for(let c=0;c<4;c++){const q=k[i*4+c];rig.k[j*4+c]=j===i?q:T.mirror[q];rig.w[j*4+c]=w[i*4+c]/255}}
    for(let i=0;i<body;i++)for(let c=0;c<3;c++){rig.at[i*3+c]=pos[i*3+c]*f+(c===1?T.mid:0);rig.n0[i*3+c]=By[i*12+6+c]}}
  const mix=(a,b,t)=>{const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1,q=a.map((v,i)=>v*(1-t)+s*b[i]*t),l=Math.hypot(...q);return q.map(v=>v/l)},ONE=[0,0,0,1];
  function bend(A,B,t){const {T,J,at,n0,k,w,R,O,out}=rig;
    for(let j=0;j<J;j++){const q=mix(A.r[j]||ONE,B.r[j]||ONE,t),[x,y,z,s]=q,L=[1-2*(y*y+z*z),2*(x*y-z*s),2*(x*z+y*s),2*(x*y+z*s),1-2*(x*x+z*z),2*(y*z-x*s),2*(x*z-y*s),2*(y*z+x*s),1-2*(x*x+y*y)],p=T.parent[j],r=T.pos[j];
      if(p<0){for(let i=0;i<9;i++)R[j*9+i]=L[i];for(let c=0;c<3;c++)O[j*3+c]=r[c]+A.t[c]*(1-t)+B.t[c]*t}
      else{const g=T.pos[p],d=[r[0]-g[0],r[1]-g[1],r[2]-g[2]];for(let a=0;a<3;a++){O[j*3+a]=O[p*3+a]+R[p*9+a*3]*d[0]+R[p*9+a*3+1]*d[1]+R[p*9+a*3+2]*d[2];for(let b=0;b<3;b++)R[j*9+a*3+b]=R[p*9+a*3]*L[b]+R[p*9+a*3+1]*L[3+b]+R[p*9+a*3+2]*L[6+b]}}}
    for(let i=0;i<body;i++){let X=0,Y=0,Z=0,a=0,b=0,c=0;const x=at[i*3],y=at[i*3+1],z=at[i*3+2],u=n0[i*3],v=n0[i*3+1],o=n0[i*3+2];
      for(let e=i*4;e<i*4+4;e++){const g=w[e];if(!g)continue;const j=k[e],m=j*9,r=T.pos[j],dx=x-r[0],dy=y-r[1],dz=z-r[2];
        X+=g*(R[m]*dx+R[m+1]*dy+R[m+2]*dz+O[j*3]);Y+=g*(R[m+3]*dx+R[m+4]*dy+R[m+5]*dz+O[j*3+1]);Z+=g*(R[m+6]*dx+R[m+7]*dy+R[m+8]*dz+O[j*3+2]);a+=g*(R[m]*u+R[m+1]*v+R[m+2]*o);b+=g*(R[m+3]*u+R[m+4]*v+R[m+5]*o);c+=g*(R[m+6]*u+R[m+7]*v+R[m+8]*o)}
      out[i*3]=X;out[i*3+1]=Y;out[i*3+2]=Z;const l=127/(Math.hypot(a,b,c)||1);By[i*12+6]=a*l;By[i*12+7]=b*l;By[i*12+8]=c*l}}
  let C=[0,0,0];
  function write(){const o=rig.out;for(let i=0;i<body;i++)for(let c=0;c<3;c++)Sh[i*6+c]=Math.max(-32767,Math.min(32767,(o[i*3+c]-C[c])/U*32767));gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,buf)}
  function props(L){const V=[],I=[];const add=(p,q)=>{V.push([p,q]);return body+V.length-1};
    for(const p of L){if(p.kind==='box'){for(let a=0;a<3;a++)for(const s of [-1,1]){const b=(a+1)%3,c=(a+2)%3,v=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([g,h])=>{const q=[...p.at],m=[0,0,0];q[a]+=s*p.size[a]/2;q[b]+=g*p.size[b]/2;q[c]+=h*p.size[c]/2;m[a]=s;return add(q,m)});I.push(v[0],v[1],v[2],v[0],v[2],v[3])}}
      else{const N=40,a='xyz'.indexOf(p.axis),b=(a+1)%3,c=(a+2)%3;for(const s of [-1,1]){const m=[0,0,0],q=[...p.at];m[a]=s;q[a]+=s*p.length/2;const o=add(q,m),E=[];for(let i=0;i<N;i++){const t=i/N*2*Math.PI,z=[...q];z[b]+=Math.cos(t)*p.radius;z[c]+=Math.sin(t)*p.radius;E.push(add(z,m))}for(let i=0;i<N;i++)I.push(o,E[i],E[(i+1)%N])}
        const E=[];for(let i=0;i<N;i++)for(const s of [-1,1]){const t=i/N*2*Math.PI,z=[...p.at],m=[0,0,0];z[a]+=s*p.length/2;m[b]=Math.cos(t);m[c]=Math.sin(t);z[b]+=m[b]*p.radius;z[c]+=m[c]*p.radius;E.push(add(z,m))}for(let i=0;i<N;i++){const j=(i+1)%N;I.push(E[i*2],E[i*2+1],E[j*2+1],E[i*2],E[j*2+1],E[j*2])}}}
    V.forEach(([p,m],i)=>{const v=body+i;for(let c=0;c<3;c++){Sh[v*6+c]=Math.max(-32767,Math.min(32767,(p[c]-C[c])/U*32767));By[v*12+6+c]=m[c]*127}Ub[v*12+9]=254;Ub[v*12+10]=Ub[v*12+11]=205});
    return I.length?[put(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I)),I.length]:null}
  function stop(){play++}
  function stretch(name,set,view,still){if(!rig)setUp();const P=rig.T.poses[name],F=P.f,me=++play,last=F[F.length-1];
    // frame the figure as it ends up, whichever way it is turned
    bend(last,last,0);let lo=[9,9,9],hi=[-9,-9,-9];const o=rig.out;for(let i=0;i<body;i++)for(let c=0;c<3;c++){lo[c]=Math.min(lo[c],o[i*3+c]);hi[c]=Math.max(hi[c],o[i*3+c])}
    C=lo.map((v,i)=>(v+hi[i])/2);let r=0;for(let i=0;i<body;i++)r=Math.max(r,Math.hypot(o[i*3]-C[0],o[i*3+2]-C[2]));
    unit=1;fit=[(hi[1]-lo[1])/2/U*1.12+r/U*.1,r/U*1.1];zoom=1;mx=my=0;keepIn();rot=view||0;speed=0;prop=set?props(rig.T.props[set]):null;
    if(still||F.length<2||calm()){write();ask();return}
    const t0=performance.now(),step=now=>{if(me!==play)return;let t=Math.max(0,now-t0)/1000/P.s;if(P.loop)t%=1;else t=Math.min(1,t);const x=t*(F.length-1),i=Math.min(F.length-2,Math.floor(x));bend(F[i],F[i+1],x-i);write();ask();if(P.loop||t<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
  keepIn();paint();size();
  return {names,at,colours(f){colour=f;paint();ask()},layer(t){peel=t;ask()},gone:k=>{const i=names.findIndex(x=>x[0]===k);return i>=0&&lay[i]<3&&peel-lay[i]>.75},lay,select(k){sel=k;paint();ask()},zoom(k){zoomTo(zoom*k)},turn(r){rot=r;ask()},stretch,stop};
};

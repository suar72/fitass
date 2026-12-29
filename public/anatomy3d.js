/* The muscles one by one, in 3D (ANATOMY, made by tools/anatomy/make.py from human-muscle-rig). Plain WebGL, drawn only when something changes.
   Anatomy3D(host, onpick) gives {names, colours(base => '#rrggbb' or null), deep(bool), select(base or null), zoom(times), faces()} */
window.Anatomy3D=function(host,onpick){
  const D=window.ANATOMY,cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');host.prepend(cv);
  const gl=cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});if(!gl){cv.remove();throw new Error('no webgl')}
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),P0=new Int16Array(bytes(D.v).buffer),I0=new Uint16Array(bytes(D.i).buffer),S0=bytes(D.s),A0=bytes(D.a),names=D.names;
  // the left side is the right side in a mirror
  const twin=new Int32Array(D.n).fill(-1);let n=D.n;for(let i=0;i<D.n;i++)if(names[S0[i]][5])twin[i]=n++;
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),id=new Uint8Array(n),ao=new Uint8Array(n*2);
  for(let i=0;i<D.n;i++)for(const j of [i,twin[i]]){if(j<0)continue;pos[j*3]=P0[i*3]*(j===i?1:-1);pos[j*3+1]=P0[i*3+1];pos[j*3+2]=P0[i*3+2];id[j]=S0[i];ao[j*2]=A0[i*2];ao[j*2+1]=A0[i*2+1]}
  const all=[],under=[];for(let t=0;t<I0.length;t+=3){const [a,b,c]=[I0[t],I0[t+1],I0[t+2]],x=names[S0[a]],T=[a,b,c];if(x[5])T.push(twin[a],twin[c],twin[b]);all.push(...T);if(!x[4])under.push(...T)}
  for(let t=0;t<all.length;t+=3){const [a,b,c]=[all[t]*3,all[t+1]*3,all[t+2]*3],ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const k of [a,b,c]){nor[k]+=x;nor[k+1]+=y;nor[k+2]+=z}}
  const buf=new ArrayBuffer(n*12),Sh=new Int16Array(buf),By=new Int8Array(buf),Ub=new Uint8Array(buf);   // position 6, normal 3, structure 1, light 2
  for(let i=0;i<n;i++){const l=127/(Math.hypot(nor[i*3],nor[i*3+1],nor[i*3+2])||1);for(let k=0;k<3;k++){Sh[i*6+k]=pos[i*3+k];By[i*12+6+k]=nor[i*3+k]*l}Ub[i*12+9]=id[i];Ub[i*12+10]=ao[i*2];Ub[i*12+11]=ao[i*2+1]}
  const VS=`attribute vec3 p,n;attribute float s;attribute vec2 a;uniform vec2 rot,size,mid;varying vec3 N;varying vec2 A;varying float S;
void main(){mat2 m=mat2(rot.x,rot.y,-rot.y,rot.x);vec3 q=p;q.xz=m*q.xz;N=n;N.xz=m*n.xz;A=a;S=s;float z=1.-q.z*.3;gl_Position=vec4((q.x-mid.x*z)/size.x,(q.y-mid.y*z)/size.y,-q.z*.8*z,z);}`;
  const FS=`precision highp float;varying vec3 N;varying vec2 A;varying float S;uniform sampler2D pal;uniform float pick,deep;
void main(){if(pick>.5){gl_FragColor=vec4((S*255.+1.)/255.,0.,0.,1.);return;}
vec4 c=texture2D(pal,vec2((S*255.+.5)/256.,.5));vec3 n=normalize(N);float l=mix(A.x,A.y,deep);l=smoothstep(.0,.92,l);
float d=clamp((dot(n,normalize(vec3(-.4,.5,.77)))+.25)/1.25,0.,1.),r=clamp(1.-n.z,0.,1.),h=pow(max(dot(n,normalize(vec3(-.25,.38,.89))),.0001),22.);
vec3 k=c.rgb*(.10+.98*d)*(.22+.78*l)+vec3(.30,.62,.60)*pow(max(r,.0001),3.)*.26*l+vec3(.75,1.,.95)*h*.09*l;
gl_FragColor=vec4(mix(vec3(.050,.095,.110),k,c.a),1.);}`;
  const prog=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(prog,h)}
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error('link');gl.useProgram(prog);
  const put=(t,d)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW);return b};put(gl.ARRAY_BUFFER,buf);
  for(const [k,c,t,z,o] of [['p',3,gl.SHORT,true,0],['n',3,gl.BYTE,true,6],['s',1,gl.UNSIGNED_BYTE,true,9],['a',2,gl.UNSIGNED_BYTE,true,10]]){const a=gl.getAttribLocation(prog,k);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,c,t,z,12,o)}
  const IB=[all,under].map(L=>[put(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(L)),L.length]),u={};['rot','size','mid','pal','pick','deep'].forEach(k=>u[k]=gl.getUniformLocation(prog,k));
  const pal=new Uint8Array(1024);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.enable(gl.DEPTH_TEST);
  let rot=0,zoom=1,mx=0,my=0,deep=0,sel=null,raf=0,colour=()=>null,shown=[1,1];
  function paint(){names.forEach((x,i)=>{const v=parseInt((x[3]==='m'&&colour(x[0])||{m:'#47666f',b:'#7e9598',c:'#5d7b80',s:'#3d5963'}[x[3]]).slice(1),16),on=sel===x[0];pal.set([v>>16,v>>8&255,v&255].map(c=>on?Math.round(c+(255-c)*.34):c),i*4);pal[i*4+3]=sel===null||on?255:112});
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,1,0,gl.RGBA,gl.UNSIGNED_BYTE,pal)}
  function scene(pick){const w=cv.width,h=cv.height,s=Math.max(1.1,.5*h/w)/zoom;shown=[s*w/h,s];gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(u.rot,Math.cos(rot),Math.sin(rot));gl.uniform2f(u.size,...shown);gl.uniform2f(u.mid,mx,my);gl.uniform1f(u.pick,pick?1:0);gl.uniform1f(u.deep,deep);gl.uniform1i(u.pal,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,IB[deep][0]);gl.drawElements(gl.TRIANGLES,IB[deep][1],gl.UNSIGNED_SHORT,0)}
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
  keepIn();paint();size();D.v=D.i=D.s=D.a=null;
  return {names,at,colours(f){colour=f;paint();ask()},deep(b){deep=b?1:0;ask()},select(k){sel=k;paint();ask()},zoom(k){zoomTo(zoom*k)},turn(r){rot=r;ask()},faces:()=>names.filter(x=>!deep||!x[4]).length};
};

/* The body of the scan: the exercise model, reshaped by the figures (BODYC, made by tools/body/make.py) and drawn in scan lines. Plain WebGL, drawn only when something changes. */
window.BodyScan=function(host){
  const cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');host.prepend(cv);
  const gl=cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
  if(!gl||!gl.getExtension('OES_standard_derivatives')){cv.remove();throw new Error('no webgl')}
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const VS=`attribute vec3 p,n;attribute vec3 f;uniform vec2 rot,size;uniform float grow,mid,scale;
varying vec3 P,N;varying vec4 A5;void main(){A5=vec4(f,p.x);vec3 q=p*scale+n*grow;mat2 m=mat2(rot.x,rot.y,-rot.y,rot.x);q.xz=m*q.xz;P=q;N=vec3(0.,n.y,0.);N.xz=m*n.xz;
gl_Position=vec4(q.x/size.x,(q.y-mid)/size.y,-q.z*.9,1.);}`;
  // col: 1-2 arms, 3 trunk, 4-5 legs. A5: how much arm, how much leg, groove or ridge, side
  const FS=`#extension GL_OES_standard_derivatives:enable
precision highp float;varying vec3 P,N;varying vec4 A5;uniform vec3 col[6];uniform float halo,wide,sweep,cut,neck;uniform vec2 fade;
float edge(float x){float w=max(fwidth(x),1e-3);return smoothstep(-w,w,x);}
void main(){vec3 n=normalize(N);float sd=edge(A5.w),ar=edge(A5.x),A=max(ar,smoothstep(fade.x,fade.y,P.y))*(1.-smoothstep(neck-.055,neck+.03,P.y));
vec3 C=mix(mix(col[3],mix(col[4],col[5],sd),edge(A5.y)),mix(col[1],col[2],sd),ar);
if(halo>0.){float a=halo*pow(clamp(n.z,.0001,1.),2.2)*A*(1.-.7*ar*smoothstep(-.03,-.08,P.y));gl_FragColor=vec4(C*a,0.);return;}
float d=clamp((dot(n,normalize(vec3(-.35,.58,.73)))+.3)/1.3,0.,1.),r=clamp(1.-n.z,0.,1.);
float t=.10+.46*pow(max(d,.0001),1.7)+.62*pow(max(r,.0001),1.5);
vec3 c=mix(vec3(.040,.085,.100),C*.34+vec3(.0,.012,.016),smoothstep(.0,.42,t));c=mix(c,C*.92+.05,smoothstep(.36,1.12,t));
float f=(P.y+.62*P.z)/.0146,w=max(fwidth(f),.012),e=min(abs(fract(f)-.5)/w,24.);
float l=(1.-smoothstep(wide-.5,wide+.5,e))*(1.-smoothstep(.28,.55,w));float g=exp(-e*e/18.)*.10*(1.-smoothstep(.15,.4,w));
float b=exp(-min((P.y-sweep)*(P.y-sweep)/.0009,40.));
c*=1.-cut*.5*max(0.,-A5.z);c+=(mix(C,vec3(1.),.42)*l*(.50+.5*b)+C*g)+C*b*.38;
gl_FragColor=vec4(c*A,A);}`;
  const prog=gl.createProgram();
  for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(prog,h)}
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error('link');gl.useProgram(prog);
  const at=n=>gl.getAttribLocation(prog,n),aP=at('p'),aF=at('f'),aN=at('n');[aP,aF,aN].forEach(a=>gl.enableVertexAttribArray(a));
  // short positions, three byte fields (arm, leg, groove), byte normals, 12 bytes a point
  function body(B){
    const n=B.n,buf=new ArrayBuffer(n*12),S=new Int16Array(buf),Y=new Int8Array(buf),P0=new Int16Array(bytes(B.v).buffer),fl=new Int8Array(bytes(B.f).buffer),I=new Uint16Array(bytes(B.i).buffer);
    for(let i=0;i<n;i++){S[i*6]=P0[i*3];S[i*6+1]=P0[i*3+1];S[i*6+2]=P0[i*3+2];Y[i*12+6]=fl[i*3];Y[i*12+7]=fl[i*3+1];Y[i*12+8]=fl[i*3+2]}
    const o={B,S,Y,I,n,count:I.length,vb:gl.createBuffer(),ib:gl.createBuffer(),pos:Float32Array.from(P0,x=>x/32767*B.scale)};
    o.base=o.pos.slice();o.d=new Int8Array(bytes(B.d).buffer);normals(o);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,o.vb);gl.bufferData(gl.ARRAY_BUFFER,buf,gl.DYNAMIC_DRAW);
    B.raw={base:o.base,d:o.d,I,n,f:fl,m:bytes(B.m)};B.v=B.f=B.i=B.d=B.m=null;return o;
  }
  function normals(o){
    const {pos:p,I,Y,n}=o,N=o.N||(o.N=new Float32Array(n*3));N.fill(0);
    for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
      N[a]+=x;N[a+1]+=y;N[a+2]+=z;N[b]+=x;N[b+1]+=y;N[b+2]+=z;N[c]+=x;N[c+1]+=y;N[c+2]+=z}
    for(let i=0;i<n;i++){const l=127/(Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1);for(let k=0;k<3;k++)Y[i*12+9+k]=N[i*3+k]*l}
  }
  function upload(o){for(let i=0;i<o.n;i++)for(let k=0;k<3;k++)o.S[i*6+k]=Math.max(-32767,Math.min(32767,o.pos[i*3+k]/o.B.scale*32767));normals(o);gl.bindBuffer(gl.ARRAY_BUFFER,o.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,o.S)}
  const cur=body(window.BODYC),B=cur.B;
  const U=n=>gl.getUniformLocation(prog,n),u={};['rot','scale','size','grow','mid','halo','wide','sweep','fade','cut','neck'].forEach(n=>u[n]=U(n));const uc=U('col[0]');
  const top=.292,low=top-.62,mid=(top+low)/2,half=(top-low)/2+.012;let cut=0,aim=0;
  let rot=0,sweep=9,colours=new Float32Array(18),raf=0;
  function draw(){
    raf=0;const w=cv.width,h=cv.height;if(!w||!h)return;
    const s=Math.max(half,.300*h/w);
    gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(u.rot,Math.cos(rot),Math.sin(rot));gl.uniform2f(u.size,s*w/h,s);gl.uniform1f(u.mid,mid);
    gl.uniform1f(u.wide,.42*Math.min(2,devicePixelRatio||1));gl.uniform1f(u.sweep,sweep);gl.uniform1f(u.scale,B.scale);gl.uniform1f(u.cut,cut);gl.uniform1f(u.neck,.245);gl.bindBuffer(gl.ARRAY_BUFFER,cur.vb);gl.vertexAttribPointer(aP,3,gl.SHORT,true,12,0);gl.vertexAttribPointer(aF,3,gl.BYTE,true,12,6);gl.vertexAttribPointer(aN,3,gl.BYTE,true,12,9);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,cur.ib);const count=cur.count;gl.uniform2f(u.fade,low+.02,low+.24);gl.uniform3fv(uc,colours);
    gl.enable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.disable(gl.DEPTH_TEST);
    for(const [g,a] of [[.007,.070],[.014,.052],[.023,.038],[.034,.026],[.047,.017]]){gl.uniform1f(u.grow,g);gl.uniform1f(u.halo,a);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)}
    gl.uniform1f(u.grow,0);gl.uniform1f(u.halo,0);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.colorMask(false,false,false,false);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
    gl.colorMask(true,true,true,true);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
  }
  const ask=()=>{if(!raf)raf=requestAnimationFrame(draw)};
  let drag=false,lx=0,speed=0,spin=0;
  const glide=()=>{if(drag||Math.abs(speed)<.0015){spin=0;return}rot+=speed;speed*=.93;ask();spin=requestAnimationFrame(glide)};
  cv.addEventListener('pointerdown',e=>{drag=true;speed=0;lx=e.clientX;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener('pointermove',e=>{if(!drag)return;speed=(lx-e.clientX)*.011;rot+=speed;lx=e.clientX;ask()});
  const up=()=>{if(!drag)return;drag=false;if(!spin&&!matchMedia('(prefers-reduced-motion:reduce)').matches)spin=requestAnimationFrame(glide)};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  host.tabIndex=0;host.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){rot+=e.key==='ArrowLeft'?.25:-.25;ask();e.preventDefault()}});
  const size=()=>{const r=Math.min(2.5,devicePixelRatio||1),w=Math.round(host.clientWidth*r),h=Math.round(host.clientHeight*r);if(!w||!h)return;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}ask()};
  new ResizeObserver(size).observe(host);
  cv.addEventListener('webglcontextlost',()=>{cv.style.visibility='hidden'});
  const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  function scanOnce(){if(calm())return;const t0=performance.now(),run=t=>{const k=Math.min(1,(t-t0)/1500);sweep=top+.05-(top-low+.1)*k;ask();if(k<1)requestAnimationFrame(run);else sweep=9};requestAnimationFrame(run)}
  // controls (13 numbers) -> new outline, eased over half a second
  let morph=0;
  function shape(w){
    const o=cur,n3=o.n*3,goal=o.base.slice(),sc=o.B.shapeScale;
    for(let s=0;s<sc.length;s++){const a=w[s]*sc[s];if(Math.abs(a)<1e-9)continue;const at=s*n3;for(let i=0;i<n3;i++)goal[i]+=o.d[at+i]*a}
    const id=++morph,from=o.pos.slice(),t0=performance.now();
    const put=k=>{for(let i=0;i<n3;i++)o.pos[i]=from[i]+(goal[i]-from[i])*k;upload(o);ask()};
    if(calm()||!shape.ready){shape.ready=true;cut=aim;put(1);return}
    const step=t=>{if(id!==morph)return;const k=Math.min(1,(t-t0)/500),e=1-(1-k)**3;cut+=(aim-cut)*e;put(e);if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step);
  }
  size();scanOnce();
  return {shape,show(lean){const v=lean?1:.2;if(v===aim)return;const first=!shape.ready;aim=v;if(!first)scanOnce()},recolour(list){list.forEach((h,i)=>{const n=parseInt(h.slice(1),16);colours.set([(n>>16)/255,(n>>8&255)/255,(n&255)/255],(i+1)*3)});ask()}};
};

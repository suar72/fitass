/* The picture on the workout card: the body of the scan in low studio light, with the muscles of the list glowing in the scan lines of the Body tab.
   Uses the mesh that scan3d.js has unpacked (BODYC.raw). Draws once for each change, on a plain canvas. */
window.MuscleHero=function(){
  const R=window.BODYC&&window.BODYC.raw;if(!R)return null;
  const g=document.createElement('canvas'),gl=g.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
  if(!gl||!gl.getExtension('OES_standard_derivatives'))return null;
  const VS=`attribute vec3 p,n;attribute vec2 a;uniform vec2 rot,size,mid;uniform float grow;varying vec3 P,N;varying vec2 A;
void main(){vec3 q=p+n*grow;mat2 m=mat2(rot.x,rot.y,-rot.y,rot.x);q.xz=m*q.xz;P=p;N=n;N.xz=m*n.xz;A=a;float z=1.-q.z*.42;gl_Position=vec4((q.x-mid.x)/size.x,(q.y-mid.y)/size.y,-q.z*.8*z,z);}`;
  const FS=`#extension GL_OES_standard_derivatives:enable
precision highp float;varying vec3 P,N;varying vec2 A;uniform float mode,wide,dim;
void main(){vec3 n=normalize(N);float k=smoothstep(.08,.62,A.x),v=clamp(A.x,0.,1.),r=clamp(1.-n.z,0.,1.),gr=max(0.,-A.y);
float d=clamp((dot(n,normalize(vec3(-.55,.62,.56)))+.12)/1.12,0.,1.),b=clamp(dot(n,normalize(vec3(.85,.25,-.25))),0.,1.),h=pow(clamp(dot(n,normalize(vec3(-.32,.42,.85))),.0001,1.),18.);
d*=1.-.5*gr;
vec3 low=mix(vec3(.022,.052,.062),vec3(.23,.375,.41),pow(max(d,.0001),1.5))+vec3(.42,.72,.72)*h*.07;
low+=vec3(.30,.78,.70)*(pow(max(r,.0001),3.)*.34+b*.20);
vec3 hot=mix(vec3(.018,.130,.128),vec3(.185,.590,.512),pow(max(d,.0001),1.35))+vec3(.75,1.,.95)*h*.10+vec3(.36,.90,.78)*pow(max(r,.0001),2.6)*.34;hot*=1.-.45*gr;
float f=(P.y+.62*P.z)/.0108,w=max(fwidth(f),.012),e=min(abs(fract(f)-.5)/w,24.),l=(1.-smoothstep(wide-.5,wide+.5,e))*(1.-smoothstep(.3,.6,w));
hot+=vec3(.55,.95,.86)*l*(.10+.34*d);hot=mix(low*1.25,hot,.38+.62*v);
if(mode>.5){gl_FragColor=vec4(vec3(.36,.92,.80)*k*v*(.25+.75*d),k*v);return;}
vec3 c=mix(mix(vec3(.060,.130,.140),low,dim),mix(vec3(.060,.150,.155),hot,dim),k);gl_FragColor=vec4(c,1.);}`;
  const pr=gl.createProgram();
  for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(pr,h)}
  gl.linkProgram(pr);gl.useProgram(pr);gl.enable(gl.DEPTH_TEST);
  const u={};['rot','size','mid','grow','mode','wide','dim'].forEach(k=>u[k]=gl.getUniformLocation(pr,k));
  const {I,n,base,d,f,m}=R,names=window.BODYC.muscles,SC=window.BODYC.shapeScale,pos=new Float32Array(n*3),nor=new Float32Array(n*3),att=new Float32Array(n*2),share=new Float32Array(n);
  for(const i of I)share[i]++;for(let i=0;i<n;i++){share[i]=1/(share[i]||1);att[i*2+1]=f[i*3+2]/127}
  const buf=(name,k)=>{const b=gl.createBuffer(),l=gl.getAttribLocation(pr,name);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,k,gl.FLOAT,false,0,0);return data=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW)}};
  const putP=buf('p',3),putN=buf('n',3),putA=buf('a',2);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);
  let shapeKey='';
  function shape(w){const k=w.map(x=>x.toFixed(3)).join();if(k===shapeKey)return;shapeKey=k;pos.set(base);
    for(let s=0;s<SC.length;s++){const a=w[s]*SC[s],at=s*n*3;if(Math.abs(a)>1e-9)for(let i=0;i<n*3;i++)pos[i]+=d[at+i]*a}
    nor.fill(0);for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const q of [a,b,c]){nor[q]+=x;nor[q+1]+=y;nor[q+2]+=z}}
    for(let i=0;i<n;i++){const l=1/(Math.hypot(nor[i*3],nor[i*3+1],nor[i*3+2])||1);nor[i*3]*=l;nor[i*3+1]*=l;nor[i*3+2]*=l}putP(pos);putN(nor)}
  /* light: how much each named muscle works, 0 to 1. Soft at the borders */
  function light(L){let a=new Float32Array(n),b=new Float32Array(n);const v=names.map(k=>L[k]||0);for(let i=0;i<n;i++)a[i]=m[i]?v[m[i]-1]:0;
    for(let p=0;p<3;p++){b.fill(0);for(let t=0;t<I.length;t+=3){const s=(a[I[t]]+a[I[t+1]]+a[I[t+2]])/3;b[I[t]]+=s;b[I[t+1]]+=s;b[I[t+2]]+=s}for(let i=0;i<n;i++)b[i]*=share[i];[a,b]=[b,a]}
    for(let i=0;i<n;i++)att[i*2]=a[i];putA(att);
    /* where the light is: top and bottom, and which side shows more of it */
    let S=0,F=0,Y=[];for(let i=0;i<n;i++)if(a[i]>.25){Y.push([pos[i*3+1],a[i]]);S+=a[i];F+=a[i]*nor[i*3+2]}
    Y.sort((x,y)=>x[0]-y[0]);const at=q=>{let c=0;for(const [y,w] of Y){c+=w;if(c>=S*q)return y}return 0};return {lo:at(.06),hi:at(.94),face:S?F/S:0}}
  /* one view of the body, w by h pixels, `half` body heights from the middle to the top */
  function view(w,h,turn,midY,half,mode,dim,grow){
    if(g.width!==w||g.height!==h){g.width=w;g.height=h}gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(u.rot,Math.cos(turn),Math.sin(turn));gl.uniform2f(u.mid,0,midY);gl.uniform2f(u.size,half*w/h,half);gl.uniform1f(u.mode,mode);gl.uniform1f(u.dim,dim);gl.uniform1f(u.grow,grow||0);gl.uniform1f(u.wide,.36*Math.min(2,devicePixelRatio||1));
    gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_SHORT,0);return g}
  const small=[document.createElement('canvas'),document.createElement('canvas'),document.createElement('canvas')];
  /* a soft glow without canvas filters, which Safari lacks: shrink in steps, then stretch */
  function glow(cx,src,x,y,w,h,a){let s=src,W=w,H=h;small.forEach((c,i)=>{W=Math.max(2,Math.round(W/2.6));H=Math.max(2,Math.round(H/2.6));c.width=W;c.height=H;const q=c.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(s,0,0,W,H);s=c;cx.save();cx.globalCompositeOperation='lighter';cx.globalAlpha=a*[.10,.15,.22][i];cx.imageSmoothingQuality='high';cx.drawImage(c,x,y,w,h);cx.restore()})}
  return {draw(cv,W,H,o){
    const cx=cv.getContext('2d'),q=light((shape(o.shape),o.light)),front=q.face>=-.02,k=Math.min(2.5,devicePixelRatio||1),w=Math.round(W*k),h=Math.round(H*k);cv.width=w;cv.height=h;
    const span=q.hi-q.lo,half=Math.min(.50,Math.max(.20,span/2+.095)),mid=half>.44?-.09:Math.min(.415-half*.98,(q.hi+q.lo)/2+.015);
    const turn=front?-.42:Math.PI-.46,other=front?Math.PI-.62:-.62,D=h*.5*.52/half; // D: half the width of a body on the card
    cx.clearRect(0,0,w,h);
    const back=o.both!==false;
    for(const [t,dx,sc,dim,a] of back?[[other,.27,.90,.62,.7],[turn,-.13,1,1,1]]:[[turn,0,1,1,1]]){
      const X=Math.round(dx*Math.min(w,D*3.1)),hh=half/sc,G=view(w,h,t,mid,hh,0,dim);cx.drawImage(G,X,0);
      glow(cx,view(w,h,t,mid,hh,1,1),X,0,w,h,a);
    }
  }}};

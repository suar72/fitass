/* ---- progress: muscle map, training calendar, strength for each lift, a picture to share ---- */
const MAP=/*MAP*/{w:460,h:920,at:{}};
/* name on the page, layers it lights on the figure, muscle names in the exercise guide that feed it */
const PARTS=[['Chest',['Chest'],['Chest']],['Front shoulders',['Front Delts'],['Front Delts']],['Side shoulders',['Side Delts'],['Side Delts']],['Rear shoulders',['Rear Delts'],['Rear Delts']],['Biceps',['Biceps'],['Biceps']],['Triceps',['Triceps'],['Triceps']],['Forearms',['Forearms'],['Forearms']],
  ['Upper back',['Upper Back','Traps'],['Upper Back']],['Lats',['Lats'],['Lats']],['Lower back',['Lower Back'],['Lower Back']],['Abs',['Core'],['Core']],['Obliques',['Obliques'],['Obliques']],['Glutes',['Glutes'],['Glutes','Abductors']],['Quads',['Quads'],['Quads']],['Hamstrings',['Hamstrings'],['Hamstrings']],['Inner thighs',['Adductors'],['Adductors']],['Calves',['Calves'],['Calves']]];
/* exercises in a log that have no page in the guide: first muscle leads, the rest help */
const MORE=[[/arm circles|stretch|mobility|elliptical|punch|high knees|downward|body up|around the world/,''],[/hip abduction|lateral walk/,'Abductors'],[/side bend|side plank|wood ?chop|torso rotation|pallof/,'Obliques,Core'],[/hip thrust|glute|butt/,'Glutes,Hamstrings'],[/deadlift|swing|snatch/,'Hamstrings,Glutes,Lower Back'],
  [/leg curl/,'Hamstrings'],[/calf/,'Calves'],[/squat|lunge|step up|leg press/,'Quads,Glutes'],[/bird dog|arch hold/,'Lower Back,Glutes'],[/hollow|jackknife|knee raise|leg raise|crunch|sit up/,'Core,Obliques'],[/plank push up/,'Core,Triceps'],[/plank|dead bug/,'Core'],[/close grip bench/,'Triceps,Chest'],[/tricep|skull|pushdown/,'Triceps'],[/wrist|farmer/,'Forearms'],[/reverse bicep/,'Forearms,Biceps'],[/curl/,'Biceps,Forearms'],
  [/upright row/,'Side Delts,Upper Back'],[/pull apart|face pull|rear delt|reverse fly/,'Rear Delts,Upper Back'],[/lateral raise/,'Side Delts'],[/front raise/,'Front Delts'],[/pull ?up|chin ?up|pulldown/,'Lats,Upper Back,Biceps'],[/row/,'Upper Back,Lats,Rear Delts,Biceps'],[/shoulder|overhead press|military/,'Front Delts,Side Delts,Triceps'],[/fly|chest arc|twister arc/,'Chest,Front Delts'],[/chest|bench|push ?up|dip/,'Chest,Front Delts,Triceps']];
const muOf={},musOf=n=>{const f=flat(n);if(f in muOf)return muOf[f];const k=keyOf(n)[0];if(k)return muOf[f]=EX[k].mu;const m=MORE.find(([r])=>r.test(f));return muOf[f]=m&&m[1]?m[1].split(','):[]};
const lightOf=(n)=>{const mu=musOf(n);return PARTS.map(p=>Math.max(0,...p[2].map(m=>{const i=mu.indexOf(m);return i<0?0:i?.5:1})))};
const RC={worked:'#ff8f7d',rest:'#f7b877',ready:'#5cdcc2'},RN={worked:'Worked',rest:'Recovering',ready:'Ready'};
/* pah: hours ahead of now on the recovery slider */
let pmode='rec',pday=null,pah=0,pall=false,sall=false,pstate=[],atlas=null;
const img=()=>atlas||(atlas=new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>{atlas=null;no()};i.src='moves/map.webp'}));
/* every session a muscle had in the days before `at` */
function hits(at,days){const out=PARTS.map(()=>[]);
  for(let i=wo.length-1;i>=0;i--){const w=wo[i],t=stamp(w.date,w.time)+w.min/1440;if(t>at)continue;if(t<at-days)break;
    const s=PARTS.map(()=>0),e=PARTS.map(()=>[]);for(const x of lines(w))lightOf(x.n).forEach((v,j)=>{if(v){s[j]+=v*x.sets.length;e[j].push([x.n,x.sets.length,v])}});
    s.forEach((v,j)=>{if(v)out[j].push({t,v,date:w.date,ex:e[j]})})}
  return out}
/* A rule of thumb, in hours: lifts stay below par for 24 to 48 h after hard sets (Morán-Navarro et al., 2017), longer after many */
const restH=v=>v<2?24:v>=10?72:48;
function stateAt(at){const H=hits(at,28);return PARTS.map((p,j)=>{const h=H[j],ready=Math.max(0,...h.map(x=>x.t+restH(x.v)/24)),last=h[0],wk=h.filter(x=>x.t>at-7).reduce((s,x)=>s+x.v,0);
  return {j,n:p[0],h,last,ready,wk,s:!last||ready<=at?'ready':at-last.t<1?'worked':'rest'}})}
const atNow=()=>pday==null?nowNo()+pah/24:pday+.99999,lowr=s=>s.charAt(0).toLowerCase()+s.slice(1),listOf=A=>A.length<2?A.join(''):A.slice(0,-1).join(', ')+' and '+A[A.length-1];
const wday=(t,l)=>fmtDate(dayStr(Math.floor(t)),{weekday:l||'long',day:undefined,month:undefined,year:undefined}),part=t=>{const h=(t%1)*24;return h<5?'night':h<12?'morning':h<17?'afternoon':'evening'};
/* the hours after midnight belong to the night before */
const whn=(t,l)=>`${wday(t%1<5/24?t-1:t,l)} ${part(t)}`;
const agoText=(t,at)=>{const d=Math.floor(at)-Math.floor(t);return d<1?(pday==null?'today':'that day'):d===1?(pday==null?'yesterday':'the day before'):`${d} days ${pday==null?'ago':'before'}`};
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),blend=(a,b,t)=>{const x=hex(a),y=hex(b);return `rgb(${x.map((v,i)=>Math.round(v+(y[i]-v)*t)).join()})`};
const setCol=v=>v<=0?null:blend('#2f6f69','#74f0d4',Math.min(1,v/10));
const colOf=x=>pmode==='rec'?RC[x.s]:setCol(x.wk);
/* front and back side by side. `c` gives a colour for each part, or null to leave it unlit */
async function figure2(cx,x0,y0,h,c,gap){
  const A=await img(),k=h/MAP.h,t=document.createElement('canvas');
  ['front','back'].forEach((side,s)=>{const X=x0+s*(MAP.w*k+gap),put=(key,col)=>{const q=MAP.at[key+'|'+side];if(!q)return;const [x,y,w,hh,bx,by]=q;let src=A,sx=x,sy=y;
      if(col){t.width=w;t.height=hh;const g=t.getContext('2d');g.drawImage(A,x,y,w,hh,0,0,w,hh);g.globalCompositeOperation='multiply';g.fillStyle=col;g.fillRect(0,0,w,hh);g.globalCompositeOperation='destination-in';g.drawImage(A,x,y,w,hh,0,0,w,hh);src=t;sx=sy=0}
      cx.drawImage(src,sx,sy,w,hh,X+bx*k,y0+by*k,w*k,hh*k)};
    put('base');PARTS.forEach((p,j)=>{const col=c(j);if(col)p[1].forEach(m=>put(m,col))})});
}
let figN=0;
async function drawMap(){
  const cv=$('pfig'),W=cv.clientWidth;if(!W)return;const H=cv.clientHeight,d=Math.min(3,devicePixelRatio||1),n=++figN,o=document.createElement('canvas');o.width=W*d;o.height=H*d;
  const cx=o.getContext('2d');cx.scale(d,d);cx.imageSmoothingQuality='high';const gap=Math.max(-40,Math.min(24,W-H)),h=Math.min(H,(W-gap)),w=h/2;
  try{await figure2(cx,(W-2*w-gap)/2,(H-h)/2,h,j=>colOf(pstate[j]),gap)}catch(e){$('pwait').textContent='The figure could not load.';return}
  if(n!==figN)return;$('pwait').textContent='';cv.width=o.width;cv.height=o.height;cv.getContext('2d').drawImage(o,0,0);cv.geo=[(W-2*w-gap)/2,(H-h)/2,h,gap];
}
async function tapMap(e){const cv=$('pfig');if(!cv.geo)return;const r=cv.getBoundingClientRect(),[x0,y0,h,gap]=cv.geo,k=h/MAP.h,px=e.clientX-r.left-x0,py=e.clientY-r.top-y0,s=px>MAP.w*k+gap/2?1:0,x=(px-s*(MAP.w*k+gap))/k,y=py/k,A=await img(),t=document.createElement('canvas');t.width=t.height=1;const g=t.getContext('2d',{willReadFrequently:true});let best=-1,ba=0;
  PARTS.forEach((p,j)=>p[1].forEach(m=>{const q=MAP.at[m+'|'+(s?'back':'front')];if(!q)return;const u=x-q[4],v=y-q[5];if(u<0||v<0||u>=q[2]||v>=q[3])return;g.clearRect(0,0,1,1);const a0=Math.max(0,u-7),b0=Math.max(0,v-7);g.drawImage(A,q[0]+a0,q[1]+b0,Math.min(14,q[2]-a0),Math.min(14,q[3]-b0),0,0,1,1);const a=g.getImageData(0,0,1,1).data[3];if(a>ba){ba=a;best=j}}));
  if(ba>40)muscleInfo(best)}
const setTxt=v=>`${+v.toFixed(1)} set${v===1?'':'s'}`;
function muscleInfo(j){const at=pday==null?nowNo():atNow(),x=stateAt(at)[j],day=pday==null?'':` on ${shortDate(dayStr(pday))}`;
  const top=!x.last?'No sets in the four weeks before.':x.s==='ready'?`Ready${day}. Last worked ${agoText(x.last.t,at)}.`:`Likely ready ${whn(x.ready)}.`;
  info(x.n,`<p class="big">${+x.wk.toFixed(1)} <small>sets in 7 days</small></p><p>${top}</p>${x.h.length?`<h3>Last four weeks</h3><ul class="plain">${x.h.slice(0,8).map(h=>`<li><b>${fmtDate(h.date,{weekday:'short',year:undefined})}, ${setTxt(h.v)}</b><span>${h.ex.map(([n,s,v])=>`${esc(n)} ×${s}${v<1?' (helps)':''}`).join(', ')}</span></li>`).join('')}</ul>`:''}`)}
function headline(){const at=atNow(),day=pday==null?'':`, ${shortDate(dayStr(pday))}`;
  if(pmode==='rec'){const c=k=>pstate.filter(x=>x.s===k),off=[...c('worked'),...c('rest')].sort((a,b)=>a.ready-b.ready),n=c('ready').length;
    const lastT=Math.max(0,...off.map(x=>x.ready));
    if(pah){const b=stateAt(nowNo()),N=pstate.filter(x=>x.s==='ready'&&b[x.j].s!=='ready');return {h:off.length?`${n} of ${PARTS.length} muscles ready`:'Every muscle is ready',s:N.length?`Ready by then: ${N.length>3?`${N.length} more muscles`:listOf(N.map((x,i)=>i?lowr(x.n):x.n))}.`:'No change by then.',c}}
    return {h:off.length?`${n} of ${PARTS.length} muscles ready`:'Every muscle is ready',s:off.length?`${off.length>3?'All':listOf(off.map((x,i)=>i?lowr(x.n):x.n))} likely ready by ${whn(lastT)}.`:pstate.some(x=>x.last)?'No muscle has needed rest for the last day or more.':'No sets in the last four weeks.',c}}
  const t=wo.filter(w=>{const q=stamp(w.date,w.time);return q<=at&&q>at-7}).reduce((s,w)=>s+lines(w).reduce((a,l)=>a+(musOf(l.n).length?l.sets.length:0),0),0),z=pstate.filter(x=>!x.wk);
  return {h:`${t} set${t===1?'':'s'} in 7 days`,s:t?(z.length?`Nothing yet for ${z.length>3?`${z.length} muscles`:listOf(z.map(x=>lowr(x.n)))}.`:'Every muscle had some work.'):'Nothing logged with sets in this week.'}}
/* the slider runs from now until the last muscle is likely ready. A mark shows where each one gets there */
let pend=0;
function timeline(){const el=$('ptime'),now=nowNo(),L=pmode==='rec'&&pday==null?stateAt(now).filter(x=>x.s!=='ready'):[];el.hidden=!L.length;planRow();if(!L.length){pah=0;return}
  pend=Math.min(78,Math.max(24,3+Math.ceil((Math.max(...L.map(x=>x.ready))-now)*24)));const r=$('prng');r.max=pend;if(pah>pend)pah=pend;r.value=pah;r.style.setProperty('--p',pah/pend);
  const at=t=>((t-now)*24/pend).toFixed(4),D=[];for(let d=Math.floor(now)+1;(d-now)*24<pend;d++)D.push(d);
  $('ptick').innerHTML=[...new Set(L.map(x=>at(x.ready)))].map(p=>`<i style="--p:${p}"></i>`).join('');
  $('pdays').innerHTML='<span style="--p:0">Now</span>'+D.filter(d=>+at(d)>.13&&+at(d)<.93).map(d=>`<span style="--p:${at(d)}">${wday(d,'short')}</span>`).join('');
  $('prng').setAttribute('aria-valuetext',pah?`${whn(atNow())}`:'Now')}
/* when the main muscles of the next workout are likely ready */
function planRow(){const b=$('pplan'),C=nextC,on=pmode==='rec'&&pday==null&&C&&C.L.length;b.hidden=!on;if(!on)return;
  const now=stateAt(nowNo()),J=[...new Set(C.L.map(x=>PARTS.findIndex(p=>p[2].includes(EX[x.k].mu[0]))).filter(j=>j>=0))],W=J.map(j=>now[j]).filter(x=>x.s!=='ready').sort((a,b)=>b.ready-a.ready),t=W[0]&&W[0].ready;
  b.innerHTML=`<span><b>Next workout: ${low1(C.title)}</b><small>${!t?'Its main muscles are ready now.':`${W.length>2?`${W.length} of its main muscles`:listOf(W.map((x,i)=>i?lowr(x.n):x.n))} likely ready ${whn(t)}.`}</small></span><svg class="go" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg>`}
function mapCard(){
  timeline();
  const at=atNow();pstate=stateAt(at);const H=headline(),today=Math.floor(nowNo()),d=pday==null?today:pday;
  segs('pmode',[['rec','Recovery'],['sets','Sets']],pmode,k=>{pmode=k;pah=0;mapCard()});
  $('phead').textContent=H.h;$('psub').textContent=H.s;$('pdate').textContent=pah?`${whn(at)}`:d===today?'Today':d===today-1?'Yesterday':fmtDate(dayStr(d),{weekday:'short',year:undefined});$('pnextd').disabled=d>=today;$('pprevd').disabled=d<=Math.floor(stamp(wo[0].date));
  $('pkey').innerHTML=pmode==='rec'?['ready','rest','worked'].map(k=>`<span><i style="background:${RC[k]}"></i>${RN[k]} <b>${H.c(k).length}</b></span>`).join(''):'<span class="ramp"><em>0</em><i></i><em>10 sets or more</em></span>';
  $('pfig').setAttribute('aria-label',`Front and back of the body. ${H.h}. ${H.s}`);drawMap();
  const O={worked:0,rest:1,ready:2},L=[...pstate].sort((a,b)=>pmode==='rec'?O[a.s]-O[b.s]||b.ready-a.ready||b.wk-a.wk:b.wk-a.wk),show=pall?L:L.slice(0,5);
  $('plist').innerHTML=show.map(x=>`<button class="wx" data-j="${x.j}"><span><b>${x.n}</b><small>${x.last?`${setTxt(x.last.v)} ${agoText(x.last.t,pah?nowNo():at)}`:'Not worked in four weeks'}</small></span><span class="end">${pmode==='rec'?`<em class="pst" style="--c:${RC[x.s]}">${x.s==='ready'?'Ready':`${whn(x.ready,'short')}`}</em>`:`${+x.wk.toFixed(1)}<small> sets</small>`}</span></button>`).join('')+`<button class="more">${pall?'Show fewer':`All ${PARTS.length} muscles`}</button>`;
  $('plist').querySelectorAll('.wx').forEach(b=>b.onclick=()=>muscleInfo(+b.dataset.j));$('plist').querySelector('.more').onclick=()=>{pall=!pall;mapCard()};
}
/* ---- every muscle in 3D. The structures of the model and the parts of PARTS whose sets they are counted with ---- */
const ANAT=[[/^pectoralis/,'Chest'],[/^deltoid_a/,'Front shoulders'],[/^deltoid_l/,'Side shoulders'],[/^deltoid_p/,'Rear shoulders'],[/^(biceps_brachii|brachialis$)/,'Biceps'],[/^triceps/,'Triceps'],[/^(brachioradialis|pronator|supinator|palmaris|(flexor|extensor)_carpi|flexor_digitorum_(super|prof)|flexor_pollicis|extensor_digitorum$|thumb_ext)/,'Forearms'],
  [/^(trapezius|rhomboids|teres_major)/,'Upper back'],[/^latissimus/,'Lats'],[/^(erector_spinae|deep_spinal)/,'Lower back'],[/^rectus_abdominis/,'Abs'],[/^(external|internal)_oblique/,'Obliques'],[/^(gluteus|tensor_fasciae)/,'Glutes'],[/^(vastus|rectus_femoris)/,'Quads'],[/^(biceps_femoris|semitend|semimemb)/,'Hamstrings'],[/^(adductor_(longus|brevis|magnus)|gracilis|pectineus)/,'Inner thighs'],[/^(gastrocnemius|soleus)/,'Calves']];
const partOf=b=>{const m=ANAT.find(([r])=>r.test(b));return m?PARTS.findIndex(p=>p[0]===m[1]):-1};
/* the layers of the 3D figure: name, what is in it */
const LAY=[['Surface','The muscles you can see and feel under the skin.'],['Middle','Under the surface: the rotator cuff, rhomboids, spine muscles, gluteus medius, soleus.'],['Deep','Close to the bone: psoas, deepest abdominal muscle, gluteus minimus, the small muscles along the spine.'],['Bones','All muscles are off. Tap a bone for its name.']];
let AN=null,anT=0,anSel=null,anGo=0;
function peel(t,go){if(!go)anGo++;anT=t;const r=$('anrng');r.value=t;r.style.setProperty('--p',t/3);const n=Math.min(3,Math.floor(t+.45));r.setAttribute('aria-valuetext',LAY[n][0]);$('anlay').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
  if(AN){AN.layer(t);if(anSel&&AN.gone(anSel)){anSel=null;AN.select(null)}}if(!anSel)anInfo()}
/* a tap on a name takes the layers off one after the other */
function peelTo(t){const me=++anGo,a=anT,ms=matchMedia('(prefers-reduced-motion:reduce)').matches?0:520*Math.abs(t-a),t0=performance.now();const step=now=>{if(me!==anGo)return;const u=ms?Math.min(1,Math.max(0,now-t0)/ms):1,e=u<.5?2*u*u:1-(2-2*u)**2/2;peel(+(a+(t-a)*e).toFixed(3),1);if(u<1)requestAnimationFrame(step)};ms?requestAnimationFrame(step):step(t0)}
/* exercises that lead with this part, the ones in the log first, then those where it helps */
function movesFor(j){const M=PARTS[j][2],L=Object.keys(EX).filter(k=>EX[k].mu.some(m=>M.includes(m))),lead=k=>M.includes(EX[k].mu[0]),seen=k=>{const p=past(k);return p[0]?p[0].date:''};
  return L.map(k=>({k,lead:lead(k),at:seen(k)})).sort((a,b)=>b.lead-a.lead||(a.at<b.at?1:a.at>b.at?-1:0)).slice(0,4)}
function anInfo(){
  const el=$('aninfo'),x=AN&&AN.names.find(n=>n[0]===anSel);if(!x){const L=LAY[Math.min(3,Math.floor(anT+.45))];el.innerHTML=`<p style="margin:0 0 4px">${L[1]}</p><p class="mut" style="margin:0">${anT>2.5?'':'Tap a muscle. '}Drag to turn, pinch to zoom.</p>`;return}
  const j=x[3]==='m'?partOf(x[0]):-1,s=j<0?null:pstate[j],L=s?movesFor(j):[],T=x[3]==='m'?STR.filter(t=>t.on.test(x[0])).slice(0,2):[];
  el.innerHTML=`<h3 data-en>${esc(x[1])}</h3>${x[2]&&x[2]!==x[1]?`<p class="la" lang="la">${esc(x[2])}</p>`:''}`+(s?`<p class="st"><b>${s.n}:</b> ${setTxt(s.wk)} in 7 days. ${RN[s.s]}.${s.s==='ready'?'':` Likely ready ${whn(s.ready)}.`}</p><h4>Exercises for it</h4><div class="rows">${L.map(m=>`<button class="wx" data-k="${m.k}">${pic(m.k)}<span><b>${EX[m.k].n}</b><small>${m.lead?'Main muscle':'Helps'}${m.at?`. Last done ${shortDate(m.at)}`:''}</small></span><svg class="go" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg></button>`).join('')}</div>${strBox(T)}<button class="lnk" id="anlog">Last four weeks</button>`
    :x[3]==='m'?`<p class="st mut">Sets are not counted for this one.</p>${strBox(T)}`:'');
  el.querySelectorAll('.wx').forEach(b=>b.onclick=()=>b.dataset.t?openStr(b.dataset.t):openEx({k:b.dataset.k},null));if(s)$('anlog').onclick=()=>muscleInfo(j)}
function anDraw(){
  if(!$('anlay').children.length){$('anlay').innerHTML=LAY.map((l,i)=>`<button data-l="${i}" style="--p:${(i/3).toFixed(4)}" aria-pressed="false">${l[0]}</button>`).join('');$('anlay').querySelectorAll('button').forEach(b=>b.onclick=()=>peelTo(+b.dataset.l))}
  $('ankey').innerHTML=pmode==='rec'?['ready','rest','worked'].map(k=>`<span><i style="background:${RC[k]}"></i>${RN[k]}</span>`).join(''):'<span class="ramp"><em>0</em><i></i><em>10 sets or more</em></span>';
  if(AN){AN.colours(b=>{const j=partOf(b);return j<0?null:toHex(colOf(pstate[j]))});AN.select(anSel)}peel(anT);anInfo()}
const toHex=c=>!c||c[0]==='#'?c:'#'+c.match(/\d+/g).map(v=>(+v).toString(16).padStart(2,'0')).join('');
async function openAnat(){if(pah){pah=0;mapCard()}show($('danat'));anSel=null;anT=0;$('danatb').scrollTop=0;anDraw();if(AN)return;$('anwait').textContent='Loading the figure';
  try{await script('anatomy.js');await script('anatomy3d.js');if(!AN)AN=Anatomy3D($('anfig'),k=>{anSel=k===anSel?null:k;AN.select(anSel);anInfo()});$('anwait').textContent='';anDraw()}catch(e){$('anwait').textContent='The figure could not load.'}}
/* calendar */
const KC=w=>isStr(w)?'#5cdcc2':isHard(w)?'#f7ad72':'#54747f';
const colours=d=>[...new Set([...d].sort((a,b)=>(isStr(b)-isStr(a))||(isHard(b)-isHard(a))).map(KC))].slice(0,2);
const dur=m=>{m=Math.round(m);const h=`${Math.floor(m/60)}<small>h</small>`,q=`${m%60}<small>min</small>`;return m<60?q:m<6000?`${h} ${q}`:`${Math.round(m/60)}<small>h</small>`};
/* what was done in the chosen period: totals, then days (or months, in the year), each one opens */
function calendar(){if(!GP)return;
  const P=GP,today=Math.floor(nowNo()),c=P.L.length,now=P.a+P.n>today,wk=P.k==='week',yr=P.k==='year',many1=(n,s)=>`${n} ${s}${n===1?'':'s'}`;
  $('chead').textContent=wk?'What you did this week'.replace('this week',now?'this week':'that week'):yr?'What you did in 12 months':`What you did in ${fmtDate(P.id+'-01',{day:undefined,month:'long',year:undefined})}`;
  const a0=wk?P.a-7:yr?null:dayNo(new Date(Date.UTC(+P.id.slice(0,4),+P.id.slice(5)-2,1)).toISOString().slice(0,10)),b4=a0==null?0:wo.filter(w=>{const d=dayNo(w.date);return d>=a0&&d<P.a}).length;
  $('csum').textContent=yr?'Tap a month to open it.':`${many1(b4,'workout')} the ${wk?'week':'month'} before. Tap a coloured day for details.`;
  $('cstat').innerHTML=[[c,c===1?'workout':'workouts'],[dur(P.min),'trained'],[P.sets.toLocaleString('en-GB'),P.sets===1?'set':'sets']].map(([v,n])=>`<div><b>${v}</b><span>${n}</span></div>`).join('');
  built();
  const g=$('cgrid');g.classList.toggle('yr',yr);$('ckey').hidden=yr;
  if(yr){const mx=Math.max(...P.rows.map(r=>r.L.length),1);g.innerHTML=P.rows.map((r,i)=>`<button class="cm" data-m="${P.M[i]}"${r.L.length?'':' disabled'} aria-label="${fmtDate(P.M[i]+'-01',{day:undefined,month:'long'})}: ${many1(r.L.length,'workout')}">${fmtDate(P.M[i]+'-01',{day:undefined,year:undefined})}<b>${r.L.length}</b><i style="width:${(r.L.length/mx*100).toFixed(1)}%"></i></button>`).join('');
    g.querySelectorAll('button').forEach(b=>b.onclick=()=>{const ids=periodsOf('month');gk='month';gi=Math.max(0,ids.length-1-ids.indexOf(b.dataset.m));gallery();$('pcard').scrollIntoView({behavior:'smooth',block:'start'})});return}
  let h=['M','T','W','T','F','S','S'].map(x=>`<u aria-hidden="true">${x}</u>`).join('')+'<s></s>'.repeat((new Date(P.a*DAY).getUTCDay()+6)%7);
  for(let i=0;i<P.n;i++){const n=P.a+i,k=dayStr(n),d=P.L.filter(w=>w.date===k),C=colours(d),t=n===today?' today':'',x=+k.slice(8);
    h+=d.length?`<button class="cd on${t}" data-d="${k}" style="background:${C[1]?`linear-gradient(135deg,${C[0]} 50%,${C[1]} 50%)`:C[0]};color:${C[0]==='#54747f'?'#fff':'#06211d'}" aria-label="${fmtDate(k)}: ${esc(d.map(w=>w.type).join(', '))}">${x}</button>`:`<span class="cd${t}${n>today?' fut':''}">${x}</span>`}
  g.innerHTML=h;g.querySelectorAll('button').forEach(b=>b.onclick=()=>dayInfo(b.dataset.d));
}
/* the sets of one exercise in plain words. A set saved without a count has 0 reps in the log, which means unknown, not none */
function setsText({n,sets}){
  const none=Object.keys(EX).some(k=>EX[k].k==='b'&&isLog(k,n))&&(flat(n)!=='squat'||!!kitOf(n))?'bar only':'body weight',S=sets.map(setOf),A=S.filter(s=>s.r||s.s),Z=S.filter(s=>!s.r&&!s.s),load=s=>!s.kg?none:(s.bw&&s.kg<30?'body weight + ':'')+num(s.kg)+' kg',un=/plank|stretch|hold/i.test(n)?'time':'reps',kgs=[...new Set(Z.map(s=>s.kg).filter(Boolean))].map(num).join(', '),many=(k,w)=>`${k} ${w}${k===1?'':'s'}`;
  if(!S.length)return 'warm-up only';const mach=A.some(s=>s.bw&&s.kg>=30)?' (machine setting)':'',tight=t=>t.replace(/ (×|kg|s\b)/g,'\u00a0$1').replace(/× /g,'×\u00a0');
  const a=!A.length?'':A.every(s=>s.s&&!s.kg)?A.map(s=>s.s+' s').join(', '):A.every(s=>s.r&&!s.kg)?`${A.map(s=>s.r).join(', ')} rep${A.length===1&&A[0].r===1?'':'s'}, ${none}`:A.map(s=>s.r>SUM?`${s.r} in all, ${load(s)}`:`${s.s?s.s+' s':s.r} × ${load(s)}${s.drop?' (drop set)':''}`).join(', ');
  return tight(a)+mach+(Z.length?`${a?', and ':''}${many(Z.length,a?'more set':'set')}${kgs?` at ${kgs} kg`:a?'':', '+none}, ${un} not logged`:'');
}
/* the row that leads to the muscle map: always about now */
function readyRow(){const a=pday,m=pmode,h=pah;pday=null;pah=0;pmode='rec';pstate=stateAt(atNow());const H=headline();pday=a;pmode=m;pah=h;$('rtitle').textContent=H.h;$('rsub').textContent=H.s}
function openReady(d){pday=d;pah=0;pmode='rec';show($('dready'));mapCard();document.querySelector('#dready .db').scrollTop=0}
const hm=m=>m>=60?`${Math.floor(m/60)} h ${Math.round(m%60)} min`:`${Math.round(m)} min`;
/* ---- what was built: the muscles that had sets in some workouts, as a lit figure and as bars ---- */
const setsOf=L=>{const s=PARTS.map(()=>0);for(const w of L)for(const x of lines(w))lightOf(x.n).forEach((v,j)=>s[j]+=v*x.sets.length);return s};
const mostOf=s=>s.map((v,j)=>({v,j})).filter(x=>x.v).sort((a,b)=>b.v-a.v);
/* the brightest muscle is the one with the most sets, so a light day is as easy to read as a full week */
async function builtFig(cv,s){const W=cv.clientWidth,H=cv.clientHeight,top=Math.max(...s);if(!W||!top)return;const d=Math.min(3,devicePixelRatio||1),n=cv.turn=(cv.turn||0)+1,o=document.createElement('canvas');o.width=W*d;o.height=H*d;
  const cx=o.getContext('2d');cx.scale(d,d);cx.imageSmoothingQuality='high';const gap=Math.min(24,W-H),w=H/2;
  try{await figure2(cx,(W-2*w-gap)/2,0,H,j=>s[j]?blend('#2f6f69','#74f0d4',s[j]/top):null,gap)}catch(e){cv.hidden=true;return}
  if(n!==cv.turn)return;cv.width=o.width;cv.height=o.height;cv.getContext('2d').drawImage(o,0,0)}
const barsOf=(M,n)=>{const top=M.length?M[0].v:1;return `<ul class="mb">${M.slice(0,n).map(x=>`<li><b>${PARTS[x.j][0]}</b><i><em style="width:${(x.v/top*100).toFixed(1)}%"></em></i><span>${setTxt(x.v)}</span></li>`).join('')}</ul>`};
const mostly=M=>`Mostly ${listOf(M.slice(0,3).map(x=>lowr(PARTS[x.j][0])))}`;
/* lifts that beat every earlier session of the last six months, after at least three of them */
const bests=(a,n)=>lifts().flatMap(l=>{let b=null;l.S.forEach((s,i)=>{const d=dayNo(s.date);if(d>=a&&d<a+n&&i>2&&s.v>Math.max(...l.S.slice(0,i).map(x=>x.v))*1.005)b={k:l.k,n:l.n,s,i}});return b?[b]:[]});
const bestRows=B=>`<div class="rows">${B.map(b=>`<button class="wx" data-k="${b.k}">${pic(b.k)}<span><b data-en>${esc(b.n)}</b><small>${b.s.r} × ${kgOf(b.k,b.s.kg)}</small></span><span class="end up">Best of ${b.i+1} sessions</span></button>`).join('')}</div>`;
const goLifts=el=>el.querySelectorAll('.wx[data-k]').forEach(b=>b.onclick=()=>openEx({k:b.dataset.k},null));
function built(){const s=setsOf(GP.L),M=mostOf(s),B=GP.k==='year'?[]:bests(GP.a,GP.n),el=$('built');el.hidden=!M.length;if(!M.length)return;
  el.innerHTML=`<h3 class="sh">What you built</h3><p class="sub1">${mostly(M)}. Brighter means more sets.</p><canvas role="img" aria-label="Front and back of the body. ${mostly(M)}."></canvas>${barsOf(M,5)}<p class="mut hlf">A muscle that only helps counts as half a set.</p>${M.length>5?`<button class="more">All ${M.length} muscles</button>`:''}${B.length?`<h3>New bests</h3>${bestRows(B)}`:''}`;
  builtFig(el.querySelector('canvas'),s);goLifts(el);const m=el.querySelector('.more');if(m)m.onclick=()=>{el.querySelector('.mb').outerHTML=barsOf(M,99);m.remove()}}
/* exercises in a log: the page that belongs to one, or a picture of its own (tools/logpics.py), or the muscles it trains */
const LPIC=/*LOGPICS*/{},PAGE={'squat (bodyweight)':'bwsquat','air bike crunch':'bicycle','one arm triceps kickback':'kick'};
const pageOf=l=>{const K=keyOf(l.n),f=flat(l.n),heavy=l.sets.some(t=>setOf(t).kg>=30);
  /* with a machine setting it was the assisted machine, else the free one */
  if(f==='pull up'&&K.includes('pullup'))return heavy?'apull':'pullup';if(f==='tricep dip'&&!/machine/.test(kitOf(l.n)))return heavy?'mdip':'cdip';
  return K[0]||PAGE[String(l.n).toLowerCase()]||PAGE[f]};
const ownPic=l=>{const i=LPIC.at[String(l.n).toLowerCase()]??LPIC.at[String(l.n).replace(KIT_RE,'').toLowerCase()];if(i!=null)return `<span class="pic own" aria-hidden="true" style="background-position:${(i%8)/7*100}% ${Math.floor(i/8)/Math.max(1,Math.ceil(LPIC.n/8)-1)*100}%;background-size:800% ${Math.ceil(LPIC.n/8)*100}%"></span>`;
  return `<canvas class="pic mus" aria-hidden="true" data-n="${esc(l.n)}"></canvas>`};
/* one side of the figure, the one that shows the main muscle */
const musPics=el=>el.querySelectorAll('.mus').forEach(async cv=>{const v=lightOf(cv.dataset.n),top=v.indexOf(1),back=top>=0&&PARTS[top][1].every(m=>!MAP.at[m+'|front']),d=Math.min(3,devicePixelRatio||1),S=52,H=47;cv.width=cv.height=S*d;const cx=cv.getContext('2d');cx.scale(d,d);cx.imageSmoothingQuality='high';
  try{await figure2(cx,(S-H/2)/2-(back?60+H/2:0),(S-H)/2,H,j=>v[j]?blend('#2f6f69','#74f0d4',v[j]):null,60)}catch(e){}});
/* "Dumbbell Row (Dumbbell)" says it twice */
const shortN=n=>{const q=kitOf(n);return q&&(flat(n).includes(q)||/^body/.test(q)&&/pull up|push up|plank|crunch|dead bug|sit up/.test(flat(n)))?String(n).replace(KIT_RE,''):String(n)};
const until=w=>{const t=Math.round(stamp(w.date,w.time)%1*1440+w.min)%1440;return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`};
/* one day: what was worked, how long, new bests, then every workout */
function dayInfo(k){const L=wo.filter(w=>w.date===k),D=[...new Set(wo.map(w=>w.date))].sort(),at=D.indexOf(k),s=setsOf(L),M=mostOf(s),B=bests(dayNo(k),1),sum=f=>L.reduce((a,w)=>a+(+w[f]||0),0),kcal=sum('kcal'),km=sum('km'),n=L.reduce((a,w)=>a+lines(w).reduce((b,x)=>b+(musOf(x.n).length?x.sets.length:0),0),0);
  const S=[[dur(sum('min')),'trained'],kcal&&[nf(kcal),'active kcal'],n?[n,n===1?'set':'sets']:km?[`${+km.toFixed(2)}<small>km</small>`,'distance']:0].filter(Boolean),arrow=(d,to,t,p)=>`<button class="ar" data-d="${to||''}"${to?'':' disabled'} aria-label="${t}"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="${p}"/></svg></button>`;
  info(fmtDate(k,{weekday:'long',month:'long',year:undefined}),`<div class="stepd">${arrow(-1,D[at-1],'Training day before','M7.5 2.5 4 6l3.5 3.5')}<b>${M.length?mostly(M):[...new Set(L.map(w=>esc(w.kind)))].join(', ')}</b>${arrow(1,D[at+1],'Training day after','M4.5 2.5 8 6l-3.5 3.5')}</div>
    ${M.length?`<canvas class="dayfig" role="img" aria-label="Front and back of the body. ${mostly(M)}."></canvas>`:''}<div class="dstat">${S.map(([v,t])=>`<div><b>${v}</b><span>${t}</span></div>`).join('')}</div>
    ${M.length?`<h3>Muscles worked</h3>${barsOf(M,6)}<p class="mut hlf">A muscle that only helps counts as half a set.</p>`:''}${B.length?`<h3>New bests</h3>${bestRows(B)}`:''}
    ${L.map(w=>{const x=lines(w);return `<h3 class="wkh"><i style="background:${KC(w)}"></i>${esc(w.type)}</h3><p class="mut">${w.time}–${until(w)}, ${hm(w.min)}${w.km?`, ${+w.km} km`:''}${w.kcal?`, ${nf(w.kcal)} active kcal`:''}</p>${x.length?`<div class="rows">${x.map(l=>{const q=pageOf(l),t=`<span><b data-en>${esc(shortN(l.n))}</b><small>${esc(setsText(l))}</small></span>`;return q?`<button class="wx" data-k="${q}">${pic(q)}${t}</button>`:`<div class="wx">${ownPic(l)}${t}</div>`}).join('')}</div>`:''}`}).join('')}
    ${M.length?`<button class="btn ghost big" id="dmapgo" style="width:100%;margin-top:20px">Show on the muscle map</button>`:''}`);
  const el=$('dinfob'),c=el.querySelector('.dayfig');if(c)builtFig(c,s);musPics(el);goLifts(el);el.querySelectorAll('.ar').forEach(b=>b.onclick=()=>dayInfo(b.dataset.d));
  const b=$('dmapgo');if(b)b.onclick=()=>{$('dinfo').close();const d=Math.floor(stamp(k));openReady(d>=Math.floor(nowNo())?null:d)}}
/* strength: estimated one-rep max (Epley) from the best set of each session, reps counted up to 20. Circuit sets of more than 30 reps are no test of strength */
const epley=(kg,r)=>kg*(1+Math.min(r,20)/30);
/* a weight that swings more than threefold was noted in different ways (one side or both sides), so no trend is shown */
let mixed=[];
function lifts(){const from=logEnd()-182,L=[];mixed=[];
  for(const k in EX){const e=EX[k];if(e.k==='w'||k==='standpress')continue;const S=[];
    for(const w of wo){if(stamp(w.date)<from)continue;let best=null;
      const Q=lines(w);for(const x of Q)if(isLog(k,x.n)&&!otherSquat(k,x,Q))for(const t of x.sets){const {r,kg}=setOf(t);if(r<1||r>SUM||!kg&&(e.k!=='b'||flat(x.n)==='squat'&&!kitOf(x.n))||!kitOf(x.n)&&(e.f==='stack'&&!stacky(kg)||!'mp'.includes(e.k)&&stacky(kg)))continue;const v=epley(kg+BAR(e),r);if(!best||v>best.v)best={v,kg,r}}
      if(best)S.push({date:w.date,...best})}
    if(S.length<4)continue;const G=S.map(s=>s.kg+BAR(e));if(Math.max(...G)>3*Math.min(...G)){mixed.push(e.n||e.name);continue}const n=S.length>5?3:2,mx=A=>{const v=A.map(s=>s.v).sort((x,y)=>x-y),i=v.length>>1;return v.length%2?v[i]:(v[i-1]+v[i])/2},a=mx(S.slice(0,n)),b=mx(S.slice(-n)),top=S.reduce((p,s)=>s.v>=p.v?s:p);L.push({k,n:e.n||e.name,S,d:(b/a-1)*100,top})}
  return L.sort((a,b)=>b.d-a.d)}
const kgOf=(k,kg)=>!kg&&EX[k].k==='b'?'bar only':num(kg)+' kg';
const pct=d=>Math.abs(d)<2?'Level':`${d>0?'+':'−'}${Math.abs(Math.round(d))}%`;
const curve=(S,W,H,p)=>{const V=S.map(s=>s.v),lo=Math.min(...V),hi=Math.max(...V),r=Math.max(hi-lo,hi*.08),t0=dayNo(S[0].date),t1=dayNo(S[S.length-1].date)||1;return S.map(s=>[p+(dayNo(s.date)-t0)/Math.max(1,t1-t0)*(W-2*p),p+(hi-s.v)/r*(H-2*p)])};
function strength(){const L=lifts(),up=L.filter(l=>l.d>=2).length;$('golift').hidden=!L.length;if(!L.length)return;$('ssub0').textContent=`${up} of ${L.length} lifts are up over six months`;const ST=L.filter(l=>stuck(l.k));
  $('ssub').textContent=`${up} of ${L.length} lifts are up over the last six months.${mixed.length?` ${mixed.length} more ${mixed.length===1?'is':'are'} left out because the logged weights jump too much to compare.`:''}`;
  $('slist').innerHTML=(sall?L:L.slice(0,5)).map(l=>{const s=l.S[l.S.length-1];return `<button class="wx" data-k="${l.k}"><span><b>${esc(l.n)}</b><small>${s.r} × ${kgOf(l.k,s.kg)} on ${shortDate(s.date)}</small></span>${spark(l.S.map(s=>s.v),l.d>-2?'lean':'')}<span class="end" style="min-width:52px;color:${l.d>=2?'var(--good)':'var(--muted)'}">${pct(l.d)}</span></button>`}).join('')+(L.length>5?`<button class="more">${sall?'Show fewer':`All ${L.length} lifts`}</button>`:'')+(mixed.length&&sall?`<p class="sub1" style="margin-top:10px">Left out: ${listOf(mixed.map(esc))}. To bring them back, log the weight the same way each time.</p>`:'');$('sstuck').hidden=!ST.length;$('sstuck').innerHTML=ST.length?`<b>No new best lately:</b> ${ST.map(l=>`<button class="lnk" data-k="${l.k}">${esc(l.n)}</button>`).join(', ')}.${ST.length>2?' With several at once, check your sleep and food first, and take an easy day if you feel worn out.':''}`:'';$('sstuck').querySelectorAll('button').forEach(b=>b.onclick=()=>openEx({k:b.dataset.k},null));
  $('slist').querySelectorAll('.wx').forEach(b=>b.onclick=()=>liftInfo(L.find(l=>l.k===b.dataset.k)));const m=$('slist').querySelector('.more');if(m)m.onclick=()=>{sall=!sall;strength()};$('srank').innerHTML=ranks();if($('srankh'))$('srankh').onclick=rankHow}
/* the three powerlifts next to people who compete at this body weight (data/ranks.json, from OpenPowerlifting) */
const RANKS=/*RANKS*/{};
function bestSingle(K){let m=null;const from=nowNo()-183;for(const k of K)for(const h of past(k)){if(dayNo(h.date)<from)continue;for(const s of h.sets){if(!(s.r>0&&s.r<=12)||s.kg==null)continue;const v=(s.kg+20)*(1+s.r/30);if(!m||v>m.v)m={v,r:s.r,kg:s.kg,date:h.date}}}return m}
/* the marks for a body weight, between the two nearest that were worked out */
function marksOf(sex,lift,w){const T=RANKS[sex]&&RANKS[sex][lift];if(!T)return null;const B=Object.keys(T).map(Number).sort((a,b)=>a-b);w=Math.max(B[0],Math.min(B[B.length-1],w));const hi=B.find(b=>b>=w),lo=[...B].reverse().find(b=>b<=w),t=hi===lo?0:(w-lo)/(hi-lo);return T[lo].map((v,i)=>v+(T[hi][i]-v)*t)}
function pctOf(M,v){const P=RANKS.p;if(v<M[0])return 0;for(let i=1;i<M.length;i++)if(v<M[i])return Math.round(P[i-1]+(v-M[i-1])/(M[i]-M[i-1])*(P[i]-P[i-1]));return 99}
function ranks(){const l=scans[scans.length-1],w=l&&l.weight,sex=l&&/^f/i.test(l.sex||'')?'F':'M';if(!w||!RANKS.p)return '';
  const L=[['Squat','s',['squat']],['Bench Press','b',['bench']],['Deadlift','d',['deadlift','sumodl']]].map(([n,k,K])=>({n,b:bestSingle(K),M:marksOf(sex,k,w)})).filter(x=>x.b&&x.M);if(!L.length)return '';
  const at=p=>RANKS.p.indexOf(p),kg=v=>Math.round(v);
  return `<h3>Next to people who compete</h3><p class="sub1" style="margin:0 0 4px">Powerlifters who weigh about ${kg(w)} kg. They train for these three lifts, so it is normal to be below the first mark.</p>`+L.map(({n,b,M})=>{const top=Math.max(M[at(90)],b.v),x=v=>(v/top*100).toFixed(1)+'%',p=pctOf(M,b.v),gap=Math.max(1,kg(M[0])-kg(b.v));
    return `<div class="rk"><p><b><span data-en>${n}</span> <i>about ${kg(b.v)} kg</i></b><span>${p?`More than ${p} in 100`:`${gap} kg to the first mark`}</span></p><div class="rkb" role="img" aria-label="Marks: ${kg(M[0])}, ${kg(M[at(50)])} and ${kg(M[at(90)])} kg">${[1,50,90].map(q=>`<i style="left:${x(M[at(q)])}"></i>`).join('')}<em style="left:${x(b.v)}"></em><u style="left:${x(M[0])}">${kg(M[0])}</u><u style="left:${x(M[at(50)])}">${kg(M[at(50)])}</u><u style="left:${x(M[at(90)])}">${kg(M[at(90)])} kg</u></div></div>`}).join('')+`<p class="mut" style="font-size:14px;margin:12px 0 0">The marks are the lightest 1 in 100, the middle and the top 10%. Your number is an estimate from your sets of up to 12 reps, with the 20 kg bar.</p><button class="lnk" id="srankh">Where this comes from</button>`}
const rankHow=()=>info('Where this comes from',`<p>From the results of official powerlifting meets collected by OpenPowerlifting: ${RANKS.people.toLocaleString('en-GB')} people aged 18 to 39, from 2015 on, without suits or knee wraps. Each person counts once at a body weight, with their best lift.</p><p>Meets test a true single lift with strict rules. Yours is an estimate from sets (Epley formula), so it can be off by several kilos.</p><p class="mut">This page uses data from the OpenPowerlifting project, <a href="https://www.openpowerlifting.org">openpowerlifting.org</a>. The top 10% here is close to a study of 809,986 results (van den Hoek et al., 2024).</p>`);
function liftInfo(l){const P=curve(l.S,340,150,14),e=P[P.length-1];
  info(l.n,`<p class="big">${pct(l.d)} <small>since ${shortDate(l.S[0].date)}</small></p><svg viewBox="0 0 340 150" role="img" aria-label="Estimated strength in ${l.S.length} sessions" style="width:100%;height:auto;display:block;margin:6px 0 14px"><path d="M${P.map(p=>p.map(x=>x.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#5cdcc2" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>${P.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="#5cdcc2"/>`).join('')}<circle cx="${e[0]}" cy="${e[1]}" r="4.6" fill="#fff"/></svg><p>Best set: ${l.top.r} × ${kgOf(l.k,l.top.kg)} on ${fmtDate(l.top.date)}.</p><p class="mut">The line is the heaviest single lift your best set suggests (Epley formula).${EX[l.k].k==='b'?' Barbell weights are plates only, and 20 kg is added for the bar.':''} The change compares a typical session among your first ${l.S.length>5?3:2} with one among your last ${l.S.length>5?3:2}. A lighter day pulls the line down without meaning you got weaker.</p><ul class="plain">${[...l.S].reverse().slice(0,8).map(s=>`<li><b>${s.r} × ${kgOf(l.k,s.kg)}</b><span>${fmtDate(s.date)}</span></li>`).join('')}</ul>`)}
const mapHow=()=>info('How this is worked out',`<p>Each set counts in full for the muscle an exercise is mainly for, and as half a set for those that help.</p><ul class="plain"><li><b>Worked</b><span>Trained in the last 24 hours.</span></li><li><b>Recovering</b><span>Up to 48 hours after the session, or 72 hours after 10 sets or more. A light touch, under 2 sets, clears in 24.</span></li><li><b>Ready</b><span>Past that time.</span></li></ul><p>In a study of ten trained men, sets taken to failure slowed recovery by up to 24 to 48 hours (Morán-Navarro et al., 2017). People differ a lot, so read this as a rule of thumb. It is not a measurement: soreness and sleep tell you more.</p><p class="mut">Only exercises logged with sets count. Cardio and kickboxing tire muscles too, but are not on the map.</p>`);
/* ---- pictures: a gallery on the page, the same pictures to save ---- */
let sart='peaks',sfmt='post',swords='on',shotN=0,dl=null,lastPic=null,galKey='',gk='week',gi=0,GP=null;
/* `gi` counts back from the latest week or month with a workout in it */
async function gallery(){const ids=periodsOf(gk);gi=Math.max(0,Math.min(ids.length-1,gi));const id=ids[ids.length-1-gi],key=[gk,id,wo.length,dayStr(Math.floor(nowNo()))].join();
  segs('gper',[['week','Week'],['month','Month'],['year','Year']],gk,k=>{if(k===gk)return;gk=k;gi=0;gallery()});
  if(key===galKey)return;galKey=key;GP=period(gk,id);GP.stop=()=>key!==galKey;calendar();
  $('gdate').textContent=gk==='year'?'Last 12 months':GP.t;$('gprev').disabled=gi>=ids.length-1;$('gnext').disabled=gi<1;['gprev','gnext'].forEach(i=>$(i).style.visibility=gk==='year'?'hidden':'');
  const g=$('gal'),K=Object.keys(ART).filter(k=>!ART[k].ok||ART[k].ok(GP)),was=[...g.children].map(b=>b.dataset.a).join();
  if(was!==K.join()){g.innerHTML=K.map(k=>`<div class="gcard" data-a="${k}"><button></button><b>${ART[k].n}</b><span></span></div>`).join('');$('gdots').innerHTML=K.map(k=>`<button data-k="${k}" aria-label="${ART[k].n}"></button>`).join('');$('gdots').querySelectorAll('button').forEach(b=>b.onclick=()=>goPic(b.dataset.k));if(K.includes(readKey))g.scrollLeft=spotOf(readKey)}
  g.querySelectorAll('.gcard').forEach(c=>{const k=c.dataset.a,b=c.querySelector('button');b.setAttribute('aria-label',`${ART[k].n}, ${GP.t}`);c.querySelector('span').textContent=ART[k].tip(GP);b.onclick=()=>c.classList.contains('cur')?openShare(k):goPic(k)});
  readOut(true);
  /* the picture in view first */
  const f=facing(),B=[...g.children].sort((a,b)=>(b.dataset.a===f)-(a.dataset.a===f)),P=GP;
  B.forEach(b=>{const c=b.querySelector('canvas');if(c)c.classList.add('old')});
  for(const b of B){await new Promise(ok=>setTimeout(ok,20));if(key!==galKey)return;try{const c=await paintArt(b.dataset.a,false,P,.7);if(key!==galKey)return;b.firstChild.replaceChildren(c)}catch(e){if(key!==galKey)return;b.firstChild.textContent='The picture could not be drawn.'}}}
const facing=()=>{const g=$('gal'),m=g.scrollLeft+g.clientWidth/2;return [...g.children].map(b=>[Math.abs(b.offsetLeft+b.offsetWidth/2-m),b.dataset.a]).sort((a,b)=>a[0]-b[0])[0][1]};
let readKey='',pickN=0;
const spotOf=k=>{const g=$('gal'),b=[...g.children].find(x=>x.dataset.a===k);return b?b.offsetLeft-(g.clientWidth-b.offsetWidth)/2:0};
const mark=k=>{$('gdots').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===k)));$('gal').querySelectorAll('.gcard').forEach(b=>b.classList.toggle('cur',b.dataset.a===k))};
/* a tap on a dot or a side picture slides to it */
function goPic(k){readKey=k;mark(k);clearTimeout(pickN);pickN=setTimeout(()=>{pickN=0;readOut()},700);$('gal').scrollTo({left:spotOf(k),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
function readOut(force){if(!GP||!$('gal').children.length||pickN&&force!==true)return;const k=facing();if(k===readKey&&force!==true)return;readKey=k;mark(k)}
const readIt=()=>{const k=facing();info(`How to read ${ART[k].n}`,`${ART[k].read(GP)}<p class="mut">${k==='trails'?'Where a trail starts is only for the look. ':''}${k==='island'||k==='canyon'?'The warmth of the light':'The sky'} follows your average training time, ${String(Math.floor(GP.hour)).padStart(2,'0')}:${String(Math.floor(GP.hour%1*60)).padStart(2,'0')} ${per(GP)}.</p>`)};
/* share: the picture is already chosen, so only its shape is left to pick */
async function preview(){const n=++shotN,bare=swords==='off',old=$('sfmt').dataset.w;if(old!==swords){$('sfmt').querySelectorAll('button').forEach(b=>b.remove());$('sfmt').dataset.w=swords}
  segs('sfmt',[['post','Post'],['story',bare?'Phone':'Story'],['wide','Landscape']],sfmt,k=>{if(k===sfmt)return;sfmt=k;preview()});segs('swords',[['on','With text'],['off','No text']],swords,k=>{if(k===swords)return;swords=k;preview()});
  $('sbox2').dataset.f=sfmt+(bare?' bare':'');$('sbox2').classList.add('busy');$('ssave').disabled=true;$('snote').textContent='Drawing the picture…';lastPic=null;const [w,h]=SHAPE(sfmt,bare);$('simg').style.setProperty('--r',w/h);
  const c=$('gal').querySelector(`[data-a=${sart}] canvas`);$('simg').src=sfmt==='post'&&!bare&&c?c.toDataURL('image/jpeg',.9):'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 16"/%3E';
  try{const cv=await paintArt(sart,sfmt,{...GP,stop:()=>n!==shotN},0,bare);if(n!==shotN)return;lastPic=cv;$('simg').src=cv.toDataURL('image/jpeg',.94);$('simg').alt=`${ART[sart].n}, ${GP.t}`;$('sbox2').classList.remove('busy');$('ssave').disabled=false;$('snote').textContent=!bare?'':sfmt==='wide'?'A wallpaper for a computer or tablet.':sfmt==='story'?'A wallpaper for your phone.':''}catch(e){if(n===shotN)$('snote').textContent='The picture could not be made. Close this and try again.'}}
function openShare(k){sart=k;$('dsharet').textContent=`Save or share ${ART[k].n}`;show($('dshare'));preview()}
async function savePic(){const b=$('ssave');b.disabled=true;const hold='Press and hold the picture, then choose Save.';try{
    if(!dl)dl=window.claude&&claude.use?await claude.use('downloads'):null;if(!dl)$('snote').textContent=hold;
    else{const blob=await new Promise(ok=>lastPic.toBlob(ok,'image/png'));await dl.save({filename:`fitass-${sart}-${gk}-${dayStr(GP.a)}${{wide:'-landscape',story:swords==='off'?'-phone':'-story'}[sfmt]||''}${swords==='off'?'-no-text':''}.png`,data:blob});$('snote').textContent='Saved.'}
  }catch(e){$('snote').textContent=e&&e.code==='declined'?'Not saved.':e&&e.code==='rate_limited'?'Not saved yet. Wait a moment and try again.':`Not saved here. ${hold}`}b.disabled=false}
function progress(){const on=wo.length>0;$('pempty').hidden=on;['pcard','pbody'].forEach(i=>$(i).hidden=!on);if(!on)return;gallery();calendar();readyRow();strength()}
{const go=n=>{const t=Math.floor(nowNo()),d=(pday==null?t:pday)+n;pday=d>=t?null:d;pah=0;mapCard()};$('prng').oninput=e=>{pah=+e.target.value;mapCard()};$('pplan').onclick=()=>{$('dready').close();showTab('workout');$('scroll').scrollTop=0};$('anrng').oninput=e=>peel(+e.target.value);$('pprevd').onclick=()=>go(-1);$('pnextd').onclick=()=>go(1);
 $('pfig').onclick=tapMap;$('phow').onclick=mapHow;$('goanat').onclick=openAnat;$('anz').querySelectorAll('button').forEach(b=>b.onclick=()=>AN&&AN.zoom(+b.dataset.z));$('pshare').onclick=()=>openShare(facing());$('pread').onclick=readIt;$('goready').onclick=()=>openReady(null);$('golift').onclick=()=>show($('dlift'));$('gal').addEventListener('scroll',readOut,{passive:true});$('gprev').onclick=()=>{gi++;gallery()};$('gnext').onclick=()=>{gi--;gallery()};$('ssave').onclick=savePic}

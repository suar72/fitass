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
let pmode='rec',pday=null,pmonth=null,pall=false,sall=false,pstate=[],atlas=null;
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
const atNow=()=>pday==null?nowNo():pday+.99999,lowr=s=>s.charAt(0).toLowerCase()+s.slice(1),listOf=A=>A.length<2?A.join(''):A.slice(0,-1).join(', ')+' and '+A[A.length-1];
const wday=(t,l)=>fmtDate(dayStr(Math.floor(t)),{weekday:l||'long',day:undefined,month:undefined,year:undefined}),part=t=>{const h=(t%1)*24;return h<5?'night':h<12?'morning':h<17?'afternoon':'evening'};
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
function muscleInfo(j){const x=pstate[j],at=atNow(),day=pday==null?'':` on ${shortDate(dayStr(pday))}`;
  const top=!x.last?'No sets in the four weeks before.':x.s==='ready'?`Ready${day}. Last worked ${agoText(x.last.t,at)}.`:`Likely ready ${wday(x.ready)} ${part(x.ready)}.`;
  info(x.n,`<p class="big">${+x.wk.toFixed(1)} <small>sets in 7 days</small></p><p>${top}</p>${x.h.length?`<h3>Last four weeks</h3><ul class="plain">${x.h.slice(0,8).map(h=>`<li><b>${fmtDate(h.date,{weekday:'short',year:undefined})}, ${setTxt(h.v)}</b><span>${h.ex.map(([n,s,v])=>`${esc(n)} ×${s}${v<1?' (helps)':''}`).join(', ')}</span></li>`).join('')}</ul>`:''}`)}
function headline(){const at=atNow(),day=pday==null?'':`, ${shortDate(dayStr(pday))}`;
  if(pmode==='rec'){const c=k=>pstate.filter(x=>x.s===k),off=[...c('worked'),...c('rest')].sort((a,b)=>a.ready-b.ready),n=c('ready').length;
    const lastT=Math.max(0,...off.map(x=>x.ready));
    return {h:off.length?`${n} of ${PARTS.length} muscles ready`:'Every muscle is ready',s:off.length?`${off.length>3?'All':listOf(off.map((x,i)=>i?lowr(x.n):x.n))} likely ready by ${wday(lastT)} ${part(lastT)}.`:pstate.some(x=>x.last)?'No muscle has needed rest for the last day or more.':'No sets in the last four weeks.',c}}
  const t=wo.filter(w=>{const q=stamp(w.date,w.time);return q<=at&&q>at-7}).reduce((s,w)=>s+lines(w).reduce((a,l)=>a+(musOf(l.n).length?l.sets.length:0),0),0),z=pstate.filter(x=>!x.wk);
  return {h:`${t} set${t===1?'':'s'} in 7 days`,s:t?(z.length?`Nothing yet for ${z.length>3?`${z.length} muscles`:listOf(z.map(x=>lowr(x.n)))}.`:'Every muscle had some work.'):'Nothing logged with sets in this week.'}}
function mapCard(){
  const at=atNow();pstate=stateAt(at);const H=headline(),today=Math.floor(nowNo()),d=pday==null?today:pday;
  segs('pmode',[['rec','Recovery'],['sets','Sets']],pmode,k=>{pmode=k;mapCard()});
  $('phead').textContent=H.h;$('psub').textContent=H.s;$('pdate').textContent=d===today?'Today':d===today-1?'Yesterday':fmtDate(dayStr(d),{weekday:'short',year:undefined});$('pnextd').disabled=d>=today;$('pprevd').disabled=d<=Math.floor(stamp(wo[0].date));
  $('pkey').innerHTML=pmode==='rec'?['ready','rest','worked'].map(k=>`<span><i style="background:${RC[k]}"></i>${RN[k]} <b>${H.c(k).length}</b></span>`).join(''):'<span class="ramp"><em>0</em><i></i><em>10 sets or more</em></span>';
  $('pfig').setAttribute('aria-label',`Front and back of the body. ${H.h}. ${H.s}`);drawMap();
  const O={worked:0,rest:1,ready:2},L=[...pstate].sort((a,b)=>pmode==='rec'?O[a.s]-O[b.s]||b.ready-a.ready||b.wk-a.wk:b.wk-a.wk),show=pall?L:L.slice(0,5);
  $('plist').innerHTML=show.map(x=>`<button class="wx" data-j="${x.j}"><span><b>${x.n}</b><small>${x.last?`${setTxt(x.last.v)} ${agoText(x.last.t,at)}`:'Not worked in four weeks'}</small></span><span class="end">${pmode==='rec'?`<em class="pst" style="--c:${RC[x.s]}">${x.s==='ready'?'Ready':`${wday(x.ready,'short')} ${part(x.ready)}`}</em>`:`${+x.wk.toFixed(1)}<small> sets</small>`}</span></button>`).join('')+`<button class="more">${pall?'Show fewer':`All ${PARTS.length} muscles`}</button>`;
  $('plist').querySelectorAll('.wx').forEach(b=>b.onclick=()=>muscleInfo(+b.dataset.j));$('plist').querySelector('.more').onclick=()=>{pall=!pall;mapCard()};
}
/* calendar */
const KC=w=>isStr(w)?'#5cdcc2':isHard(w)?'#f7ad72':'#54747f';
function monthData(m){const [y,mo]=m.split('-').map(Number),n=new Date(Date.UTC(y,mo,0)).getUTCDate(),first=(new Date(Date.UTC(y,mo-1,1)).getUTCDay()+6)%7,D=[...Array(n)].map(()=>[]);let min=0,c=0;
  for(const w of wo)if(w.date.startsWith(m)){D[+w.date.slice(8)-1].push(w);min+=w.min;c++}
  return {n,first,D,min,c,days:D.filter(d=>d.length).length,title:fmtDate(m+'-01',{day:undefined,month:'long'})}}
const colours=d=>[...new Set([...d].sort((a,b)=>(isStr(b)-isStr(a))||(isHard(b)-isHard(a))).map(KC))].slice(0,2);
function calendar(){
  const today=dayStr(Math.floor(nowNo())),now=today.slice(0,7),first=wo[0].date.slice(0,7);if(!pmonth)pmonth=now;
  const M=monthData(pmonth);$('ctitle').textContent=M.title;$('cprev').disabled=pmonth<=first;$('cnext').disabled=pmonth>=now;
  $('csum').textContent=M.c?`${M.c} workout${M.c===1?'':'s'} on ${M.days} day${M.days===1?'':'s'}, ${Math.round(M.min/6)/10} hours`:'No workouts logged';
  let h=['M','T','W','T','F','S','S'].map(x=>`<u aria-hidden="true">${x}</u>`).join('')+'<s></s>'.repeat(M.first);
  M.D.forEach((d,i)=>{const k=`${pmonth}-${String(i+1).padStart(2,'0')}`,C=colours(d),t=k===today?' today':'';
    h+=d.length?`<button class="cd on${t}" data-d="${k}" style="background:${C[1]?`linear-gradient(135deg,${C[0]} 50%,${C[1]} 50%)`:C[0]};color:${C[0]==='#54747f'?'#fff':'#06211d'}" aria-label="${fmtDate(k)}: ${d.map(w=>w.type).join(', ')}">${i+1}</button>`:`<span class="cd${t}${k>today?' fut':''}">${i+1}</span>`});
  $('cgrid').innerHTML=h;$('cgrid').querySelectorAll('button').forEach(b=>b.onclick=()=>dayInfo(b.dataset.d));
}
const hm=m=>m>=60?`${Math.floor(m/60)} h ${Math.round(m%60)} min`:`${Math.round(m)} min`;
function dayInfo(k){const L=wo.filter(w=>w.date===k);
  info(fmtDate(k,{weekday:'long',month:'long',year:undefined}),L.map(w=>{const x=lines(w);return `<h3>${esc(w.type)}</h3><p class="mut">${w.time}, ${hm(w.min)}${w.kcal?`, ${nf(w.kcal)} active kcal`:''}</p>${x.length?`<ul class="plain">${x.map(l=>`<li><b>${esc(l.n)}</b><span>${l.sets.map(s=>esc(s.replace('.0kg',' kg').replace(/(\d)kg/,'$1 kg').replace('×',' × '))).join(', ')}</span></li>`).join('')}</ul>`:''}`}).join('')+(L.some(w=>lines(w).length)?`<button class="btn ghost big" id="dmapgo">Show on the muscle map</button>`:''));
  const b=$('dmapgo');if(b)b.onclick=()=>{$('dinfo').close();pday=Math.floor(stamp(k));if(pday>=Math.floor(nowNo()))pday=null;mapCard();$('scroll').scrollTo({top:0,behavior:'smooth'})}}
/* strength: estimated one-rep max (Epley) from the best set of each session, reps counted up to 20. Circuit sets of more than 30 reps are no test of strength */
const epley=(kg,r)=>kg*(1+Math.min(r,20)/30);
/* a weight that swings more than threefold was noted in different ways (one side, both sides, with or without the bar), so no trend is shown */
let mixed=[];
function lifts(){const from=logEnd()-182,L=[];mixed=[];
  for(const k in EX){const e=EX[k];if(e.k==='w'||k==='standpress')continue;const N=e.log.map(flat),S=[];
    for(const w of wo){if(stamp(w.date)<from)continue;let best=null;
      for(const x of lines(w))if(N.includes(flat(x.n)))for(const t of x.sets){const [a,b]=t.split('×'),r=parseInt(a)||0,kg=parseFloat(b)||0;if(r<1||r>30||!kg||e.f==='stack'&&!stacky(kg)||!'mp'.includes(e.k)&&stacky(kg))continue;const v=epley(kg,r);if(!best||v>best.v)best={v,kg,r}}
      if(best)S.push({date:w.date,...best})}
    if(S.length<4)continue;const G=S.map(s=>s.kg);if(Math.max(...G)>3*Math.min(...G)){mixed.push(e.n||e.name);continue}const n=S.length>5?3:2,mx=A=>{const v=A.map(s=>s.v).sort((x,y)=>x-y),i=v.length>>1;return v.length%2?v[i]:(v[i-1]+v[i])/2},a=mx(S.slice(0,n)),b=mx(S.slice(-n)),top=S.reduce((p,s)=>s.v>=p.v?s:p);L.push({k,n:e.n||e.name,S,d:(b/a-1)*100,top})}
  return L.sort((a,b)=>b.d-a.d)}
const pct=d=>Math.abs(d)<2?'Level':`${d>0?'+':'−'}${Math.abs(Math.round(d))}%`;
const curve=(S,W,H,p)=>{const V=S.map(s=>s.v),lo=Math.min(...V),hi=Math.max(...V),r=Math.max(hi-lo,hi*.08),t0=dayNo(S[0].date),t1=dayNo(S[S.length-1].date)||1;return S.map(s=>[p+(dayNo(s.date)-t0)/Math.max(1,t1-t0)*(W-2*p),p+(hi-s.v)/r*(H-2*p)])};
function strength(){const L=lifts(),up=L.filter(l=>l.d>=2).length;$('sbox').hidden=!L.length;if(!L.length)return;
  $('ssub').textContent=`${up} of ${L.length} lifts are up over the last six months.${mixed.length?` ${mixed.length} more ${mixed.length===1?'is':'are'} left out because the logged weights jump too much to compare.`:''}`;
  $('slist').innerHTML=(sall?L:L.slice(0,5)).map(l=>{const s=l.S[l.S.length-1];return `<button class="wx" data-k="${l.k}"><span><b>${esc(l.n)}</b><small>${s.r} × ${num(s.kg)} kg on ${shortDate(s.date)}</small></span>${spark(l.S.map(s=>s.v),l.d>-2?'lean':'')}<span class="end" style="min-width:52px;color:${l.d>=2?'var(--good)':'var(--muted)'}">${pct(l.d)}</span></button>`}).join('')+(L.length>5?`<button class="more">${sall?'Show fewer':`All ${L.length} lifts`}</button>`:'')+(mixed.length&&sall?`<p class="sub1" style="margin-top:10px">Left out: ${listOf(mixed.map(esc))}. To bring them back, log the weight the same way each time.</p>`:'');
  $('slist').querySelectorAll('.wx').forEach(b=>b.onclick=()=>liftInfo(L.find(l=>l.k===b.dataset.k)));const m=$('slist').querySelector('.more');if(m)m.onclick=()=>{sall=!sall;strength()}}
function liftInfo(l){const P=curve(l.S,340,150,14),e=P[P.length-1];
  info(l.n,`<p class="big">${pct(l.d)} <small>since ${shortDate(l.S[0].date)}</small></p><svg viewBox="0 0 340 150" role="img" aria-label="Estimated strength in ${l.S.length} sessions" style="width:100%;height:auto;display:block;margin:6px 0 14px"><path d="M${P.map(p=>p.map(x=>x.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#5cdcc2" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>${P.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="#5cdcc2"/>`).join('')}<circle cx="${e[0]}" cy="${e[1]}" r="4.6" fill="#fff"/></svg><p>Best set: ${l.top.r} × ${num(l.top.kg)} kg on ${fmtDate(l.top.date)}.</p><p class="mut">The line is the heaviest single lift your best set suggests (Epley formula). The change compares a typical session among your first ${l.S.length>5?3:2} with one among your last ${l.S.length>5?3:2}. A lighter day pulls the line down without meaning you got weaker.</p><ul class="plain">${[...l.S].reverse().slice(0,8).map(s=>`<li><b>${s.r} × ${num(s.kg)} kg</b><span>${fmtDate(s.date)}</span></li>`).join('')}</ul>`)}
const mapHow=()=>info('How this is worked out',`<p>Each set counts in full for the muscle an exercise is mainly for, and as half a set for those that help.</p><ul class="plain"><li><b>Worked</b><span>Trained in the last 24 hours.</span></li><li><b>Recovering</b><span>Up to 48 hours after the session, or 72 hours after 10 sets or more. A light touch, under 2 sets, clears in 24.</span></li><li><b>Ready</b><span>Past that time.</span></li></ul><p>In a study of ten trained men, sets taken to failure slowed recovery by up to 24 to 48 hours (Morán-Navarro et al., 2017). People differ a lot, so read this as a rule of thumb. It is not a measurement: soreness and sleep tell you more.</p><p class="mut">Only exercises logged with sets count. Cardio and kickboxing tire muscles too, but are not on the map.</p>`);
/* ---- picture to share ---- */
let sdes='mus',sfmt='post',shotN=0,dl=null,lastPic=null;
const F2=(cx,s,w)=>{cx.font=`${w||400} ${s}px system-ui,-apple-system,"SF Pro Display","Segoe UI",Roboto,sans-serif`};
async function picture(){
  const W=1080,H=sfmt==='post'?1350:1920,cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d'),st=H>1400,M=84;cx.imageSmoothingQuality='high';
  cx.fillStyle='#0c161a';cx.fillRect(0,0,W,H);const g=cx.createRadialGradient(W/2,H*.5,40,W/2,H*.5,H*.56);g.addColorStop(0,'#1d4a4a');g.addColorStop(1,'rgba(12,22,26,0)');cx.fillStyle=g;cx.fillRect(0,0,W,H);
  const y0=st?250:96,foot=H-(st?230:84),T=(s,x,y,size,w,c,a)=>{F2(cx,size,w);cx.fillStyle=c;cx.textAlign=a||'left';cx.fillText(s,x,y)};
  const fit=(s,size,w,max)=>{F2(cx,size,w);while(cx.measureText(s).width>max&&size>30){size-=2;F2(cx,size,w)}return size};
  const head=(a,b)=>{T(b,M,y0+34,34,400,'#a9bcc2');T(a,M,y0+128,fit(a,80,600,W-2*M),600,'#f2f6f5')};
  const when=pday==null?fmtDate(dayStr(Math.floor(nowNo()))):fmtDate(dayStr(pday));
  T('FitAss',M,foot,32,600,'#5cdcc2');
  if(sdes==='mus'){const h=headline();head(h.h,when);
    const top=y0+(st?200:168),fh=foot-top-(st?190:150),hh=Math.min(fh,W-40);await figure2(cx,(W-hh-10)/2,top+(fh-hh)/2,hh,j=>colOf(pstate[j]),10);
    const ky=foot-(st?104:84);if(pmode==='rec'){const K=['ready','rest','worked'].map(k=>[RC[k],`${RN[k]} ${h.c(k).length}`]);F2(cx,34);let tw=K.reduce((s,k)=>s+cx.measureText(k[1]).width+40,0)+2*48,x=(W-tw)/2;K.forEach(([c,t])=>{cx.fillStyle=c;cx.beginPath();cx.arc(x+10,ky-11,10,0,7);cx.fill();T(t,x+34,ky,34,400,'#f2f6f5');x+=cx.measureText(t).width+40+48})}
    else{const G=cx.createLinearGradient(W/2-170,0,W/2+170,0);G.addColorStop(0,'#2f6f69');G.addColorStop(1,'#74f0d4');cx.fillStyle=G;cx.beginPath();cx.roundRect(W/2-170,ky-20,340,14,7);cx.fill();T('0',W/2-194,ky,30,400,'#a9bcc2','right');T('10 sets',W/2+194,ky,30,400,'#a9bcc2')}
  }else if(sdes==='month'){const D=monthData(pmonth);head(D.title.replace(/ \d+$/,''),D.title.slice(-4));
    const cw=(W-2*M)/7,rows=Math.ceil((D.first+D.n)/7),top=y0+(st?290:232),rh=Math.min(cw*1.06,(foot-(st?300:210)-top)/rows),r=Math.min(cw,rh)*.43;
    'MTWTFSS'.split('').forEach((c,i)=>T(c,M+cw*(i+.5),top-34,30,500,'#a9bcc2','center'));
    D.D.forEach((d,i)=>{const p=D.first+i,x=M+cw*(p%7+.5),y=top+rh*(Math.floor(p/7)+.5),C=colours(d);if(C.length){cx.fillStyle=C[0];cx.beginPath();cx.arc(x,y,r,0,7);cx.fill();if(C[1]){cx.fillStyle=C[1];cx.beginPath();cx.arc(x,y,r,-Math.PI/4,Math.PI*3/4);cx.fill()}}T(i+1,x,y+12,34,C.length?600:400,C.length?(C[0]==='#54747f'?'#fff':'#06211d'):'#6d858d','center')});
    const S=[[D.c,D.c===1?'workout':'workouts'],[D.days,D.days===1?'day':'days'],[Math.round(D.min/6)/10,'hours']],sy=foot-(st?130:92);S.forEach(([v,n],i)=>{const x=M+i*(W-2*M)/3;T(v,x,sy,68,600,'#f2f6f5');const vw=cx.measureText(v).width;T(n,x+vw+14,sy,32,400,'#a9bcc2')});
  }else{const L=lifts().filter(l=>l.d>=2).slice(0,st?6:5);head(L.length?'Getting stronger':'Building the base','Last six months');
    const top=y0+(st?230:190),rh=Math.min(200,(foot-90-top)/Math.max(1,L.length));
    L.forEach((l,i)=>{const y=top+i*rh,s=l.S[l.S.length-1];if(i){cx.fillStyle='#22353c';cx.fillRect(M,y,W-2*M,2)}T(l.n,M,y+rh/2-4,fit(l.n,40,600,450),600,'#f2f6f5');T(`${s.r} × ${num(s.kg)} kg`,M,y+rh/2+42,31,400,'#a9bcc2');
      const P=curve(l.S,250,rh*.62,10),ox=560,oy=y+rh*.19;cx.beginPath();P.forEach((p,j)=>cx[j?'lineTo':'moveTo'](ox+p[0],oy+p[1]));cx.strokeStyle='#5cdcc2';cx.lineWidth=6;cx.lineCap=cx.lineJoin='round';cx.stroke();const e=P[P.length-1];cx.fillStyle='#fff';cx.beginPath();cx.arc(ox+e[0],oy+e[1],9,0,7);cx.fill();T(pct(l.d),W-M,y+rh/2+16,50,600,'#7ed8c3','right')})}
  return cv}
async function preview(){const n=++shotN;segs('sdes',[['mus','Muscles'],['month','Month'],...(lifts().length?[['str','Strength']]:[])],sdes,k=>{sdes=k;preview()});segs('sfmt',[['post','Post'],['story','Story']],sfmt,k=>{sfmt=k;preview()});
  $('snote').textContent='';let cv;try{cv=await picture();if(n!==shotN)return;lastPic=cv;$('simg').src=cv.toDataURL('image/png');$('sbox2').dataset.f=sfmt;$('ssave').disabled=false}catch(e){$('ssave').disabled=true;$('snote').textContent='The picture could not be made. Close this and try again.'}}
function openShare(d){sdes=d||'mus';show($('dshare'));preview()}
async function savePic(){const b=$('ssave');b.disabled=true;const hold='Press and hold the picture, then choose Save.';try{
    if(!dl)dl=window.claude&&claude.use?await claude.use('downloads'):null;if(!dl)$('snote').textContent=hold;
    else{const blob=await new Promise(ok=>lastPic.toBlob(ok,'image/png'));await dl.save({filename:`fitass-${{mus:'muscles',month:'month',str:'strength'}[sdes]}-${dayStr(Math.floor(nowNo()))}.png`,data:blob});$('snote').textContent='Saved.'}
  }catch(e){$('snote').textContent=e&&e.code==='declined'?'Not saved.':e&&e.code==='rate_limited'?'Not saved yet. Wait a moment and try again.':`Not saved here. ${hold}`}b.disabled=false}
function progress(){const on=wo.length>0;$('pempty').hidden=on;['pcard','pbody'].forEach(i=>$(i).hidden=!on);if(!on)return;mapCard();calendar();strength()}
{const go=n=>{const t=Math.floor(nowNo()),d=(pday==null?t:pday)+n;pday=d>=t?null:d;mapCard()};$('pprevd').onclick=()=>go(-1);$('pnextd').onclick=()=>go(1);
 const mv=n=>{const [y,m]=pmonth.split('-').map(Number);pmonth=new Date(Date.UTC(y,m-1+n,1)).toISOString().slice(0,7);calendar()};$('cprev').onclick=()=>mv(-1);$('cnext').onclick=()=>mv(1);
 $('pfig').onclick=tapMap;$('phow').onclick=mapHow;$('pshare').onclick=()=>openShare('mus');$('cshare').onclick=()=>openShare('month');$('sshare').onclick=()=>openShare('str');$('ssave').onclick=savePic}

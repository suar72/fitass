/* ---- training ---- */
let wbase=SHEET_ID?arr(store.get('evolt-workouts-v1')):[],wpend=arr(store.get('evolt-workouts-pending-v1')),wo=[],wHead=null;
if(!wbase.length)wbase=rowsToWorkouts(WSEED)||[];
function mergeW(){
  const seen=new Set(wbase.map(wId));wpend=wpend.filter(w=>w&&w.date&&!seen.has(wId(w))&&seen.add(wId(w)));
  wo=[...wbase,...wpend].sort((a,b)=>wId(a)<wId(b)?-1:1);store.set('evolt-workouts-pending-v1',wpend);
}
const stamp=(d,t)=>Date.parse(`${d}T${t||'00:00'}:00Z`)/DAY;
mergeW();
/* a watch calls it core training even when half of it is squats, presses and rows: from 8 sets for other muscles on, it is strength training too */
const isHard=w=>w.kind==='Hard cardio',isStr=w=>w.kind==='Strength'||w.kind==='Core'&&MUSCLES.reduce((s,[k])=>s+(k==='core'?0:+w[k]||0),0)>=8,nowNo=()=>{const n=new Date();return (Date.UTC(n.getFullYear(),n.getMonth(),n.getDate(),n.getHours(),n.getMinutes()))/DAY};
/* the log counts as complete up to its last workout, or up to today if that is under 10 days ago */
const logEnd=()=>{const l=stamp(wo[wo.length-1].date,'23:59'),n=nowNo();return n-l<10?n:l};
function load(a,b){
  const L=wo.filter(w=>{const t=stamp(w.date,w.time);return t>=a&&t<b}),wk=(b-a)/7,sum=(f,k)=>L.filter(f).reduce((s,w)=>s+(k?w[k]:1),0)/wk,all=()=>true;
  return {n:L.length,wk,per:L.length/wk,str:sum(isStr),strMin:sum(isStr,'min'),hard:sum(isHard),hardMin:sum(isHard,'min'),kcal:sum(all,'kcal'),L};
}
/* one entry for each gap between scans, and one for the time since the last scan */
function periods(){
  if(!wo.length)return [];
  const S=scans.slice(-5),first=stamp(wo[0].date),end=logEnd(),out=[];
  for(let i=1;i<S.length;i++){const a=stamp(S[i-1].date,S[i-1].time),b=stamp(S[i].date,S[i].time);if(a<first||b>end+1||b-a<7)continue;
    out.push({a,b,from:S[i-1].date,to:S[i].date,fat:S[i].bfm.v-S[i-1].bfm.v,lean:S[i].lbm.v-S[i-1].lbm.v,...load(a,b)})}
  const l=S[S.length-1],a=stamp(l.date,l.time);if(end-a>=3)out.push({a,b:end,from:l.date,open:true,...load(a,end)});
  return out;
}
/* weekly goal: hard cardio from the period with the fastest fat loss that kept lean mass, strength from the best period of any */
function weekGoal(){
  const P=periods(),done=P.filter(p=>!p.open),good=done.filter(p=>p.fat<-.1&&p.lean>=-.3).sort((x,y)=>x.fat/x.wk-y.fat/y.wk),best=good[0]||null,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
  const strength=done.length?cl(Math.round(Math.max(...done.map(p=>p.str))),2,4):3,hard=best?cl(Math.round(best.hard),1,3):2;
  const end=logEnd(),r=load(end-14,end),step=(g,x)=>Math.min(g,Math.ceil(x+.5));
  const t=Math.floor(nowNo()),mon=t-((new Date(t*DAY).getUTCDay()+6)%7),w=load(mon,mon+7);
  return {strength,hard,best,now:P.find(p=>p.open)||null,start:{strength:step(strength,r.str),hard:step(hard,r.hard)},mon,did:{strength:w.L.filter(isStr).length,hard:w.L.filter(isHard).length}};
}
const n1=x=>x.toFixed(1),r10=x=>Math.round(x/10)*10,nf=x=>r10(x).toLocaleString('en-GB');
let trainHtml='',musHtml='',goalWhy='';
function training(){
  const on=wo.length>0;$('trainbox').hidden=!on;$('musbox').hidden=!on;$('noworkouts').hidden=on;if(!on)return;
  const P=periods(),done=P.filter(p=>!p.open),cur=P.find(p=>p.open),G=weekGoal(),b=G.best,lastW=wo[wo.length-1],stale=nowNo()-stamp(lastW.date,'23:59')>=10;
  let t='';
  if(b&&done.length>1){const slow=done.filter(p=>p!==b).sort((x,y)=>y.b-x.b)[0];
    t=`<b>Fat came off fastest from ${shortDate(b.from)} to ${shortDate(b.to)}</b>: ${sign(b.fat,1)} kg, on ${n1(b.per)} workouts and ${nf(b.hardMin)} minutes of hard cardio a week. From ${shortDate(slow.from)} to ${shortDate(slow.to)} it was ${sign(slow.fat,1)} kg, on ${n1(slow.per)} workouts and ${nf(slow.hardMin)} minutes. `}
  if(cur)t+=`Since ${shortDate(cur.from)} you have logged ${n1(cur.per)} a week${b&&cur.kcal<.6*b.kcal?', so the current pace line above may be too hopeful':''}. `;
  trainHtml=`<p>${t}</p><p class="mut">A pattern, not proof: scan error is large and food is not recorded here.${stale?` The last workout in the log is ${fmtDate(lastW.date)}. Add a new export to bring this up to date.`:''}</p>`;
  weekChart(P);muscles();
}
function weekChart(P){
  const el=$('weeks'),W=Math.max(320,Math.min(860,(el.clientWidth||350)/(el.clientWidth>600?1.12:1.03))),H=236,pl=8,pr=8,top=58,base=H-42,S=scans.slice(-5),N=nextScan();
  const monday=d=>d-((new Date(d*DAY).getUTCDay()+6)%7),x0=monday(dayNo(S[0].date)),x1=Math.max(N.at,Math.floor(logEnd())+1)+4,X=d=>pl+(d-x0)/(x1-x0)*(W-pl-pr),weeks=[];
  for(let m=x0;m<=logEnd();m+=7){const L=wo.filter(w=>{const t=dayNo(w.date);return t>=m&&t<m+7}),s=f=>L.filter(f).reduce((a,w)=>a+w.min,0);weeks.push({m,v:[s(isStr),s(isHard),s(w=>!isStr(w)&&!isHard(w))]})}
  const max=Math.max(120,...weeks.map(w=>w.v[0]+w.v[1]+w.v[2])),Y=v=>base-v/max*(base-top),bw=X(x0+7)-X(x0),gap=Math.min(5,bw*.24),C=['url(#wS)','url(#wH)','#3a5660'];
  let g=`<defs><linearGradient id="wS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8df0d6"/><stop offset="1" stop-color="#36b5a6"/></linearGradient><linearGradient id="wH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd699"/><stop offset="1" stop-color="#e88a55"/></linearGradient><linearGradient id="wV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cdcc2" stop-opacity=".1"/><stop offset="1" stop-color="#5cdcc2" stop-opacity=".45"/></linearGradient><filter id="wB" filterUnits="userSpaceOnUse" x="-10" y="0" width="${W+20}" height="${H}"><feGaussianBlur stdDeviation="5"/></filter></defs>`;
  const step=max>420?200:100;for(let v=step;v<max;v+=step)g+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--hair)"/>`;
  let bars='';weeks.forEach(w=>{let y=base;const x=X(w.m)+gap/2;w.v.forEach((v,i)=>{if(v<1)return;const h=v/max*(base-top);y-=h;bars+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw-gap).toFixed(1)}" height="${Math.max(.8,h-1).toFixed(1)}" rx="1.5" fill="${C[i]}"/>`})});
  g+=`<g filter="url(#wB)" opacity=".38">${bars}</g>${bars}<line x1="${pl}" x2="${W-pr}" y1="${base}" y2="${base}" stroke="var(--hair)"/>`;
  g+=`<text x="${X(N.at)-6}" y="${Y(step)-5}" text-anchor="end" style="font-size:11px">${step} min</text>`;
  // scans stand as upright hairlines, as in the charts above
  const marks=[...S.map((s,i)=>({x:X(dayNo(s.date)),t:shortDate(s.date),last:i===S.length-1})),{x:X(N.at),t:N.state==='late'?'Due now':shortDate(N.day),next:true}];let px=-99;
  marks.forEach((m,i)=>{g+=`<rect x="${m.x-.5}" y="10" width="1" height="${base-10}" fill="url(#wV)"/><circle cx="${m.x}" cy="${base}" r="3.2" fill="${m.next?'var(--bg)':'#fff4e4'}" stroke="#5cdcc2" stroke-width="${m.next?1.6:0}"/>`;
    const nx=marks[i+1];if(m.x-px<48||(nx&&nx.x-m.x<48&&!m.last&&!m.next))return;px=m.x;const a=i===0?'start':m.next?'end':'middle';
    g+=`<text class="${m.next?'next':m.last?'now':''}" x="${a==='start'?Math.max(0,m.x-8):a==='end'?Math.min(W,m.x+22):m.x}" y="${H-20}" text-anchor="${a}">${m.t}</text>${m.next?`<text x="${Math.min(W,m.x+22)}" y="${H-6}" text-anchor="end" style="font-size:11px">next scan</text>`:''}`});
  P.forEach(p=>{const a=X(p.a),b=p.open?X(N.at):X(p.b),x=(a+b)/2;if(b-a<56)return;
    g+=`<text x="${x}" y="20" text-anchor="middle" style="fill:${p.open?'var(--muted)':p.fat<0?'#ffcb8f':'var(--bad)'};font-weight:600">${p.open?'so far':sign(p.fat,1)+' kg fat'}</text><text x="${x}" y="36" text-anchor="middle" style="font-size:11.5px">${n1(p.per)} a week</text>`});
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Minutes trained each week since ${fmtDate(S[0].date)}. ${P.map(p=>`${shortDate(p.from)} to ${p.open?'now':shortDate(p.to)}: ${n1(p.per)} workouts a week, ${nf(p.strMin)} minutes of strength and ${nf(p.hardMin)} of hard cardio${p.open?'':', fat '+sign(p.fat,1)+' kg'}`).join('. ')}.">${g}</svg>`;
}
/* sets by muscle, with help: each working set counts in full for the main muscle and in part for those that assist */
const SHARES=/*SHARES*/{},MK=MUSCLES.map(m=>m[0]),
  /* some logs add the equipment in brackets, as in "Bicep Curl (EZ Bar)": the name goes one way, the equipment the other */
  KIT_RE=/\s*\((ez[ -]?bar|barbell|bar|smith machine|machine|cable|dumbbells?|db|kettlebells?|kb|bodyweight|body weight)\)\s*$/i,kitOf=n=>{const m=String(n).match(KIT_RE);return m?m[1].toLowerCase():''},
  flat=n=>n.replace(KIT_RE,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const lines=w=>String(w.log||'').split('\n').map(l=>{const i=l.indexOf(': ');return i<0?null:{n:l.slice(0,i),sets:l.slice(i+2).split(' · ').filter(s=>/×/.test(s)&&!/\((warmup|cooldown)\)/.test(s))}}).filter(Boolean);
/* 3,000 more names, from MoveKit (CC BY 4.0): {"main muscles|helping muscles|x for no sets":"name,name"}. See tools/names.py */
const NAMES=/*NAMES*/{},NM_M=['chest','shoulders','arms','back','back','arms','arms','legs','legs','legs','legs','legs','core','','back','legs'];
let nameIdx=null;const nameSeen={},plainName=n=>n.replace(KIT_RE,'').toLowerCase().replace(/'/g,'').replace(/-/g,' ').replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean).map(w=>w.length>3&&w.endsWith('s')&&!w.endsWith('ss')?w.slice(0,-1):w);
/* {main,help,none} for a name: the same words, or two or more words that all stand in a name with at most two more */
function nameOf(n){
  const q=plainName(n).join(' ');if(q in nameSeen)return nameSeen[q];if(!nameIdx){nameIdx=new Map();for(const [v,L] of Object.entries(NAMES))for(const x of L.split(','))nameIdx.set(x,v)}
  const tries=[q,q.replace(/^one arm /,'single arm '),q.replace(/^(one|single) (arm|leg) /,'')];let hit='';for(const t of tries)if(hit=nameIdx.get(t))break;
  if(!hit)for(const t of tries){const T=t.split(' ');if(T.length<2)continue;let few=3;for(const [x,v] of nameIdx){const X=x.split(' '),d=X.length-T.length;if(d>=0&&d<few&&T.every(w=>X.includes(w))){few=d;hit=v}}if(hit)break}
  const p=hit&&hit.split('|');return nameSeen[q]=p?{main:p[0],help:p[1],none:p[2]==='x'}:null}
const letter=c=>c.charCodeAt(0)-97;
function shareOf(n){const c=SHARES[flat(n)],g=muscleOf(n);if(c)return MK.map((k,i)=>c[i]==='A'?1:+c[i]/10);if(DRILL.test(n))return MK.map(()=>0);
  const m=nameOf(n);if(m&&!m.none){const on=s=>new Set([...s].map(c=>NM_M[letter(c)])),A=on(m.main),B=A.size===1&&A.has('core')?new Set():on(m.help);return MK.map(k=>A.has(k)?1:B.has(k)?.4:0)}return MK.map(k=>k===g?1:0)}
function split(w){const main=MK.map(()=>0),help=MK.map(()=>0),L=lines(w);
  if(!L.length)MK.forEach((k,i)=>main[i]=w[k]||0);else L.forEach(x=>shareOf(x.n).forEach((s,i)=>{if(s>.95)main[i]+=x.sets.length;else help[i]+=s*x.sets.length}));return {main,help}}
function muscles(){
  const end=logEnd(),A=load(end-28,end).L,B=load(end-84,end-28).L,noLog=A.filter(w=>isStr(w)&&!MUSCLES.some(([k])=>w[k])).length,SA=A.map(split),SB=B.map(split),sum=(S,f,i)=>S.reduce((s,x)=>s+x[f][i],0);
  const R=MUSCLES.map(([k,n],i)=>{const m=sum(SA,'main',i)/4,h=sum(SA,'help',i)/4;return {k,n,m,v:m+h,p:(sum(SB,'main',i)+sum(SB,'help',i))/8}}),max=Math.max(16,...R.map(r=>Math.max(r.v,r.p)))*1.04,pc=x=>(x/max*100).toFixed(1)+'%';
  if(!inDlg)$('musbox').appendChild($('movebox'));
  $('mus').innerHTML=R.map(r=>`<button class="mrow" data-m="${r.k}" aria-label="${r.n}, ${n1(r.v)} sets a week. Show exercises"><span>${r.n}</span><span class="mbar"><i class="help" style="width:${pc(r.v)}${r.v?'':';display:none'}"></i><i class="${r.v>=10?'ok':''}" style="width:${pc(r.m)}${r.m?'':';display:none'}"></i><u style="left:${pc(r.p)}" title="Average of the 8 weeks before: ${n1(r.p)}"></u>${r.k==='core'?'':`<s style="left:${pc(10)}"></s>`}</span><b>${n1(r.v)}</b><svg class="go" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg></button>`).join('');
  const low=R.filter(r=>r.k!=='core').sort((a,b)=>a.v-b.v),under=low.filter(r=>r.v<10),plural=n=>/s$/.test(n);
  musHtml=`<p>Working sets a week over the last 4 weeks. Bright is where the muscle leads, dim where it helps: a chest press also gives part of a set to shoulders and arms. The upright line marks 10, a level linked with more muscle growth (Schoenfeld et al., 2017). The ring is your average over the 8 weeks before.</p><p class="mut">The part counts are estimates.${noLog?` ${noLog} strength session${noLog===1?'':'s'} in this time had no sets logged.`:''}</p>`;
  $('mussay').innerHTML=(under.length?`<b>${under.slice(0,2).map((r,i)=>i?r.n.toLowerCase():r.n).join(' and ')} ${under.length>1||plural(under[0].n)?'have':'has'} the most room</b>, at ${under.slice(0,2).map(r=>n1(r.v)).join(' and ')} sets a week. `:'<b>Every muscle group is at 10 sets a week or more.</b> ')+'Tap a muscle for exercises.';
  musV=Object.fromEntries(R.map(r=>[r.k,r.v]));need=Object.fromEntries(R.map(r=>[r.k,r.k==='core'?0:Math.max(0,10-r.v)]));
  $('mus').querySelectorAll('.mrow').forEach(b=>b.onclick=()=>openMuscle(b.dataset.m));
}
function goalBlock(){
  const box=$('goal');box.hidden=!wo.length;if(!wo.length)return;
  const G=weekGoal(),b=G.best,c=G.now,ramp=G.start.strength<G.strength||G.start.hard<G.hard;
  const row=(n,g,d)=>`<div class="grow"><p>${n}<span>${d} of ${g}</span></p><div class="pips" role="img" aria-label="${d} of ${g} done this week">${[...Array(Math.max(g,d))].map((_,i)=>`<i class="${i<d?'on':''}"></i>`).join('')}</div></div>`;
  let w=b?`This is what you did from ${shortDate(b.from)} to ${shortDate(b.to)}, when fat came off fastest, with the strength work of your best period.`:'A starting point until two scans and the workouts between them can show what works for you.';
  if(b&&c&&b.kcal-c.kcal>200)w+=` Your watch logged about ${nf(b.kcal)} active kcal a week then and ${nf(c.kcal)} since ${shortDate(c.from)}. Getting back there adds roughly ${r10((b.kcal-c.kcal)/7)} kcal a day.`;
  if(ramp)w+=` You have done less lately, so build up: aim for ${G.start.strength} strength and ${G.start.hard} hard cardio in the first week, then the full goal.`;
  goalWhy=`<p>${w}</p><ul class="plain"><li><b>${G.strength} strength</b><span>Spread over chest, back, legs, shoulders and arms.</span></li><li><b>${G.hard} hard cardio</b><span>HIIT, kickboxing or mixed cardio, 45 to 60 minutes.</span></li></ul>`;
  const left=Math.max(0,G.strength-G.did.strength)+Math.max(0,G.hard-G.did.hard);
  $('goal').innerHTML=`<h2>${G.strength} strength, ${G.hard} hard cardio</h2><p class="hm">Your weekly goal</p><p class="hs">${left?`${left} session${left===1?'':'s'} to go this week.${ramp?` Lately you have done less, so ${G.start.strength} strength and ${G.start.hard} cardio is a good first week.`:''}`:'Done for this week.'}</p>${row('Strength',G.strength,G.did.strength)}${row('Hard cardio',G.hard,G.did.hard)}<div class="hb"><button class="btn big" id="gogo">Workout</button><button class="btn ghost big" id="gowhy">Why this goal</button></div>`;
  $('gogo').onclick=()=>{showTab('workout');$('scroll').scrollTop=0};$('gowhy').onclick=()=>info('Why this goal',goalWhy);
}
async function syncW(){
  const read=async range=>{let p=(await mcp.callTool(GS,'get_values',{spreadsheetId:SHEET_ID,range},{cache:{refresh:true}})).payload;if(typeof p==='string'){try{p=JSON.parse(p)}catch(e){}}return p&&(p.values||(p.content&&p.content.values)||(p.valueRange&&p.valueRange.values))};
  /* a sheet without a Sets tab still works from the Exercises column */
  const [v,sv]=await Promise.all([read('Workouts!A1:P5000'),read('Sets!A1:K').catch(()=>null)]);
  if(!Array.isArray(v)||!v.length)throw {code:'bad_reply'};
  const r=rowsToWorkouts(v);if(!r){note('err sheet','The Workouts tab is missing its Date, Time, Type or Minutes column.');return}
  wHead=v[0].length<WCOLS.length?[...v[0],...WCOLS.slice(v[0].length)]:v[0];wbase=withSets(r,sv);store.set('evolt-workouts-v1',wbase);mergeW();
}
async function saveW(){
  if(!wpend.length)return;
  if(!wHead){note('err','The workouts are kept in this browser, but not saved to the sheet yet.');return}
  const total=wpend.length;
  while(wpend.length){
    const part=wpend.slice(0,40),n=wpend.length;
    try{await mcp.callTool(GS,'append_values',{spreadsheetId:SHEET_ID,range:'Workouts!A1',values:part.map(w=>wRow(w,wHead))})}catch(e){try{await syncW()}catch(_){}if(wpend.length===n){note('err',`${n} workouts were not saved to the sheet. ${why(e)}`);return}continue}
    const d=new Set(part.map(wId));wbase=[...wbase,...part];wpend=wpend.filter(w=>!d.has(wId(w)));store.set('evolt-workouts-v1',wbase);mergeW();
  }
  note('ok',`Saved ${total} new workout${total===1?'':'s'} to your Google Sheet.`);
}

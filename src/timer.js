/* ---- the workout as it happens: rest, holds, and the reps really done ---- */
/* The sets are kept on this device only, so that they can be copied as text. Nothing is written to the sheet from here.
   Times are kept as the moment they end, so a locked phone or another tab does not stop them */
const Timer=(()=>{
  const KEY='fitass-timer-v2',SIDES=new Set(['sideplank','carry']),now=()=>Date.now(),clock=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`,HOUR=36e5;
  let R=null,C=null,x=null,tick=0,beeped=0,ctx=null,lock=null;
  const keep=()=>store.set(KEY,R),fresh=c=>({at:now(),n:c.title,H:[],aim:{},ph:'',end:0,tot:0});
  {const o=store.get(KEY);if(o&&Array.isArray(o.H)&&o.aim&&now()-o.at<48*HOUR)R=o}
  /* one workout runs on through a change of its length or its list, for four hours after its last set */
  const last=()=>R.H.length?R.H[R.H.length-1].t:R.at,live=()=>!!R&&R.ph!=='end'&&now()-last()<4*HOUR,did=k=>live()||R&&R.ph==='end'?R.H.filter(h=>h.k===k).length:0,
    left=()=>Math.max(0,Math.ceil((R.end-now())/1000)),running=()=>!!(R&&/^(rest|swap|ready|turn|hold)$/.test(R.ph)),pairOf=k=>C.B.find(b=>b.length>1&&b.some(y=>y.k===k)),plan=k=>{const t=shownW(k,C.scheme);return HOLD_S.has(k)?t.sec||30:t.r},
    /* what the next set aims for: the plan, or what he changed it to, which then counts for his other sets too */
    aim=k=>live()&&R.aim[k]||plan(k);
  /* sound needs a tap first. "transient" lets his music play on */
  function wake(){try{if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(A)ctx=new A();if(navigator.audioSession)navigator.audioSession.type='transient'}if(ctx&&ctx.state!=='running')ctx.resume()}catch(e){}}
  function beep(f,d){if(W.mute||!ctx)return;try{const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.35,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
  /* the screen stays on while time runs, where the browser allows it */
  async function awake(){try{if(running()&&$('dex').open){if(!lock&&document.visibilityState==='visible'&&navigator.wakeLock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null})}}else if(lock){const l=lock;lock=null;await l.release()}}catch(e){lock=null}}
  function go(ph,s){R.ph=ph;R.tot=s;R.end=now()+s*1000;beeped=99;keep();run()}
  function idle(){R.ph='';keep();run()}
  function run(){clearInterval(tick);tick=running()?setInterval(step,200):0;awake();draw()}
  function step(){if(!running()){run();return}const s=left();if(s<beeped&&s>0&&s<=3)beep(660,.12);beeped=s;if(s>0){show1();return}
    const late=now()-R.end>1500;if(!late)beep(990,.45);
    if(R.ph==='ready'||R.ph==='turn'){if(late)idle();else go('hold',R.hold)}
    else if(R.ph==='hold'){if(R.side===1){R.side=2;go('turn',5)}else done(R.k,R.hold)}
    else idle()}
  /* a set is over: keep what was done, rest, and move on to what comes next */
  function done(k,n){
    const y=C&&C.L.find(z=>z.k===k);if(!y){idle();return}const e=EX[k],t=shownW(k,C.scheme),hold=HOLD_S.has(k);
    R.H.push({k,t:now(),...(hold?{s:n}:{r:n}),...(e.k==='w'||t.kg==null?{}:{kg:t.kit?t.kit.w:inHand(e,t.kg),n:t.kit?t.kit.n:e.k==='d2'?2:1,q:t.kit?t.kit.kind:'',how:t.kit?t.kit.how:''})});R.side=0;
    const b=pairOf(k),open=z=>did(z.k)<z.s;let next=null,s=0,ph='rest';
    if(b){const o=b.find(z=>z.k!==k);if(open(o)&&did(o.k)<did(k)){next=o;s=SWAP;ph='swap'}else{next=b.find(open);s=Math.max(...b.map(z=>z.rest||90))}}else if(open(y)){next=y;s=y.rest||90}
    if(!next){const i=C.L.indexOf(y);next=[...C.L.slice(i+1),...C.L.slice(0,i)].find(open);if(next)s=between(b||[y],pairOf(next.k)||[next])}
    if(!next){R.ph='end';keep();run();return}
    R.next=next.k;go(ph,s);if(next.k!==k&&$('dex').open)openEx(next,C)}
  function undo(){const h=R.H.pop();if(!h)return;if(!HOLD_S.has(h.k))R.aim[h.k]=h.r;idle();const y=C.L.find(z=>z.k===h.k);if(y&&y.k!==x.k)openEx(y,C)}
  function main(){wake();const k=x.k;if($('dexnext').classList.contains('up')){$('dexnext').click();return}if(R&&R.ph==='end'&&did(k)){$('dex').close();showLog();return}if(!live())R=fresh(C);
    if(/^(ready|turn|hold)$/.test(R.ph)){if(R.ph==='ready'){R.side=0;idle()}else done(R.k,R.ph==='hold'&&R.side!==2?Math.max(1,R.hold-left()):R.hold);return}
    if(R.ph==='rest'||R.ph==='swap'){idle();return}
    if(HOLD_S.has(k)){R.k=k;R.hold=aim(k);R.side=SIDES.has(k)?1:0;go('ready',3)}else done(k,aim(k))}
  function change(d){if(!live())R=fresh(C);const k=x.k,h=HOLD_S.has(k);R.aim[k]=Math.max(h?5:1,Math.min(h?300:99,aim(k)+d*(h?5:1)));keep();draw()}
  const text=(el,t)=>{if(el.dataset.t!==t){el.dataset.t=t;el.textContent=t}};
  function show1(){const t=clock(left()),p=R.tot?Math.min(1,Math.max(0,(R.end-now())/1000/R.tot)):0;
    if(!$('tm').hidden){text($('tmb'),t);$('tmbar').style.transform=`scaleX(${p})`}if(!$('tmini').hidden)text($('tmini').querySelector('b'),t)}
  function draw(){
    const on=$('dex').open&&C&&x,tm=$('tm');tm.hidden=!on;const time=running();
    if(on){const k=x.k,n=x.s||3,d=did(k),h=HOLD_S.has(k),end=!!(R&&R.ph==='end'&&d),ph=live()?R.ph:'',full=d>=n,busy=/^(ready|turn|hold)$/.test(ph),rest=ph==='rest'||ph==='swap',ready=!busy&&!rest&&!full&&!end,set=`set ${d+1} of ${n}`,a=aim(k);
      tm.dataset.ph=ph;if(!time)text($('tmb'),end?'Workout done':full?`${n} set${n===1?'':'s'} done`:'S'+set.slice(1));if(!time)$('tmbar').style.transform='scaleX(0)';
      const sub=end?'Copy your log next':ph==='ready'?'Get into position':ph==='turn'?'Swap sides':ph==='hold'?(R.side?`Hold, side ${R.side} of 2`:'Hold, and keep breathing'):ph==='swap'?'Change over, no long rest':rest?(full?'Rest':`Then ${set}`):full?'':h&&SIDES.has(k)?'Each side':'';
      text($('tms'),sub);$('tmu').hidden=!(live()||end)||!R.H.length||busy;
      $('tmr').hidden=!ready;if(ready){text($('tmr').querySelector('b'),String(a));text($('tmr').querySelector('small'),h?'s':'reps');$('tmr').classList.toggle('less',a<plan(k))}
      const g=$('tmgo');const on=full&&!rest&&!end;g.hidden=false;g.className='btn big'+(rest||busy?' ghost':'');text(g,on?$('dexnext').textContent:end?'See log':rest?'Skip':busy?'Stop':h?'Start':'Set done');
      $('tmadd').hidden=!rest;$('tmq').hidden=!rest&&!busy;$('tmq').setAttribute('aria-pressed',String(!W.mute));$('dexnext').className='btn big ghost'+(on?' up':'')}
    /* with the sheet closed, a small button over the tabs keeps the time in view */
    const mini=time&&!$('dex').open&&!!C;$('tmini').hidden=!mini;if(mini){const k=/^(rest|swap)$/.test(R.ph)?R.next:R.k;text($('tmini').querySelector('span'),EX[k]?EX[k].n:'')}
    const has=!!(R&&R.H.length);$('wlog').hidden=!has;if(has)text($('wlog').querySelector('small'),`${R.H.length} set${R.H.length===1?'':'s'}, ${shortDate(iso(R.at))}`);
    if(time)show1()}
  const p2=n=>String(n).padStart(2,'0'),iso=t=>{const d=new Date(t);return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`};
  /* plain English text that a person, or an assistant, can read without guessing what a weight means */
  function logText(){
    if(!R||!R.H.length)return '';const K=[...new Set(R.H.map(h=>h.k))].filter(k=>EX[k]),KIT={m:'Machine',p:'Machine',b:'Barbell',e:'EZ bar',d1:'Dumbbell',d2:'Dumbbells',w:'Bodyweight'},d=new Date(R.at),min=Math.max(1,Math.round((last()-R.at)/60000));let pair=false,bar=false,plate=false;
    const one=h=>{const a=h.s!=null?`${h.s} s`:`${h.r}`;if(h.kg==null)return a;if(EX[h.k].k==='b')bar=true;if(/[ep]/.test(EX[h.k].k))plate=true;if(h.n===2)pair=true;return `${a} × ${h.n===2?'2 × ':''}${num(h.kg)} kg`},
      rows=K.map((k,i)=>{const S=R.H.filter(h=>h.k===k),q=S[0].q,e=EX[k],kit=q?q[0].toUpperCase()+q.slice(1)+(S[0].n===2?'s':''):KIT[e.k],how=S.some(h=>h.how==='side')?', each side':SIDES.has(k)?', each side':'';return `${i+1}. ${e.n} (${kit}${how}): ${S.map(one).join(', ')}${S.every(h=>h.kg==null)?S[0].s!=null?' hold':' reps':''}`}),reps=R.H.reduce((s,h)=>s+(h.r||0),0);
    return `Workout log: ${R.n}\n${iso(R.at)}, started ${p2(d.getHours())}:${p2(d.getMinutes())}, ${min} min\n\n${rows.join('\n')}\n\nTotal: ${K.length} exercise${K.length===1?'':'s'}, ${R.H.length} set${R.H.length===1?'':'s'}, ${reps} reps${pair?'\n"2 × 7.5 kg" means two weights of 7.5 kg, one in each hand.'.replaceAll('7.5',String(num(R.H.find(h=>h.n===2).kg))):''}${bar||plate?'\nBar and plate-loaded weights are the plates only.':''}`}
  function showLog(){if(!R||!R.H.length)return;
    info('Your workout',`<pre class="wlogt" translate="no">${esc(logText())}</pre><button class="btn big" id="logcopy">Copy log</button><p class="mut">Paste it into another app, or send it to Claude to save in your sheet. It stays on this device until you start your next workout.</p><button class="lnk warn" id="logdel">Delete this log</button>`);
    $('logcopy').onclick=()=>copyText(logText(),$('logcopy'));$('logdel').onclick=()=>{const b=$('logdel');if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete';return}R=null;keep();$('dinfo').close();run();workout()}}
  $('tmgo').onclick=main;$('tmu').onclick=undo;$('tmadd').onclick=()=>{if(running()){R.end+=15000;R.tot=Math.max(R.tot,left());beeped=99;keep();show1()}};
  $('tmr').querySelectorAll('button').forEach(b=>b.onclick=()=>change(+b.dataset.d));$('wlog').onclick=showLog;
  $('tmq').onclick=()=>{W.mute=!W.mute;keepW();wake();beep(880,.15);draw()};
  $('tmini').onclick=()=>{const k=/^(rest|swap)$/.test(R.ph)?R.next:R.k,y=C&&C.L.find(z=>z.k===k);if(y)openEx(y,C)};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(running())step();awake()}});
  return {open(y,c){C=c;x=y;run()},closed:run,log:logText,
    page(c){if(!$('dex').open){C=c;if(running()&&!tick)run();else draw()}},
    start(c){C=c;if(!live()){R=fresh(c);keep()}},
    going:()=>live()&&R.H.length>0,
    next:c=>c.L.find(y=>did(y.k)<y.s)||c.L[0]}
})();

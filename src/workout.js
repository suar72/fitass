const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* ---- exercise card: animation, how to, mistakes, log. One card, moved to wherever it is opened ---- */
const LIB=/*LIB*/{ex:{},prog:{},mus:{},gen:''},EX=LIB.ex;
let need={},musV={},inDlg=false,player=null,cardKey='',cardTab='how',wrongId='';
const loaded={},script=u=>loaded[u]||(loaded[u]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{delete loaded[u];s.remove();no(new Error('load'))};document.head.appendChild(s)}));
const PLAIN={'Front Delts':'front of the shoulders','Side Delts':'side of the shoulders','Rear Delts':'back of the shoulders','Quads':'front of the thighs','Hamstrings':'back of the thighs','Core':'abs','Abductors':'outer hips','Adductors':'inner thighs'},low1=s=>s.charAt(0).toLowerCase()+s.slice(1);
/* past sets of an exercise, newest first. Shoulder Press and a few others are logged under one name for dumbbells and machine: machine stacks here go 18, 23, 29, 36…, dumbbells are lighter or in steps of 2.5 */
const stacky=k=>k>=17&&Math.abs(k/2.5-Math.round(k/2.5))>.01;
const EZ_TOO={ezcurl:['bicep curl','curl'],ezrev:['reverse bicep curl','reverse curl'],ezprea:['preacher curl'],ezskull:['skull crusher','skullcrusher'],ezup:['upright row']};
/* is this line of the log this exercise? With the equipment named there is nothing to guess */
function isLog(key,name){const e=EX[key],q=kitOf(name),f=flat(name),own=e.log.map(flat).includes(f);if(!q)return own;
  if(/^ez/.test(q))return own&&e.k==='e'||!!EZ_TOO[key]&&EZ_TOO[key].includes(f);if(!own||/smith/.test(q))return false;
  return /^bar/.test(q)?e.k==='b':/machine|cable/.test(q)?/[mp]/.test(e.k)||e.k==='w'&&!STAND.has(key):/^(d|k)/.test(q)?/^d/.test(e.k):e.k==='w'}
/* a plain "Squat" beside a "Back Squat" in one workout is another squat, such as the Smith machine */
const otherSquat=(key,x,L)=>key==='squat'&&flat(x.n)==='squat'&&!kitOf(x.n)&&L.some(y=>flat(y.n)==='back squat');
/* more than 30 in one go is the sum of a circuit, not a set */
const SUM=30,median=A=>{const v=[...A].sort((a,b)=>a-b);return v[v.length-1>>1]};
/* every session with this exercise. `sets` is the log as it is, `n` how many sets can be used to judge strength */
function past(key){
  const e=EX[key],out=[];
  for(let i=wo.length-1;i>=0&&out.length<12;i--){const s=[],all=[];
    const L=lines(wo[i]);for(const x of L)if(isLog(key,x.n)&&!otherSquat(key,x,L))for(const t of x.sets){const o=setOf(t),{r}=o,kg=e.k==='w'?0:o.kg;if(!kitOf(x.n)&&(e.f==='stack'&&!stacky(kg)||e.f==='free'&&(!kg||stacky(kg))||key==='squat'&&!kg&&flat(x.n)==='squat'))continue;all.push(o);if(r>0&&r<=SUM)s.push({r,kg})}
    if(!all.length)continue;if(!s.length){out.push({date:wo[i].date,sets:all,n:0});continue}
    const h=s.filter(x=>x.r>=8).sort((a,b)=>b.kg-a.kg||b.r-a.r),top=h[1]||h[0]||s.slice().sort((a,b)=>b.kg-a.kg)[0],at=s.filter(x=>x.kg===top.kg);
    out.push({date:wo[i].date,sets:all,kg:top.kg,r:median(at.map(x=>x.r)),n:s.length})}
  return out;
}
/* Barbell weights are the plates only. BAR is added where the full load matters, and 0 is the bar alone */
const BAR=e=>e.k==='b'?20:0,num=k=>+(+k).toFixed(1),STEP={b:2.5,e:2.5,d1:2.5,d2:5,p:5,m:5};
/* A pair of dumbbells is kept as it is logged, both together or each one, and shown as the weight of one dumbbell */
const half=e=>e.k==='d2'&&W.db!=='each'?2:1,step=e=>e.k==='d2'&&W.db==='each'?2.5:STEP[e.k],inHand=(e,kg)=>+(kg/half(e)).toFixed(2),
  wt=(e,kg)=>`${e.k==='d2'?'two ':e.k==='d1'?'one ':''}${inHand(e,kg)} kg`,wtOf=(e,kg)=>e.k==='b'&&!kg?'the bar alone':wt(e,kg)+(e.k==='d2'?' dumbbells':e.k==='d1'?' dumbbell':'');
let stack=[];
function stackSteps(){const s=new Set();for(const w of wo)for(const x of lines(w)){const g=Object.values(EX).find(e=>e.k==='m'&&e.log.map(flat).includes(flat(x.n)));if(g)for(const t of x.sets){const {kg:k}=setOf(t);if(stacky(k))s.add(k)}}stack=[...s].sort((a,b)=>a-b)}
const upFrom=(e,kg)=>e.k==='m'?(stack.find(x=>x>kg+.4&&x>=kg*1.06&&x<=kg+8)||num(kg+(kg<17?2.5:7))):num(kg+step(e)),downFrom=(e,kg)=>e.k==='m'?([...stack].reverse().find(x=>x<kg-.4&&x<=kg*.95)||Math.max(0,num(kg-5))):Math.max(0,num(kg-step(e)));
/* what to lift next: the best repeated weight of the last two sessions, if they are within six weeks, then one small step on */
function target(key,mode){
  const e=EX[key],P=past(key).filter(p=>p.n),l=P[0];if(!l&&past(key).length)return {none:true,kg:null,r:e.k==='w'?10:12,why:HOLD_S.has(key)?`Your longest recent hold was ${Math.max(...past(key).slice(0,3).flatMap(p=>p.sets.map(s=>s.s)))} s.`:e.k==='w'?'Your log has only timed sets. Stop while you could still do 2 or 3 more.':'Your log has only timed sets. Pick a weight you could lift about 15 times.'};if(!l)return {none:true,kg:null,r:e.k==='w'?10:12,why:e.k==='w'?'New for you. Stop while you could still do 2 or 3 more.':'New for you. Pick a weight you could lift about 15 times.'};
  const now=nowNo(),near=P.slice(0,2).filter(p=>now-dayNo(p.date)<=42),best=(near.length?near:[l]).reduce((a,b)=>b.kg>a.kg||b.kg===a.kg&&b.r>a.r?b:a),old=!near.length,o={last:l,best,kg:e.k==='w'?null:best.kg,r:Math.min(best.r,20),old};
  if(old&&e.k!=='w'&&best.kg){o.kg=num(best.kg*.9);if(e.k==='m')o.kg=[...stack].reverse().find(x=>x<=best.kg*.93)||Math.round(o.kg*2)/2;else o.kg=Math.max(step(e),Math.floor(best.kg*.9/(e.k==='d2'?step(e):2.5))*(e.k==='d2'?step(e):2.5));o.r=12;o.why=`Last done ${shortDate(l.date)}, so start a little lighter than ${wtOf(e,best.kg)}.`;return o}
  if(mode==='same'||old){o.why=o.kg||e.k==='b'?'Same as your best recent sets.':'Same as last time.';return o}
  if(e.k==='w'||!o.kg&&e.k!=='b'){o.r=Math.min(30,o.r+1);o.why='One more rep per set than last time.';return o}
  /* move up only when about 8 reps are likely at the next weight (Epley estimate) */
  const legs=/^(lunge|split)$/.test(key)&&o.r>=14?2:1,bar=BAR(e),r0=o.r/legs,up=upFrom(e,o.kg),f=(up+bar)/(o.kg+bar),p=f-1,likely=Math.floor(30*((1+r0/30)/f-1)),goal=Math.min(20,Math.max(12,Math.ceil(30*(f*(1+8/30)-1)))),on=best!==l?` on ${shortDate(best.date)}`:'';
  if(r0>=goal){o.why=`You did ${o.r} reps with ${wtOf(e,o.kg)}${on}. Go up ${Math.round(p*100)}% and expect fewer reps.`;o.kg=up;o.r=Math.max(6,Math.min(12,likely))}
  else{o.why=goal>12?`The next weight, ${wtOf(e,up)}, is ${Math.round(p*100)}% heavier. Build to ${goal} reps${legs>1?' each leg':''} first.`:`Reach 12 reps${legs>1?' each leg':''} before adding weight.`;o.r=r0+1}
  if(legs>1)o.why+=' Counted as '+r0+' reps on each leg.';
  return o;
}
/* width between the shoulder bones, for the bench press grip. 37 cm is the average of Thai men (survey of 2,008 adults, 1985) */
const SHW=37;
function gripSvg(g,mix){
  const press=/^(bench|incline)$/.test(cardKey),sh=W.sh>=28&&W.sh<=50?+W.sh:SHW,[t,g0,name,txt]=g,gap=press?Math.round(1.4*sh):g0,wide=Math.floor(1.5*sh),in1=(gap-42)/2,WW=360,c=WW/2,k=3.7,y=62,h=2.9*k,X=cm=>c+cm*k,R=(x0,x1,f)=>`<rect x="${X(x0).toFixed(1)}" y="${y-h/2}" width="${((x1-x0)*k).toFixed(1)}" height="${h}" fill="${f}"/>`,ring=t==='bar'||t==='back';let s='';
  if(t==='lat'){const p=(a,x0)=>`M${X(a*52)} ${y+14}L${X(a*39)} ${y}H${X(a*x0)}`;
    s=`<path d="${p(-1,0)}${p(1,0)}" fill="none" stroke="url(#gs)" stroke-width="${h}" stroke-linejoin="round"/><path d="${p(-1,25)}${p(1,25)}" fill="none" stroke="#33474f" stroke-width="${h+1}" stroke-linejoin="round"/><path d="${p(-1,25)}${p(1,25)}" fill="none" stroke="#7d949c" stroke-width="${h}" stroke-dasharray="1 2.6" stroke-linejoin="round" opacity=".55"/><path d="M${c} ${y-5}V${y-16}" stroke="#8fa6ae" stroke-width="2"/>`}
  else if(t==='plain')s=R(-49,49,'url(#gs)');
  else s=R(-49,49,'url(#gs)')+[-1,1].map(a=>{const x0=a<0?-49:21,x1=a<0?-21:49;return R(x0,x1,'#33474f')+R(x0,x1,'url(#gk)')+R(a*40.5-.5,a*40.5+.5,'#dfeef0')}).join('')+(t==='back'?R(-6,6,'#33474f')+R(-6,6,'url(#gk)')+`<path d="M${X(-15)} ${y+22}Q${c} ${y+1} ${X(15)} ${y+22}" fill="none" stroke="#5cdcc2" stroke-width="7" stroke-linecap="round" opacity=".55"/><text x="${c}" y="${y+42}" text-anchor="middle">upper back</text>`:'');
  /* the hands are renders 18 cm wide with the bar cut out, so they sit on this bar at true scale */
  const z=18*k,at=gap/2+4.4,hand=(a,f)=>`<image href="moves/hand-on-${f}.webp" width="${z}" height="${z}" transform="translate(${X(a*at)} ${y}) scale(${a} 1) translate(${-z/2} ${(-z*5.5/18).toFixed(1)})"/>`,d=gap*k/2;
  s+=hand(-1,mix?'sup':'pron')+hand(1,'pron');
  s+=mix?`<text x="${X(-at)}" y="26" text-anchor="middle">palm forward</text><text x="${X(at)}" y="26" text-anchor="middle">palm to legs</text>`:`<path d="M${c-d} 30H${c+d}M${c-d} 25v10M${c+d} 25v10" stroke="#a9bcc2" fill="none"/><text x="${c}" y="22" text-anchor="middle" class="big">about ${gap} cm</text>`;
  if(ring)s+=[-1,1].map(a=>`<path d="M${X(a*40.5)} ${y+9}v14" stroke="#dfeef0" opacity=".55"/><text x="${X(a*40.5)+a*24}" y="${y+36}" text-anchor="${a<0?'start':'end'}">ring</text>`).join('');
  const key=t==='plain'?'':`<div class="gkey"><span><i class="sh"></i>Shiny: smooth, slips</span><span><i class="du"></i>${t==='lat'?'Dull: rough or rubber, grip here':'Dull: rough, grip here'}</span></div>`,mx=/deadlift|sumodl|rdl/.test(cardKey);
  return `<figure class="grip"><figcaption><b>${mix?'Mixed grip, for heavy sets':name}</b></figcaption>${mx?`<div class="gsw"><button data-mix="" aria-pressed="${!mix}">Overhand</button><button data-mix="1" aria-pressed="${!!mix}">Mixed</button></div>`:''}<svg viewBox="0 0 ${WW} 112" role="img" aria-label="${mix?'Mixed grip: one palm forward, one palm towards the legs':`${name}, index fingers about ${gap} cm apart`}. ${txt}"><defs><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fa9b1"/><stop offset=".35" stop-color="#f4fbfb"/><stop offset="1" stop-color="#5d757e"/></linearGradient><pattern id="gk" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 0L4 4M4 0L0 4" stroke="#8aa1a9" stroke-width=".7" opacity=".75"/></pattern></defs>${s}</svg>${key}<p>${mix?'Also called alternated. One palm faces forward and one faces your legs, which stops the bar rolling out of the fingers. It loads the two arms unevenly, so keep it for sets where your grip fails first, and swap sides.':`${txt} ${press?'':'Drawn for average shoulders, so shift to suit yours.'}${t==='back'?' On some bars the rings are 91 cm apart, so measure once.':''}`}</p>${t==='bar'&&!mix?`${press?`<div class="shw"><span><b>Your shoulder width</b><small>From bone to bone, across the top</small></span><div class="step"><button data-sh="-1" aria-label="Narrower">−</button><span>${sh} cm</span><button data-sh="1" aria-label="Wider">+</button></div></div>`:''}<p>${in1>=.5?`That is about ${num(in1)} cm onto the rough part on each side, if the shiny centre is 42 cm wide. Bars differ, so measure yours once.`:'This is right at the edge of the shiny centre, if that is 42 cm wide. Bars differ, so measure yours once.'}${press?` This is 1.4 times your shoulder width. Stay under ${wide} cm, which is 1.5 times.${gap>48?" A thumb's width out from the shiny centre is a narrower grip: fine too, with more work for the triceps.":''}`:''}</p>`:''}</figure>`;
}
/* how to hold it: which way the palms face, and where the thumb goes */
const HOLD={pron:['Overhand','Pronated grip'],sup:['Underhand','Supinated grip'],neu:['Palms in','Neutral grip']};
function holdHtml(e){
  if(!e.h)return '';const [t,txt,,,press]=e.h,thing=/[be]/.test(e.k)||/pulldown|pullup|apull/.test(cardKey)?'bar':'handle',
    row=(im,b,n,p,c='')=>`<div class="hrow ${c}"><img src="moves/hand-${im}.webp" alt="" width="132" height="132" loading="lazy"><div><b>${b}</b><i>${n}</i><span>${p}</span></div></div>`;
  const palms=t==='turn'?row('sup','Start: palms face you','Supinated grip','Dumbbells in front of the shoulders.')+row('pron','Finish: palms face forward','Pronated grip','Turn the hands as you press.'):row(t,HOLD[t][0],HOLD[t][1],txt);
  return `<div class="hold">${palms}${row('closed',`Thumb around the ${thing}`,'Closed grip',`Fingers go over one side and the thumb comes round the other, so it locks the ${thing} in.`)}${press?row('open','Avoid: thumb beside the fingers','Open grip, also called false or thumbless',`Nothing stops the ${thing} rolling off the hand towards your ${/military|dbpress|standpress|arnold|mpress/.test(cardKey)?'head':'face or chest'}.`,'no'):''}</div>`;
}
const gripWhy=e=>{if(!e.h)return '';const [t,,s,near,press]=e.h,k='the NSCA lifting checklist (Western Illinois University copy)';
  return ({n:`Palm direction and closed thumb follow ${k}.`,a:`Palm direction and closed thumb follow ${k} for the ${near}, the closest lift it covers.`,d:`${k[0].toUpperCase()+k.slice(1)} uses a mixed closed grip for deadlifts. Overhand comes first here because in 10 lifters the mixed grip worked the left and right arms unevenly (Beggs, 2011, a master’s thesis).`,r:`For the stiff-leg deadlift, ${k} accepts a mixed or an overhand grip, thumb closed. Overhand comes first here because in 10 lifters the mixed grip worked the two arms unevenly (Beggs, 2011, a master’s thesis).`,w:`NSCA study material accepts palms in or overhand for seated rows, thumb closed.`,s:'Palm direction here is standard coaching, not taken from a study or a checklist.'})[s]+(press?' NASM advises against the open grip on the bench press, because the bar can roll off the hand.':'')};
/* where the feet go, and what studies saw change. Each stance: id, label, [cm between feet, cm up the plate, toes out in degrees], width label, finding, detail, kind of evidence */
const SRC={dasilva:['Da Silva et al., 2008','https://doi.org/10.1519/JSC.0b013e3181739445','14 women, leg press'],mf:['Martín-Fuentes et al., 2022','https://pmc.ncbi.nlm.nih.gov/articles/PMC9112713/','28 lifters, leg press'],esc1:['Escamilla et al., 2001','https://www.semanticscholar.org/paper/Effects-of-technique-variations-on-knee-during-the-Escamilla-Fleisig/0589f5b2784123b3317b7d8a9a6bec5c052b8929','10 men, squat and leg press'],paoli:['Paoli et al., 2009','https://journals.lww.com/nsca-jscr/fulltext/2009/01000/the_effect_of_stance_width_on_the.36.aspx','back squat'],mccaw:['McCaw and Melrose, 1999','','back squat'],multi:['Stance width and the barbell squat, 2022','https://pmc.ncbi.nlm.nih.gov/articles/PMC9503729/','20 and 70 lifters, modelled forces'],esc2:['Escamilla et al., 2002','https://journals.lww.com/acsm-msse/Fulltext/2002/04000/An_electromyographic_analysis_of_sumo_and.19.aspx','13 football players, deadlift'],noteboom:['Noteboom et al., 2024','https://pmc.ncbi.nlm.nih.gov/articles/PMC11224528/','10 lifters, bench press model'],ridao:['Rodríguez-Ridao et al., 2020','https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7579505/','30 adults, bench angles'],fenwick:['Fenwick et al., 2009','https://journals.lww.com/nsca-jscr/fulltext/2009/03000/comparison_of_different_rowing_exercises__trunk.2.aspx','7 men, three rows'],rowang:['Grip and elbow angle in the seated cable row','https://journal.iusca.org/index.php/Journal/article/download/190/271/1652','21 adults'],kolber:['Kolber et al., 2014','https://elementssystem.com/wp-content/uploads/2018/06/Kolber.pdf','46 lifters and 31 others'],kubo:['Kubo et al., 2019','https://highfit.com.br/wp-content/uploads/2019/06/KEITARO-KUBO-2019.pdf','17 men, 10 weeks of squats'],step:['Step length in the split squat, 2023','https://pmc.ncbi.nlm.nih.gov/articles/PMC10667687/','20 men'],lunge:['Step length in the lunge, 2025','https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11843896','forward lunge'],nunes:['Nunes et al., 2020','https://doi.org/10.1519/JSC.0000000000003674','22 men, 9 weeks']};
const KINDS={base:'Usual starting point',lab:'Seen in lab tests',lab1:'Seen in one small lab test',mixed:'Studies disagree',none:'Tested in small studies',no:'Popular idea, not shown',grow:'Seen in a training study',coach:'Standard coaching, not tested here',model:'Computer model, light weight',assoc:'Seen in a survey, a link and not a cause'};
const SQ=[['mid','Shoulder width',[36,0,14],'shoulder width','Start here','Toes slightly out. Quads, glutes and inner thighs share the work.','base'],
 ['narrow','Narrow',[24,0,8],'hip width','Quads: maybe a little more','A computer model gave higher quad forces at hip width in 20 lifters. Two muscle-activity studies found the quads the same at every width.','mixed'],
 ['wide','Wide',[54,0,28],'about 1.4 × shoulder width','More glutes and inner thigh','Glutes were more active with a wide stance in two studies, and the inner thigh in one. The quads stayed the same.','lab'],
 ['out','Toes out',[36,0,30],'toes 30° out','No clear change','Turning the toes out 30° did not change muscle activity in 10 men. Use the angle that lets your knees follow your toes.','none']];
const DL=[['conv','Conventional',[32,0,6],'about 32 cm','More inner calf','Feet about hip width, hands outside the legs. The inner calf was more active than in sumo.','lab1'],
 ['sumo','Sumo',[70,0,42],'about 70 cm','More quads','Feet wide, toes turned out, hands inside the legs. The quads and shin muscle were more active than in the conventional lift.','lab1']];
const FEET={
 legpress:{plate:1,lead:'Height changes the work more than width does.',src:['dasilva','esc1','mf'],S:[
  ['mid','Middle',[30,0,8],'hip to shoulder width','Start here','Middle of the plate, whole foot flat. Quads and glutes both work hard.','base'],
  ['high','High',[30,13,8],'high on the plate','More glutes','At a heavy load, the glutes were more active with the feet high than low.','lab1'],
  ['low','Low',[30,-13,8],'low on the plate','More quads','At a heavy load, the quads were more active than with the feet high. A second, smaller study saw no difference. If your heels lift, move your feet up.','mixed'],
  ['wide','Wide',[46,0,8],'1.5 × hip width','No clear change','Quads and side glutes worked the same as at hip width. One study of 10 men saw more hamstring work when the feet were wide and high together.','none'],
  ['narrow','Narrow',[14,0,2],'feet close together','Not shown to hit the outer thigh','The outer quad worked the same at hip width and 1.5 times hip width. Feet closer than hip width were not part of that test.','no'],
  ['out','Toes out',[30,0,35],'toes 30 to 45° out','No clear change','Turning the toes out 30° or 45° did not change which muscles worked. Pick what suits your knees and hips.','none']]},
 squat:{src:['mccaw','paoli','multi','esc1'],S:SQ},goblet:{src:['mccaw','paoli','multi','esc1'],S:SQ,note:'These studies used a barbell squat, so the effect here is likely but not tested.'},bwsquat:{src:['mccaw','paoli','multi','esc1'],S:SQ,note:'These studies used a barbell squat. With body weight alone, expect smaller differences.'},
 sumosq:{at:'wide',src:['mccaw','paoli','multi','esc1'],S:SQ,note:'This exercise is the wide stance. The studies used a barbell squat.'},
 deadlift:{at:'conv',lead:'Glutes and hamstrings worked about the same in both.',src:['esc2'],S:DL},sumodl:{at:'sumo',lead:'Glutes and hamstrings worked about the same in both.',src:['esc2'],S:DL},
 sqcalf:{src:['mccaw','paoli','multi','esc1'],S:SQ,note:'These studies used a barbell squat. With body weight alone, expect smaller differences.'},
 dbcalf:{one:1,src:['nunes'],S:[['mid','Forward',[0,0,0],'toes straight','Both sides of the calf','Growth was in between for both the inner and outer calf.','grow'],['out','Toes out',[0,0,25],'toes out','Inner calf grew more','8.4% thicker with toes out, against 3.8% with toes in.','grow'],['in','Toes in',[0,0,-20],'toes in','Outer calf grew more','9.1% thicker with toes in, against 5.5% with toes out.','grow']],note:'Tested one leg at a time with a straight knee on a leg press. The study summary does not give the angle, so the drawing is a guide.'}};
FEET.mcalf={...FEET.dbcalf,one:0,S:FEET.dbcalf.S.map(s=>[s[0],s[1],[s[0]==='in'?30:26,0,s[2][2]],...s.slice(3)]),note:'Tested with a straight knee. A bent knee slackens this muscle, so expect less from toe angle on a seated machine.'};
function feetSvg(F,s){
  const k=3.3,W=360,c=W/2,[gap,up,rot]=s[2],H=F.plate?236:172,cy=(F.plate?106:62)-up*k+(F.plate?0:4),z=30*k,g=gap/2*k;let b='';
  if(F.plate){const w=66*k,h=62*k;b=`<rect x="${c-w/2}" y="4" width="${w}" height="${h}" rx="14" fill="#16282e" stroke="#35505a"/>`+[...Array(9)].map((_,i)=>`<path d="M${c-w/2+14} ${4+h*(i+1)/10}H${c+w/2-14}" stroke="#22353c"/>`).join('')+`<text x="${c-w/2-9}" y="20" text-anchor="end">top</text><text x="${c-w/2-9}" y="${h}" text-anchor="end">bottom</text>`}
  const foot=a=>`<image href="moves/foot.webp" x="${-z/2}" y="${-z/2}" width="${z}" height="${z}" transform="translate(${c+a*g} ${cy}) scale(${a||1} 1) rotate(${rot} 0 ${z*.4})"/>`,hy=cy+z*.4,y=F.plate?0:H-24;
  b+=`<ellipse cx="${c}" cy="${cy}" rx="${g+60}" ry="58" fill="url(#fg)"/>`+(F.one?foot(1):foot(-1)+foot(1));
  if(!F.plate)b+=(F.one?'':`<path d="M${c-g} ${y-6}v10M${c+g} ${y-6}v10M${c-g} ${y}H${c+g}" stroke="#a9bcc2" fill="none"/>`)+`<text x="${c}" y="${H-4}" text-anchor="middle" class="big">${s[3]}</text>`;
  else b+=`<text x="${c}" y="${H-6}" text-anchor="middle" class="big">${s[3]}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${F.one?'Foot':'Feet'} seen from above: ${s[1]}, ${s[3]}"><defs><radialGradient id="fg"><stop offset="0" stop-color="#5cdcc2" stop-opacity=".2"/><stop offset="1" stop-color="#5cdcc2" stop-opacity="0"/></radialGradient></defs>${b}</svg>`;
}
function feetHtml(id){const F=FEET[cardKey],s=F.S.find(x=>x[0]===id)||F.S[0];
  return `${F.lead?`<p class="flead">${F.lead}</p>`:''}<div class="chips" role="group" aria-label="Foot position">${F.S.map(x=>`<button data-foot="${x[0]}" aria-pressed="${x===s}">${x[1]}</button>`).join('')}</div><figure class="grip feet">${feetSvg(F,s)}</figure><b class="fres ${s[6]}">${s[4]}</b><span class="fkind">${KINDS[s[6]]}</span><p>${s[5]}</p>${F.note?`<p class="mut">${F.note}</p>`:''}`}
function bindFeet(){const x=$('feetbox');if(!x)return;x.querySelectorAll('[data-foot]').forEach(b=>b.onclick=()=>{const l=x.querySelector('.chips').scrollLeft;x.innerHTML=feetHtml(b.dataset.foot);bindFeet();const c=x.querySelector('.chips'),n=x.querySelector(`[data-foot="${b.dataset.foot}"]`);c.scrollLeft=Math.max(Math.min(l,n.offsetLeft-c.offsetLeft-20),n.offsetLeft-c.offsetLeft+n.offsetWidth+20-c.clientWidth);n.focus({preventScroll:true})})}
const feetWhy=()=>{const F=FEET[cardKey];return F?`<br><br>Foot position: ${F.src.map(k=>{const [n,u,d]=SRC[k];return (u?`<a href="${u}" target="_blank" rel="noopener">${n}</a>`:n)+` (${d})`}).join('; ')}. ${F.S[0][6]==='grow'?'One study in young men.':'These are small studies, and most measured muscle activity, which does not prove more growth.'}`:''};
/* positions of the body. Each choice: picture, label, finding, detail, kind of evidence */
const OV={"elbow45":"<path d=\"M272 171L272 103L320 151\" stroke=\"#9bf3da\"/><path d=\"M271.9 147.1A44 44 0 0 0 303.0 134.2\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><text x=\"296\" y=\"165\" text-anchor=\"middle\">45°</text>","elbow70":"<path d=\"M272 171L272 103L336 126\" stroke=\"#9bf3da\"/><path d=\"M271.9 147.1A44 44 0 0 0 313.3 118.1\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><text x=\"307\" y=\"159\" text-anchor=\"middle\">70°</text>","elbow90":"<path d=\"M272 171L272 103L340 103\" stroke=\"#9bf3da\"/><path d=\"M271.9 147.1A44 44 0 0 0 315.9 103.1\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><text x=\"316\" y=\"152\" text-anchor=\"middle\">90°</text>","press_fwd":"<path d=\"M74 199L160 199L86 156\" stroke=\"#9bf3da\"/><path d=\"M98.1 198.7A62 62 0 0 1 106.4 167.7\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><text x=\"81\" y=\"182\" text-anchor=\"middle\">30°</text>","press_side":"<path d=\"M407.9 198.7L32.1 198.7\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/>","torso15":"<path d=\"M207 164L289 164L210 143\" stroke=\"#9bf3da\"/><path d=\"M230.8 163.9A58 58 0 0 1 232.8 148.9\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><text x=\"211\" y=\"159\" text-anchor=\"middle\">15°</text>","torso45":"<path d=\"M194 164L276 164L218 106\" stroke=\"#9bf3da\"/><path d=\"M218.3 163.9A58 58 0 0 1 235.3 122.9\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><text x=\"204\" y=\"139\" text-anchor=\"middle\">45°</text>","torso65":"<path d=\"M186 164L268 164L233 90\" stroke=\"#9bf3da\"/><path d=\"M210.0 163.9A58 58 0 0 1 243.5 111.3\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><text x=\"202\" y=\"127\" text-anchor=\"middle\">65°</text>","path15":"<path d=\"M171 196L171 120L152 193\" stroke=\"#9bf3da\"/><path d=\"M170.9 171.8A52 52 0 0 1 157.7 170.1\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><text x=\"161\" y=\"202\" text-anchor=\"middle\">close</text>","path45":"<path d=\"M171 196L171 120L118 175\" stroke=\"#9bf3da\"/><path d=\"M170.9 171.8A52 52 0 0 1 134.9 157.3\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><text x=\"145\" y=\"190\" text-anchor=\"middle\">45°</text>","path80":"<path d=\"M171 196L171 120L96 135\" stroke=\"#9bf3da\"/><path d=\"M170.9 171.8A52 52 0 0 1 119.9 130.0\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><text x=\"121\" y=\"185\" text-anchor=\"middle\">wide</text>","raise_level":"<path d=\"M-17.8 147.4L457.8 147.4\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/><text x=\"220\" y=\"322\" text-anchor=\"middle\">shoulder height</text>","raise_high":"<path d=\"M-17.8 147.4L457.8 147.4\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/><text x=\"220\" y=\"322\" text-anchor=\"middle\">above shoulder height</text>","plane_fwd":"<path d=\"M84 214L178 214L97 167\" stroke=\"#9bf3da\"/><path d=\"M108.2 214.3A70 70 0 0 1 117.5 179.4\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><text x=\"91\" y=\"196\" text-anchor=\"middle\">30°</text>","plane_side":"<path d=\"M450.5 214.4L-10.5 214.4\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/>","front_level":"<path d=\"M431.1 134.9L6.5 134.9\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/><text x=\"220\" y=\"322\" text-anchor=\"middle\">shoulder height</text>","front_high":"<path d=\"M431.1 134.9L6.5 134.9\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/><text x=\"220\" y=\"322\" text-anchor=\"middle\">above shoulder height</text>","bench0":"<path d=\"M103.8 242.9L305.3 242.9\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/><text x=\"221\" y=\"267\" text-anchor=\"middle\">flat</text>","bench30":"<path d=\"M263 243L161 243L250 192\" stroke=\"#9bf3da\"/><path d=\"M239.4 242.9A78 78 0 0 0 228.9 203.9\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><text x=\"256\" y=\"223\" text-anchor=\"middle\">30°</text>","bench45":"<path d=\"M263 243L161 243L234 171\" stroke=\"#9bf3da\"/><path d=\"M239.4 242.9A78 78 0 0 0 216.6 187.7\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><text x=\"252\" y=\"210\" text-anchor=\"middle\">45°</text>","bench60":"<path d=\"M263 243L161 243L212 155\" stroke=\"#9bf3da\"/><path d=\"M239.4 242.9A78 78 0 0 0 200.4 175.4\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><text x=\"246\" y=\"199\" text-anchor=\"middle\">60°</text>","depth_bar_half":"<path d=\"M329.4 240.7L118.3 240.7\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/><text x=\"380\" y=\"233\" text-anchor=\"middle\">knee height</text>","depth_bar_par":"<path d=\"M329.4 239.4L118.3 239.4\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/><text x=\"380\" y=\"231\" text-anchor=\"middle\">knee height</text>","depth_bar_deep":"<path d=\"M329.4 245.1L118.3 245.1\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/><text x=\"380\" y=\"237\" text-anchor=\"middle\">knee height</text>","depth_bw_half":"<path d=\"M329.4 234.4L118.3 234.4\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/><text x=\"380\" y=\"226\" text-anchor=\"middle\">knee height</text>","depth_bw_par":"<path d=\"M329.4 232.8L118.3 232.8\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/><text x=\"380\" y=\"225\" text-anchor=\"middle\">knee height</text>","depth_bw_deep":"<path d=\"M329.4 234.7L118.3 234.7\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/><text x=\"380\" y=\"227\" text-anchor=\"middle\">knee height</text>","step_short":"<path d=\"M179.6 312.5L179.6 322.7\" stroke=\"#a9bcc2\"/><path d=\"M268.5 312.5L268.5 322.7\" stroke=\"#a9bcc2\"/><path d=\"M268.5 317.6L179.6 317.6\" stroke=\"#a9bcc2\"/>","step_leg":"<path d=\"M135.1 312.5L135.1 322.7\" stroke=\"#a9bcc2\"/><path d=\"M313.0 312.5L313.0 322.7\" stroke=\"#a9bcc2\"/><path d=\"M313.0 317.6L135.1 317.6\" stroke=\"#a9bcc2\"/>","step_long":"<path d=\"M117.3 312.5L117.3 322.7\" stroke=\"#a9bcc2\"/><path d=\"M330.8 312.5L330.8 322.7\" stroke=\"#a9bcc2\"/><path d=\"M330.8 317.6L117.3 317.6\" stroke=\"#a9bcc2\"/>","set_legext":"<circle cx=\"264.4\" cy=\"183.8\" r=\"13\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><circle cx=\"268.1\" cy=\"178.1\" r=\"4.5\" fill=\"#9bf3da\" stroke=\"none\"/>","set_legcurl":"<circle cx=\"254.7\" cy=\"181.8\" r=\"13\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><circle cx=\"262.3\" cy=\"178.1\" r=\"4.5\" fill=\"#9bf3da\" stroke=\"none\"/>","set_mtri":"<circle cx=\"182.8\" cy=\"131.8\" r=\"13\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><circle cx=\"180.0\" cy=\"129.1\" r=\"4.5\" fill=\"#9bf3da\" stroke=\"none\"/>","set_preacher":"<circle cx=\"186.3\" cy=\"133.6\" r=\"13\" stroke=\"#9bf3da\" stroke-width=\"2.5\"/><circle cx=\"186.9\" cy=\"124.0\" r=\"4.5\" fill=\"#9bf3da\" stroke=\"none\"/>","set_chestpress":"<path d=\"M340.1 123.6L105.9 125.9\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/><text x=\"220\" y=\"322\" text-anchor=\"middle\">handles level with mid chest</text>","set_mincline":"<path d=\"M340.1 131.7L105.9 134.0\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/><text x=\"220\" y=\"322\" text-anchor=\"middle\">handles level with upper chest</text>","set_mpress":"<path d=\"M333.0 115.5L112.7 117.7\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/><text x=\"220\" y=\"322\" text-anchor=\"middle\">handles between shoulders and ears</text>","set_pecdeck":"<path d=\"M49.9 146.3L390.1 151.3\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/><text x=\"220\" y=\"322\" text-anchor=\"middle\">elbows and hands level with chest</text>","set_mrear":"<path d=\"M330.1 134.7L95.9 137.0\" stroke=\"#9bf3da\" stroke-dasharray=\"5 5\"/><text x=\"220\" y=\"322\" text-anchor=\"middle\">handles level with shoulders</text>"};
const ELB={t:'Elbow angle',sum:'No single best angle, 70° is a middle choice',at:'elbow70',src:['noteboom'],lead:'Grip width and shoulder blades matter more than elbow angle.',S:[
 ['elbow45','45°, tucked','Rotator cuff works less, upward push rises','At the bottom, part of the rotator cuff worked less, but the upper arm was pushed upwards more than at 70°. If the top of your shoulder hurts, the authors suggest avoiding 45° with a narrow grip.','model'],
 ['elbow70','70°','A middle choice','Less upward push than 45°, and less total force on the shoulder joint than 90°.','model'],
 ['elbow90','90°, flared','More total force on the shoulder','Force on the main shoulder joint rose, while force on the collarbone joint fell. This does not prove that it causes injury.','model']],note:'The study used a 16 kg bar on a flat bench and recommends no single angle. Keep the forearms upright and the shoulder blades pulled together.'};
const PRS={t:'Elbow direction',sum:'Elbows slightly in front of the body',src:[],S:[['press_fwd','Slightly forward','Start here','Elbows about 30° in front of the body follow the angle of your shoulder blades. Keep the forearms upright.','coach'],['press_side','Straight out','Fine if it feels comfortable','This needs more shoulder rotation. None of the studies checked here shows a benefit.','coach']]};
const ANG={t:'Bench angle',sum:'About 30° for the upper chest',src:['ridao'],lead:'The triceps worked about the same at every angle.',S:[['bench0','Flat','Middle and lower chest','Both were most active on a flat bench.','lab1'],['bench30','30°','Upper chest','Upper chest activity peaked here.','lab1'],['bench45','45°','Front shoulder takes over','From here up, the front of the shoulder was more active than the chest.','lab1'],['bench60','60°','Mostly front shoulder','Front shoulder activity was at its highest.','lab1']]};
const TOR={t:'Torso angle',sum:'About 45°, back flat',at:'torso45',src:['fenwick'],lead:'No study checked here compared these angles, so this is coaching advice.',S:[['torso15','Nearly flat','More work for the lower back','The weight hangs further from your hips, so your lower back has to hold more. Use less weight, or support your chest.','coach'],['torso45','About 45°','Start here','A common middle ground that most people can hold with a flat back.','coach'],['torso65','More upright','Easier to hold, shorter pull','Your lower back works less, but the pull gets shorter and closer to a shrug.','coach']],note:'Rows done standing and bent over loaded the lower back most of the three rows tested in 7 men: about 3,580 N, against 2,340 N for a body weight row.'};
const PTH=n=>({t:'Elbow path',sum:'Close for lats, wide for upper back',src:['rowang'],S:[['path15','Close','More lats','The lats were more active, and people pulled hardest, with the elbows close to the body.','lab1'],['path45','Halfway','A mix of both','Lats and upper back share the work. The study tested 30° and 60°, not this exact angle.','coach'],['path80','Wide','More upper back and rear shoulder','The traps and rear shoulders were most active near 90°, with less from the lats and less total force.','lab1']],note:n||'Tested on a seated cable row, drawn here on a barbell row.'});
const RSH={t:'How high',sum:'Stop at shoulder height',src:['kolber'],S:[['raise_level','Shoulder height','Start here','Stop when your arms are level with your shoulders.','coach'],['raise_high','Higher','Linked to signs of shoulder pinching','Lifters who raised above shoulder height had these signs more often.','assoc']]};
const RPL={t:'Arm direction',sum:'Slightly in front of the body',src:[],S:[['plane_fwd','Slightly forward','Start here','Arms about 30° in front of the body follow the angle of your shoulder blades.','coach'],['plane_side','Straight out','Also fine if comfortable','None of the studies checked here compares the two.','coach']]};
const FRT={t:'How high',sum:'Stop at shoulder height',src:[],S:[['front_level','Shoulder height','Start here','Stop when your arms are level with your shoulders.','coach'],['front_high','Higher','No benefit shown','Going higher is not proven harmful here. The study on lateral raises did not test front raises.','coach']]};
const DEP=(b,n)=>({t:'Depth',sum:'Deeper grows the glutes more',at:`depth_${b}_par`,src:['kubo'],S:[[`depth_${b}_half`,'Half','Quads grew just as well','Quads grew 4.6%, against 4.9% with full squats. Glutes and inner thighs grew less.','grow'],[`depth_${b}_par`,'Thighs level','Start here','A good target if your heels stay down and your back stays steady.','coach'],[`depth_${b}_deep`,'Full','More glutes and inner thighs','Glutes grew 6.7%, against 2.2% with half squats. Inner thighs grew 6.2%, against 2.7%.','grow']],...(n?{note:n}:{})});
const STP=n=>({t:'Step length',sum:'About one leg length',at:'step_leg',src:n?['step','lunge']:['step'],S:[['step_short','Short','Least glute work','Glutes and hamstrings worked least at half a leg length.','lab1'],['step_leg','One leg length','Start here','The authors suggest a step as long as your leg, measured from hip to ankle.','lab1'],['step_long','Long','Most glutes and hamstrings','The hip did more and the knee did less. Past about 1.2 leg lengths, balance gets harder and the front foot can slip.','lab1']],...(n?{note:n}:{})});
const MCH=(k,sum,f,d)=>({t:'Machine setup',sum,src:[],S:[['set_'+k,'',f,d,'coach']]});
const HV='Take a note of the seat number, so you only set it once.';
/* where the head goes. Pictures by tools/heads.py; the dotted line is where the eyes look */
Object.assign(SRC,{donnelly:['Donnelly et al., 2006','https://www.researchgate.net/publication/7273329_The_effect_of_the_direction_of_gaze_on_kinematics_of_the_squat_exercise','10 men, squat with a quarter of their best weight'],hlav:['Hlavenka et al., 2017','https://pubmed.ncbi.nlm.nih.gov/28411737/','7 people, moderate lifts'],garcia22:['García-Jaén et al., 2022','https://efsupit.ro/index.php/jpes/article/view/1260','3 lifters, deadlift'],garcia23:['García-Jaén et al., 2023','https://www.mdpi.com/2076-3417/13/19/10970','plank'],yoon:['Yoon and Kim, 2013','https://koreascience.or.kr/article/JAKO201335057740175.page','12 adults, curl-up']});
Object.assign(OV,/*HEADS*/{});
const HD='Head and eyes',HSQ=n=>({t:HD,sum:'Look ahead, not down',src:['donnelly'],S:[['head_sq_ok','Ahead','Start here','Look straight ahead, neck in line with your back. The back leaned less than when looking down.','lab1'],['head_sq_down','Down','More forward lean','Looking down bent the back about 4.5° further and the hips about 8° further.','lab1'],['head_sq_up','Chin up','No gain over looking ahead','The lean was the same as when looking ahead, so there is no need to bend your neck back.','lab1']],note:n||'Tested in 10 men with light weights.'}),
 HDL=n=>({t:HD,sum:'Neck in line with your back',src:['hlav','garcia22'],S:[['head_dl_ok','In line','Start here','Look at the floor a step or two ahead, chin drawn in slightly. In 7 people, a drawn-in chin kept the lower back less rounded.','lab1'],['head_dl_down','Chin to chest','Felt harder','Three lifters found it harder than a straight neck. That is too few people to settle it.','lab1'],['head_dl_up','Chin up','Felt harder','Three lifters found it harder than a straight neck. That is too few people to settle it.','lab1']],...(n?{note:n}:{})}),
 HBP=n=>({t:HD,sum:'Head stays on the bench',src:[],S:[['head_bp_ok','On the bench','Start here','Rest the back of your head on the bench and look at one spot on the ceiling.','coach'],['head_bp_lift','Lifted','A common habit','Watching the weight come down lifts your head, so your neck works for nothing.','coach']],...(n?{note:n}:{})}),
 HOP={t:HD,sum:'Chin back, then head through',src:[],S:[['head_op_back','On the way up','Chin back','Draw your chin back so the bar can go straight up past your face.','coach'],['head_op_thru','At the top','Head through','Once the bar is past your forehead, bring your head forward between your arms.','coach']]},
 HCR=n=>({t:HD,sum:'Chin slightly in, never pulled',src:['yoon'],S:[['head_cr_ok','Slightly in','Less neck work, same abs','With a small nod of the chin, the front of the neck worked at about 39% instead of 54%. The abs worked just as hard.','lab1'],['head_cr_pull','Pulled down','Avoid','Your hands only hold the head. Leave about a fist of space under your chin.','coach'],['head_cr_up','Chin up','Leads with the neck','Lift with your abs. If the chin goes first, the neck does the work.','coach']],...(n?{note:n}:{})}),
 HPL=n=>({t:HD,sum:'Neck in line with your back',src:['garcia23'],S:[['head_pl_ok','In line','Start here','Look at the floor just in front of you. This felt easiest.','lab1'],['head_pl_down','Head down','Abs work more, feels harder','The abs were more active with the chin on the chest, but it also felt harder. You do not need it.','lab1'],['head_pl_up','Head up','Feels harder, no gain','The abs worked the same as with a straight neck.','lab1']],...(n?{note:n}:{})});
const POS={
 bench:[ANG,ELB],incline:[{...ANG,at:'bench30'},{...ELB,note:ELB.note.replace('on a flat bench and','on a flat bench, not an incline, and')}],
 dbpress:[PRS],standpress:[PRS],military:[PRS],bbrow:[TOR,PTH()],dbrow:[TOR,PTH()],kbrow:[TOR,PTH()],tbar:[TOR,PTH()],row:[PTH('Tested on this exercise, drawn here on a barbell row so the back is visible.')],
 lateral:[RSH,RPL],front:[FRT],squat:[DEP('bar')],goblet:[DEP('bw','Tested with a barbell. The arms are drawn without the dumbbell.')],bwsquat:[DEP('bw','Tested with heavy barbell squats, so expect less growth from body weight alone.')],sumosq:[DEP('bw','Tested with a barbell and a normal stance, which is also how it is drawn.')],
 split:[STP()],lunge:[STP('Drawn as a split squat. A lunge study also found more quad, hamstring and glute work with a long step.')],
 chestpress:[MCH('chestpress','Handles level with mid chest','Handles level with the middle of your chest',`If they sit near your shoulders, raise the seat. If they sit near your ribs, lower it. ${HV}`),{...ELB,note:ELB.note.replace('on a flat bench','on a flat barbell bench, not a machine,')}],
 mincline:[MCH('mincline','Handles level with upper chest','Handles level with your upper chest',`If they sit near your neck, raise the seat. If they sit at mid chest or lower, lower it. ${HV}`)],
 mpress:[MCH('mpress','Handles between shoulders and ears','Handles between your shoulders and ears',`Lower the seat if the handles start below your shoulders. ${HV}`),PRS],
 pecdeck:[MCH('pecdeck','Elbows and hands level with chest','Elbows and hands level with your chest',`Raise the seat if your hands sit above your shoulders. Keep your shoulder blades on the pad. ${HV}`)],
 mrear:[MCH('mrear','Handles level with shoulders','Handles level with your shoulders',`Raise the seat if you have to reach up. Keep your chest on the pad. ${HV}`)],
 legext:[MCH('legext','Knee lined up with the turning point','Knee in line with the turning point',`The ring marks where the machine turns and the dot marks your knee. Slide the back pad until they line up. ${HV}`)],
 legcurl:[MCH('legcurl','Knee lined up with the turning point','Knee in line with the turning point',`The ring marks where the machine turns and the dot marks your knee. Slide the back pad until they line up. ${HV}`)],
 mtri:[MCH('mtri','Elbow lined up with the turning point','Elbow in line with the turning point',`The ring marks where the machine turns and the dot marks your elbow. Change the seat height until they line up. ${HV}`)],
 preacher:[MCH('preacher','Elbow lined up with the turning point','Elbow in line with the turning point',`The ring marks where the machine turns and the dot marks your elbow. Change the seat height until they line up. ${HV}`)]};
/* each exercise has pictures of its own: head_sq_ok becomes head_goblet_ok */
{const put=(L,f)=>L.forEach(k=>{if(EX[k])(POS[k]=POS[k]||[]).push({...f,S:f.S.map(x=>[x[0].replace(/^head_[a-z]+_/,`head_${k}_`),...x.slice(1)])})});
 put(['squat'],HSQ());put(['frontsq','goblet','bwsquat','sumosq'],HSQ('Tested on the back squat, in 10 men with light weights.'));put(['deadlift'],HDL());put(['sumodl','rdl','dbrdl','bbrow','dbrow','kbrow','tbar','rear','kick','hinge1'],HDL('Tested on lifts from the floor, not on this exercise.'));
 put(['bench'],HBP('The bench in the picture is drawn a little short.'));put(['incline','dbbench','ezskull'],HBP());put(['military'],HOP);put(['crunch'],HCR());put(['situp','bicycle'],HCR('Tested on a curl-up, not on this exercise.'));put(['plank'],HPL());put(['pushup'],HPL('Tested on the plank, not on this exercise.'))}
function posHtml(i,id){const T=POS[cardKey][i],s=T.S.find(x=>x[0]===(id||T.at))||T.S[0];
  return `${T.lead?`<p class="flead">${T.lead}</p>`:''}${T.S.length>1?`<div class="chips" role="group" aria-label="${T.t}">${T.S.map(x=>`<button data-pos="${x[0]}" aria-pressed="${x===s}">${x[1]}</button>`).join('')}</div>`:''}<figure class="pfig"><img src="moves/pos-${s[0]}.webp" alt="${T.t}: ${s[1]||s[2]}" width="440" height="330"><svg viewBox="0 0 440 330" aria-hidden="true">${OV[s[0]]||''}</svg></figure><b class="fres ${s[4]}">${s[2]}</b><span class="fkind">${KINDS[s[4]]}</span><p>${s[3]}</p>${T.note?`<p class="mut">${T.note}</p>`:''}`}
/* every position is one row that opens on a tap */
function placesHtml(e){
  const row=(id,t,sum,im,body,c='')=>`<details class="prow"><summary><img class="${c}" src="moves/${im}.webp" alt="" width="64" height="64"><span><b>${t}</b><small>${sum}</small></span><svg class="go" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg></summary><div class="pbody" id="${id}">${body}</div></details>`,R=[];
  (POS[cardKey]||[]).forEach((T,i)=>{const s=T.S.find(x=>x[0]===T.at)||T.S[0];R.push([/setup|Bench|Torso/.test(T.t)?0:/Elbow|direction/.test(T.t)?3:/Head/.test(T.t)?3.5:4,row('pos'+i,T.t,T.sum,'pos-'+s[0],posHtml(i),'pt')])});
  const F=FEET[cardKey];if(F){const s=F.S.find(x=>x[0]===F.at)||F.S[0];R.push([1,row('feetbox','Feet',{legpress:'High for glutes, low for quads',mcalf:'Toe angle, and what it changes',dbcalf:'Toe angle, and what it changes',deadlift:'Conventional or sumo',sumodl:'Sumo or conventional',sumosq:'Wide stance, toes out'}[cardKey]||'Shoulder width, toes slightly out','foot',feetHtml(F.at))])}
  if(e.h){const [t]=e.h;R.push([2,row('handbox','Hands and grip',t==='turn'?'Turn the palms as you press':`${HOLD[t][0]}, thumb wrapped around`,'hand-'+(t==='turn'?'pron':t),holdHtml(e)+(e.g?`<div id="gripbox">${gripSvg(e.g)}</div>`:''))])}
  return R.length?`<h3 class="ph">Get the position right</h3><div class="places">${R.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('')}</div>`:'';
}
function bindPos(){(POS[cardKey]||[]).forEach((T,i)=>{const x=$('pos'+i);x.querySelectorAll('[data-pos]').forEach(b=>b.onclick=()=>{const c0=x.querySelector('.chips').scrollLeft;x.innerHTML=posHtml(i,b.dataset.pos);bindPos();const c=x.querySelector('.chips'),n=x.querySelector(`[data-pos="${b.dataset.pos}"]`);c.scrollLeft=Math.max(Math.min(c0,n.offsetLeft-c.offsetLeft-20),n.offsetLeft-c.offsetLeft+n.offsetWidth+20-c.clientWidth);n.focus({preventScroll:true})})})}
const posWhy=()=>(POS[cardKey]||[]).map(T=>T.src.length?`<br><br>${T.t}: ${T.src.map(k=>{const [n,u,d]=SRC[k];return `<a href="${u}" target="_blank" rel="noopener">${n}</a> (${d})`}).join('; ')}.`:`<br><br>${T.t}: ${T.t==='Machine setup'?'usual machine guidance':'standard coaching'}, not from a study.`).join('');
function cardBody(){
  const e=EX[cardKey],b=$('movetext');$('cardseg').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.c===cardTab));
  if(cardTab==='how'){const bar=['bench','incline','military','bbrow','squat','deadlift','sumodl','rdl','pulldown'].includes(cardKey),n=['Set up','Hands',bar?'Bar path':'Path','Movement'];
    b.innerHTML=`<dl class="how">${n.map((t,i)=>`<dt>${t}</dt><dd>${e.c[i]}</dd>`).join('')}</dl>${placesHtml(e)}<dl class="how"><dt>Works</dt><dd>${e.mu.map(m=>PLAIN[m]||m.toLowerCase()).join(', ')}</dd><dt>Motion</dt><dd class="mut">${e.cap?(cardKey==='pushup'?'From OpenGym3D, based on a motion-capture animation library.':'Hips, legs and torso recorded from a real person (OpenGym3D, Carnegie Mellon motion capture). Arms by TalktoFit.')+' The mistakes are modelled.':'Modelled by TalktoFit, not recorded from a person.'}</dd><dt>Evidence</dt><dd class="mut">${e.s||LIB.gen}${e.h?'<br><br>'+gripWhy(e):''}${feetWhy()}${posWhy()}</dd></dl>`;bindFeet();bindPos();const gb=$('gripbox'),sw=()=>{if(!gb)return;gb.querySelectorAll('[data-mix]').forEach(x=>x.onclick=()=>{gb.innerHTML=gripSvg(e.g,!!x.dataset.mix);sw();gb.querySelector(`[data-mix="${x.dataset.mix}"]`).focus()});gb.querySelectorAll('[data-sh]').forEach(x=>x.onclick=()=>{W.sh=Math.max(28,Math.min(50,(W.sh||SHW)+ +x.dataset.sh));keepW();gb.innerHTML=gripSvg(e.g);sw();gb.querySelector(`[data-sh="${x.dataset.sh}"]`).focus()})};sw()}
  else if(cardTab==='mis')b.innerHTML=`<div class="mis">${e.mis.map(m=>`<button data-w="${m[0]}" aria-pressed="${wrongId===m[0]}"><b>${m[1]}</b><span>${m[2]}</span></button>`).join('')}</div>`,b.querySelectorAll('.mis button').forEach(x=>x.onclick=()=>showForm(wrongId===x.dataset.w?'':x.dataset.w,true));
  else{const P=past(cardKey).slice(0,6);b.innerHTML=P.length?`<table class="plog"><tbody>${P.map(p=>`<tr><td>${shortDate(p.date)}</td><td>${p.sets.map(s=>s.r>SUM?`<span>${s.r} in all${s.kg?', '+num(s.kg)+' kg':''}</span>`:`<span>${s.s?s.s+' s':s.r||'–'}${s.kg?'×'+num(s.kg):e.k==='b'?'×bar':e.k==='w'||s.bw&&s.s?'':'×–'}</span>`).join(' ')}</td></tr>`).join('')}</tbody></table><p class="mut">Working sets as reps × kg.${P.some(p=>p.sets.some(s=>s.s))?' Timed sets are in seconds.':''}${P.some(p=>p.sets.some(s=>!s.r&&!s.s||!s.kg&&!s.s&&!'wb'.includes(e.k)))?' A dash was not logged.':''}${P.some(p=>p.sets.some(s=>s.r>SUM))?' More than 30 reps is the sum of a circuit and does not count towards the suggested weight.':''}${e.k==='b'?' The kg is the plates only, without the bar.':''}${e.k==='d2'?(W.db==='each'?' The weight is for each dumbbell.':' Dumbbell weights are both hands together.'):''}${e.f?' Dumbbell and machine sets share a name in your log, so they are told apart by their weights.':''}${e.k==='w'&&P.some(p=>p.sets.some(s=>s.kg))?' The kg is the machine setting or the added weight, without your body weight.':''}</p>`:'<p class="mut">No sets with reps in your log yet.</p>'}
}
function showForm(id,wrong){
  wrongId=id;const bar=$('formbar');bar.hidden=!id;if(player&&cardKey)player.form(id||null,wrong);
  if(id){const m=EX[cardKey].mis.find(x=>x[0]===id);$('formname').textContent=wrong?m[1]:'Done right';$('formname').className=wrong?'bad':'good';bar.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.f==='wrong')===wrong));if(player&&!player.playing&&!matchMedia('(prefers-reduced-motion:reduce)').matches)playMove(true);
    $('movestage').scrollIntoView({block:'nearest',behavior:'smooth'})}
  if(cardTab==='mis')$('movetext').querySelectorAll('.mis button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.w===id));
}
async function openCard(key,tabTo){
  cardKey=key;cardTab=tabTo||'how';wrongId='';const e=EX[key],st=$('movewait');$('formbar').hidden=true;cardBody();
  $('movestage').setAttribute('aria-label',e.n+', animated. Working muscles: '+e.mu.map(m=>PLAIN[m]||m.toLowerCase()).join(', '));st.textContent='Loading the movement…';st.hidden=false;$('movestage').classList.add('busy');
  try{await Promise.all(['moves/player.js',`moves/rig-${e.rig}-male.js`,`moves/${e.id}.js`,...e.eq.map(n=>`moves/eq-${n}.js`)].map(script));if(cardKey!==key)return;
    if(!player)player=window.MovePlayer($('movestage'));player.load(e.id);playMove(!matchMedia('(prefers-reduced-motion:reduce)').matches);if(wrongId)player.form(wrongId,true);st.hidden=true}
  catch(x){if(cardKey!==key)return;st.innerHTML=/webgl/.test(x.message)?'This device cannot draw the movement.':'The movement did not load. <button>Try again</button>';const b=st.querySelector('button');if(b)b.onclick=()=>openCard(key)}
  $('movestage').classList.remove('busy');
}
function closeCard(){cardKey='';$('movebox').hidden=true;if(player)player.play(false)}
function playMove(on){player.play(on);const b=$('moveplay');b.hidden=false;b.setAttribute('aria-label',on?'Pause':'Play');b.innerHTML=on?'<svg viewBox="0 0 16 16"><path d="M5.2 3.5v9M10.8 3.5v9"/></svg>':'<svg viewBox="0 0 16 16"><path d="M5 3.2 12.4 8 5 12.8Z"/></svg>'}
$('moveplay').onclick=()=>playMove(!player.playing);
$('movestage').onkeydown=e=>{if(player&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){player.turn(e.key==='ArrowLeft'?.25:-.25);e.preventDefault()}};
$('cardseg').querySelectorAll('button').forEach(b=>b.onclick=()=>{cardTab=b.dataset.c;if(cardTab!=='mis'&&wrongId)showForm('',false);cardBody()});
$('formbar').querySelectorAll('button').forEach(b=>b.onclick=()=>showForm(wrongId,b.dataset.f==='wrong'));

/* ---- Body tab: tap a muscle ---- */
let openM='',moveAt={};
function openMuscle(k){
  openM=k;inDlg=true;$('dmust').textContent=MUSCLES.find(m=>m[0]===k)[1];$('dmusb').appendChild($('movebox'));show($('dmus'));$('dmusb').scrollTop=0;
  const G=LIB.mus[k];$('movebox').hidden=false;$('moveseg').hidden=false;$('moveseg').innerHTML=G.map((g,i)=>`<button data-i="${i}">${EX[g].n}</button>`).join('');
  const pick=i=>{moveAt[k]=i;$('moveseg').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.i===i));openCard(G[i])};$('moveseg').querySelectorAll('button').forEach(b=>b.onclick=()=>pick(+b.dataset.i));
  const n=Math.ceil(need[k]||0);$('moveneed').textContent=n?`About ${n} more set${n===1?'':'s'} a week reaches 10.`:'';$('moveneed').hidden=!n;pick(moveAt[k]||0);
}

/* ---- Workout tab: today's program and templates by goal. It plans only: training is logged in his own app ---- */
let W=Object.assign({t:'machine',pick:null,plan:'ul',days:0,mode:'up',min:0,kg:{},ed:{},cu:{},own:[]},store.get('evolt-plan-v1')||{});for(const k of ['kg','ed','cu'])if(!W[k]||typeof W[k]!=='object')W[k]={};if(!Array.isArray(W.own))W.own=[];
const keepW=()=>{store.set('evolt-plan-v1',W);Sync.mark()},GR=[['push','Push'],['pull','Pull'],['legs','Legs'],['upper','Upper body'],['lower','Lower body'],['full','Full body'],['core','Core']],TP=[['machine','Machines'],['free','Free weights'],['home','Home']],NM=Object.fromEntries(GR);
const GT={push:'Chest, shoulders and triceps',pull:'Back, rear shoulders and biceps',legs:'Thighs, glutes and calves',upper:'Chest, back, shoulders and arms',lower:'Legs with some trunk work',full:'One main move for each big muscle',core:'Abs and trunk'};
const PL=[['ul','Upper, lower'],['ppl','Push, pull, legs'],['full','Full body']],ORDER=Object.keys(EX),KIND={m:'Machine',p:'Machine',b:'Barbell',e:'EZ bar',d1:'Dumbbell',d2:'Dumbbells',w:'Body weight'};
const pic=(k,c='')=>{const i=ORDER.indexOf(k);return `<span class="pic ${c}" aria-hidden="true"${i<0?'':` style="background-position:${(i%8)/7*100}% ${Math.floor(i/8)/(Math.ceil(ORDER.length/8)-1)*100}%"`}></span>`};
/* a session's kind, from where its sets went */
function kindName(w){const s=split(w),v=MK.map((k,i)=>s.main[i]+s.help[i]*.5),[c,b,sh,a,l,o]=v,t=c+b+sh+a+l+o||1;if(l/t>.6)return 'legs';if(o/t>.6)return 'core';if(l/t>.2&&(c+b+sh)/t>.3)return 'full';const L=lines(w).map(x=>x.n),pl=L.filter(n=>/row|pull|rear delt|reverse fly|curl/i.test(n)&&!/leg curl/i.test(n)).length,ps=L.filter(n=>/press|fly$|dip|tricep|raise/i.test(n)&&!/leg (press|raise)|rear|reverse/i.test(n)).length;return ps>=3*Math.max(1,pl)?'push':pl>=3*Math.max(1,ps)?'pull':'upper'}
const keyOf=n=>Object.keys(EX).filter(k=>isLog(k,n));
const days=()=>W.days||Math.max(2,Math.min(4,wo.length?weekGoal().strength:3));
const seqOf=()=>W.plan==='ppl'?['push','pull','legs']:W.plan==='full'?['full']:days()===3?['upper','lower','full']:['upper','lower'];
const lastStrong=()=>{for(let i=wo.length-1;i>=0;i--)if(isStr(wo[i])&&lines(wo[i]).length)return wo[i];return null};
/* the plan is a queue, so a missed day never breaks it */
function queue(){const q=seqOf(),l=lastStrong(),k=l?kindName(l):'',as=W.plan==='ppl'?{lower:'legs',upper:'pull',full:'legs'}:{legs:'lower',push:'upper',pull:'upper'},at=q.indexOf(as[k]||k),n=at<0?0:(at+1)%q.length;return {last:l,k,up:[0,1,2].map(i=>q[(n+i)%q.length])}}
/* templates by situation and by goal: written ahead, never copied or ranked from the log */
const goals=()=>LIB.obj.filter(o=>o[6][W.t]||o[6].any).map(([id,n,tag,sub,m,scheme,by,tip,more])=>({id,n,tag,sub,m,scheme,tip:tip||'',more,any:!by[W.t],L:by[W.t]||by.any,sit:tag==='Situation'})).sort((a,b)=>b.sit-a.sit);
/* rest in seconds. Heavy: over 2 minutes for trained lifters (Grgic 2018). Big moves 2 minutes (Iversen 2021), small ones 90 seconds (Singer 2024). Floor moves use little weight, so 60 is a coaching choice */
const BIG=new Set('chestpress mincline mpress mdip pulldown row apull legpress bench incline dbpress standpress arnold military cdip kbrow bbrow tbar dbrow pullup squat deadlift sumodl rdl dbrdl split lunge sumosq goblet thruster hipthrust frontsq dbbench'.split(' ')),MAT=new Set('sideplank sqcalf revlunge cossack hinge1 bwsquat bridge plank russian bicycle legraise deadbug situp crunch revcrunch'.split(' '));
const restOf=(k,scheme)=>MAT.has(k)?60:scheme==='heavy'?180:BIG.has(k)?120:90,mins=s=>s<120&&s!==60?`${s} s`:`${num(s/60)} min`,SETT=40,SWAP=20;
/* two moves share a pair only if neither leans on the other's main muscle */
const clash=(a,b)=>{const A=EX[a].mu,B=EX[b].mu;return A.includes(B[0])||B.includes(A[0])||EX[a].k==='b'&&EX[b].k==='b'};
function blocksOf(L,sets,scheme,pair){
  const left=L.map(x=>({...x,s:sets,rest:x.k?restOf(x.k,scheme):90})),B=[];
  while(left.length){const a=left.shift(),i=pair&&a.k?left.findIndex(b=>b.k&&!clash(a.k,b.k)):-1;B.push(i<0?[a]:[a,left.splice(i,1)[0]])}
  return B;
}
const between=(a,b)=>a.concat(b).every(x=>MAT.has(x.k))?60:120;
/* seconds for a session: a warm-up, every set, every rest and the walk to the next place */
function secs(B){let t=B.flat().some(x=>x.k&&EX[x.k].k!=='w')?(W.min===15?120:180):0;B.forEach((b,i)=>{const n=Math.max(...b.map(x=>x.s));t+=(b.length>1?n*(2*SETT+SWAP):n*SETT)+(n-1)*Math.max(...b.map(x=>x.rest));if(i)t+=between(B[i-1],b)});return t}
/* fit a list to the minutes there are: the most sets that fit, first moves first. Pairs only at 30 minutes or less, when they fit more in, and never for heavy sets.
   When the whole list fits and time is left, moves from `pool` are added. No muscle is filled up past CAP sets: the time goes to other muscles instead */
const CAP={chest:12,back:15,shoulders:12,arms:12,legs:18,core:12};
function fit(L,min,scheme,pool){
  const base=scheme==='easy'?2:3,pr=scheme==='pairs';if(!min)return blocksOf(L,base,scheme,pr);
  const T=min*60+60,long=min>=45;let best=null,top=0;
  for(const pair of pr?[true]:!long&&scheme!=='heavy'?[false,true]:[false])for(let n=L.length;n>0;n--)for(const st of base===2?[2]:!long?[3,2]:[3]){const B=blocksOf(L.slice(0,n),st,scheme,pair);if(n*st>top&&secs(B)<=T){top=n*st;best=B}}
  if(!best)best=blocksOf(L.slice(0,1),2,scheme,false);
  const whole=best.flat().length===L.length&&best[0][0].s===base&&(pr||best.every(b=>b.length===1));if(!long&&!(whole&&min===30))return best;
  const count=B=>{const c={};B.flat().forEach(x=>{const g=groupOf(x.k);c[g]=(c[g]||0)+x.s});return c};
  if(whole){let M=L;for(const k of pool||[]){const g=groupOf(k);if(M.some(x=>x.k===k)||(count(best)[g]||0)+base>CAP[g])continue;const B=blocksOf([...M,{k,add:true}],base,scheme,pr);if(secs(B)<=T){best=B;M=[...M,{k,add:true}]}}}
  if(!long)return best;
  /* a fourth set for the first moves, then, when nothing else fits, a little more of the same */
  for(const [most,over] of base===3?[[4,1],[5,1.35]]:[])for(const b of best){const c=count(best);if(secs(best)>T-420&&most>4||b.some(x=>x.s>=most||(c[groupOf(x.k)]||0)>=CAP[groupOf(x.k)]*over))continue;b.forEach(x=>x.s++);if(secs(best)>T)b.forEach(x=>x.s--)}
  /* when other muscles join a core session, the big moves come first, while fresh */
  return best.some(b=>b.some(x=>x.add))&&groupOf(L[0].k)==='core'?[...best.filter(b=>!MAT.has(b[0].k)&&groupOf(b[0].k)!=='core'),...best.filter(b=>MAT.has(b[0].k)||groupOf(b[0].k)==='core')]:best;
}
/* what to add when there is time left, by equipment and muscle */
const FILL={machine:{chest:['chestpress','pecdeck'],back:['pulldown','row'],shoulders:['mpress','mrear','lateral'],arms:['preacher','mtri'],legs:['legpress','legcurl','legext'],core:['mcrunch','legraise']},
  free:{chest:['bench','incline'],back:['bbrow','pullup','dbrow'],shoulders:['dbpress','lateral','rear'],arms:['curl','ohext'],legs:['squat','rdl','split'],core:['legraise','plank']},
  home:{chest:['pushup'],back:['dbrow','kbrow'],shoulders:['standpress','lateral','rear'],arms:['curl','ohstand'],legs:['goblet','dbrdl','lunge'],core:['bicycle','plank']},
  db:{chest:['pushup'],back:['kbrow'],shoulders:['rear','arnold'],arms:['curl','ohstand'],legs:['lunge','split'],core:['plank','bicycle']},
  stand:{back:['rear'],shoulders:['standpress','lateral','arnold'],arms:['curl','ohstand','hammer'],legs:['dbrdl','goblet','sumosq'],core:['sidebend','windmill','carry']},standbw:{legs:['bwsquat']},
  none:{chest:['pushup'],legs:['bwsquat','bridge'],core:['bicycle','deadbug','legraise','crunch']}};
const NEXT={chest:['back','shoulders','legs','core','arms'],back:['chest','shoulders','legs','core','arms'],shoulders:['back','chest','legs','core','arms'],arms:['back','chest','shoulders','legs','core'],legs:['core','back','chest','shoulders'],core:['legs','chest','back','shoulders'],push:['core','legs','back','arms'],pull:['core','legs','chest','arms'],full:['legs','back','chest','shoulders','arms','core']};
const poolOf=(first,focus,kit)=>{const F=FILL[kit],G=(NEXT[focus]||NEXT.full).filter(g=>F[g]),R=[];for(let i=0;i<3;i++)for(const g of G)if(F[g][i])R.push(F[g][i]);return [...(first||[]),...R]};
/* how long since a muscle was the main one in 3 or more sets, in days */
const sinceM=m=>{const i=MK.indexOf(m);for(let j=wo.length-1;j>=0;j--)if(split(wo[j]).main[i]>=3)return nowNo()-stamp(wo[j].date,wo[j].time);return 99};
/* mixing a body part, a situation and a goal. For each part: places in the session, each with its choices, best first. The first one that the situation and the equipment allow is taken */
const SLOTS=Object.fromEntries(Object.entries({
  'g:push':'chestpress bench pushup|mpress dbpress standpress|pecdeck incline|lateral|mtri ohext ohstand|front kick pushdown dbbench',
  'g:pull':'pulldown pullup dbrow|row bbrow kbrow|mrear rear facepull|preacher curl|hammer zottman',
  'g:legs':'legpress squat goblet sqcalf bwsquat|legcurl rdl dbrdl hinge1 bridge|legext split lunge revlunge|outer hipthrust sumosq cossack|mcalf barcalf dbcalf',
  'g:upper':'chestpress bench pushup|pulldown pullup dbrow|mpress dbpress standpress|row bbrow kbrow rear|lateral|preacher curl|mtri ohext ohstand',
  'g:lower':'legpress squat goblet sqcalf bwsquat|legcurl rdl dbrdl hinge1 bridge|legext lunge revlunge|mcrunch legraise sidebend|mcalf dbcalf cossack',
  'g:full':'legpress squat goblet sqcalf bwsquat|chestpress bench pushup standpress|pulldown bbrow dbrow|legcurl rdl dbrdl hinge1 bridge|mpress dbpress lateral|mcrunch plank sidebend',
  'g:core':'mcrunch bicycle windmill|legraise sidebend|sideplank russian carry|plank|deadbug',
  'o:chest':'chestpress bench pushup|mincline incline dbbench|pecdeck cdip|mtri ohext ohstand','o:back':'pulldown pullup dbrow|row bbrow kbrow|facepull mrear rear|backext|preacher curl',
  'o:shoulders':'mpress military standpress|lateral|facepull mrear rear|front|arnold','o:arms':'preacher curl|pushdown mtri ohext ohstand|hammer zottman|mdip kick',
  'o:legs':'legcurl rdl dbrdl hinge1 bridge|glutekick hipthrust sumosq cossack|split lunge revlunge|backext bridge',
  'o:core':'deadbug windmill|legraise sidebend|bicycle carry|plank','o:pushcore':'chestpress bench pushup standpress|mcrunch bicycle sidebend|mpress dbpress lateral|legraise windmill|mtri ohext ohstand',
  'o:pullarms':'pulldown pullup dbrow|preacher curl|row bbrow kbrow|hammer|mrear rear'}).map(([k,v])=>[k,v.split('|').map(x=>x.split(' '))]));
const obj=id=>LIB.obj.find(o=>o[0]===id),SOLO=/^(sit|once|abs)$/,isSit=id=>!!obj(id)&&obj(id)[2]==='Situation',isGoal=id=>/^(strong|lean)$/.test(id),partName=p=>p[0]==='g'?NM[p.slice(2)]:obj(p.slice(2))[1];
const onlyDb=k=>EX[k].eq.every(q=>/^(dumbbell|goblet-dumbbell)$/.test(q))&&atHome(k);
/* may this exercise be used today? `near`: it only has to be a fair swap, so any equipment of a gym will do */
function allow(k,s,near){const t=EX[k].k;return s==='standbw'?STAND.has(k)&&t==='w':s==='stand'?STAND.has(k)&&onlyDb(k):s==='travel'?t==='w'&&atHome(k):s==='busy'?onlyDb(k):W.t==='home'?atHome(k):near?true:W.t==='free'?!/[mp]/.test(t)&&!/^(apull|mdip)$/.test(k):!/[be]/.test(t)&&k!=='cdip'&&k!=='pullup'}
/* one session from what was chosen, or in `no` why these do not go together */
function mixUp(p,s,g){
  const S=s&&goals().find(o=>o.id===s),G=g&&goals().find(o=>o.id===g);let L,no='',why='';
  if(p&&SOLO.test(s))no='Has its own muscles, so it stands alone';
  else if(p==='o:ez'&&(s||g))no='Needs the EZ bar, so it stands alone';
  else if(g&&s==='easy')no='An easy day has no goal but moving';
  else if(g==='strong'&&(W.t==='home'||/^(stand|standbw|travel|busy)$/.test(s)))no='Heavy sets need a bar or machines';
  else if(s==='standbw'&&p&&!/legs|lower/.test(p))no='Needs weights to do this standing';
  if(no)return {no};
  if(p){const used=new Set();L=(SLOTS[p]||[]).map(c=>{const k=c.find(k=>!used.has(k)&&allow(k,s));used.add(k);return k}).filter(Boolean)}else L=[...(S||G).L];
  if(g==='strong')L=L.filter(k=>BIG.has(k)&&/[bmp]/.test(EX[k].k));
  const main={'o:chest':'chest','o:back':'back','g:core':'core','o:core':'core'}[p];
  if(L.length<2||main&&!L.some(k=>groupOf(k)===main))return {no:g==='strong'?'Too few heavy moves for this':s==='standbw'?'Needs weights to do this standing':s==='stand'?'No standing move for this':'Too few moves for this'};
  if(s==='quick')L=L.slice(0,3);if(s==='easy')L=L.slice(0,4);
  if(p&&s==='stand')why=main==='core'?'Standing core work is mostly for the sides of the waist and for holding still.':/push|upper/.test(p)?'No chest move is done standing, so the shoulders do more.':'';
  const rest=p?SLOTS[p].flat().filter((k,i,A)=>allow(k,s)&&A.indexOf(k)===i&&!L.includes(k)&&(k!=='bwsquat'||s==='travel')&&(g!=='strong'||BIG.has(k)&&/[bmp]/.test(EX[k].k))):[];
  return {L,rest:main==='core'||s==='quick'?rest:rest.slice(0,2),why,scheme:s==='easy'?'easy':g==='strong'?'heavy':g==='lean'?'pairs':S&&S.scheme||''};
}
/* the choice as it is kept: the plan, a single list, or a mix */
const packed=({p,s,g})=>(p?1:0)+(s?1:0)+(g?1:0)>1?{k:'x',p,s,g}:p?p==='g:'+queue().up[0]?null:{k:p[0],id:p.slice(2)}:s||g?{k:'o',id:s||g}:null;
const parts=W=>!W||W.k==='u'?{p:'',s:'',g:''}:W.k==='x'?{p:W.p,s:W.s,g:W.g}:W.k==='o'&&isSit(W.id)?{p:'',s:W.id,g:''}:W.k==='o'&&isGoal(W.id)?{p:'',s:'',g:W.id}:{p:W.k+':'+W.id,s:'',g:''};
const sitNow=()=>parts(W.pick).s;
const KITS={busy:'dumbbells',travel:'no equipment',abs:'no equipment',stand:'dumbbells',standbw:'no equipment'},POOL={busy:'db',travel:'none',abs:'none',stand:'stand',standbw:'standbw'};
function build(p){
  if(p&&p.k==='x'&&mixUp(p.p,p.s,p.g).no)return build(packed(p.s?{p:p.p,s:p.s,g:''}:{p:p.p,s:'',g:''}).k==='x'&&!mixUp(p.p,p.s,'').no?{k:'x',p:p.p,s:p.s,g:''}:p.p?{k:p.p[0],id:p.p.slice(2)}:{k:'o',id:p.s||p.g});
  const q=queue(),short=!!p&&/^(quick|abs|standbw)$/.test(p.k==='o'?p.id:p.s||''),M=short&&W.min>30?0:W.min||0;let c=null,more=null; // a quick workout has no long version
  if(p&&p.k==='o'){const o=goals().find(o=>o.id===p.id);if(o){c={id:'o:'+o.id+W.t,title:o.n,sub:o.sub,why:o.m&&sinceM(o.m)<1.5?`You trained ${o.m} in the last day or so. If they are still sore, pick another today.`:o.tip,L:o.L.map(k=>({k})),scheme:o.scheme,kit:o.id==='ez'?'EZ bar':KITS[o.id]};more=poolOf(o.more||(W.t==='home'?{shoulders:['arnold'],core:['bicycle']}:{arms:['ezskull','curl'],ez:['ezup'],shoulders:['arnold'],chest:['cdip'],back:['backext'],core:['bicycle']})[o.id],o.m||{pushcore:'push',pullarms:'pull',sit:'back'}[o.id],POOL[o.id]||W.t)}}
  if(p&&p.k==='x'){const m=mixUp(p.p,p.s,p.g),n=[p.s,p.g].filter(Boolean).map(id=>obj(id)[1]),id=p.p.slice(2),mus=p.p?(p.p[0]==='g'?{upper:'full',lower:'legs'}[id]||id:obj(id)[4]||{pushcore:'push',pullarms:'pull'}[id]):p.s==='sit'?'back':'',tired=/^(chest|back|shoulders|arms|legs|core)$/.test(mus)&&sinceM(mus)<1.5;
    c={id:'x:'+[p.p,p.s,p.g].join('+')+W.t,title:p.p?partName(p.p):n.shift(),sub:n.join(' + '),why:tired?`You trained ${mus} in the last day or so. If they are still sore, pick another today.`:m.why,L:m.L.map(k=>({k})),scheme:m.scheme,kit:KITS[p.s]};more=m.scheme==='easy'?m.rest:[...m.rest,...poolOf([],mus,POOL[p.s]||W.t).filter(k=>allow(k,p.s))]}
  if(p&&p.k==='u'){const u=W.own.find(u=>u.id===p.id);if(u)c={id:'u:'+u.id,own:u,title:u.n,sub:'Your own workout',why:'',L:u.L.filter(x=>EX[x.k]).map(x=>({...x}))}}
  if(!c){const own=p&&p.k==='g'&&NM[p.id],g=own?p.id:q.up[0],on=q.last&&nowNo()-dayNo(q.last.date)<1;c={id:'g:'+g+W.t,g,title:NM[g],sub:GT[g],why:own?'':q.last?(on?'You trained today, so this is for next time.':`Next in your plan, after ${q.k==='full'?'full body':q.k==='core'?'core':q.k} on ${shortDate(q.last.date)}.`):'A good place to start.',L:LIB.prog[W.t][g].map(k=>({k}))};more=poolOf({legs:['bridge'],lower:['bridge'],upper:['lateral']}[g],{upper:'full',lower:'legs'}[g]||g,W.t)}
  /* his own version of a list, kept for this workout at this length, is shown exactly as he left it */
  c.at=M;c.short=short;c.key=c.id+(M?':'+M:'');const my=c.own&&!M?c.own.L:W.cu[c.key];c.edited=!c.own&&!!my||!!(c.own&&M&&my);
  if(my){c.B=[];for(const x of my){if(!EX[x.k])continue;const y={k:x.k,s:x.s||3,p:x.p,rest:restOf(x.k,c.scheme)},l=c.B[c.B.length-1];if(x.p!=null&&l&&l.length===1&&l[0].p===x.p)l.push(y);else c.B.push([y])}c.L=c.B.flat();c.min=c.L.length?Math.max(5,Math.round(secs(c.B)/300)*5):0;return c}
  const e=W.ed[c.id],seen=new Set();if(e)c.edited=true;
  if(e)c.L=c.L.map(x=>e[x.k]!==undefined?(e[x.k]?{k:e[x.k],was:x.k}:null):x).filter(Boolean);
  c.L=c.L.filter(x=>!seen.has(x.k)&&seen.add(x.k));
  c.B=fit(c.L,M,c.scheme,more);const G0=new Set(c.L.map(x=>groupOf(x.k))),other=c.B.flat().some(x=>x.add&&!G0.has(groupOf(x.k)));c.L=c.B.flat();c.min=Math.max(5,Math.round(secs(c.B)/300)*5);
  if(M&&c.min<M-8)c.why=`Complete at about ${c.min} min. ${c.scheme==='easy'?'An easy day stays short.':'More sets of these same moves would add little.'}`;else if(other)c.why='Other muscles fill the time, so none gets too many sets.';if(other&&c.kit==='EZ bar')c.kit+=' and '+TP.find(t=>t[0]===W.t)[1].toLowerCase();
  return c;
}
const current=()=>build(W.pick);
/* a choice and a length of time are for one day. The next day starts from the weekly plan again */
function newDay(){const d=Math.floor(nowNo());if(W.on!==d){W.on=d;W.pick=null;W.min=0;keepW()}}
/* editing: every change writes the whole list */
let editing='';const planList=C=>C.B.flatMap((b,i)=>b.map(x=>b.length>1?{k:x.k,s:x.s,p:i}:{k:x.k,s:x.s}));
function setList(C,L){if(C.own&&!W.min)C.own.L=L;else W.cu[C.key]=L;keepW();workout()}
const each=(e,kg)=>e.k==='d2'?`two dumbbells${half(e)>1?`<br>${num(kg)} kg in all`:''}`:e.k==='d1'?'one dumbbell':/[be]/.test(e.k)?(e.k==='b'&&!kg?'just the bar':'of plates,<br>plus the bar'):'';
/* heavy sets: near 80% of the best single estimated from past sets */
function heavy(k,t){const e=EX[k];if(e.k==='w'||!t.best||!t.best.kg&&e.k!=='b'||t.old)return t;const bar=BAR(e),one=(t.best.kg+bar)*(1+Math.min(t.best.r,15)/30),aim=one*.8-bar;let kg=t.best.kg;while(upFrom(e,kg)<=aim+(e.k==='m'?one*.05:.5)&&kg<400)kg=upFrom(e,kg);const r=Math.max(4,Math.min(8,Math.floor(30*(one/(kg+bar)-1))-1));return {...t,kg,r,why:`About ${Math.round((kg+bar)/one*100)}% of your estimated best single lift. `.trim()}}
function shownW(k,scheme){let t=target(k,W.mode);if(scheme==='heavy')t=heavy(k,t);else if(scheme!=='easy'&&!kitOn()&&trying(k,t)){const x=tryOf(k,t,trying(k,t));if(x)t={...x,tr:trying(k,t)}}const o=W.kg[k],use=o&&o.at===(t.last?t.last.date:'')?o.kg:null;if(/^d/.test(EX[k].k)&&kitOn())t=fitKit(k,t,use);if(scheme==='easy'&&!t.none)t={...t,r:Math.max(6,t.r-3),slow:false,why:'3 reps fewer than usual, so it stays easy.'};if(t.kit)return {...t,own:use!=null};return {...t,kg:use==null?t.kg:use,own:use!=null}}
const HOLD_S=new Set(['plank','carry','sideplank']),goalText=(k,t,n=3)=>t.kit?`${n} × ${HOLD_S.has(k)?'30 s':t.r}${t.kit.how==='side'?' each side':''}, ${wayText(t.kit)}${t.slow?', slow':''}`:HOLD_S.has(k)?`${n} × 30 s${t.kg!=null&&EX[k].k!=='w'?`, ${wt(EX[k],t.kg)}`:''}`:`${n} × ${t.r}${t.kg!=null&&EX[k].k!=='w'?`, ${EX[k].k==='b'&&!t.kg?'bar only':wt(EX[k],t.kg)}`:''}`;
/* ---- a lift that has stopped moving ---- */
/* No new best (more than 1%) in the last three sessions, and the best is at least three weeks old. This is a rule of thumb of this page, not from a study */
let LIFTS=null,liftsOf=null;const liftOf=k=>{if(liftsOf!==wo){liftsOf=wo;LIFTS=lifts()}return LIFTS.find(l=>l.k===k)};
function stuck(k){const l=liftOf(k);if(!l||l.S.length<6)return null;const S=l.S,a=S.slice(0,-3),b=S.slice(-3),top=a.reduce((p,s)=>s.v>=p.v?s:p),end=dayNo(S[S.length-1].date);
  if(nowNo()-end>21||Math.max(...b.map(s=>s.v))>top.v*1.01||Math.max(...b.map(s=>s.v))<top.v*.8)return null;const w=Math.floor((end-dayNo(top.date))/7);return w>=3?{w,top}:null}
/* W.tr = {bench:{m:'reps',at:date of the last session}}: one session done differently. The next logged session ends it */
const trying=(k,t)=>{const x=(W.tr||{})[k];return x&&t.last&&x.at===t.last.date?x.m:''};
function tryOf(k,t,m){const e=EX[k],best=t.best;if(!best||t.old||e.k==='w'||!best.kg&&e.k!=='b')return null;const legs=/^(lunge|split)$/.test(k)&&best.r>=14?2:1,bar=BAR(e),r0=Math.min(20,best.r/legs),one=(best.kg+bar)*(1+r0/30),st=e.k==='d2'?step(e):2.5,
    down=w=>e.k==='m'?[...stack].reverse().find(x=>x<=w+.3)||Math.max(0,num(w)):Math.max(0,num(Math.floor(w/st+.02)*st)),out=(kg,r,why)=>({...t,kg,r:Math.round(r)*legs,why});
  if(m==='easy'){const kg=down((best.kg+bar)*.9-bar);return out(kg,Math.max(6,r0-2),'A lighter session on purpose. Do 2 sets, and stop while you could still do 4 or more.')}
  /* fewer or more reps than usual. Where the steps of a machine are too large for that, the next step up, or a clearly lighter one */
  const big=BIG.has(k),fit=kg=>{const r=Math.floor(30*(one/(kg+bar)-1)+1e-6);return Math.abs(kg-best.kg)<.1||kg===t.kg||r<(big?5:6)||r>24?null:{kg,r:Math.min(20,r)}},c=fit(down(one/(1+(r0>=10?(big?6:8):12)/30)-bar))||fit(upFrom(e,best.kg))||fit(down(one/1.6-bar));if(!c)return null;const {kg,r}=c;
  return out(kg,r,kg<best.kg?'Lighter with more reps than usual, for a change.':'Heavier with fewer reps than usual, for a change. Warm up first.')}
function stuckInfo(k,t,done,swap){const s=stuck(k),a=tryOf(k,t,'reps'),b=tryOf(k,t,'easy'),e=EX[k],go=m=>{W.tr={...(W.tr||{}),[k]:{m,at:t.last.date}};delete W.kg[k];keepW();$('dinfo').close();done()},
    row=(id,n,sub,why)=>`<button class="wx" data-try="${id}"><span><b>${n}</b><small>${sub}</small><small>${why}</small></span><svg class="go" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg></button>`;
  info('No new best lately',`<p>${s?`Your best ${e.n} was ${s.top.r} × ${kgOf(k,s.top.kg)} on ${shortDate(s.top.date)}. `:''}This is normal, and short sleep or eating less can cause it too. Try one of these:</p><div class="rows">${a?row('reps','Change the reps',goalText(k,a),'Best first choice'):''}${swap?row('swap','Swap the exercise','A similar one for a few weeks','If you are bored of it or it feels wrong'):''}${b?row('easy','One lighter session',goalText(k,b,2),'Only if you feel worn out'):''}</div>
    <details class="evi"><summary>What studies say</summary><ul><li><b>Changing the reps.</b> In trained people, varying weight and reps from day to day or week to week gave more strength for the same amount of work. It made no clear difference to muscle size (<a href="https://pubmed.ncbi.nlm.nih.gov/35044672/">Moesgaard et al., 2022</a>).</li><li><b>Swapping.</b> Some planned variety seems to help strength and even growth across a muscle. Changing at random and too often may do the opposite (<a href="https://pubmed.ncbi.nlm.nih.gov/35438660/">Kassiano et al., 2022</a>).</li><li><b>Lighter sessions.</b> Coaches agree on fewer sets and stopping earlier when you feel worn out (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10511399/">Bell et al., 2023</a>), but that is opinion, not a trial. A full week off in the middle of a 9-week plan cost some leg strength and added no muscle (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10809978/">Coleman et al., 2024</a>), so this page never plans one for you.</li><li><b>When this shows.</b> No new best in the last three sessions, with the best at least three weeks old. That is a rule of thumb of this page.</li></ul></details>`);
  $('dinfo').querySelectorAll('[data-try]').forEach(x=>x.onclick=()=>{const m=x.dataset.try;if(m==='swap'){$('dinfo').close();swap()}else go(m)})}
/* ---- weights at home: what there is, and how to make it work ---- */
/* W.kit = {dumbbell:{'7.5':2},kettlebell:{'12':1}}, how many of each weight. Used when the workout is at home */
const kitList=kind=>Object.entries((W.kit||{})[kind]||{}).map(([w,c])=>[+w,c]).filter(x=>x[0]>0&&x[1]>0).sort((a,b)=>a[0]-b[0]),
  kitOn=()=>W.t==='home'&&sitNow()!=='busy'&&!!(kitList('dumbbell').length||kitList('kettlebell').length);
/* a lone weight: one side at a time, or held in both hands. A pair where one weight is usual: one in each hand */
const TWOHAND=new Set('dbrdl lunge thruster'.split(' ')),PAIR=new Set('goblet sumosq split'.split(' ')),KB=new Set('goblet sumosq dbrdl dbrow kbrow split lunge sidebend carry windmill thruster standpress'.split(' ')),HARDER={goblet:'split',sumosq:'split',lunge:'split'};
/* every way to do this exercise with what there is. L is the weight per hand for a pair, else in all */
function waysOf(k){const e=EX[k],O=[];for(const kind of ['dumbbell','kettlebell'])for(const [w,c] of kitList(kind)){const add=(n,how,L)=>O.push({kind,w,n,how,L,cost:({side:.15,hold:.12,pair:.05}[how]||0)+(kind==='kettlebell'&&!KB.has(k)?.12:0)});
    if(e.k==='d2'){if(c>1)add(2,'',w);else if(TWOHAND.has(k))add(1,'hold',w/2);else add(1,'side',w)}else{add(1,'',w);if(c>1&&PAIR.has(k))add(2,'pair',2*w)}}
  return O.sort((a,b)=>a.L-b.L||a.cost-b.cost)}
const wayKg=(e,o)=>+(o.L*(e.k==='d2'?half(e):1)).toFixed(2),wayText=o=>`${o.n===2?'two':'one'} ${num(o.w)} kg${o.kind==='kettlebell'?(o.n===2?' kettlebells':' kettlebell'):''}`;
/* fit the suggestion to what there is. The same effort with another weight means another number of reps (Epley). Up to 30 reps light weights work as well for growth when the set ends
   close to the limit (Lopez 2021, Lasevicius 2022); 30 reps is about half of the best single. Lighter than that, slower reps make the set hard sooner */
function fitKit(k,t,own){
  const e=EX[k],O=waysOf(k);if(!O.length)return t;const near=x=>O.reduce((a,b)=>Math.abs(b.L-x)<Math.abs(a.L-x)-1e-6?b:a);
  if(t.kg==null){const o=own==null?O[0]:near(own/(e.k==='d2'?half(e):1));return {...t,kit:o,kg:wayKg(e,o),why:o===O[0]?'New for you, so this is your lightest. Stop while you could still do 2 or 3 more.':'New for you. Stop while you could still do 2 or 3 more.'}}
  const h=t.kg/(e.k==='d2'?half(e):1),legs=/^(lunge|split)$/.test(k)&&t.r>=14?2:1,r0=t.r/legs,one=h*(1+r0/30),top=legs>1?20:30,rr=o=>Math.abs(o.L/h-1)<.03?r0:Math.floor(30*(one/o.L-1)+1e-6);
  const cost=o=>{const r=rr(o);return Math.abs(Math.log(Math.max(1,r)/r0))+(r<5?2:r>top?1:0)+o.cost},o=own==null?O.reduce((a,b)=>cost(b)<cost(a)-1e-6?b:a):near(own/(e.k==='d2'?half(e):1)),r=rr(o),out={...t,kit:o,kg:wayKg(e,o)};
  if(HOLD_S.has(k)||r===r0&&Math.abs(o.L/h-1)<.03)return out;
  const says=`Your log suggests ${num(h)} kg${e.k==='d2'?' in each hand':''}. `;out.r=Math.max(3,Math.min(top,r))*legs;
  if(r>top){out.slow=true;out.r=legs>1?30:20;out.why=says+'Yours are much lighter, so lower over 3 seconds and pause for 1 where it is hardest. Stop when you could do only 1 more.'}
  else if(r<5){out.big=true;out.why=says+'Yours are much heavier, so swap this one, or do a few careful reps.'}
  else out.why=says+(r>r0?'Yours are lighter, so do more reps. Stop when you could do only 1 more.':'Yours are heavier, so do fewer reps.');
  return out}
/* the choices behind "Your weights" */
function kitRow(){const b=$('wkit'),home=W.t==='home'&&sitNow()!=='busy',txt=kind=>kitList(kind).map(([w,c])=>`${c} × ${num(w)}`).join(', '),d=txt('dumbbell'),q=txt('kettlebell');b.hidden=!home||$('wfit').hidden||/^(travel|abs|standbw)$/.test(sitNow());
  b.querySelector('small').innerHTML=d||q?[d&&`<i>Dumbbells</i> ${d} kg`,q&&`<i>Kettlebells</i> ${q} kg`].filter(Boolean).join('<br>'):'Add your dumbbells and kettlebells, and the workout fits them.'}
let kitKind='dumbbell';
function drawKit(){
  const K=W.kit=W.kit||{},NAME={dumbbell:'Dumbbells',kettlebell:'Kettlebells'},save=()=>{for(const k in W.kg)if(EX[k]&&/^d/.test(EX[k].k))delete W.kg[k];keepW();workout();drawKit()};
  $('kitrows').innerHTML=['dumbbell','kettlebell'].map(kind=>{const L=kitList(kind);return L.length?`<h3>${NAME[kind]}</h3>`+L.map(([w,c])=>`<div class="kitr"><b>${num(w)} kg</b><div class="step"><button data-k="${kind}" data-w="${w}" data-d="-1" aria-label="${c===1?'Remove':'One less'}, ${num(w)} kg">${c===1?'×':'−'}</button><span>${c}</span><button data-k="${kind}" data-w="${w}" data-d="1" aria-label="One more, ${num(w)} kg"${c>3?' disabled':''}>+</button></div></div>`).join(''):''}).join('');
  $('kitrows').querySelectorAll('button').forEach(b=>b.onclick=()=>{const m=K[b.dataset.k],w=b.dataset.w;m[w]=(m[w]||0)+ +b.dataset.d;if(m[w]<1)delete m[w];save()});
  segs('kitkind',[['dumbbell','Dumbbells'],['kettlebell','Kettlebells']],kitKind,k=>{kitKind=k;drawKit()});$('kitin').setAttribute('aria-label',`Weight of your ${kitKind}s in kg`);
  $('kitform').onsubmit=ev=>{ev.preventDefault();const v=($('kitin').value.match(/\d+(?:\.\d+)?/g)||[]).map(Number).filter(x=>x>=.5&&x<=100);if(!v.length){$('kitmsg').textContent='Type a weight in kg, such as 7.5.';return}
    const m=K[kitKind]=K[kitKind]||{};v.forEach(x=>{const w=String(+x.toFixed(2));if(!m[w])m[w]=kitKind==='dumbbell'?2:1});$('kitin').value='';$('kitmsg').textContent='';save();$('kitin').focus()}}
$('wkit').onclick=()=>{drawKit();Sync.note();$('kitmsg').textContent='';show($('dkit'))};
/* warm-up sets of the lift itself. Heavy: 6 at 40% and 6 at 80% of the working weight (a warm-up tested by Ribeiro 2020). Otherwise 3 or 4 at 55% and at 75%, which made
   little difference to sets of 10 in Enes 2025, so they are optional. The bar counts as weight, and a step that would repeat the one before is left out */
function warmOf(k,scheme){const e=EX[k];if(e.k==='w'||HOLD_S.has(k)||scheme==='easy'||!BIG.has(k))return [];const t=shownW(k,scheme),b=BAR(e);if(t.kg==null||t.kg+b<10)return [];
  if(t.kit){const O=waysOf(k).filter(o=>o.n===t.kit.n&&o.how===t.kit.how&&o.L<t.kit.L*.85),out=[];if(O.length&&!t.slow)for(const f of [.55,.75]){const o=O.reduce((a,x)=>Math.abs(x.L-t.kit.L*f)<Math.abs(a.L-t.kit.L*f)?x:a);if(!out.some(x=>x.o===o))out.push({o,kg:o.L,r:4})}return out}
  const st=e.k==='m'?0:step(e),out=[];
  for(const [f,r] of scheme==='heavy'?[[.4,6],[.8,6]]:[[.55,4],[.75,4]]){const want=(t.kg+b)*f-b;let kg;
    if(st)kg=Math.max(0,Math.round(want/st)*st);else{const near=stack.reduce((a,x)=>Math.abs(x-want)<Math.abs(a-want)?x:a,Infinity);kg=Math.abs(near-want)<=want*.15?near:Math.round(want)}
    if(kg>=t.kg||!kg&&!b||out.some(x=>x.kg===kg))continue;out.push({kg,r})}
  return out}
const warmText=(k,scheme)=>{const e=EX[k],L=warmOf(k,scheme);return L.map(x=>`${x.o?wayText(x.o):e.k==='b'&&!x.kg?'bar only':wt(e,x.kg)} × ${x.r}`).join(', ')};
/* which lifts get them: the first big one, or on a heavy day the first big one of each muscle group (Iversen 2021) */
function warmers(C){const seen=new Set(),S=new Set();if(C.scheme==='easy')return S;for(const x of C.L){if(!BIG.has(x.k))continue;const g=C.scheme==='heavy'?groupOf(x.k):'';if(seen.has(g))continue;if(warmOf(x.k,C.scheme).length){S.add(x.k);seen.add(g)}else if(C.scheme!=='heavy')break}return S}
/* what to get before the start, in a few words. The weights stand beside each exercise */
const LYING=new Set('sideplank plank bridge russian bicycle legraise deadbug situp crunch revcrunch pushup'.split(' '));
function needOf(C){const A=[],put=x=>A.includes(x)||A.push(x),later=[],mach=new Set();
  for(const {k} of C.L){const e=EX[k],q=e.eq.join(' '),o=/^d/.test(e.k)&&shownW(k,C.scheme).kit;
    if(e.k==='b')put('barbell');else if(e.k==='e')put('EZ bar');else if(/^d/.test(e.k))put(o?o.kind+'s':/kettlebell/.test(q)?'kettlebells':'dumbbells');
    if(/^(squat|frontsq|military)$/.test(k))later.push('rack');if(/bench/.test(q)&&!/iso-bench/.test(q))later.push('bench');
    if(k==='pullup')later.push('pull-up bar');else if(k==='cdip')later.push('dip bars');else if(/^(pushdown|facepull|glutekick)$/.test(k))later.push('cable');else if(/^[mp]$/.test(e.k)||/^(apull|mdip)$/.test(k))mach.add(k);
    if(LYING.has(k))later.push('mat')}
  if(mach.size)put(mach.size===1?'1 machine':`${mach.size} machines`);later.forEach(put);return A}
const MIN=[['0','Any'],['15','15'],['30','30'],['45','45'],['60','60 min']],setMin=k=>{W.min=+k;keepW();workout()};
const pairText=b=>`One set of each, ${SWAP} s to change over, then rest ${mins(Math.max(...b.map(x=>x.rest)))}.`;
function restRows(C){
  const S=C.B.filter(b=>b.length===1).flat(),two=C.B.some(b=>b.length>1),R=[...new Set(S.map(x=>x.rest))].sort((a,b)=>b-a),mat=C.L.every(x=>MAT.has(x.k)),word={180:'on heavy lifts',120:'on big moves',90:'on smaller moves',60:'on body weight moves'};
  return [['Between reps','No stop. Take about 2 to 4 seconds a rep and lower under control.'],
    ['Between sets',(R.length?(R.length===1?`${mins(R[0])}.`:R.map(r=>`${mins(r)} ${word[r]}`).join(', ')+'.'):'')+(two?`${R.length?' In a superset, ':''}${R.length?'rest':'Rest'} only after both moves.`:'')+(C.scheme==='heavy'?'':' Take longer if the next set would suffer.')],
    ['Between exercises',mat?'About 1 min.':'About 2 min, while you set up the next one.'],
    ['Before the same muscles again','About 48 hours.']];
}
/* the picture on the card: the muscles this list works, lit on his own body. Main muscles count in full, helpers a third */
let hero=null,heroKey='',heroList=null;
function targetsOf(C){const L={};for(const x of C.L)EX[x.k].mu.forEach((m,i)=>{m={Abductors:'Glutes','Hip Flexors':'Core'}[m]||m;L[m]=(L[m]||0)+x.s*(i?.35:1)});const top=Math.max(1,...Object.values(L));for(const m in L)L[m]=Math.min(1,(L[m]/top)**.6);return L}
function heroPic(C){
  heroList=C||heroList;const el=$('wpic'),W0=el.clientWidth,H0=el.clientHeight;if(!heroList||!W0||!H0||!scans.length)return;
  const L=targetsOf(heroList),s=scans[scans.length-1],key=JSON.stringify([L,W0,H0,s.date,s.weight]);if(key===heroKey)return;
  try{hero=hero||MuscleHero()}catch(e){hero=null}if(!hero){el.hidden=!document.getElementById('cv').querySelector('canvas');return}
  heroKey=key;const cv=document.createElement('canvas');hero.draw(cv,W0,H0,{shape:bodyShape(s,true),light:L});
  const old=el.querySelectorAll('canvas');el.append(cv);old.forEach(o=>{o.classList.add('out');setTimeout(()=>o.remove(),360)});
  el.setAttribute('aria-label','Muscles worked: '+(Object.keys(L).sort((a,b)=>L[b]-L[a]).filter(m=>L[m]>.5).map(m=>PLAIN[m]||m.toLowerCase()).join(', ')||'none yet'));
}
new ResizeObserver(()=>heroPic()).observe($('wpic'));
function workout(){
  newDay();
  stackSteps();const C=current(),q=queue();
  // this week
  const today=Math.floor(nowNo()),mon=today-((new Date(today*DAY).getUTCDay()+6)%7),done=[...Array(7)].map((_,i)=>wo.filter(w=>dayNo(w.date)===mon+i&&isStr(w))),n=done.flat().length,D=days();
  $('wweekrow').innerHTML=`<div class="days">${done.map((d,i)=>`<span class="${d.length?'on':''}${mon+i===today?' now':''}"><i>${d.length?'<svg viewBox="0 0 12 12"><path d="M2.8 6.4 5 8.6l4.2-5"/></svg>':''}</i>${'MTWTFSS'[i]}</span>`).join('')}</div><p>${n} of ${D} this week</p><svg class="go" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg>`;$('wweekrow').setAttribute('aria-label',`${n} of ${D} strength sessions done this week. Open your weekly plan`);
  // today's workout
  heroPic(C);
  $('wtitle').textContent=C.title;$('wmeta').textContent=C.L.length?`${C.L.length} exercise${C.L.length===1?'':'s'}, about ${C.min} min${C.own?'':`, ${C.kit||TP.find(t=>t[0]===W.t)[1].toLowerCase()}`}`:'No exercises yet';$('wsub').textContent=C.sub+'.';$('wwhy').textContent=C.why;$('wwhy').hidden=!C.why;$('wneed').hidden=!C.L.length;{const A=needOf(C);$('wneed').innerHTML=A.length?`<b>You need:</b> ${A.map(a=>`<span>${a}</span>`).join(', ')}`:'<b>You need:</b> <span>just some floor space</span>'}
  segs('wmin',C.short?MIN.slice(0,2).concat([['30','30 min']]):MIN,String(C.at),setMin);const fixed=C.kit&&!/^o:ez/.test(C.id)||C.own;$('wfit').hidden=!!(C.own&&!C.own.L.length);$('wtype').hidden=!!fixed;if(!fixed)segs('wtype',TP,W.t,k=>{W.t=k;keepW();workout()});if(W.t!=='home')W.gym=W.t;
  /* the standing workout is the same in both places, but at home it uses the weights that are there */
  if(sitNow()==='stand'){$('wtype').hidden=false;segs('wtype',[['gym','At the gym'],['home','At home']],W.t==='home'?'home':'gym',k=>{W.t=k==='home'?'home':W.gym||'machine';keepW();workout()})}kitRow();
  const first=C.L[0],E=editing===C.key;if(!E)editing='';$('wstart').disabled=!first;$('wstart').onclick=()=>first&&openEx(first,C);$('wcopy').hidden=!first||E;$('wcopy').textContent='Copy plan';$('wcopy').onclick=()=>copyPlan(C);$('wrestd').hidden=!first||E;if(E)$('wstr').hidden=true;else strRow();
  $('wedit').textContent=E?'Done':'Edit';$('wedit').setAttribute('aria-pressed',String(E));$('wedit').onclick=()=>{editing=E?'':C.key;workout()};
  const warm=warmers(C);let at=0;const line=(x,two)=>{const t=shownW(x.k,C.scheme),i=at++;return `<li><button class="wx" data-i="${i}">${pic(x.k)}<span><b>${EX[x.k].n}</b><small>${goalText(x.k,t,x.s)}${two?'':`, rest ${mins(x.rest)}`}</small>${warm.has(x.k)?`<small class="warm"><i>Warm-up${C.scheme==='heavy'?'':' if you like'}:</i> <i>${warmText(x.k,C.scheme)}</i></small>`:''}</span><svg class="go" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg></button></li>`};
  $('wlist').innerHTML=C.B.map(b=>b.length>1?`<li class="pairh"><b>Superset</b> ${pairText(b)}</li>`+b.map(x=>line(x,true)).join(''):line(b[0])).join('')+(C.edited?'<li><button class="lnk" id="wreset">Undo my changes</button></li>':'');
  $('wrest').innerHTML=restRows(C).map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');
  $('wlist').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>openEx(C.L[+b.dataset.i],C));if(E)editList(C);if($('wreset'))$('wreset').onclick=()=>{delete W.ed[C.id];delete W.cu[C.key];keepW();workout()};
  const on=$('onow');on.hidden=!first;on.innerHTML=first?`${pic(first.k)}<span><b>Next workout: ${low1(C.title)}</b><small>${C.L.length} exercise${C.L.length===1?'':'s'}, about ${C.min} min</small></span><svg class="go" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg>`:'';on.onclick=()=>{showTab('workout');$('scroll').scrollTop=0};
  // the weekly plan: what comes after today
  const up=q.up.slice(W.pick?0:1,3);$('wup').innerHTML=up.map((g,i)=>`<button class="wx" data-g="${g}" data-n="${i}">${pic(LIB.prog[W.t][g][0])}<span><b>${NM[g]}</b><small>${W.pick&&!i?'Next in your plan':GT[g]}</small></span><svg class="go" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg></button>`).join('');
  $('wup').querySelectorAll('button').forEach(b=>b.onclick=()=>choose(b.dataset.g===q.up[0]?null:{k:'g',id:b.dataset.g}));
}
/* the list while it is being edited: remove, sets, swap, and a handle to drag */
function editList(C){
  const L=planList(C),ul=$('wlist');
  ul.innerHTML=(C.own?`<li class="ename"><input id="wname" value="${esc(C.own.n)}" maxlength="30" aria-label="Name of your workout" autocomplete="off"></li>`:'')+L.map((x,i)=>`<li class="er" data-r="${i}"><button class="erm" data-rm="${i}" aria-label="Remove ${EX[x.k].n}"><svg viewBox="0 0 12 12"><path d="M3 6h6"/></svg></button>${pic(x.k)}<div><b>${EX[x.k].n}</b><span class="esets"><button data-less="${i}" aria-label="One set less"${x.s<2?' disabled':''}>−</button><i>${x.s} set${x.s===1?'':'s'}</i><button data-more="${i}" aria-label="One set more"${x.s>5?' disabled':''}>+</button><button class="lnk" data-sw="${i}">Swap</button></span></div><button class="egrip" data-g="${i}" aria-label="Move ${EX[x.k].n}. Use the up and down arrow keys"><svg viewBox="0 0 16 16"><path d="M3 6h10M3 10h10"/></svg></button></li>`).join('')
    +`<li class="eadd"><button class="btn ghost big" id="wadd">Add exercise</button></li>`+(C.own?'<li><button class="lnk warn" id="wdel">Delete this workout</button></li>':C.edited?'<li><button class="lnk" id="wreset">Undo my changes</button></li>':'');
  const on=(a,f)=>ul.querySelectorAll(`[data-${a}]`).forEach(b=>b.onclick=()=>f(+b.dataset[a])),put=()=>setList(C,L);
  on('rm',i=>{L.splice(i,1);put()});on('less',i=>{L[i].s--;put()});on('more',i=>{L[i].s++;put()});on('sw',i=>pickEx({swap:L[i].k,sets:L[i].s,have:L.map(x=>x.k),done:k=>{L[i]={...L[i],k};put()}}));
  $('wadd').onclick=()=>pickEx({have:L.map(x=>x.k),add:k=>{L.push({k,s:C.scheme==='easy'?2:3});put()}});
  if(C.own){$('wname').onchange=()=>{C.own.n=$('wname').value.trim()||'My workout';keepW();workout()};$('wdel').onclick=()=>{const b=$('wdel');if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete';return}W.own=W.own.filter(u=>u!==C.own);editing='';choose(null)}}
  const move=(i,j)=>{const [x]=L.splice(i,1);delete x.p;L.splice(j,0,x);put()};
  ul.querySelectorAll('.egrip').forEach(h=>{const i=+h.dataset.g,li=h.closest('li');let y0=0,R=null,to=i;
    h.onkeydown=e=>{const j=i+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0);if(j!==i&&j>=0&&j<L.length){e.preventDefault();move(i,j);const n=ul.querySelector(`[data-g="${j}"]`);if(n)n.focus()}};
    h.onpointerdown=e=>{e.preventDefault();h.setPointerCapture(e.pointerId);y0=e.clientY;R=[...ul.querySelectorAll('.er')];to=i;li.classList.add('lift')};
    h.onpointermove=e=>{if(!R)return;const dy=e.clientY-y0,H=li.offsetHeight;to=Math.max(0,Math.min(R.length-1,i+Math.round(dy/H)));li.style.transform=`translateY(${dy}px)`;R.forEach((r,j)=>{if(r!==li)r.style.transform=j>i&&j<=to?`translateY(${-H}px)`:j<i&&j>=to?`translateY(${H}px)`:''})};
    const up=ok=>{if(!R)return;R.forEach(r=>r.style.transform='');R=null;li.classList.remove('lift');if(ok&&to!==i)move(i,to)};h.onpointerup=()=>up(true);h.onpointercancel=()=>up(false)});
}
function choose(p){W.pick=p;W.on=Math.floor(nowNo());keepW();document.querySelectorAll('#dsheet[open],#dplan[open]').forEach(d=>d.close());workout();$('workout').scrollIntoView({block:'start'})}
/* buttons that already show the same choices are kept, so a switch can glide instead of being rebuilt */
const keepBtns=(el,A,attr,v)=>{const B=[...el.querySelectorAll('button')];if(B.length!==A.length||B.some((b,i)=>Lang.said(b)!==A[i][1]||b.dataset[attr]!==A[i][0]))return false;B.forEach((b,i)=>b.setAttribute('aria-pressed',String(A[i][0]===v)));return true};
const segs=(id,A,v,f)=>{const el=$(id);if(!keepBtns(el,A,'k',v)){el.querySelectorAll('button').forEach(b=>b.remove());el.insertAdjacentHTML('beforeend',A.map(([k,n])=>`<button data-k="${k}" aria-pressed="${k===v}">${n}</button>`).join(''))}el.querySelectorAll('button').forEach(b=>b.onclick=()=>f(b.dataset.k))};
/* dialogs */
addEventListener('keydown',e=>{if(/^(Tab|Arrow)/.test(e.key)&&!/^(INPUT|TEXTAREA)$/.test(e.key==='Tab'?'':e.target.tagName))document.documentElement.classList.add('kb')},true);addEventListener('pointerdown',()=>document.documentElement.classList.remove('kb'),true);
/* the frosted bars lie over the content, so it is padded by their real height */
const bars=d=>{const t=d.querySelector('.dtop,.dh'),f=d.querySelector('.dfoot');if(t.offsetHeight)d.style.setProperty('--dt',t.offsetHeight+'px');d.style.setProperty('--df',(f?f.offsetHeight:0)+'px')};
const barRO=new ResizeObserver(E=>E.forEach(e=>bars(e.target.closest('dialog'))));document.querySelectorAll('.dl>.dh,.dtop,.dfoot').forEach(x=>barRO.observe(x));
document.querySelectorAll('.dl>.db').forEach(x=>x.addEventListener('scroll',()=>x.parentNode.classList.toggle('rolled',x.scrollTop>4),{passive:true}));
const show=d=>{if(!d.open){d.tabIndex=-1;d.showModal();bars(d);d.focus({preventScroll:true})}document.documentElement.style.overflow='hidden'};
document.querySelectorAll('dialog.dl').forEach(d=>{
  const h=d.querySelector('.dh,.fh');let y0=null,dy=0,t0=0;
  if(h){h.addEventListener('pointerdown',e=>{if(e.target.closest('button,input')||innerWidth>=700)return;y0=e.clientY;dy=0;t0=e.timeStamp;h.setPointerCapture(e.pointerId);d.classList.add('drag')});
    h.addEventListener('pointermove',e=>{if(y0===null)return;dy=Math.max(0,e.clientY-y0);d.style.transform=`translateY(${dy}px)`});
    const up=e=>{if(y0===null)return;y0=null;const go=e.type==='pointerup'&&(dy>110||(dy>30&&dy/(e.timeStamp-t0)>.6));d.classList.add('back');d.style.transform=go?'translateY(100%)':'';setTimeout(()=>{d.classList.remove('drag','back');if(go)d.close();d.style.transform=''},go?200:230)};
    h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up)}
  d.addEventListener('click',e=>{if(e.target===d)d.close()});d.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>d.close());
  d.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))document.documentElement.style.overflow='';if(d.id==='dmus'){inDlg=false;openM='';$('musbox').appendChild($('movebox'));closeCard()}if(d.id==='dex'){inDlg=false;$('musbox').appendChild($('movebox'));$('cardslot').innerHTML='';if(!openM)closeCard();workout()}})});
/* find an exercise: by name, muscle, equipment or another common name, with small typos allowed */
const ALSO={pushdown:'tricep rope pushdown push down cable',facepull:'rear delt rope cable upper back posture',glutekick:'cable donkey kick butt',hipthrust:'barbell glute bridge',frontsq:'barbell front rack squat',barcalf:'standing calves',dbbench:'flat chest press db',zottman:'reverse curl forearm biceps',sideplank:'oblique hold',windmill:'oblique standing hip hinge overhead',carry:'farmer walk one hand carry oblique grip standing',thruster:'squat to press squat and press db thruster standing',sidebend:'oblique waist standing',sqcalf:'air squat calves standing no equipment',revlunge:'step back lunge standing no equipment',cossack:'side lunge lateral lunge standing no equipment',hinge1:'single leg rdl balance standing no equipment',ohstand:'overhead tricep extension french press home no bench',ezcurl:'e-z bar ez curl bar bicep curl barbell curl',ezrev:'reverse curl overhand forearm',ezprea:'scott curl bicep preacher bench',ezrevp:'reverse preacher overhand forearm',ezskull:'skullcrusher nose breaker french press lying tricep extension',ezup:'upright row side shoulder',chestpress:'machine press',mincline:'upper chest machine',pecdeck:'butterfly pec fly chest fly',mpress:'overhead press',mtri:'tricep',mdip:'dips',pulldown:'pull down latissimus wide grip',row:'cable machine row',apull:'pullup chin assisted',mrear:'reverse pec deck reverse fly',preacher:'bicep',legpress:'45',legext:'quad extension',legcurl:'hamstring curl',outer:'hip abduction abductor',inner:'hip adduction adductor',mcalf:'calves',mcrunch:'abs sixpack',backext:'hyperextension lower back',bench:'flat chest press',incline:'upper chest',dbpress:'overhead press seated',standpress:'overhead press',military:'overhead press ohp',lateral:'side raise',ohext:'french press tricep',kick:'tricep',cdip:'dips parallel bars',kbrow:'kb',bbrow:'bent-over barbell row',tbar:'landmine',dbrow:'db row',pullup:'pullups chin',rear:'reverse fly bent over',curl:'biceps dumbbell curl',hammer:'neutral grip curl',squat:'barbell squat',deadlift:'conventional dl',sumodl:'wide deadlift',rdl:'rdl stiff leg',dbrdl:'rdl stiff leg',split:'static lunge',lunge:'forward lunge',sumosq:'plie wide squat',goblet:'dumbbell squat',bwsquat:'air squat no equipment',dbcalf:'calves standing',pushup:'pushups press up',bridge:'hip raise',plank:'hold',russian:'twist',bicycle:'bike',legraise:'leg lift lower abs',deadbug:'',situp:'situps',crunch:'abs',revcrunch:'lower abs'};
const TH={chest:'อก',back:'หลัง ปีก',shoulders:'ไหล่',arms:'แขน',legs:'ขา ก้น',core:'ท้อง หน้าท้อง'},NEAR=[[/skull|lying tri/,['ezskull','ohstand']],[/cable (fly|cross)|crossover|dumbbell fly/,['pecdeck']],[/hack|sissy/,['legpress','squat']],[/chin/,['pullup','apull']],[/bulgarian|step up/,['split','lunge']],[/cable crunch/,['mcrunch']],[/good morning|swing/,['rdl']],[/mountain/,['plank']],[/upright|shrug/,['ezup','lateral']]];
const groupOf=k=>{const v=shareOf(EX[k].log[0]);return MK[v.indexOf(Math.max(...v))]},plainWords=t=>String(t).toLowerCase().replace(/-/g,' ').replace(/[^a-z0-9\u0e00-\u0e7f ]/g,'').trim().split(/\s+/).filter(Boolean);
let IDX=null,fGroup='';
const index=()=>IDX||(IDX=ORDER.map(k=>{const e=EX[k],g=groupOf(k);return {k,g,all:[e.n,...e.log,ALSO[k]||''].map(t=>plainWords(t).join(' ')).join(' | '),name:plainWords(e.n),rest:plainWords([e.log.join(' '),ALSO[k]||'',KIND[e.k],Object.values(LIB.prog.home).flat().includes(k)?'home':'',g,TH[g],e.mu.map(m=>m+' '+(PLAIN[m]||'')).join(' ')].join(' ').toLowerCase())}}));
/* one letter wrong, missing or extra */
function near1(a,b){if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;const x=a.slice(i),y=b.slice(i);return x.slice(1)===y.slice(1)||x.slice(1)===y||x===y.slice(1)||x[0]===y[1]&&x[1]===y[0]&&x.slice(2)===y.slice(2)}
const wordScore=(q,W)=>{let s=0;for(const w of W){const v=w===q?4:w.startsWith(q)?3:q.length>2&&w.includes(q)?1.5:q.length>3&&(near1(q,w)||near1(q,w.slice(0,q.length)))?1:0;if(v>s)s=v}return s};
function findEx(text){
  const Q=plainWords(text),joined=Q.join('');
  return index().filter(x=>!fGroup||x.g===fGroup).map((x,i)=>{if(!Q.length){const p=past(x.k)[0];return {k:x.k,s:p?dayNo(p.date):0,i}}
    let s=0;for(const q of Q){const a=wordScore(q,x.name),b=wordScore(q,x.rest);if(!a&&!b){s=-1;break}s+=Math.max(a*3,b)}
    if(s<0&&joined.length>3&&x.name.join('').startsWith(joined))s=8;if(s>0&&Q.length>1&&x.all.includes(Q.join(' ')))s+=12;if(s>0&&x.name[0].startsWith(Q[0]))s+=1.5;return {k:x.k,s,i}}).filter(x=>!Q.length||x.s>0).sort((a,b)=>b.s-a.s||a.i-b.i).map(x=>x.k);
}
/* an exercise that has no animation here: what it trains, from the longer list of names, and the closest ones that do */
const NAME_MU=[['Chest'],['Front Delts','Side Delts'],['Triceps'],['Upper Back','Lats'],['Upper Back'],['Biceps'],['Forearms'],['Quads'],['Glutes'],['Hamstrings'],['Adductors'],['Calves'],['Core'],[],['Lower Back'],['Calves']];
function likeName(text){const m=nameOf(text);if(!m)return null;const w={},put=(s,v)=>[...s].forEach(c=>NAME_MU[letter(c)].forEach((x,i)=>{w[x]=Math.max(w[x]||0,v*(i?.8:1))}));put(m.help,.4);put(m.main,1);if(!Object.keys(w).length)return null;
  const Q=new Set(plainName(text)),len=X=>Math.sqrt(Object.values(X).reduce((s,v)=>s+v*v,0)),s=k=>{const B=muW(k);return Object.keys(B).reduce((t,x)=>t+B[x]*(w[x]||0),0)/(len(B)*len(w))+.12*plainName(EX[k].n).filter(x=>Q.has(x)).length};
  return {mu:Object.keys(w).filter(x=>w[x]>=1),L:[...ORDER].map(k=>[k,s(k)]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0])}}
let picking=null;
/* done on the feet, with nothing to lie or sit on */
const STAND=new Set('thruster sidebend windmill carry zottman sqcalf revlunge cossack hinge1 standpress arnold lateral front dbrow kbrow kick rear curl hammer goblet sumosq lunge split dbrdl bwsquat ohstand'.split(' '));
const atHome=k=>EX[k].eq.every(q=>/^(dumbbell|goblet-dumbbell|kettlebell)$/.test(q))&&!/^(pullup|apull|cdip|mdip|mcalf|tbar)$/.test(k); // no bench, bar or machine
/* what can stand in for an exercise: how much the muscles overlap (the first named counts most), and whether it is the same movement */
const MOVES_LIKE='chestpress bench dbbench pushup mincline incline|mdip cdip|pecdeck|mpress dbpress standpress arnold military|lateral ezup|front|mtri ohext ohstand kick pushdown ezskull|row kbrow bbrow tbar dbrow|pulldown apull pullup|mrear rear facepull|preacher curl hammer ezcurl ezprea zottman|ezrev ezrevp|legpress squat frontsq goblet bwsquat sumosq|split lunge revlunge cossack|legext|legcurl|deadlift sumodl rdl dbrdl hinge1|backext|hipthrust bridge glutekick|inner|outer|mcalf barcalf dbcalf sqcalf|mcrunch situp crunch revcrunch legraise|plank deadbug|russian bicycle|sidebend sideplank windmill carry'.split('|').map(x=>x.split(' ')),
  moveOf=k=>MOVES_LIKE.findIndex(L=>L.includes(k)),kitClass=k=>/^[mp]$/.test(EX[k].k)||/^(apull|mdip)$/.test(k)?'machine':EX[k].k==='w'?'body':'free',CLS=[['machine','Machines'],['free','Free weights'],['body','Body weight']],
  muW=k=>Object.fromEntries(EX[k].mu.map((m,i)=>[m,[1,.5,.35][i]||.25])),
  overlap=(a,b)=>{const A=muW(a),B=muW(b),len=X=>Math.sqrt(Object.values(X).reduce((s,v)=>s+v*v,0));return Object.keys(A).reduce((s,m)=>s+A[m]*(B[m]||0),0)/(len(A)*len(B))};
/* `far`: needs equipment that is not in today's workout, so it comes last */
const likeIt=k=>{const A=ORDER.filter(y=>y!==k&&!picking.have.includes(y)&&!(/^d/.test(EX[y].k)&&kitOn()&&shownW(y,'').big)).map(y=>{const same=moveOf(y)===moveOf(k),o=overlap(k,y),far=!allow(y,sitNow(),true);return {k:y,same,o,far,s:o+(same?.5:0)+Math.min(3,past(y).length)*.03-(far?9:0)}}).sort((a,b)=>b.s-a.s),fit=m=>A.filter(x=>x.same||x.o>=m),L=fit(.55);return L.filter(x=>!x.far).length<3?A.filter(x=>x.same||x.o>=(x.far?.55:.3)):L};
/* the reason it is offered, in a few words */
const swapWhy=(k,x)=>{if(x.same)return 'Similar movement';const A=EX[k].mu,B=EX[x.k].mu,m=A[0]===B[0]?A[0]:A.find(y=>B.includes(y));return `${A[0]===B[0]?'Another way to train':'Also trains'} the ${PLAIN[m]||m.toLowerCase()}`};
let fKit='';
function pickEx(p){picking=p;fKit='';$('fq').value='';fGroup='';drawFind();show($('dfind'));$('ffb').scrollTop=0}
/* written steps for exercises without an animation (data/steps.txt) */
const STEPS=/*STEPS*/{};let stepIdx=null;
function stepsOf(v){if(!stepIdx){stepIdx={};for(const [n,s] of Object.entries(STEPS))for(const x of n.split(';'))stepIdx[plainName(x).join(' ')]=s}return keyOf(v)[0]?null:stepIdx[plainName(v).join(' ')]||null}
function drawFind(){
  const v=$('fq').value.trim(),P=picking,sw=P&&P.swap,S=sw&&!v?likeIt(P.swap):null,has=S&&CLS.filter(c=>S.some(x=>kitClass(x.k)===c[0]));if(S&&fKit&&!has.some(c=>c[0]===fKit))fKit='';const L=S?S.filter(x=>!fKit||kitClass(x.k)===fKit).map(x=>x.k):findEx(v),sch=S&&current().scheme,row=k=>{const p=past(k)[0],x=S&&S.find(y=>y.k===k);return `<button class="wx" data-k="${k}">${pic(k)}<span><b>${EX[k].n}</b><small>${x?`${swapWhy(P.swap,x)}</small><small>${goalText(k,shownW(k,sch),P.sets||3)}</small>`:`${KIND[EX[k].k]}, ${EX[k].mu.slice(0,2).map(m=>PLAIN[m]||m.toLowerCase()).join(' and ')}${p?`. Last done ${shortDate(p.date)}`:''}</small>`}</span>${P?(P.have.includes(k)?'<em class="in">In your list</em>':sw?'':'<svg class="plus" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>'):'<svg class="go" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg>'}</button>`};
  $('fq').placeholder=sw?`Swap ${EX[P.swap].n} for`:P?'Add an exercise':'Name, muscle or equipment';$('dfind').querySelector('.fh .lnk').textContent=P&&P.add?'Done':'Cancel';
  $('fclear').hidden=!v;$('fgroup').hidden=!!S&&has.length<2;$('fgroup').classList.toggle('few',!!S);$('fgroup').setAttribute('aria-label',S?'Equipment':'Muscle group');if(S)segs('fgroup',[['','All'],...has],fKit,k=>{fKit=k;drawFind();$('ffb').scrollTop=0});else segs('fgroup',[['','All'],...MUSCLES.map(m=>[m[0],m[1]])],fGroup,k=>{fGroup=k;drawFind()});
  const like=v&&!L.length&&!fGroup?likeName(v):null,n=NEAR.find(x=>x[0].test(plainWords(v).join(' ')))||like&&[0,like.L];$('fcount').textContent=S?(L.length?`${EX[P.swap].n} trains the ${listOf(EX[P.swap].mu.slice(0,3).map(m=>PLAIN[m]||m.toLowerCase()))}.`:'Nothing works quite the same muscles. Search for any exercise above.'):L.length?(v||fGroup?`${L.length} exercise${L.length===1?'':'s'}`:'Your most recent first'):n?`No animation for “${v}” yet.${like?` It trains the ${listOf(like.mu.slice(0,3).map(m=>PLAIN[m]||m.toLowerCase()))}.`:''} The closest are:`:`Nothing found for “${v}”${fGroup?' in this muscle group. Try All.':'. Try a muscle, such as chest, or the equipment, such as dumbbell.'}`;
  const st=S||P||!v?null:stepsOf(v);if(st&&!L.length&&!n)$('fcount').textContent=`No animation for “${v}” yet.`;
  if(S&&!fKit&&has.length>1){const far=new Set(S.filter(x=>x.far).map(x=>x.k)),near=L.filter(k=>!far.has(k)),top=near.slice(0,3),rest=near.slice(3);$('flist').innerHTML=(top.length?'<h3>Closest</h3>':'')+top.map(row).join('')+has.map(c=>{const A=rest.filter(k=>kitClass(k)===c[0]).slice(0,4);return A.length?`<h3>${c[1]}</h3>`+A.map(row).join(''):''}).join('')+(far.size?'<h3>With other equipment</h3>'+[...far].slice(0,4).map(row).join(''):'')}else $('flist').innerHTML=(st?`<h3>How to do it</h3><ol class="steps">${st.map(x=>`<li>${x}</li>`).join('')}</ol>${L.length||n?`<h3>${L.length?'Exercises':'The closest'}</h3>`:''}`:'')+(L.length?L:n&&!S?n[1]:[]).slice(0,S?12:99).map(row).join('');$('flist').querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=b.dataset.k;$('fq').blur();if(!P)return openEx({k},null);if(P.have.includes(k))return;if(sw){$('dfind').close();P.done(k)}else{P.have.push(k);P.add(k);drawFind()}});
}
$('wfind').onclick=()=>{picking=null;$('fq').value='';fGroup='';drawFind();show($('dfind'));$('ffb').scrollTop=0;$('fq').focus()};
$('fq').oninput=()=>{drawFind();$('ffb').scrollTop=0};$('fq').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('fq').blur()}};$('fclear').onclick=()=>{$('fq').value='';drawFind();$('fq').focus()};
/* choose another workout for today */
const MIXSUB={quick:'Only the three main moves',easy:'Two easy sets of each',lean:'Two moves in turn with little rest'};
let shelf='part';const SHELF=[['part','Body part'],['sit','Situation'],['goal','Goal'],['own','Yours']];
$('wchange').onclick=()=>{
  const q=queue(),D=parts(W.pick);let touched=false;if(!W.pick)D.p='g:'+q.up[0];
  const draw=()=>{segs('wshelf',SHELF,shelf,k=>{shelf=k;draw();$('dsheet').querySelector('.db').scrollTop=0});$('wshelf').querySelectorAll('button').forEach(b=>b.classList.toggle('has',!!{part:D.p,sit:D.s,goal:D.g}[b.dataset.k]));
    const G=goals(),row=(f,v,im,n,sub)=>{const now=D[f]===v,E={...D,[f]:v},two=[E.p,E.s,E.g].filter(Boolean).length>1,no=two&&mixUp(E.p,E.s,E.g).no,m=no?0:v||two||E.p||E.s?build(packed(E)).min:0;
      return `<button class="wx${no?' far':''}" data-f="${f}" data-v="${v}" aria-pressed="${now}">${pic(im)}<span><b>${esc(n)}</b><small>${no||(two&&E.p&&MIXSUB[v]||sub)+(m?`. About ${m} min`:'')}.</small></span>${now?'<svg class="tick" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4 6.6 11.5 12.5 5"/></svg>':''}</button>`};
    const lead={strong:1,lean:2,quick:1,busy:1,easy:0,once:2,pullarms:2},list=(f,pre,A)=>A.map(g=>row(f,pre+g.id,g.L[lead[g.id]||0],g.n,g.sub)).join('');
    $('wrows').innerHTML=shelf==='part'?GR.map(([g,n])=>row('p','g:'+g,LIB.prog[W.t][g][0],n,g===q.up[0]?'Next in your plan':GT[g])).join('')+'<h3>One area</h3>'+list('p','o:',G.filter(g=>!g.sit&&!isGoal(g.id)))
      :shelf==='sit'?list('s','',G.filter(g=>g.sit)):shelf==='goal'?row('g','',LIB.prog[W.t].push[1],'Build muscle','Three sets of each, the usual choice')+['strong','lean'].map(id=>{const o=obj(id);return row('g',id,(o[6][W.t]||o[6].machine)[lead[id]],o[1],o[3])}).join('')
      :W.own.map(u=>`<button class="wx" data-id="${esc(u.id)}">${pic((u.L[0]||{}).k)}<span><b>${esc(u.n)}</b><small>${u.L.length?`${u.L.length} exercise${u.L.length===1?'':'s'}. About ${build({k:'u',id:u.id}).min} min`:'No exercises yet'}.</small></span></button>`).join('')+`<p class="mut" style="margin:14px 0">${W.own.length?'':'Nothing here yet. '}Put your own list together and it stays here.</p><button class="btn ghost big" id="wnew" style="width:100%">Build your own</button>`;
    /* a second tap takes a choice back. A choice that does not go with the others starts over */
    $('wrows').querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{const f=b.dataset.f,v=b.dataset.v,far=b.classList.contains('far');
      if(far){D.p=D.s=D.g='';D[f]=v}else if(D[f]===v&&v)D[f]='';else{if(!touched&&!W.pick&&f!=='p')D.p='';D[f]=v}touched=true;const y=$('dsheet').querySelector('.db').scrollTop;draw();$('dsheet').querySelector('.db').scrollTop=y;const n=$('wrows').querySelector(`[data-f="${f}"][data-v="${v}"]`);if(n)n.focus({preventScroll:true})});
    $('wrows').querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>choose({k:'u',id:b.dataset.id}));
    const c=build(packed(D)),n=[D.p&&partName(D.p),D.s&&obj(D.s)[1],D.g&&obj(D.g)[1]].filter(Boolean),foot=$('dsheet').querySelector('.dfoot');foot.hidden=shelf==='own';
    $('wsum').innerHTML=`<b>${(n.length?n:[c.title]).map((x,i)=>`<span>${esc(x)}</span>`).join(' + ')}</b><small>${c.L.length} exercise${c.L.length===1?'':'s'}, about ${c.min} min</small>`;$('wuse').onclick=()=>choose(packed(D));
    if($('wnew'))$('wnew').onclick=()=>{const u={id:String(Date.now()),n:W.own.length?`My workout ${W.own.length+1}`:'My workout',L:[]};W.own.push(u);W.min=0;editing='u:'+u.id;choose({k:'u',id:u.id});$('wedit').parentNode.scrollIntoView({block:'start'});$('wadd').click()}};
  draw();show($('dsheet'));$('dsheet').querySelector('.db').scrollTop=0;
};
/* the weekly plan and how weights are suggested: set once, seldom touched */
$('wweekrow').onclick=$('wplanb').onclick=()=>{
  const draw=()=>{const q=queue(),d=days(),re=()=>{W.pick=null;keepW();workout();draw()};
    segs('wplan',PL,W.plan,k=>{W.plan=k;re()});segs('wdays',[['2','2 days'],['3','3 days'],['4','4 days']],String(d),k=>{W.days=+k;re()});
    $('wplannote').textContent=W.plan==='ppl'?(d<4?`At ${d} days, each muscle is trained about once a week. Twice is the usual advice, so the other plans fit better.`:'At 4 days, most muscles are trained once or twice a week.'):W.plan==='full'?`Each muscle is trained ${d===2?'twice':d+' times'} a week.`:d===2?'At 2 days, each muscle is trained once a week. Full body suits 2 days better.':'Each muscle is trained twice a week.';
    $('wseq').innerHTML=q.up.map((g,i)=>`<li>${pic(LIB.prog[W.t][g][0])}<span><b>${NM[g]}</b><small>${['Next','Then','After that'][i]}</small></span></li>`).join('');
    segs('wdb2',[['both','Both together'],['each','Each one']],W.db||'both',k=>{setDb(k);workout();draw()});
    segs('wmode',[['up','Improve'],['same','Repeat last']],W.mode,k=>{W.mode=k;keepW();workout();draw()})};
  draw();show($('dplan'));$('dplan').querySelector('.db').scrollTop=0;
};
/* plain text, to enter in another app */
function copyPlan(C){
  const warm=warmers(C);let n=0;const one=x=>{const t=shownW(x.k,C.scheme);return `${++n}. ${EX[x.k].n}: ${goalText(x.k,t,x.s)}${t.kg!=null&&/[be]/.test(EX[x.k].k)&&each(EX[x.k],t.kg)?` (${each(EX[x.k],t.kg).replace('<br>',' ')})`:''}`},txt=`${C.title}, about ${C.min} min\nYou need: ${needOf(C).join(', ')||'just some floor space'}\n`+[...warm].map(k=>`Warm-up for ${EX[k].n}${C.scheme==='heavy'?'':' if you like'}: ${warmText(k,C.scheme)}\n`).join('')+C.B.map(b=>b.length>1?b.map(one).join('\n')+`\n   Superset: ${pairText(b)}`:`${one(b[0])}, rest ${mins(b[0].rest)}`).join('\n')+'\n\n'+restRows(C).map(r=>r.join(': ')).join('\n'),ok=()=>{$('wcopy').textContent='Copied'},old=()=>{const a=document.createElement('textarea');a.value=txt;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();let d=false;try{d=document.execCommand('copy')}catch(e){}a.remove();d?ok():$('wcopy').textContent='Copying is blocked here'};
  try{navigator.clipboard.writeText(txt).then(ok,old)}catch(e){old()}
}
const warmWhy=()=>info('Warm-up sets',`<p>A few lighter sets of the lift itself. The weights are worked out from the weight of your sets, with the bar counted.</p><ul class="plain"><li><b>Heavy sets</b><span>6 reps at 40% and 6 at 80% of the working weight. In 40 trained men this beat 40% alone for the bench press. For the squat, 80% alone did best (Ribeiro et al., 2020).</span></li><li><b>Sets of about 10</b><span>4 reps at 55% and 4 at 75%. In 29 trained lifters these made little or no difference, so skip them if you are short on time (Enes et al., 2025, not yet peer reviewed).</span></li><li><b>General warm-up and stretching</b><span>A review found little support for either before lifting when time is short. Stretch if you want to be more flexible (Iversen et al., 2021).</span></li></ul><p class="mut">Take more if you feel stiff or have had an injury.</p>`);
/* one exercise, with steps through the whole program */
function cardIn(host){inDlg=true;openM='';$('moveseg').hidden=true;$('moveneed').hidden=true;$(host).appendChild($('movebox'));$('movebox').hidden=false}
const DBELL='<svg viewBox="0 0 22 12"><path d="M7 6h8M5.500 1.500v9M16.500 1.500v9M2.500 3.500v5M19.500 3.500v5"/></svg>';
/* what a logged weight of a pair stands for */
const DBS=kg=>[['both',`Two ${+(kg/2).toFixed(2)} kg`],['each',`Two ${num(kg)} kg`]],setDb=v=>{if(v!==(W.db||'both'))for(const k in W.kg)if(EX[k]&&EX[k].k==='d2')delete W.kg[k];W.db=v;keepW()};
function openEx(x,C){
  const k=x.k,e=EX[k];$('dext').textContent=e.n;cardIn('dexb');const look=!C;C=C||{L:[{k}],B:[],id:'look'};$('dex').querySelector('.dfoot').hidden=look;const G=C.L.filter(y=>y.k),at=G.findIndex(y=>y.k===k),N=G.length;$('dexc').textContent=look?'':`${at+1} of ${N}`;$('dexprev').disabled=!at;$('dexprev').onclick=()=>openEx(G[at-1],C);$('dexnext').textContent=at===N-1?'Done':'Next exercise';$('dexnext').onclick=()=>at===N-1?$('dex').close():openEx(G[at+1],C);
  const pr=C.B.find(b=>b.length>1&&b.some(y=>y.k===k)),ns=x.s||3,restLine=pr?`Superset with ${EX[pr.find(y=>y.k!==k).k].n}. ${pairText(pr)}`:`Rest ${mins(x.rest||restOf(k))} between sets.`;
  const warm=look?new Set(BIG.has(k)?[k]:[]):warmers(C);
  const slot=()=>{const t=shownW(k,C.scheme),bw=e.k==='w';
    $('cardslot').innerHTML=`<div class="tgt"><div><b>${HOLD_S.has(k)?ns+' × 30 s':ns+' × '+t.r}</b><small>${bw?'body weight':t.kit?`${t.kit.n===2?'two':'one'} ${t.kit.kind}${t.kit.n===2?'s':''}${{side:'<br>each side in turn',hold:'<br>held in both hands',pair:'<br>one in each hand'}[t.kit.how]||''}`:t.kg==null?(e.k==='d2'?'two dumbbells<br>choose a weight':e.k==='d1'?'one dumbbell<br>choose a weight':'choose a weight'):each(e,t.kg)||'sets × reps'}</small></div>${bw?'':`<div class="step${/^d/.test(e.k)?' dbw':''}"><button data-s="-1" aria-label="Less weight">−</button><label>${t.kit?(t.kit.kind==='dumbbell'?`<i aria-hidden="true">${DBELL.repeat(t.kit.n)}</i>`:''):/^d/.test(e.k)?`<i aria-hidden="true">${DBELL.repeat(+e.k[1])}</i>`:''}<input inputmode="decimal" aria-label="${/^d/.test(e.k)?'Weight of one dumbbell in kg':'Weight in kg'}" value="${t.kit?num(t.kit.w):t.kg==null?'':inHand(e,t.kg)}"${t.kit?' readonly':''} placeholder="–"><span>kg</span></label><button data-s="1" aria-label="More weight">+</button></div>`}</div><p class="why">${t.own?`${t.kit?t.why:'Your own weight.'} <button class="lnk" data-own>Use suggestion</button>`:t.why}${t.tr?' <button class="lnk" data-usual>Use the usual</button>':''}</p>${!t.tr&&!t.kit&&!t.old&&C.scheme!=='heavy'&&C.scheme!=='easy'&&stuck(k)?`<p class="why"><b>No new best for ${stuck(k).w} weeks.</b> <button class="lnk" data-stuck>What to try</button></p>`:''}${t.slow&&HARDER[k]&&!look&&!C.L.some(y=>y.k===HARDER[k])?`<p class="why"><button class="lnk" data-hard>Swap to ${EX[HARDER[k]].n}</button></p>`:''}${warm.has(k)&&warmText(k,C.scheme)?`<p class="why"><b>Warm-up${C.scheme==='heavy'?'':' if you like'}:</b> <span>${warmText(k,C.scheme)}</span>. <button class="lnk" data-warm>Why</button></p>`:''}<p class="why">${restLine}</p>${e.k==='d2'&&t.last&&t.last.kg&&!W.db?`<div class="barq"><span>You logged ${num(t.last.kg)} kg. That was</span><div class="seg" id="wdbs" role="group" aria-label="Dumbbell weights"></div></div>`:''}${look?'<div style="height:14px"></div>':'<p class="acts"><button class="lnk" data-swap>Swap exercise</button><button class="lnk" data-rm>Remove</button></p>'}`;
    const put=v=>{W.kg[k]={kg:v,at:t.last?t.last.date:''};keepW();slot()},Q=s=>$('cardslot').querySelector(s);
    if(t.kit){const O=waysOf(k).filter((o,i,A)=>!i||o.L>A[i-1].L+1e-6),at=O.findIndex(o=>Math.abs(o.L-t.kit.L)<1e-6);$('cardslot').querySelectorAll('[data-s]').forEach(b=>{const o=O[at+ +b.dataset.s];b.disabled=!o;b.onclick=()=>put(wayKg(e,o))})}else $('cardslot').querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>put(t.kg==null?(e.k==='m'?stack[0]||10:step(e)):b.dataset.s==='1'?upFrom(e,t.kg):downFrom(e,t.kg)));
    const i=Q('input');if(i&&!t.kit)i.onchange=()=>{const v=parseFloat(i.value.replace(',','.'));v>=0&&v<=500?put(num(v*half(e))):slot()};
    if(Q('[data-own]'))Q('[data-own]').onclick=()=>{delete W.kg[k];keepW();slot()};if($('wdbs'))segs('wdbs',DBS(t.last.kg),'',v=>{setDb(v);slot()});
    if(Q('[data-warm]'))Q('[data-warm]').onclick=()=>warmWhy();
    if(Q('[data-usual]'))Q('[data-usual]').onclick=()=>{delete W.tr[k];keepW();slot()};
    if(Q('[data-stuck]'))Q('[data-stuck]').onclick=()=>stuckInfo(k,target(k,W.mode),slot,look?null:()=>Q('[data-swap]').click());
    if(look)return;const L=planList(C),i0=L.findIndex(y=>y.k===k);Q('[data-rm]').onclick=()=>{L.splice(i0,1);setList(C,L);$('dex').close()};
    const swapTo=n=>{L[i0]={...L[i0],k:n};setList(C,L);const D=current();openEx(D.L[i0],D)};if(Q('[data-hard]'))Q('[data-hard]').onclick=()=>swapTo(HARDER[k]);
    Q('[data-swap]').onclick=()=>pickEx({swap:k,sets:ns,have:L.map(y=>y.k),done:swapTo})};
  slot();show($('dex'));$('dexb').scrollTop=0;openCard(k);
}

/* ---- the sliding pill: tap a choice, or drag the pill to it ---- */
{
  const BARS='.seg,nav.tabs .wrap',items=b=>[...b.querySelectorAll('button')].filter(x=>x.offsetWidth),chosen=x=>(x.getAttribute('aria-selected')||x.getAttribute('aria-pressed'))==='true';
  const spots=b=>{const y=b.offsetHeight>b.offsetWidth;return {y,L:items(b).map(x=>y?[x.offsetTop,x.offsetHeight]:[x.offsetLeft,x.offsetWidth])}};
  const put=(b,p,s)=>{b.style.setProperty('--p',p+'px');b.style.setProperty('--s',s+'px')};
  const place=(b,still)=>{
    if(!b.isConnected||!b.offsetWidth||hold&&hold.b===b)return;b.style.position='relative';const I=items(b),k=I.findIndex(chosen),{y,L}=spots(b); // positioned before it is measured, so places count from the switch itself
    if(k<0||!y&&I.some(x=>x.offsetTop!==I[0].offsetTop)){b.removeAttribute('data-pill');return} // nothing chosen, or wrapped on two lines
    const ax=y?'y':'x';if(b.dataset.pill!==ax)still=true;if(still)b.classList.add('still');b.dataset.pill=ax;put(b,...L[k]);if(still){void b.offsetWidth;b.classList.remove('still')}};
  let hold=null,mute=0;const seen=new WeakSet(),ro=new ResizeObserver(E=>E.forEach(e=>place(e.target,true)));
  const adopt=r=>r.querySelectorAll(BARS).forEach(b=>{if(!seen.has(b)){seen.add(b);ro.observe(b)}});adopt(document);
  new MutationObserver(M=>{const S=new Set();for(const m of M){if(m.type==='childList'){for(const n of m.addedNodes)if(n.nodeType===1&&n.querySelector){adopt(n);if(n.matches('.seg'))adopt(n.parentNode)}}
    const b=m.target.closest&&m.target.closest(BARS);if(b)S.add(b)}S.forEach(b=>place(b))}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-pressed','aria-selected']});

  const near=h=>{let k=0,d=1e9;h.L.forEach(([a,s],i)=>{const e=Math.abs(a+s/2-h.c);if(e<d){d=e;k=i}});return k};
  const draw=()=>{const h=hold;if(!h)return;h.raf=0;const C=h.L.map(([a,s])=>a+s/2),n=C.length-1;h.c=Math.min(C[n],Math.max(C[0],h.at-h.grab));
    let i=0;while(i<n-1&&h.c>C[i+1])i++;const f=n?(h.c-C[i])/(C[i+1]-C[i]):0,s=n?h.L[i][1]+(h.L[i+1][1]-h.L[i][1])*f:h.L[0][1]; // between two choices the pill takes a length between theirs
    put(h.b,h.c-s/2,s);const k=near(h);if(k!==h.k){h.k=k;h.I.forEach((x,j)=>x.toggleAttribute('data-near',j===k))}};
  const drop=ok=>{const h=hold;if(!h)return;hold=null;cancelAnimationFrame(h.raf);clearTimeout(h.t);if(!h.on)return;
    h.b.classList.remove('drag','held');h.I.forEach(x=>x.removeAttribute('data-near'));mute=performance.now();const x=h.I[h.k];if(ok&&x&&!chosen(x))x.click();place(h.b)};
  document.addEventListener('pointerdown',e=>{if(e.button||hold||!e.isPrimary)return;const b=e.target.closest&&e.target.closest(BARS);if(!b||!b.dataset.pill)return;
    const {y,L}=spots(b),r=b.getBoundingClientRect(),I=items(b),at=y?e.clientY-r.top:e.clientX-r.left,k=I.findIndex(chosen),[a,s]=L[k];
    hold={b,y,L,I,id:e.pointerId,o:y?r.top:r.left,from:at,at,grab:at>=a&&at<=a+s?at-a-s/2:0,k:-1,on:false}});
  document.addEventListener('pointermove',e=>{const h=hold;if(!h||e.pointerId!==h.id)return;h.at=(h.y?e.clientY:e.clientX)-h.o;
    if(!h.on){if(Math.abs(h.at-h.from)<5)return;h.on=true;try{h.b.setPointerCapture(h.id)}catch(_){}h.b.classList.add('drag');
      if(h.grab)h.b.classList.add('held');else h.t=setTimeout(()=>h.b.classList.contains('drag')&&h.b.classList.add('held'),180)} // started beside the pill: it glides to the finger first
    if(!h.raf)h.raf=requestAnimationFrame(draw)});
  document.addEventListener('pointerup',e=>{if(hold&&e.pointerId===hold.id){if(hold.on)draw();drop(true)}});
  document.addEventListener('pointercancel',e=>{if(hold&&e.pointerId===hold.id)drop(false)});
  document.addEventListener('click',e=>{if(e.detail&&performance.now()-mute<350&&e.target.closest&&e.target.closest(BARS)){e.stopPropagation();e.preventDefault()}},true); // the drag already chose
}

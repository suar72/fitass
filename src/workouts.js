/* Workout export (Markdown) -> one row per workout. The Workouts tab uses the same columns, found by header. */
const WCOLS=['Date','Time','Type','Kind','Minutes','Active energy (kcal)','Distance (km)','Strain','Chest sets','Back sets','Shoulder sets','Arm sets','Leg sets','Core sets','Plan','Exercises'];
const WKEYS=['date','time','type','kind','min','kcal','km','strain','chest','back','shoulders','arms','legs','core','plan','log'];
const MUSCLES=[['chest','Chest'],['back','Back'],['shoulders','Shoulders'],['arms','Arms'],['legs','Legs'],['core','Core']];
const kindOf=t=>/strength/i.test(t)?'Strength':/hiit|kickbox|boxing|mixed cardio|jump rope/i.test(t)?'Hard cardio':/core/i.test(t)?'Core':/yoga|pilates|stretch|mobility/i.test(t)?'Mobility':'Easy cardio';
/* warm-up drills and cardio, which are no sets for a muscle */
const DRILL=/stretch|arm circles|mobility|elliptical|torso rotation|body up|downward|high knees|punch/i;
/* the main muscle group of an exercise; null for warm-up drills and moves with no clear group */
function muscleOf(n){
  if(/close grip bench/i.test(n))return 'arms';if(/upright row/i.test(n))return 'shoulders';
  for(const [r,g] of [[DRILL,null],
    [/crunch|plank|sit up|leg raise|russian|side bend|dead bug|hollow|arch hold|knee raise|wood chop|pallof|bird dog/i,'core'],
    [/squat|leg press|lunge|thigh|hip |glute|calf|leg ext|leg curl|butt|deadlift|lateral walk/i,'legs'],[/chest|bench press|pec deck|push up|incline fly/i,'chest'],
    [/row|pull up|pulldown|back ext|pull apart|chin up/i,'back'],[/shoulder|face pull|lateral raise|front raise|rear delt|arnold|military|reverse fly/i,'shoulders'],[/curl|tricep|skull/i,'arms']])if(r.test(n))return g;
  return null;
}
function parseWorkouts(text){
  const out=[],MON={Jan:1,Feb:2,Mar:3,Apr:4,May:5,Jun:6,Jul:7,Aug:8,Sep:9,Oct:10,Nov:11,Dec:12},p2=n=>String(n).padStart(2,'0');let w=null;
  for(const l of text.split(/\r?\n/)){
    if(/^## /.test(l)&&!/past workouts/i.test(l)&&out.length)break;
    let m=l.match(/^- \*\*([A-Z][a-z]{2}) (\d{1,2}), (\d{4}) (\d{1,2}):(\d{2})\*\* · (.+)$/);
    if(m&&MON[m[1]]){
      const f=m[6].split(' · ').map(x=>x.trim());w={date:`${m[3]}-${p2(MON[m[1]])}-${p2(m[2])}`,time:`${p2(m[4])}:${m[5]}`,type:f[0],kind:kindOf(f[0]),min:0,kcal:'',km:'',strain:'',plan:'',log:''};MUSCLES.forEach(([k])=>w[k]=0);
      for(const x of f.slice(1)){let q;
        if(q=x.match(/^(?:(\d+)h )?(\d+)m(?: (\d+)s)?$/))w.min=Math.round(((+q[1]||0)*60+ +q[2]+(+q[3]||0)/60)*10)/10;
        else if(q=x.match(/^([\d,]+) kcal$/))w.kcal=+q[1].replace(/,/g,'');else if(q=x.match(/^([\d.]+) km$/))w.km=+q[1];
        else if(q=x.match(/^strain (\d+)$/))w.strain=+q[1];else if(q=x.match(/^\[(.+)\]$/))w.plan=q[1]}
      out.push(w);continue}
    m=w&&l.match(/^\s+- (.+?): (.+)$/);
    if(m){const n=m[2].split(' · ').filter(s=>/×/.test(s)&&!/\((warmup|cooldown)\)/.test(s)).length,g=muscleOf(m[1]);if(g)w[g]+=n;w.log+=(w.log?'\n':'')+m[1]+': '+m[2]}
  }
  return out;
}
const wId=w=>w.date+' '+w.time+' '+w.type;
const wRow=(w,head)=>head.map(h=>{const i=WCOLS.findIndex(c=>c.toLowerCase()===String(h).trim().toLowerCase());return i<0||w[WKEYS[i]]==null?'':w[WKEYS[i]]});
function rowsToWorkouts(v){
  const head=(v[0]||[]).map(h=>String(h).trim().toLowerCase()),at=WCOLS.map(c=>head.indexOf(c.toLowerCase())),num=new Set(['min','kcal','km','strain',...MUSCLES.map(m=>m[0])]);
  if(at[0]<0||at[1]<0||at[2]<0||at[4]<0)return null;
  return v.slice(1).map(r=>{const w={};WKEYS.forEach((k,i)=>{const s=at[i]<0||r[at[i]]==null?'':String(r[at[i]]).trim();w[k]=num.has(k)?(s===''?0:parseFloat(s.replace(/,/g,''))||0):s});
    w.time=w.time.slice(0,5).replace(/:$/,'').padStart(5,'0');w.kind=w.kind||kindOf(w.type);return w}).filter(w=>/^\d{4}-\d{2}-\d{2}$/.test(w.date)).sort((a,b)=>wId(a)<wId(b)?-1:1);
}
/* The Sets tab: one row a set. Written as the log text the rest of the page reads: 12×20kg, 23s×10kg for a timed set, 12×bw, and 12×bw+58kg
   for body weight with a machine or added weight. It replaces the Exercises cell of the same workout */
function setsToLogs(v){
  const head=(v[0]||[]).map(h=>String(h).trim().toLowerCase()),at=n=>head.findIndex(h=>h.startsWith(n)),c={d:at('date'),t:at('time'),w:at('workout'),i:head.indexOf('set'),e:at('exercise'),q:at('equipment'),k:at('kind'),r:at('reps'),s:at('seconds'),kg:at('weight'),bw:at('body weight')};
  if([c.d,c.t,c.e,c.r].some(i=>i<0))return null;
  const g=(r,i)=>i<0||r[i]==null?'':String(r[i]).trim(),M=new Map(),TAGS={'warm-up':' (warmup)','cool-down':' (cooldown)','drop set':' (drop_set)'};
  v.slice(1).map((r,i)=>[r,parseFloat(g(r,c.i))||i]).sort((a,b)=>a[1]-b[1]).forEach(([r])=>{const n=g(r,c.e);if(!n||!/^\d{4}-\d\d-\d\d$/.test(g(r,c.d)))return;
    const id=g(r,c.d)+' '+g(r,c.t).slice(0,5).replace(/:$/,'').padStart(5,'0')+' '+g(r,c.w),q=g(r,c.q),name=n+(q?` (${q})`:''),reps=parseInt(g(r,c.r)),kg=parseFloat(g(r,c.kg).replace(',','.')),body=g(r,c.bw)!=='';
    if(!M.has(id))M.set(id,new Map());const L=M.get(id);if(!L.has(name))L.set(name,[]);
    L.get(name).push(`${reps>=0?reps:(parseInt(g(r,c.s))||0)+'s'}×${body?'bw'+(kg?`+${kg}kg`:''):kg?kg+'kg':'bw'}${TAGS[g(r,c.k).toLowerCase()]||''}`)});
  return new Map([...M].map(([id,L])=>[id,[...L].map(([n,s])=>n+': '+s.join(' · ')).join('\n')]));
}
const withSets=(W,v)=>{const M=v&&setsToLogs(v);if(M)for(const w of W){const l=M.get(wId(w));if(l)w.log=l}return W};
/* one set of the log text. r reps, s seconds, kg the weight, bw body weight */
const setOf=t=>{const [a,b='']=t.split('×'),timed=/^\d+s$/.test(a);return {r:timed?0:parseInt(a)||0,s:timed?parseInt(a):0,timed,bw:/^bw/.test(b),kg:parseFloat(b.replace(/^bw\+?/,''))||0,drop:/drop/.test(t)}};
if(typeof module!=='undefined')module.exports={WCOLS,setsToLogs,withSets,setOf,wId,parseWorkouts,wRow,rowsToWorkouts};

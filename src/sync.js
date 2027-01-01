/* ---- the same settings on every device ---- */
/* Home weights, own workouts, edited lists and the plan are kept in the page's private store: one document for each person, which nobody else can read. localStorage stays the first copy,
   so everything works offline and in a view without the store. Each setting carries the time of its last change, and the newest one wins */
const SYNC=['kit','own','kg','db','plan','days','mode','ed','cu','tr','sh','fill','mix'],Sync=(()=>{
  const K='fitass-sync-v1',S=Object.assign({at:{},was:{}},store.get(K)||{}),now=k=>JSON.stringify(W[k]===undefined?null:W[k]),START={plan:'"ul"',days:'0',mode:'"up"',fill:'"one"'},empty=(k,j)=>/^(null|\{\}|\[\]|""|\{"dumbbell":\{\}\}|\{"kettlebell":\{\}\}|\{"dumbbell":\{\},"kettlebell":\{\}\})$/.test(j)||START[k]===j;
  let doc=null,ready=false,busy=false,again=false,timer=0,state='off';const keep=()=>store.set(K,S);
  /* set before the first sync: 1 is older than any real change, so it never beats one */
  for(const k of SYNC)if(!S.at[k]){const j=now(k);S.was[k]=j;if(!empty(k,j))S.at[k]=1}keep();
  /* an exercise that this copy of the page does not know is left out, so a list from a newer copy cannot break it */
  const known=v=>Array.isArray(v)?v.filter(x=>!(x&&x.k&&typeof x.k==='string'&&!x.id&&!EX[x.k])).map(known):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,known(x)])):v;
  const right={kit:'o',kg:'o',ed:'o',cu:'o',tr:'o',mix:'o',own:'a'},fits=(k,v)=>right[k]==='a'?Array.isArray(v):right[k]?v&&typeof v==='object'&&!Array.isArray(v):true;
  /* two devices that were both set up before they first met: keep the workouts and weights of both */
  const join=(k,a,b)=>k==='own'?[...b,...a.filter(x=>!b.some(y=>y.id===x.id))]:Object.fromEntries(['dumbbell','kettlebell'].map(t=>[t,{...(a||{})[t],...(b||{})[t]}]));
  function take(d){if(!d||!d.at||!d.v)return false;let hit=false;
    for(const k of SYNC){const t=+d.at[k]||0;if(t<=(S.at[k]||0))continue;let v;try{v=JSON.parse(d.v[k])}catch(e){continue}
      if(v===null&&right[k])v=k==='own'?[]:{};if(!fits(k,v))continue;v=known(v);const both=S.at[k]===1&&(k==='own'||k==='kit');if(both)v=join(k,W[k],v);
      if(v===null)delete W[k];else W[k]=v;S.was[k]=now(k);S.at[k]=both?Date.now():t;hit=true}
    if(hit){keep();store.set('evolt-plan-v1',W);redraw()}return hit}
  const redraw=()=>{if(document.querySelector('dialog[open]'))return setTimeout(redraw,1200);workout()};
  const ahead=d=>SYNC.some(k=>(S.at[k]||0)>(+((d||{}).at||{})[k]||0));
  async function push(){if(!doc||!ready)return;if(busy){again=true;return}busy=true;
    /* the first device to arrive gives its settings a real time, so the next one sees them and joins its own */
    for(const k of SYNC)if(S.at[k]===1)S.at[k]=Date.now();keep();
    try{await doc.set({v:Object.fromEntries(SYNC.map(k=>[k,now(k)])),at:Object.fromEntries(SYNC.map(k=>[k,S.at[k]||0]))});state='on'}catch(e){state='late';clearTimeout(timer);timer=setTimeout(push,30000)}
    busy=false;note();if(again){again=false;push()}}
  const note=()=>{const el=$('kitsync');if(el)el.textContent=state==='on'?'Saved to your account, so your other devices have it too.':state==='late'?'Saved on this device. It will reach your other devices when you are online.':'Kept on this device.'};
  async function start(){
    try{const c=window.claude;if(!c||!c.use)return;const [db,user]=await Promise.all([c.use('db'),c.use('user')]);if(!db||!user)return;const id=await user.id();if(!id)return;
      doc=db.doc('data/users/'+id+'/settings');state='late';note();
      doc.onSnapshot(s=>{const d=s.exists?s.data():null;if(d)take(d);if(s.metadata&&s.metadata.fromCache)return;ready=true;if(ahead(d))push();else{state='on';note()}},()=>{state='off';note()})}catch(e){state='off';note()}}
  return {start,note,mark(){let hit=false;for(const k of SYNC){const j=now(k);if(j!==S.was[k]){S.was[k]=j;S.at[k]=Math.max(Date.now(),(S.at[k]||0)+1);hit=true}}if(hit){keep();clearTimeout(timer);timer=setTimeout(push,700)}}}
})();
Sync.start();

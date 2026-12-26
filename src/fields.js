/* One sheet column per entry: [header, path in the scan object, type]. Columns are matched by header, so their order in the sheet does not matter. */
const FIELDS=(()=>{
  const v=[['Date','date','date'],['Time','time','time'],['Name','name','text?'],['Sex','sex','text?'],['Age','age'],['Height (cm)','height'],['Weight (kg)','weight'],
   ['Body fat (%)','bf.v'],['Body fat mass (kg)','bfm.v'],['Lean body mass (kg)','lbm.v'],['Skeletal muscle mass (kg)','smm.v'],
   ['Subcutaneous fat (kg)','sub.v'],['Visceral fat mass (kg)','vfm.v'],['Visceral fat area (cm²)','vfa.v'],['Visceral fat level','vfl.v'],
   ['Protein (kg)','protein.v'],['Mineral (kg)','mineral.v'],['Total body water (kg)','tbw.v'],['Intracellular fluid (kg)','icf.v'],['Extracellular fluid (kg)','ecf.v'],
   ['BMR (kcal)','bmr'],['TEE (kcal)','tee'],['Bio age','bioAge'],['BWI score','bwi'],['Abdominal circumference (cm)','abd'],['Waist to hip ratio','whr.v']];
  const segs=[['Left arm','la'],['Right arm','ra'],['Torso','tr'],['Left leg','ll'],['Right leg','rl']],kinds=[['lean','lean'],['fat','fat']];
  for(const [kn,k] of kinds)for(const [n,s] of segs)v.push([`${n} ${kn} (kg)`,`seg.${s}.${k}.v`]);
  v.push(['Subcutaneous fat (%)','sub.p'],['Visceral fat (%)','vfm.p'],['Intracellular share (%)','icf.p'],['Extracellular share (%)','ecf.p'],
   ['Recommended kcal low','kcalRec.0'],['Recommended kcal high','kcalRec.1']);
  for(const [n,k] of [['protein','protRec'],['carbs','carbRec'],['fat','fatRec']])v.push([`Recommended ${n} low (g)`,k+'.0'],[`Recommended ${n} high (g)`,k+'.1'],[`Recommended ${n} (% kcal)`,k+'.2']);
  const rng=[['Body fat %','bf'],['Body fat mass','bfm'],['Lean body mass','lbm'],['Skeletal muscle mass','smm'],['Visceral fat area','vfa'],['Protein','protein'],['Mineral','mineral'],['Total body water','tbw'],['Waist to hip ratio','whr']];
  for(const [kn,k] of kinds)for(const [n,s] of segs)rng.push([`${n} ${kn}`,`seg.${s}.${k}`]);
  v.push(['Visceral fat level status','vfl.s','status']);
  for(const [n,p] of rng)v.push([n+' status',p+'.s','status']);
  for(const [n,p] of rng)v.push([n+' range low',p+'.lo'],[n+' range high',p+'.hi']);
  return v.map(([h,p,t])=>({h,p,t:t||'num'}));
})();
const STATUSES=['Optimal','High','Under','Low','Balanced','Over Range'];
const getPath=(o,p)=>p.split('.').reduce((a,k)=>a==null?undefined:a[k],o);
function setPath(o,p,v){const ks=p.split('.');let a=o;ks.forEach((k,i)=>{if(i===ks.length-1)a[k]=v;else{if(a[k]==null)a[k]=/^\d+$/.test(ks[i+1])?[]:{};a=a[k]}})}
const normH=h=>String(h==null?'':h).trim().toLowerCase().replace(/\s+/g,' ');
function scanToRow(s,headers){return headers.map(h=>{const f=FIELDS.find(f=>normH(f.h)===normH(h));const v=f?getPath(s,f.p):undefined;return v==null?'':v})}
/* rows as displayed text -> {scans, problems} */
function rowsToScans(values){
  const head=(values[0]||[]).map(normH),scans=[],problems=[];
  const col=FIELDS.map(f=>head.indexOf(normH(f.h)));
  const lost=FIELDS.filter((f,i)=>col[i]<0&&f.t!=='status'&&f.t!=='text?').map(f=>f.h);
  if(lost.length)return {scans,problems:[`The Scans tab is missing ${lost.length===1?'the column':'these columns:'} ${lost.slice(0,4).join(', ')}${lost.length>4?` and ${lost.length-4} more`:''}.`]};
  values.slice(1).forEach((r,ri)=>{
    if(!r.some(c=>String(c==null?'':c).trim()))return;
    const s={},bad=[];
    FIELDS.forEach((f,i)=>{
      const raw=String(col[i]<0||r[col[i]]==null?'':r[col[i]]).trim();
      if(f.t==='num'){const c=raw.replace(/[,\s%]/g,'').replace('−','-');if(!/^-?\d*\.?\d+$/.test(c))bad.push(f.h);else setPath(s,f.p,parseFloat(c))}
      else if(f.t==='date'){const ok=/^\d{4}-\d{2}-\d{2}$/.test(raw)&&!isNaN(new Date(raw+'T00:00:00Z'));if(ok)s.date=raw;else bad.push('Date (use YYYY-MM-DD)')}
      else if(f.t==='time'){const m=raw.match(/^(\d{1,2}):(\d{2})/);if(m)s.time=m[1].padStart(2,'0')+':'+m[2];else bad.push('Time (use HH:MM)')}
      else if(f.t==='status'){const m=STATUSES.find(x=>x.toLowerCase()===raw.toLowerCase());setPath(s,f.p,m||'')}
      else setPath(s,f.p,raw);
    });
    if(bad.length){problems.push(`Row ${ri+2} is left out. Check ${bad.slice(0,3).join(', ')}${bad.length>3?` and ${bad.length-3} more`:''}.`);return}
    FIELDS.filter(f=>f.t==='status').forEach(f=>{if(getPath(s,f.p))return;const o=getPath(s,f.p.replace(/\.s$/,''));
      o.s=f.p==='vfl.s'?(o.v<=5?'Optimal':o.v<=9?'Balanced':'Over Range'):o.v>o.hi?'High':o.v<o.lo?'Under':'Optimal'});
    scans.push(s);
  });
  scans.sort((a,b)=>(a.date+a.time)<(b.date+b.time)?-1:1);
  return {scans,problems};
}
if(typeof module!=='undefined')module.exports={FIELDS,scanToRow,rowsToScans};

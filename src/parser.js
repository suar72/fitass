function parseEvolt(text){
  const num=s=>parseFloat(s);
  let cur=0;
  function nx(re){const r=new RegExp(re.source,'g');r.lastIndex=cur;const m=r.exec(text);if(!m)throw new Error('Field not found: '+re.source.slice(0,40));cur=r.lastIndex;return m;}
  const RNG=/([\d.]+)\s*%?\s*\/\s*(Optimal|High|Under|Low|Balanced)\s*\[\s*([\d.]+)\s*-\s*([\d.]+)\s*\]/;
  const rng=()=>{const m=nx(RNG);return {v:num(m[1]),s:m[2],lo:num(m[3]),hi:num(m[4])};};
  const PCT=/([\d.]+)\s*\[\s*([\d.]+)\s*%\s*\]/;
  const pct=()=>{const m=nx(PCT);return {v:num(m[1]),p:num(m[2])};};
  const kc=()=>num(nx(/(\d+)\s*kCal/)[1]);
  const d=nx(/(\d{2})-(\d{2})-(\d{4})\s+(\d{2}):(\d{2})/);
  const h=nx(/(\S[^\d]*?)\s+(\d+)\s*cm\s+([\d.]+)\s*kg\s+(\d+)\s+(Male|Female)/);
  const s={date:`${d[3]}-${d[2]}-${d[1]}`,time:`${d[4]}:${d[5]}`,name:h[1].split('\n')[0].trim(),height:num(h[2]),weight:num(h[3]),age:num(h[4]),sex:h[5]};
  s.lbm=rng(); s.bfm=rng();
  const vl=nx(/(\d+)\s*\/\s*(Balanced|Optimal|Over Range|High)/); s.vfl={v:num(vl[1]),s:vl[2]};
  s.smm=rng(); s.sub=pct(); s.icf=pct(); s.bioAge=num(nx(/\b(\d{2,3})\b(?![.\d]|\s*[%\/\[])/)[1]); s.protein=rng(); s.vfm=pct(); s.ecf=pct();
  s.mineral=rng(); s.vfa=rng(); s.bmr=kc(); s.bwi=num(nx(/(\d+\.\d)\b/)[1]); s.tbw=rng(); s.bf=rng(); s.tee=kc();
  s.seg={};
  s.seg.la={lean:rng(),fat:rng()}; s.seg.ra={lean:rng(),fat:rng()};
  s.seg.tr={lean:rng(),fat:rng()};
  s.abd=num(nx(/([\d.]+)\s*cm/)[1]); s.whr=rng();
  s.seg.ll={lean:rng(),fat:rng()}; s.seg.rl={lean:rng(),fat:rng()};
  const k=nx(/(\d+)\s*-\s*(\d+)/); s.kcalRec=[num(k[1]),num(k[2])];
  const mac=()=>{const m=nx(/(\d+)\s*g\s*-\s*(\d+)\s*g\s*\((\d+)%\)/);return [num(m[1]),num(m[2]),num(m[3])];};
  s.protRec=mac(); s.carbRec=mac(); s.fatRec=mac();
  return s;
}
if(typeof module!=='undefined')module.exports={parseEvolt};

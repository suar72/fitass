/* Thai. The app is written in English. This swaps whole sentences on the page for the Thai in data/th/, and keeps
   the English in memory so that it can go back. Numbers and dates are carried over in their order. Whatever has no
   Thai stays in English: names of exercises and workouts, muscles, body composition terms, and the notes on studies. */
const Lang=(()=>{
  const TH=/*TH*/{};
  const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],MONL=['January','February','March','April','May','June','July','August','September','October','November','December'],DAY=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const word={};
  'ม.ค. ก.พ. มี.ค. เม.ย. พ.ค. มิ.ย. ก.ค. ส.ค. ก.ย. ต.ค. พ.ย. ธ.ค.'.split(' ').forEach((t,i)=>word[MON[i]]=t);word.Sept=word.Sep;
  'มกราคม กุมภาพันธ์ มีนาคม เมษายน พฤษภาคม มิถุนายน กรกฎาคม สิงหาคม กันยายน ตุลาคม พฤศจิกายน ธันวาคม'.split(' ').forEach((t,i)=>{if(i!==4)word[MONL[i]]=t});
  'จันทร์ อังคาร พุธ พฤหัสบดี ศุกร์ เสาร์ อาทิตย์'.split(' ').forEach((t,i)=>word[DAY[i]]='วัน'+t);
  'จ. อ. พ. พฤ. ศ. ส. อา.'.split(' ').forEach((t,i)=>word[DAY[i].slice(0,3)]=t);
  const TOK=new RegExp('\\d+(?:[.,:]\\d+)*|\\b(?:'+Object.keys(word).sort((a,b)=>b.length-a.length).join('|')+')\\b','g');
  const norm=s=>s.replace(TOK,'#').replace(/[.]$/,'').toLowerCase(),toks=s=>(s.match(TOK)||[]).map(t=>word[t]||t);
  const D=new Map(Object.entries(TH).map(([k,v])=>[k.replace(/[.]$/,'').toLowerCase(),v]));
  const local=s=>s.replace(TOK,t=>word[t]||t);
  const look=s=>{const v=D.get(norm(s));if(v==null)return null;const t=toks(s);let i=0;return v.replace(/#/g,()=>t[i++]??'')};
  const EQ='Machine|Barbell|Dumbbells?|EZ bar|Body weight|Kettlebells?';
  /* Things that belong in English inside a Thai sentence. */
  const KEEP=new RegExp('^(?:'+EQ+'), [a-z ,]+\\.?$|^[^a-zA-Z]*$|^(?:kg|cm²?|kcal|%|[\\d.,–−+×°/ ]|and)+$');
  const list=s=>s.replace(/\.$/,'').split(/, and |, | and /).map(x=>look(x)||x).join(', ').replace(/, ([^,]*)$/,' และ $1');
  const MUS={'front of the shoulders':'หน้าไหล่','side of the shoulders':'ไหล่ด้านข้าง','back of the shoulders':'ไหล่ด้านหลัง','front of the thighs':'ต้นขาด้านหน้า','back of the thighs':'ต้นขาด้านหลัง',abs:'หน้าท้อง','outer hips':'สะโพกด้านนอก','inner thighs':'ต้นขาด้านใน',chest:'อก',forearms:'ปลายแขน',lats:'ปีก','upper back':'หลังส่วนบน','lower back':'หลังส่วนล่าง',glutes:'ก้น',calves:'น่อง',obliques:'ท้องด้านข้าง',triceps:' triceps',biceps:' biceps'},
    muscles=s=>s.split(/, and |, | and /).map(x=>MUS[x]||' '+x).join(', ').replace(/, ([^,]*)$/,' และ$1').replace(/ {2,}/g,' ');
  const cap=s=>s[0].toUpperCase()+s.slice(1);
  /* The browser cuts Thai with its own dictionary and gets some words wrong. A dot keeps a word whole, a bar allows a break. */
  const WORDS={};
  ('ดัมเบ·ล กระดูก·อก มุม|ขอ·ง ความ·จริง ลำ·ตัว ตัว·เลือก ยืด·ยาว จำ·นว·น| ไข·มัน เหมาะ·สม เป้า·หมาย ความ·หมาย สถาน·ที่ ความ·หนัก ส·ตอ·รี่ เล็ก·น้อย|ห·รือ เล็ก·น้อย น้อย|ห·รือ บัน·ทึก|เซ็·ต|จะ รับ|เซ็·ต|มาก คัด·ลอก หลัก·ฐาน|ว่า|การ หลัก·ฐาน กระ·จาย การ|กระ·จาย ระ·หว่าง ครบ·ถ้วน หลีก·เลี่ยง หน้า·ผาก หน้า·แข้ง หน้า·อก '+
   'ลูก·กลิ้ง ลูก·ศร เส้น·ประ เส้น·ทึบ เส้น·รอบ·วง รอบ·เอว แผ่น·รอง ล่วง·หน้า ปาน·กลาง ขัด·แย้ง คลาด·เคลื่อน ความ·คลาด·เคลื่อน การ·คาด·การณ์ เผา·ผลาญ แร่·ธาตุ คืบ·หน้า ตา·บอ·ลิก บาด·เจ็บ เหล่า·นี้ มุม|เห·ล่า·นี้ กระดูก·สัน·หลัง องค์·ประกอบ คำ·แนะนำ ทาง·เลือก '+
   'งอ|กลับ แล้ว|กลับ ดึง|สะ·บัก ข้าง|หู|เบา หลัง|หู|เบา ไป|ทาง|เท้า จด|หมาย·เลข ข้อ·ศอก ด้าน|ใน|ขา หา|อก กล้าม·เนื้อ กล้าม·เนื้อ|ที่ ฉาก·หลัง แตก·ต่าง ตรวจ·สอบ ผล·ลัพธ์ ครึ่ง·ทาง ทั้ง·คู่ หยุด·ค้าง จับ·คู่ คาด·การณ์ มัก|อยู่ เบา·หวาน ปลอด·ภัย ผิว·หนัง หนึ่ง·อัน สอง·อัน จับ·เวลา ร่าง·กาย ใกล้·เคียง ม้า·นั่ง ต่ำ·สุด วอร์ม·อัป ถอย·หลัง หน้า·ที่ พื้น·ราบ บาร์·โหน เซ็·ต|ละ ที·ละ ข้าง·ละ ท่า·ละ ครั้ง·ละ ลด·ลง|ใน แขน·ขวา แขน·ซ้าย ขา·ขวา ขา·ซ้าย แต่ละ·ส่วน ไม่·เกิน '+
   'น้ำ·หนัก น้ำ·หนัก·ตัว ต้น·ขา ต้น·แขน ข้อ·มือ ข้อ·เท้า ข้อ·ไหล่ หัว·ไหล่ หน้า·ท้อง ส้น·เท้า ปลาย·เท้า นิ้ว·โป้ง งาน·วิจัย เปรียบ·เทียบ แนว·โน้ม ตัว·เอง เต็ม·ที่ เกี่ยว·กับ รูป·ร่าง รูป·แบบ ถูก·ต้อง ต่อ·เนื่อง เริ่ม·ต้น ตรง·ข้าม ค่า·เฉลี่ย หน้า·ตัด ออก·กำลัง·กาย พนัก·พิง สิ้น·สุด ผ่อน·คลาย แข็ง·แรง ราย·ละเอียด แผ่น·ดิน แพร่·หลาย ส่วน·ใหญ่ ก่อน·หน้า จุด·หมุน ทาง·การ·แพทย์ เข็ม·นาฬิกา มุม·มอง เช่น·กัน โดย·ทั่วไป ถัด·ไป ขา|งอ เข่า|งอ เมื่อ|งอ ความ·สูง ความ·ลึก ความ·ยาว ความ·สว่าง เท่า·กับ จุด·กลาง ต้อง|เต·รี·ยม|อะไร เข้ม·งวด โดย·เฉพาะ เคต·เทิล·เบล กระ·ดก นัก·ยก·น้ำ·หนัก ยาง·ยืด ถือ|ดัม·เบล|ด้วย|มือ บาร์|เข้า|หา|เอว ดัม·เบล|อยู่ โฟม·โรล·เลอ·ร์ ข้าม|โรล·เลอ·ร์ แล้ว|กระ·ดก|ข้อ·มือ เวิร์ก·เอา·ต์|นี้ ดัม·เบล|มือ|ละ|ข้าง แนว·ราบ ดึง|สะ·โพก')
    .split(' ').forEach(w=>WORDS[w.replace(/[·|]/g,'')]=w.replace(/·/g,'\u2060').replace(/\|/g,'\u200b'));
  const WR=new RegExp(Object.keys(WORDS).sort((a,b)=>b.length-a.length).join('|'),'g');
  /* Pairs that belong on one line: a number with its unit, and terms such as lean mass; also ๆ with its word. */
  const hold=s=>s.replace(/(ประมาณ|อีก|เมื่อ|พัก|ตั้งแต่|ถึง|วันที่) (?=\d)/g,'$1\u00a0').replace(/ ๆ/g,'\u00a0ๆ').replace(/(\d) (?=[ก-๙])/g,'$1\u00a0').replace(WR,w=>WORDS[w]).replace(/(lean|fat|body|bio) (mass|fat|age)/gi,'$1\u00a0$2');
  const KIT={machines:'เครื่อง','free weights':'free weights',home:'ที่บ้าน','no equipment':'ไม่ใช้อุปกรณ์','EZ bar and machines':'EZ bar และเครื่อง','EZ bar and free weights':'EZ bar และ free weights'};
  const SEG='(?:Torso|Left arm|Right arm|Left leg|Right leg)';
  const PIC='Aurora|Trails|Bloom|Peaks|Island|Canyon|Light';
  const when=(d,h)=>`${{morning:'เช้า',afternoon:'บ่าย',evening:'เย็น',night:'คืน'}[h]}${local(d)}`,parts=s=>s.split(/, | and /).map(x=>look(x.charAt(0).toUpperCase()+x.slice(1))||x).join(', ').replace(/, ([^,]*)$/,' และ $1');
  const PAT=[
    [new RegExp(`^(${PIC}), (.+)$`),(m,a,b)=>`${a}, ${b==='My year'?'ปีของฉัน':local(b)}`],
    [/^(\d+ [A-Z][a-z]+ \d{4}): (.+)$/,(m,a,b)=>`${local(a)}: ${b}`],
    [/^(.+?), index fingers about ([\d.]+) cm apart\.$/,(m,a,b)=>look(a)&&`${look(a)} นิ้วชี้ห่างกันประมาณ ${b} cm`],
    [/^(?:Feet|Foot) seen from above: (.+)$/,(m,a)=>`เท้ามองจากด้านบน: ${list(a)}`],
    [/^Your best (.+) was (.+) on (.+?)\.$/,(m,a,b,c)=>`${a} ที่ดีที่สุดของคุณคือ ${b.replace('bar only','บาร์เปล่า')} เมื่อ ${local(c)}`],[/^No animation for (“.+”) yet\. It trains the (.+)\. The closest are:$/,(m,a,b)=>`ยังไม่มีภาพเคลื่อนไหวของ ${a} ท่านี้ฝึก${muscles(b)} ท่าที่ใกล้เคียงที่สุดคือ:`],
    [/^(.+) trains the (.+)\.$/,(m,a,b)=>`${a} ฝึก${muscles(b)}`],[/^Another way to train the (.+)$/,(m,a)=>`อีกวิธีในการฝึก${muscles(a)}`],[/^Also trains the (.+)$/,(m,a)=>`ได้ฝึก${muscles(a)}`],
    [/^(\d+) exercises?, about (\d+) min(?:, (.+))?$/,(m,a,b,c)=>`${a} ท่า ประมาณ ${b} นาที${c?', '+(KIT[c]||c):''}`],
    [/^(\S+) (morning|afternoon|evening|night)$/,(m,d,h)=>when(d,h)],
    [/^Ready by then: (\d+) more muscles\.$/,(m,n)=>`พร้อมเพิ่มอีก ${n} ส่วนภายในเวลานั้น`],[/^Ready by then: (.+)\.$/,(m,a)=>`พร้อมเพิ่มภายในเวลานั้น: ${parts(a)}`],
    [/^(\d+) of its main muscles likely ready (\S+) (morning|afternoon|evening|night)\.$/,(m,n,d,h)=>`กล้ามเนื้อหลัก ${n} ส่วนน่าจะพร้อม${when(d,h)}`],
    [/^(?!All |Likely )(.+) likely ready (?:by )?(\S+) (morning|afternoon|evening|night)\.$/,(m,a,d,h)=>`${parts(a)} น่าจะพร้อม${when(d,h)}`],
    [/^Mostly ([^.]+)\.?$/,(m,a)=>`เน้น${parts(a)}`.replace(/^เน้น(?=[A-Za-z])/,'เน้น ')],
    [/^(\d+) × bar only$/,(m,a)=>`${a} × บาร์เปล่า`],
    [/^(\d\d:\d\d–\d\d:\d\d), (?:(\d+) h )?(\d+) min((?:, [\d.]+ km)?)((?:, [\d,]+ active kcal)?)$/,(m,a,h,n,k,c)=>`${a}, ${h?h+' ชม. ':''}${n} นาที${k}${c}`],
    [/^Last time, (.+)$/,(m,a)=>`ครั้งล่าสุด ${local(a)}`],
    [/^Next workout: (.+)$/,(m,a)=>`Workout ถัดไป: ${cap(a)}`],
    [/^Swap (.+) for$/,(m,a)=>`เปลี่ยน ${a} เป็น`],[/^Remove (.+)$/,(m,a)=>`นำ ${a} ออก`],[/^Move (.+?)\.?$/,(m,a)=>`ย้าย ${a}`],
    [/^(.+), animated\.$/,(m,a)=>`ภาพเคลื่อนไหว ${a}`],
    [/^(?:Working muscles|Muscles worked): (.+)$/,(m,a)=>`กล้ามเนื้อที่ใช้: ${a}`],
    [/^You trained (.+) in the last day or so\.$/,(m,a)=>`เพิ่งฝึก ${a} ในช่วงหนึ่งวันที่ผ่านมา`],
    [/^Next in your plan, after (.+) on (.+?)\.$/,(m,a,b)=>`ลำดับถัดไปในแผน ต่อจาก ${cap(a)} เมื่อ ${local(b)}`],
    [/^Superset with ([^.]+)\.$/,(m,a)=>`Superset กับ ${a}`],
    [/^How to read (.+)$/,(m,a)=>`วิธีอ่าน ${a}`],[/^Save or share (.+)$/,(m,a)=>`บันทึกหรือแชร์ ${a}`],
    [/^(.+), ([\d.]+) sets a week\.$/,(m,a,b)=>`${a} ${b} เซ็ตต่อสัปดาห์`],
    [/^(.+) ha(?:s|ve) the most room$/,(m,a)=>`${a.replace(' and ',' และ ')} ยังเพิ่มได้มากที่สุด`],
    [/^(.+), ([\d.]+) cm, (\d+) years\.$/,(m,a,b,c)=>`${a}, ${b} cm, ${c} ปี`],
    [/^(\d+ × [\d–]+(?: s)?)( each side)?, (two|one) ([\d.]+) kg( kettlebells?)?(, slow)?(?:, rest (\d+) (min|s))?$/,(m,a,e,b,c,kb,sl,d,f)=>`${a}${e?' ต่อข้าง':''}, ${kb?'kettlebell ':''}${c} kg ${b==='two'?'สองอัน':'หนึ่งอัน'}${sl?', ช้า ๆ':''}${d?`, พัก ${d} ${f==='s'?'วินาที':'นาที'}`:''}`],
    [/^(\d+ × [\d–]+(?: s)?.*), rest (\d+) (min|s)$/,(m,a,b,c)=>`${a}, พัก ${b} ${c==='s'?'วินาที':'นาที'}`],
    [/^Above range: (.+)\.$/,(m,a)=>`เกินเกณฑ์: ${list(a)}`],
    [new RegExp(`^(${SEG}) fat is above range:?$`),(m,a)=>`ไขมัน${look(a)}เกินเกณฑ์`],
    [new RegExp(`^${SEG}(?:,? (?:and )?${SEG})*$`,'i'),m=>list(m)],
    [new RegExp(`^(${SEG}.*) above range$`,'i'),(m,a)=>`${list(a)}เกินเกณฑ์`],
  ];
  const one=s=>{
    let v=look(s);if(v!=null)return v;
    for(const[r,f]of PAT){const m=s.match(r);const x=m&&f(...m);if(x)return x}
    if(/#/.test(s.replace(TOK,'#'))&&/^[#\s–.,:%+−×°/()]*(?:(?:kg|cm²?|kcal)[#\s–.,:%+−×°/()]*)*$/.test(s.replace(TOK,'#')))return local(s);
    return KEEP.test(s)?s:null};
  const memo=new Map();
  /* All of a text or none of it, so that no paragraph is half Thai. */
  const tr=raw=>{
    if(memo.has(raw))return memo.get(raw);
    const m=raw.match(/^(\s*)([\s\S]*?)(\s*)$/),t=m[2].replace(/\s+/g,' ');let v=raw;
    if(/[A-Za-z]/.test(t)){const w=one(t);if(w!=null)v=m[1]+w+m[3];else{const p=t.split(/(?<=[.!?]) (?=[A-Z0-9−+])/).map(one);if(p.length>1&&p.every(x=>x!=null))v=m[1]+p.join(' ')+m[3]}}
    if(v!==raw)v=hold(v);if(memo.size>4000)memo.clear();memo.set(raw,v);return v};
  const OUT='script,style,.evi ul,#dabout .db,[data-en],#wtitle,nav.tabs,#title',ATTR=['aria-label','placeholder','aria-valuetext'];
  const texts=new Map(),attrs=new Map();
  let on=false,mo=null;
  const doText=n=>{const r=texts.get(n);if(r&&r.th===n.data)return;const p=n.parentElement;if(!p||p.closest(OUT))return;const en=n.data,th=tr(en);if(th!==en){texts.set(n,{en,th});n.data=th}else texts.delete(n)};
  const doAttr=(e,a)=>{const v=e.getAttribute(a);if(!v)return;const r=attrs.get(e)||{};if(r[a]&&r[a].th===v)return;const th=tr(v);if(th!==v){r[a]={en:v,th};attrs.set(e,r);e.setAttribute(a,th)}else delete r[a]};
  const walk=el=>{
    if(el.nodeType===3)return doText(el);if(el.nodeType!==1)return;
    const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())doText(n);
    const f=e=>ATTR.forEach(a=>e.hasAttribute(a)&&doAttr(e,a));f(el);el.querySelectorAll('[aria-label],[placeholder]').forEach(f)};
  /* What has left the page is forgotten now and then, so nothing piles up. */
  let k=0;const tidy=()=>{if(++k%200)return;for(const n of texts.keys())if(!n.isConnected)texts.delete(n);for(const e of attrs.keys())if(!e.isConnected)attrs.delete(e)};
  const see=L=>{for(const m of L){if(m.type==='childList')m.addedNodes.forEach(walk);else if(m.type==='characterData')doText(m.target);else doAttr(m.target,m.attributeName)}tidy()};
  const set=v=>{
    v=v==='th';if(v===on)return;on=v;document.documentElement.lang=v?'th':'en-GB';
    if(v){walk(document.body);mo=new MutationObserver(see);mo.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR})}
    else{mo.disconnect();for(const[n,r]of texts)if(n.data===r.th)n.data=r.en;for(const[e,r]of attrs)for(const a in r)if(e.getAttribute(a)===r[a].th)e.setAttribute(a,r[a].en);texts.clear();attrs.clear()}};
  /* The English of an element, for code that compares what a button says. */
  const said=el=>{let s='';const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const r=texts.get(n);s+=r&&r.th===n.data?r.en:n.data}return s};
  return{set,tr,said,hold,get th(){return on}};
})();

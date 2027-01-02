"""Opens the example build and uses it. Needs: pip install playwright && playwright install chromium"""
import functools, http.server, json, pathlib, re, subprocess, sys, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
subprocess.run([sys.executable, str(ROOT / 'build.py')], check=True)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT / 'dist')))
threading.Thread(target=server.serve_forever, daemon=True).start()

# every class the scripts write must still have a style (a clean-up once removed two that were in use)
css = ''.join(re.findall(r'<style>(.*?)</style>', (ROOT / 'src/template.html').read_text(), re.S))
styled = set(re.findall(r'\.([a-zA-Z][\w-]*)', css))
for js in (ROOT / 'src').glob('*.js'):
    used = {c for m in re.findall(r'class="([^"]*)', js.read_text()) for c in re.findall(r'(?<![\w$.{-])[a-z][\w-]*', re.sub(r'\$\{[^}]*\}', ' ', m))}
    assert used <= styled, f'{js.name}: classes without a style, {sorted(used - styled)}'

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    page = browser.new_page(viewport={'width': 390, 'height': 844})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    page.goto(f'http://127.0.0.1:{server.server_port}/index.html')
    page.wait_for_timeout(2500)
    for tab in ['overview', 'body-map', 'workout', 'progress', 'plan']:
        page.click(f'[data-t={tab}]')
        page.wait_for_timeout(900)
        assert page.locator(f'[data-t={tab}]').get_attribute('aria-selected') == 'true', tab
        assert page.evaluate("document.getElementById('scroll').scrollWidth <= innerWidth"), f'{tab} is too wide'
        off = page.evaluate("[...document.querySelectorAll('[data-pill]')].filter(b=>b.offsetWidth).map(b=>{const x=[...b.querySelectorAll('button')].find(x=>[x.getAttribute('aria-selected'),x.getAttribute('aria-pressed')].includes('true'));return Math.abs(x.offsetLeft-parseFloat(b.style.getPropertyValue('--p')))}).filter(d=>d>1)")
        assert not off, f'{tab}: a pill is not on its label, {off}'
        if '--shots' in sys.argv: page.screenshot(path=f'/tmp/fitass-{tab}.png')
    page.click('[data-t=body-map]')
    page.click('#vb [data-v=muscle]')
    assert page.locator('#vb [data-v=muscle]').get_attribute('aria-pressed') == 'true'
    page.click('[data-t=progress]')
    page.evaluate("openReady(dayNo(wo.filter(w=>w.log).pop().date))")
    page.wait_for_function("document.getElementById('pwait').textContent===''")
    assert page.evaluate("pstate.some(x=>x.s==='worked')"), 'the last session should show on the muscle map'
    page.click('#dready [data-x]')
    page.click('#golift')
    page.click('#dlift [data-x]')
    page.click('#pread')
    page.click('#dinfo [data-x]')
    assert page.evaluate("wo.flatMap(lines).every(l=>musOf(l.n).length)"), 'an example exercise has no muscle'
    assert page.evaluate("findEx('ez bar').length") == 6, 'searching "ez bar" should list the six EZ bar moves'
    need = page.evaluate("Object.values(EX).flatMap(e=>[e.id,...e.eq.map(n=>'eq-'+n)])")
    gone = sorted({n for n in need if not (ROOT / 'public/moves' / f'{n}.js').exists()})
    assert not gone, f'exercises without their files: {gone}'
    back = page.evaluate("tab")
    page.evaluate("showTab('workout')")
    page.wait_for_timeout(900)
    look = "(()=>{const c=[...$('wpic').querySelectorAll('canvas:not(.out)')].pop();return c?c.toDataURL():''})()"
    one = page.evaluate(look); page.evaluate("choose({k:'g',id:'legs'})"); page.wait_for_timeout(700); two = page.evaluate(look); page.evaluate("choose(null)"); page.wait_for_timeout(500)
    assert len(one) > 5000 and len(two) > 5000 and one != two, 'the card should show the muscles of its own workout'
    was = page.evaluate("current().L.map(x=>x.k)")
    page.click('#wedit'); page.click('[data-rm="0"]'); page.click('[data-more="0"]'); page.click('#wadd')
    page.click('#flist button:not(:has(.in)) >> nth=0'); page.click('#dfind .fh .lnk'); page.click('#wedit')
    now = page.evaluate("current().L.map(x=>[x.k,x.s])")
    assert len(now) == len(was) and now[0] == [was[1], 4] and now[-1][0] not in was, f'removing, one more set and adding should all stick, {was} {now}'
    page.click('#wreset')
    assert page.evaluate("current().L.map(x=>x.k)") == was, 'undo should bring the list back'
    page.evaluate("()=>{const C=current(),L=planList(C);window.GONE=EX[L[1].k].n;L.splice(1,1);setList(C,L)}")
    assert page.evaluate("$('wnote').textContent.includes('took out')&&$('wnote').textContent.includes(GONE)"), 'a removed exercise should be named above the list'
    page.click('#wreset'); page.click('#wshuf')
    assert page.evaluate("current().L.map(x=>x.k)") != was and 'Shuffled' in page.inner_text('#wnote'), page.evaluate("[current().L.map(x=>x.k).join(),JSON.stringify(W.mix),JSON.stringify(W.pick),W.t,W.min,W.eff,$('wnote').textContent,editing]") + was
    page.click('#wreset'); assert page.evaluate("current().L.map(x=>x.k)") == was and not page.is_visible('#wnote')
    # a shuffle keeps the muscles, the place, the situation and the time
    shuf = page.evaluate("""()=>{const o=[],t0=W.t,m0=W.min,p0=W.pick,gr=c=>[...new Set(c.L.filter(x=>!x.add).map(x=>groupOf(x.k)))].sort().join();for(const t of ['machine','free','home'])for(const p of [...goals().map(g=>({k:'o',id:g.id})),...GR.map(g=>({k:'g',id:g[0]})),{k:'x',p:'g:full',s:'stand',g:''},{k:'x',p:'g:legs',s:'easy',g:''}])for(const m of [0,30,60]){W.t=t;W.min=m;W.pick=p;W.mix={};const a=build(p);for(const n of [1,2,3]){W.mix={[a.mixKey]:n};const c=build(p),s=parts(p).s;if(new Set(c.L.map(x=>x.k)).size!==c.L.length||m&&c.min>m||Math.abs(c.min-a.min)>15||m!==30&&gr(a).split(',').some(g=>!gr(c).includes(g))||c.L.some(x=>!allow(x.k,s)&&!a.L.some(y=>y.k===x.k)))o.push([t,p.id||p.p+p.s,m,n,a.min,c.min,gr(a),gr(c)].join(' '))}}W.mix={};W.t=t0;W.min=m0;W.pick=p0;ALTS={};return o}""")
    assert not shuf, f'shuffled workouts that lost something, {shuf[:5]}'
    page.evaluate("t=>showTab(t)", back); page.wait_for_timeout(900)
    bad = page.evaluate("""()=>{const o=[],t0=W.t,m0=W.min;for(const t of ['machine','free','home'])for(const m of [0,15,30,45,60]){W.t=t;W.min=m;for(const p of [...goals().map(g=>({k:'o',id:g.id})),...GR.map(g=>({k:'g',id:g[0]}))]){const c=build(p);if(!c.L.length||m&&c.min>m||c.L.some(x=>!x.rest||!x.s)||new Set(c.L.map(x=>x.k)).size!==c.L.length)o.push([t,m,p.id].join(' '))}}W.t=t0;W.min=m0;return o}""")
    assert not bad, f'workouts that miss their time, rest or list: {bad}'
    said = page.evaluate("[['A',['0×14.0kg']],['Plank',['0×bw','0×bw']],['B',['10×bw','12×bw']],['C',['8×20.0kg','0×20.0kg']]].map(([n,sets])=>setsText({n,sets}))")
    assert said == ['1 set at 14 kg, reps not logged', '2 sets, body weight, time not logged', '10, 12 reps, body weight', '8\xa0×\xa020\xa0kg, and 1 more set at 20 kg, reps not logged'], said
    # a session for one muscle alone may have more sets of it
    same = page.evaluate("""()=>{const o=[],t0=W.t,m0=W.min,CAPS={chest:16,back:20,shoulders:16,arms:16,legs:24,core:16};for(const t of ['machine','free','home'])for(const p of [...goals().map(g=>({k:'o',id:g.id})),...GR.map(g=>({k:'g',id:g[0]}))]){let was='';for(const m of [15,30,45,60]){W.t=t;W.min=m;const c=build(p),now=c.B.flat().map(x=>x.k+x.s).join(' '),n={};if(now===was&&!c.short&&!/^Complete/.test(c.why))o.push([t,p.id,m,'same as the shorter one'].join(' '));was=now;c.L.forEach(x=>{const g=groupOf(x.k);n[g]=(n[g]||0)+x.s});for(const g in n)if(m>=45&&n[g]>(new Set(c.L.filter(x=>!x.end).map(x=>groupOf(x.k))).size===1&&{core:24,arms:18,shoulders:18}[g]||CAPS[g]))o.push([t,p.id,m,g,n[g]].join(' '))}}W.t=t0;W.min=m0;return o}""")
    assert not same, f'more time should give a different session, without piling sets on one muscle: {same}'
    bench = page.evaluate("""()=>{const o=new Set(),t0=W.t,m0=W.min;W.t='home';for(const m of [0,15,30,45,60])for(const p of [...goals().map(g=>({k:'o',id:g.id})),...GR.map(g=>({k:'g',id:g[0]}))]){W.min=m;build(p).L.forEach(x=>atHome(x.k)||o.add(p.id+' '+x.k))}W.t=t0;W.min=m0;return [...o]}""")
    assert not bench, f'home workouts should need no bench, bar or machine: {bench}'
    lying = page.evaluate("""()=>{const o=new Set(),t0=W.t,m0=W.min;for(const t of ['machine','free','home'])for(const m of [0,15,30,45,60])for(const id of ['stand','standbw']){W.t=t;W.min=m;build({k:'o',id}).L.forEach(x=>STAND.has(x.k)&&(id==='stand'||EX[x.k].k==='w')||o.add(id+' '+x.k))}W.t=t0;W.min=m0;return [...o]}""")
    assert not lying, f'standing workouts should stay on the feet: {lying}'
    odd = page.evaluate("""()=>{const o=[],t0=W.t,m0=W.min;for(const t of ['machine','free','home'])for(const p of ['',...Object.keys(SLOTS),'o:ez'])for(const s of ['',...LIB.obj.filter(x=>isSit(x[0])).map(x=>x[0])])for(const g of ['','strong','lean']){W.t=t;if([p,s,g].filter(Boolean).length<2||mixUp(p,s,g).no)continue;for(const m of [0,15,30,45,60]){W.min=m;const c=build({k:'x',p,s,g});if(c.id[0]!=='x'||m&&c.min>m||c.L.length<2&&m!==15||new Set(c.L.map(x=>x.k)).size!==c.L.length||p&&c.L.some(x=>!allow(x.k,s))||/:core$/.test(p)&&!m&&groupOf(c.L[0].k)!=='core')o.push([t,p,s,g,m].join(' '))}}W.t=t0;W.min=m0;return o}""")
    assert not odd, f'combined workouts that break their own choices: {odd}'
    back2 = page.evaluate("tab"); page.evaluate("showTab('workout')")
    page.click('#wchange'); page.click("[data-v='g:core']"); page.click('#wshelf [data-k=sit]'); page.click('[data-v=stand]'); page.click('#wuse')
    assert page.evaluate("current().title+'|'+current().sub+'|'+current().L.every(x=>STAND.has(x.k)&&groupOf(x.k)==='core')") == 'Core|All standing|true', 'body part and situation should go together'
    page.evaluate("choose(null)"); page.evaluate("t=>showTab(t)", back2); page.wait_for_timeout(500)
    two = page.evaluate("(()=>{const d=W.db,k={...W.kg};W.kg={};delete W.db;const a=wt(EX.standpress,15),n=upFrom(EX.standpress,15);setDb('each');const b=wt(EX.standpress,15),m=upFrom(EX.standpress,15),o=wt(EX.goblet,15);W.db=d;W.kg=k;keepW();return [a,n,b,m,o]})()")
    assert two == ['two 7.5 kg', 20, 'two 15 kg', 17.5, 'one 15 kg'], f'one dumbbell and two should not look the same: {two}'
    read = page.evaluate("""()=>{const keep=wo,day=n=>dayStr(Math.floor(nowNo())-n),W1=(n,log)=>({date:day(n),time:'10:00',type:'Strength',kind:'Strength',min:40,log});
      wo=[W1(30,'Bench Press: 12×40.0kg · 12×40.0kg'),W1(20,'Bench Press: 12×20.0kg · 5×20.0kg · 12×20.0kg'),W1(10,'Bench Press: 12×bw · 0×10.0kg'),W1(5,'Bench Press: 80×60.0kg\\nBicep Curl (EZ Bar): 12×12.5kg\\nSquat (Smith Machine): 12×30.0kg\\nShoulder Press (Machine): 12×25.0kg')];
      const t=target('bench'),r=[past('bench').map(p=>p.sets.length+':'+p.n).join(),t.best.kg,t.best.r,past('ezcurl').length,past('curl').length,past('squat').length,past('mpress').length,past('dbpress').length,muscleOf('Bicep Curl (EZ Bar)')];wo=keep;return r}""")
    assert read == ['1:0,2:1,3:3,2:2', 20, 12, 1, 0, 0, 1, 0, 'arms'], f'the log is read wrongly: {read}'
    core = page.evaluate("""()=>{const c=(o,n)=>({kind:'Core',core:n,...o});
      return [isStr(c({legs:4,chest:4},12)),isStr(c({legs:3},12)),isStr(c({},15)),kindName({log:'Goblet Squat: 10×10kg · 10×10kg · 10×10kg\\nLunge: 10×10kg · 10×10kg · 10×10kg\\nRomanian Deadlift: 10×10kg · 10×10kg · 10×10kg\\nShoulder Press: 10×10kg · 10×10kg · 10×10kg\\nPlank: 30s×bw · 30s×bw · 30s×bw'})]}""")
    assert core == [True, False, False, 'legs'], f'a core session with other muscles counts as strength, and mostly legs is legs, {core}'
    eff = page.evaluate("""()=>{const keep=wo,w0=JSON.stringify(W),out={};wo=[{date:dayStr(Math.floor(nowNo())-3),time:'10:00',type:'Strength',kind:'Strength',min:40,log:'Goblet Squat (Kettlebell): 20×10kg · 20×10kg · 20×10kg\\nShoulder Press (Dumbbell): 27×20kg · 27×20kg · 27×20kg\\nCrunch: 20×bw · 20×bw\\nPlank: 30s×bw · 30s×bw'}];
      W.t='home';W.db='both';W.kit={dumbbell:{'10':2}};W.kg={};W.tr={};W.pick={k:'g',id:'core'};W.on=Math.floor(nowNo());W.min=60;W.fill='one';
      for(const m of ['easy','same','up']){W.eff=m==='easy'?m:'';W.mode=m==='easy'?'up':m;out[m]=['goblet','standpress','crunch','plank'].map(k=>{const t=shownW(k,'');return k==='plank'?t.sec:t.r})}
      W.eff='';const c=build(W.pick);out.only=c.L.every(x=>groupOf(x.k)==='core')&&c.L.length>5&&c.L.reduce((a,x)=>a+x.s,0)<=24;W.fill='all';out.all=build(W.pick).L.some(x=>groupOf(x.k)!=='core');
      W.fill='one';W.mode='same';out.len=[];for(const t of ['machine','free','home']){W.t=t;for(const id of ['push','pull','legs','upper','lower','full','core','o:chest','o:back','o:shoulders','o:arms']){const p=id[1]===':'?{k:'o',id:id.slice(2)}:{k:'g',id},L=[30,45,60].map(m=>{W.min=m;return build(p).L.map(x=>x.k+x.s).join()});if(new Set(L).size<3)out.len.push(t+' '+id)}}W.t='home';W.min=45;W.pick={k:'o',id:'abs'};out.short=lengths(build(W.pick)).map(a=>a[0]);W.pick={k:'g',id:'core'};W.min=60;out.upper=build({k:'g',id:'upper'}).L.every(x=>groupOf(x.k)!=='legs');W.fill='all';W.eff='easy';const e=build(W.pick);out.keep=planList(e).every(x=>x.s===3||x.s===4)&&e.L.every(x=>x.s<4);out.fresh=lastLine('situp',shownW('situp',''),3);
      const old=JSON.parse(w0);for(const k in W)delete W[k];Object.assign(W,old);wo=keep;keepW();workout();return out}""")
    assert eff['same'] == [20, 27, 20, 30] and eff['up'] == [22, 30, 22, 35] and eff['easy'] == [15, 20, 15, 25], f'same repeats the last session, harder is never less, lighter is less, {eff}'
    assert eff['only'] and eff['upper'] and eff['all'] and eff['keep'] and eff['fresh'].startswith('New for you'), f'core stays core unless other muscles are asked for, {eff}'
    assert not eff['len'] and eff['short'] == ['0', '15', '30'], f"30, 45 and 60 minutes should each give another workout, {eff['len']} {eff['short']}"
    # the timer, on a real clock: fewer reps, rest, a hold that ends by itself, a superset, and the log
    was_tab = page.evaluate('tab')
    page.evaluate("""()=>{W.mute=true;W.pick={k:'u',id:'t'};W.on=Math.floor(nowNo());W.min=0;W.eff='';W.own.push({id:'t',n:'Timer test',L:[{k:'crunch',s:2},{k:'plank',s:1},{k:'sideplank',s:1},{k:'goblet',s:1,p:7},{k:'curl',s:1,p:7}]});for(const k of ['goblet','curl'])W.kg[k]={kg:k==='curl'?20:10,at:(t=>t.last?t.last.date:'')(target(k,'up'))};W.t='free';W.db='both';showTab('workout');workout()}""")
    page.click('#wstart'); first = int(page.inner_text('#tmr b')); page.click('#tmr [data-d="-1"]'); page.click('#tmr [data-d="-1"]'); page.click('#tmgo')
    assert page.inner_text('#tmb') in ('1:00', '0:59') and 'set 2 of 2' in page.inner_text('#tms'), page.inner_text('#tm')
    page.click('#tmadd'); assert page.inner_text('#tmb').startswith('1:1'), page.inner_text('#tmb')
    page.click('#tmgo'); assert int(page.inner_text('#tmr b')) == first - 2, 'fewer reps should carry on to the next set'
    page.click('#tmgo'); page.wait_for_timeout(300); assert page.inner_text('#dext') == 'Plank', 'the next exercise should open by itself'
    page.click('#tmu'); page.wait_for_timeout(300); assert page.inner_text('#dext') == 'Crunch' and page.inner_text('#tmb') == 'Set 2 of 2', 'undo goes back'
    page.click('#tmgo'); page.click('#tmgo')
    for _ in range(12): page.click('#tmr [data-d="-1"]')
    assert page.inner_text('#tmr b') == '5'
    page.click('#tmgo'); page.wait_for_timeout(1000); assert page.inner_text('#tms') == 'Get into position'
    page.wait_for_timeout(3000); assert page.inner_text('#tms').startswith('Hold'), page.inner_text('#tm')
    page.wait_for_timeout(5200); assert page.inner_text('#dext') == 'Side Plank', page.inner_text('#dext')
    page.click('#tmgo')
    for _ in range(12): page.click('#tmr [data-d="-1"]')
    page.click('#tmgo'); page.wait_for_timeout(8700); assert page.inner_text('#tms') == 'Swap sides', page.inner_text('#tm')
    page.evaluate("$('dex').close()"); page.wait_for_timeout(300); assert page.is_visible('#tmini'), 'a running timer stays in view'
    page.click('#tmini'); page.wait_for_timeout(10500); assert page.inner_text('#dext') == page.evaluate("EX.goblet.n"), page.inner_text('#dext')
    page.click('#tmgo'); page.click('#tmgo'); page.wait_for_timeout(300); assert 'Change over' in page.inner_text('#tms'), 'a superset goes to its partner'
    page.click('#tmgo'); page.click('#tmgo'); assert page.inner_text('#tmb') == 'Workout done', page.inner_text('#tm')
    page.click('#tmgo'); log = page.inner_text('.wlogt')
    assert f'Crunch (Bodyweight): {first-2}, {first-2} reps' in log and 'Plank (Bodyweight): 5 s hold' in log and 'each side): 5 s hold' in log and '× 10 kg' in log and '× 2 × 10 kg' in log and '6 sets' in log, log
    page.click('#logdel'); page.click('#logdel'); page.wait_for_timeout(300); assert not page.is_visible('#wlog') and page.evaluate("Timer.log()") == ''
    page.evaluate("W.own=W.own.filter(u=>u.id!=='t');W.pick=null;W.kg={};W.t='machine';delete W.mute;keepW();workout()"); page.evaluate('t=>showTab(t)', was_tab); page.wait_for_timeout(600)
    sets = page.evaluate("""()=>{const v=[['Date','Time','Workout','Set','Exercise','Equipment','Kind','Reps','Seconds','Weight (kg)','Body weight (kg)','As exported'],
      ['2026-03-02','9:05','Strength','2','Pull Up','','Working','8','','40','70',''],['2026-03-02','9:05','Strength','1','Plank','','Warm-up','','30','','',''],['2026-03-02','9:05','Strength','3','Curl','EZ bar','Drop set','10','','12.5','','']];
      const W1=withSets([{date:'2026-03-02',time:'09:05',type:'Strength',log:'old'},{date:'2026-03-03',time:'09:05',type:'Strength',log:'kept'}],v);
      return [W1[0].log,W1[1].log,setOf('8×bw+40kg').kg,setOf('30s×bw').s,setOf('12×20.0kg').r,setsText({n:'Pull Up',sets:['8×bw+40kg']}),setsText({n:'Plank',sets:['30s×bw']})]}""")
    assert sets == ['Plank: 30s×bw (warmup)\nPull Up: 8×bw+40kg\nCurl (EZ bar): 10×12.5kg (drop_set)', 'kept', 40, 30, 12, '8\xa0×\xa040\xa0kg (machine setting)', '30\xa0s'], f'the Sets tab is read wrongly: {sets}'
    warm = page.evaluate("""()=>{const keep=wo,kg={...W.kg};W.kg={};wo=[{date:dayStr(Math.floor(nowNo())-5),time:'10:00',type:'Strength',kind:'Strength',min:40,log:'Bench Press (Barbell): 10×20kg · 10×20kg\\nDumbbell Row: 12×20kg · 12×20kg'}];
      const L=k=>({L:k.map(k=>({k})),scheme:''}),r=[warmText('bench',''),warmText('dbrow',''),warmText('plank',''),[...warmers(L(['bench','dbrow']))].join(),[...warmers({...L(['bench','dbrow']),scheme:'heavy'})].join(),needOf(L(['bench','dbrow','sideplank','pushdown'])).join(),needOf(L(['revlunge'])).length];wo=keep;W.kg=kg;return r}""")
    assert warm[2:] == ['', 'bench', 'bench,dbrow', 'barbell,dumbbells,bench,mat,cable', 0] and warm[0] == '2.5 kg × 4, 10 kg × 4' and warm[1] == 'two 5 kg × 4, two 7.5 kg × 4', f'the warm-up or the list of equipment is wrong: {warm}'
    kit = page.evaluate("""()=>{const keep=wo,o=W.kg,t0=W.t,p0=W.pick,k0=W.kit;W.kg={};W.t='home';W.pick=null;wo=[{date:dayStr(Math.floor(nowNo())-5),time:'10:00',type:'Strength',kind:'Strength',min:40,log:'Dumbbell Row: 12×20kg · 12×20kg\\nGoblet Squat: 10×20kg · 10×20kg'}];
      const at=(k,kit)=>{W.kit=kit;const t=shownW(k,'');return goalText(k,t)};const r=[at('dbrow',{dumbbell:{'10':2}}),at('dbrow',{dumbbell:{'8':2}}),at('dbrow',{dumbbell:{'8':1}}),at('dbrow',{dumbbell:{'3':2}}),at('goblet',{dumbbell:{'10':2}}),at('goblet',{kettlebell:{'16':1},dumbbell:{'5':2}}),at('dbrow',{dumbbell:{'40':2}}),at('dbrow',{})];
      wo=keep;W.kg=o;W.t=t0;W.pick=p0;W.kit=k0;return r}""")
    assert kit == ['3 × 13, two 10 kg', '3 × 23, two 8 kg', '3 × 23 each side, one 8 kg', '3 × 20, two 3 kg, slow', '3 × 11, two 10 kg', '3 × 21, one 16 kg kettlebell', '3 × 3, two 40 kg', '3 × 13, two 10 kg'], f'home weights are fitted wrongly: {kit}'
    # after a long break the reps still follow from what he did then, and a kettlebell shows up only for who has one
    owns = page.evaluate("""()=>{const keep=wo,o=W.kg,t0=W.t,p0=W.pick,k0=W.kit,m0=W.min,x0=W.mix,c0=W.cu,e0=W.ed;W.kg={};W.cu={};W.ed={};W.mix={};W.t='home';W.pick=null;W.kit={dumbbell:{'7.5':2}};wo=[{date:dayStr(Math.floor(nowNo())-120),time:'10:00',type:'Strength',kind:'Strength',min:40,log:'Dumbbell Row: 16×16kg · 16×16kg · 16×16kg'}];
      const t=shownW('dbrow',''),gap=goalText('dbrow',t)+(t.big?' too heavy':''),uses=()=>{let n=0;for(const min of [0,15,30,45,60])for(const fill of ['one','all'])for(const turn of [0,1,2,3])for(const pick of [...Object.keys(NM).map(id=>({k:'g',id})),...goals().map(o=>({k:'o',id:o.id}))]){W.min=min;W.fill=fill;W.mix={};const c=build(pick);W.mix[c.mixKey]=turn;if(build(pick).L.some(x=>EX[x.k].eq.some(q=>/kettlebell/.test(q))))n++}return n},a=uses();
      W.kit={dumbbell:{'7.5':2},kettlebell:{'8':2}};const b=uses();wo=keep;W.kg=o;W.t=t0;W.pick=p0;W.kit=k0;W.min=m0;W.mix=x0;W.cu=c0;W.ed=e0;W.fill='one';keepW();return [gap,a,b>0]}""")
    assert owns == ['3 × 14, two 7.5 kg', 0, True], f'a plan for what he does not own, or too few reps after a break: {owns}'
    # a workout of 15, 30, 45 or 60 minutes really takes about that long, with the reps, the rests and the walks counted
    long = page.evaluate("""()=>{const S={};for(const k of ['t','pick','kit','min','mix','cu','ed','fill','eff'])S[k]=W[k];W.cu={};W.ed={};W.mix={};W.eff='up';const bad=[];for(const t of ['machine','free','home'])for(const fill of ['one','all']){W.t=t;W.fill=fill;W.kit=t==='home'?{dumbbell:{'7.5':2}}:{};for(const pick of [...Object.keys(NM).map(id=>({k:'g',id})),...goals().filter(o=>o.scheme!=='easy'&&!/^(abs|standbw)$/.test(o.id)).map(o=>({k:'o',id:o.id}))])for(const m of [15,30,45,60]){W.pick=pick;W.min=m;const c=build(pick),n=secs(c.B)/60;if(c.at===m&&Math.abs(n-m)>6&&!(pick.id==='core'&&fill==='one'&&c.why.startsWith('Complete')))bad.push(`${t} ${pick.id} ${m}: ${n.toFixed(0)}`)}}
      const row={k:'dbrow',s:3,rest:90},a=secs([[{...row,t:100}]])-secs([[{...row,t:40}]]);Object.assign(W,S);keepW();return [bad,a]}""")
    assert long == [[], 180], f'the length of a workout is not what was asked for: {long}'
    swap = page.evaluate("""()=>{const t0=W.t,p0=W.pick,q0=picking;W.pick=null;const at=(t,k)=>{W.t=t;picking={swap:k,have:[k]};return likeIt(k)};
      const none=ORDER.filter(k=>['machine','home'].some(t=>!at(t,k).length)),lost=ORDER.filter(k=>moveOf(k)<0),b=at('machine','bench'),h=at('home','pushup');W.t=t0;W.pick=p0;picking=q0;
      return [none,lost,new Set(b.map(x=>kitClass(x.k))).size,b.slice(0,3).every(x=>x.same),h.some(x=>x.far)]}""")
    assert swap[2:] == [3, True, True] and not swap[0] and swap[1] == ['thruster'], f'swaps are wrong: {swap}'
    names = page.evaluate("()=>[shareOf('Overhead Squat').join(),shareOf('Arm Circles').join(),shareOf('Hanging Knee Raise').join(),likeName('nordic curl').L[0],likeName('zzz')]")
    assert names == ['0,0.4,0.4,0,1,0.4', '0,0,0,0,0,0', '0,0,0,0,0,1', 'legcurl', None], f'the longer list of names is read wrongly: {names}'
    flatline = page.evaluate("""()=>{const keep=wo,t0=W.t,w0=W.tr;W.t='machine';W.tr={};const day=i=>dayStr(Math.floor(nowNo())-i),mk=A=>A.map(([d,s])=>({date:day(d),time:'10:00',type:'Strength',kind:'Strength',min:40,log:'Bench Press (Barbell): '+s+' · '+s}));
      const see=A=>{wo=mk(A);const s=stuck('bench');return s?s.w:null},flat=[[42,'10×20kg'],[35,'10×20kg'],[28,'10×20kg'],[21,'10×20kg'],[14,'10×20kg'],[3,'10×20kg']],up=flat.map(([d],i)=>[d,`10×${10+i*2.5}kg`]);
      const r=[see(flat),see(up),see(flat.slice(2)),see(flat.map(([d,s])=>[d+30,s]))];see(flat);W.tr={bench:{m:'reps',at:day(3)}};const a=shownW('bench','');W.tr={bench:{m:'easy',at:day(3)}};const b=shownW('bench','');W.tr={bench:{m:'easy',at:day(9)}};const c=shownW('bench','');wo=keep;W.t=t0;W.tr=w0;
      return [...r,a.r+'×'+a.kg,b.r+'×'+b.kg,!!c.tr]}""")
    assert flatline == [3, None, None, None, '7×22.5', '8×15', False], f'a stalled lift is judged wrongly: {flatline}'
    bar=page.evaluate("""()=>[setsText({n:'Bench Press',sets:['12×bw','10×5kg']}),setsText({n:'Squat',sets:['12×bw']}),wtOf(EX.bench,0),wtOf(EX.bench,5),[['Back Squat'],[]].map(A=>otherSquat('squat',{n:'Squat'},A.map(n=>({n})))).join()]""")
    assert bar == ['12\xa0×\xa0bar only, 10\xa0×\xa05\xa0kg','12 reps, body weight','the bar alone','5 kg','true,false'], f'plates only is read wrongly: {bar}'
    rows = page.evaluate("new Promise(r=>{const i=new Image;i.onload=()=>r(i.height/176);i.src='moves/thumbs.webp'})")
    assert rows * 8 >= page.evaluate("Object.keys(EX).length"), 'an exercise has no picture'
    page.wait_for_function("document.querySelectorAll('#gal canvas').length===7",timeout=40000)
    assert page.evaluate("[...document.querySelectorAll('#gal .gcard')].every(c=>{const b=c.querySelector('button').getBoundingClientRect(),n=c.querySelector('b').getBoundingClientRect();return Math.abs(b.height/b.width-1.25)<.02&&n.top>=b.bottom})"), 'pictures should be whole with their name below'
    assert page.evaluate("(()=>{const c=$('gal').querySelector('.cur').getBoundingClientRect();return Math.abs(c.left+c.right-innerWidth)})()") < 2, 'the picture in view should be centred'
    row = page.evaluate("(()=>{const a=$('pshare').getBoundingClientRect(),b=$('pread').getBoundingClientRect();return [a.left,innerWidth-b.right]})()")
    assert row == [20, 20], f'the Share row should keep the page margins, {row}'
    far = page.evaluate("(()=>{const a=bodyShape(scans[0]),b=bodyShape(scans[scans.length-1],true);return [a.length,Math.max(...[...a,...b].map(Math.abs)),b.every(Number.isFinite)]})()")
    assert far[0] == 13 and far[1] < 2.2 and far[2], f'the body should reach the scan without hitting its limits, {far}'
    first = page.evaluate("$('gal').querySelector('canvas').toDataURL()")
    page.click('#gprev')
    page.wait_for_function("document.querySelectorAll('#gal canvas').length===$('gal').children.length&&!document.querySelector('#gal canvas.old')",timeout=40000)
    assert page.evaluate("$('gal').querySelector('canvas').toDataURL()") != first, 'two weeks should not share a picture'
    for k in ['month', 'year']:
        page.click(f'#gper [data-k={k}]')
        page.wait_for_function("document.querySelectorAll('#gal canvas').length===$('gal').children.length&&!document.querySelector('#gal canvas.old')",timeout=40000)
        assert page.evaluate("[...document.querySelectorAll('#gal button')].every(b=>b.querySelector('canvas'))"), k
    for i in range(5):
        page.evaluate("i=>{const g=$('gal');g.scrollLeft=spotOf(g.children[i].dataset.a)}", i)
        page.wait_for_timeout(250)
        assert page.evaluate("$('gdots').querySelector('[aria-pressed=true]').dataset.k===facing()"), 'the dots should follow the picture in view'
    page.click('#pshare')
    page.wait_for_function("document.getElementById('simg').naturalWidth===1080")
    for shape, words, size in (('wide', 'on', 2560), ('wide', 'off', 2560), ('story', 'off', 1296)):
        page.click(f'#swords [data-k={words}]')
        page.click(f'#sfmt [data-k={shape}]')
        page.wait_for_function("n=>document.getElementById('simg').naturalWidth===n&&!document.getElementById('ssave').disabled", arg=size, timeout=60000)
    page.click('#dshare [data-x]')
    page.click('[data-t=workout]')
    page.click('#wstart')
    page.wait_for_timeout(1200)
    assert page.evaluate('dex.open')
    assert page.locator('#moveplay').is_visible()
    page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
    SAID = "()=>[...document.querySelectorAll('nav.tabs button,#dfit button,#wlist b,#wtitle,.wx b')].map(e=>e.textContent).join('|')"
    english = page.evaluate(SAID)
    names = page.evaluate("[...document.querySelectorAll('#wlist b,#wtitle')].map(e=>e.textContent)")
    # the three settings on the page open one sheet, and say what was chosen there
    keep_tab = page.evaluate('tab'); page.evaluate("showTab('workout')"); page.wait_for_timeout(500)
    page.click('#wfit [data-f=time]'); page.click('#wmin [data-k="45"]'); page.click('#weff [data-k=easy]'); page.click('#dfit [data-x]')
    assert page.inner_text('#wfit [data-f=time] b') == '45 min' and page.inner_text('#wfit [data-f=eff] b') == 'Lighter', page.inner_text('#wfit')
    page.evaluate("W.min=0;W.eff='';keepW();workout()"); page.evaluate('t=>showTab(t)', keep_tab); page.wait_for_timeout(500)
    page.click('#menu')
    page.click('#lang [data-k=th]')
    page.wait_for_timeout(200)
    assert page.evaluate("document.documentElement.lang") == 'th' and 'ที่บ้าน' in page.evaluate(SAID), 'Thai should reach the buttons'
    assert page.evaluate("[...document.querySelectorAll('nav.tabs button')].map(e=>e.textContent.trim()).join()") == 'Overview,Body,Workout,Progress,Plan', 'the tab bar stays in English'
    assert page.evaluate("[...document.querySelectorAll('#wlist b,#wtitle')].map(e=>e.textContent)") == names, 'names of workouts and exercises stay in English'
    page.evaluate("document.querySelector('#dfit button[data-k]').click()")
    page.wait_for_timeout(200)
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), 'Thai should fit the screen'
    page.click('#lang [data-k=en]')
    page.wait_for_timeout(200)
    assert page.evaluate(SAID) == english, 'English should come back as it was'
    assert not page.evaluate("/[ก-๙]/.test([...document.querySelectorAll('section,nav,dialog')].map(e=>e.innerHTML).join('').replace('ไทย',''))"), 'Thai was left behind'
    print('sync line:', page.evaluate("[...document.querySelectorAll('.sync')].map(e=>e.textContent).join('|')"))
    assert not errors, errors

    # a bar without plates is not "your own weight"
    for kg, said in [('0', 'Bar weight, no plates.'), ('10', 'A weight you set.')]:
        page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())"); page.wait_for_timeout(300)
        page.evaluate("openEx({k:'military'},null)"); page.fill('#cardslot input', kg); page.dispatch_event('#cardslot input', 'change')
        assert said in page.inner_text('#cardslot'), page.inner_text('#cardslot')
    page.click('#cardslot [data-own]')

    # the week as a lit figure with bars, and a day with its own summary
    page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close());showTab('progress');gk='week';gi=0;gallery()"); page.wait_for_timeout(800)
    assert page.locator('#built canvas').is_visible() and page.locator('#built .mb li').count() == 5, 'the week should show what was built'
    page.evaluate("document.querySelector('#cgrid .cd.on').click()"); page.wait_for_timeout(300)
    assert page.locator('#dinfob .dayfig').is_visible() and page.locator('#dinfob .mb li').count() > 0 and page.locator('#dinfob .rows .wx').count() > 0, 'a day should sum up its workouts'
    day = page.inner_text('#dinfot'); page.click('#dinfob .ar[aria-label="Training day before"]'); assert page.inner_text('#dinfot') != day, 'the arrow should go to another day'

    # every exercise of a day has a picture: of its page, of its own, or of its muscles
    assert page.evaluate("fetch('moves/thumbs-log.webp').then(r=>r.ok)"), 'the pictures for the log are missing'
    got = page.evaluate("['Bench Press (Barbell)','Incline Bench Press (Dumbbell)','Cable Chest Press (Cable)','Bicep Curl (Barbell)','Stretching','Pull Up (Bodyweight)'].map(n=>{const l={n,sets:['12×bw']},q=pageOf(l);return q||'muscles'})")
    assert got == ['bench', 'dumbbell-incline-bench-press', 'cable-chest-press', 'barbell-curl', 'muscles', 'pullup'], got

    # pages for exercises that are only in a log: they open and load, and stay out of the planner
    assert page.evaluate("Object.keys(LM.ex).length>30&&!Object.keys(EX).some(k=>EX[k].lo)&&!ORDER.some(k=>EX[k].lo)"), 'log pages should stay out of the planner'
    page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())"); page.wait_for_timeout(300)
    page.evaluate("openEx({k:'cable-chest-press'},null)"); page.wait_for_function("$('movewait').hidden", timeout=20000)
    assert page.locator('#movetext .steps li').count() == 3, 'the steps should show'
    page.click('#cardseg [data-c=mis]'); assert page.locator('#movetext .mis button').count() == 3
    page.click('#dex [data-x]')

    # every muscle in 3D
    page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close());showTab('progress')")
    page.wait_for_timeout(500)
    page.evaluate("$('goready').click()"); page.wait_for_timeout(500)
    page.evaluate("$('goanat').click()"); page.wait_for_function("AN&&!$('anwait').textContent", timeout=20000)
    page.wait_for_timeout(300)
    assert page.evaluate("PARTS.filter((p,j)=>!AN.names.some(x=>x[3]==='m'&&partOf(x[0])===j)).map(p=>p[0])") == [], 'every counted muscle should be on the 3D figure'
    box = page.evaluate("(()=>{const r=document.querySelector('#anfig canvas').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()")
    chest = page.evaluate("([x,y,w,h])=>AN.at(x+w*.45,y+h*.26)", box)
    assert chest and chest.startswith('pectoralis_major'), f'the chest should be under the finger, not {chest}'
    page.mouse.click(box[0] + box[2] * .45, box[1] + box[3] * .26); page.wait_for_timeout(200)
    assert page.evaluate("anSel") == chest and page.evaluate("document.querySelectorAll('#aninfo .wx').length") > 1, 'a tap should show the muscle and its exercises'
    page.evaluate("peel(1)")
    assert page.evaluate("[anSel,AN.at(%f,%f)]" % (box[0] + box[2] * .45, box[1] + box[3] * .26))[1] != chest, 'the deep view should take the chest off'
    # every muscle has a layer and goes at its own, and only bones stay at the end
    assert page.evaluate("[0,1,2].every(l=>AN.lay.some(x=>x===l))&&AN.names.every((x,i)=>(x[3]==='m')===(AN.lay[i]<3)||'cs'.includes(x[3]))"), 'every muscle should be in a layer'
    page.evaluate("document.querySelector('#anlay [data-l=\"3\"]').click()"); page.wait_for_function("anT===3", timeout=5000)
    assert page.evaluate("([x,y,w,h])=>{const k=AN.at(x+w*.5,y+h*.26);return AN.names.find(n=>n[0]===k)[3]}", box) != 'm', 'the last layer should show bones only'
    # looking ahead: more muscles are ready later, all at the end, and it does not leak into the row on the tab
    page.evaluate("$('danat').close();openReady(null)")
    if page.evaluate("!$('ptime').hidden"):
        n = page.evaluate("[0,.5,1].map(f=>{const r=$('prng');r.value=Math.round(r.max*f);r.oninput({target:r});return pstate.filter(x=>x.s==='ready').length})")
        assert n == sorted(n) and n[2] == page.evaluate("PARTS.length"), f'recovery should only go forward: {n}'
        assert page.evaluate("(()=>{const a=$('rtitle').textContent;readyRow();return a===$('rtitle').textContent&&pah>0})()"), 'the row on the tab is about now'
    page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")

    # stretches: every one has a pose, muscles that light up and a part of the list, and switching fast does not break the figure
    page.evaluate("showTab('workout');openStretches()"); page.wait_for_timeout(400)
    assert page.evaluate("document.querySelectorAll('#strl .wx').length") == page.evaluate("STR.length"), 'each stretch should be listed once'
    page.evaluate("openStr('side')"); page.wait_for_function("SF&&!$('strwait').textContent", timeout=20000)
    for k in page.evaluate("STR.map(s=>s.k)"):
        page.evaluate("k=>openStr(k)", k); page.wait_for_timeout(60)
        assert page.evaluate("k=>{const s=STR.find(x=>x.k===k);return !!STRETCHRIG.poses[s.f]&&(!s.set||!!STRETCHRIG.props[s.set])&&s.p.every(x=>PARTS.some(p=>p[0]===x))&&SF.names.some(n=>n[3]==='m'&&s.on.test(n[0]))}", k), f'{k} is not complete'
    page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
    assert not errors, errors
    # strength next to people who compete
    got = page.evaluate("(()=>{const M=marksOf('M','b',72.5),a=RANKS.M.b[70],b=RANKS.M.b[75];return [Math.abs(M[6]-(a[6]+b[6])/2)<1e-6,pctOf(M,1),pctOf(M,M[6]),pctOf(M,999),M.every((v,i)=>!i||v>=M[i-1])]})()")
    assert got == [True, 0, 50, 99, True], f'the marks are wrong: {got}'
    assert page.evaluate("[!!stepsOf('Band Pull Apart'),!!stepsOf('Skull Crusher'),stepsOf('Bench Press'),stepsOf('zzz')]") == [True, True, None, None], 'written steps'

    # the bench grip follows the shoulder width and stays under 1.5 times
    grip = page.evaluate("""()=>{const was=W.sh,k=cardKey,out=[];for(const [c,sh] of [['bench',undefined],['bench',40],['bench',28],['bench',50],['bench',999],['deadlift',50]]){cardKey=c;W.sh=sh;const m=gripSvg(EX[c].g).match(/index fingers about (\\d+) cm/);out.push(+m[1])}cardKey=k;if(was)W.sh=was;else delete W.sh;return out}""")
    assert grip == [52, 56, 39, 70, 52, 46], f'grip widths are wrong: {grip}'

    # head positions: a picture and a line of sight for each choice
    import pathlib as _p
    heads = page.evaluate("Object.values(POS).flat().filter(t=>t.t==='Head and eyes').flatMap(t=>t.S.map(x=>[x[0],!!OV[x[0]],!!KINDS[x[4]],t.src.every(k=>!!SRC[k])]))")
    assert page.evaluate("Object.entries(POS).every(([k,L])=>L.filter(t=>t.t==='Head and eyes').every(t=>t.S.every(x=>x[0].startsWith('head_'+k+'_'))))"), 'each exercise shows its own movement'
    assert sum(f.is_file() for f in (ROOT / 'dist').rglob('*')) <= 512, 'an artifact holds 512 files at most: share or drop some pictures'
    # a barbell exercise shows a barbell, a machine shows the machine: every position picture is drawn with the equipment of its card
    import re; drawn = dict(re.findall(r"^\s*(\w+): \{ ex: '([\w-]+)'", (ROOT / 'tools/player/poses.js').read_text(), re.M))
    odd = page.evaluate("d=>Object.entries(POS).flatMap(([k,L])=>L.filter(t=>t.t!=='Standing or seated').flatMap(t=>t.S.map(x=>d[x[0].replace(/_[^_]+$/,'')]).filter(e=>e&&EX[e].k!==EX[k].k).map(e=>k+' | '+t.t+' | '+e)))", drawn)
    assert not odd, f'pictures with other equipment: {sorted(set(odd))}'
    assert len(heads) > 60 and all(all(h[1:]) for h in heads), 'a head position is not complete'
    assert all((_p.Path(__file__).resolve().parent.parent / f'public/moves/pos-{h[0]}.webp').exists() for h in heads), 'a picture of a head position is missing'

    # every position has a picture and sources, and the ones drawn for an exercise carry its name
    rows = page.evaluate("Object.entries(POS).flatMap(([k,L])=>L.flatMap(t=>[t.S.some(x=>x[0]===t.at)||!t.at,...t.S.map(x=>[k,x[0],!!KINDS[x[4]]&&t.src.every(s=>!!SRC[s])&&!!t.sum])]))")
    pics = [r for r in rows if r is not True]
    assert all(pics) and all(r[2] and (_p.Path(__file__).resolve().parent.parent / f'public/moves/pos-{r[1]}.webp').stat().st_size > 2000 for r in pics), 'a position is not complete'
    drawn = {r[1] for r in pics}
    poses = json.loads((_p.Path(__file__).resolve().parent.parent / 'data/poses.json').read_text())
    assert set(poses) <= drawn and len(poses) > 60, f'drawn but not shown: {set(poses) - drawn}'
    assert page.evaluate("POS.pushup.map(t=>t.t)") == ['Head and eyes', 'Easier or harder', 'Hand width', 'Elbow angle'], 'push-up positions'

    # each position tile says what to do before it is opened, opens one at a time, and every instruction is used
    cards = page.evaluate("""()=>{const used=new Set(),bad=[];for(const k in EX){cardKey=k;const d=document.createElement('div');d.innerHTML=placesHtml(EX[k]);(POS[k]||[]).forEach(T=>{const s=T.S.find(x=>x[0]===T.at)||T.S[0];used.add(T.t+'|'+s[1]);if(!ZOOM[s[0]])bad.push('no zoom '+s[0])});d.querySelectorAll('.ptile').forEach(c=>{const v=c.querySelector('b').textContent.trim();if(!v||v.length>60||!c.nextElementSibling.hidden||!c.querySelector('.pcpic img,.pcpic svg'))bad.push(k+': '+v)})}return [bad,Object.keys(HOW).filter(q=>!used.has(q))]}""")
    assert page.evaluate("['deadlift','sumodl'].every(k=>{cardKey=k;const d=document.createElement('div');d.innerHTML=placesHtml(EX[k]);return d.querySelector('.ptile small').textContent==='Hips at the start'})"), 'deadlifts start with the hips'
    assert cards == [[], []], f'position tiles: {cards}'
    page.evaluate("showTab('workout');openEx({k:'pushup'},null)")
    page.wait_for_timeout(500)
    tiles = page.locator('.ptile')
    tiles.nth(0).click(); tiles.nth(1).click()
    assert page.evaluate("[document.querySelectorAll('.ppanel:not([hidden])').length,document.querySelectorAll('.ptile')[1].getAttribute('aria-expanded')]") == [1, 'true'], 'one tile open at a time'
    page.wait_for_timeout(500)
    assert page.evaluate("[0,1].map(i=>getComputedStyle(document.querySelectorAll('.ptile')[i].querySelector('.pczoom')).transform==='none')") == [False, True], 'a closed tile is zoomed in, an open one shows the whole picture'
    page.evaluate("$('dex').close()")
    page.wait_for_timeout(300)

    # the bar of squats and deadlifts goes straight over the middle of the foot
    bar = subprocess.run(['node', 'tools/barpath.js', '--check'], capture_output=True, text=True, cwd=_p.Path(__file__).resolve().parent.parent)
    assert not bar.returncode, 'the bar strays: ' + bar.stdout + bar.stderr
    # presses end with straight arms, the leg press stops at about 90 degrees, and nothing jumps
    form = subprocess.run(['node', 'tools/form.js', '--check'], capture_output=True, text=True, cwd=_p.Path(__file__).resolve().parent.parent)
    assert not form.returncode, form.stdout + form.stderr
    # no animation bends a wrist further than a real one goes
    bad = subprocess.run(['node', 'tools/wrists.js', '--check'], capture_output=True, text=True, cwd=_p.Path(__file__).resolve().parent.parent)
    assert not bad.returncode and not bad.stdout.strip(), f'wrists: {bad.stdout}{bad.stderr[-300:]}'

    # two devices of one person share a store
    shelf = {}
    MOCK = """window.claude={use:async n=>n==='user'?{id:async()=>'u1'}:n==='db'?{doc:p=>({set:async d=>dbSave(p,JSON.stringify(d)),onSnapshot:f=>{window.PULL=async()=>{const j=await dbLoad(p);f({exists:!!j,data:()=>JSON.parse(j),metadata:{fromCache:false}})};PULL()}})}:null}"""
    def device(kg):
        d = browser.new_context().new_page()
        d.on('pageerror', lambda e: errors.append('sync: ' + str(e)))
        d.expose_function('dbSave', lambda k, v: shelf.__setitem__(k, v)); d.expose_function('dbLoad', lambda k: shelf.get(k, ''))
        d.add_init_script(MOCK + """;if(!localStorage.getItem('evolt-plan-v1'))localStorage.setItem('evolt-plan-v1',JSON.stringify({kit:{dumbbell:{%s:2}},own:[{id:'%s',n:'x',L:[]}]}))""" % (kg, kg))
        d.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        d.goto(f'http://127.0.0.1:{server.server_port}/index.html'); d.wait_for_timeout(1200); return d
    one, two = device(5), device(10)
    pull = lambda d: (d.wait_for_timeout(1000), d.evaluate('PULL()'), d.wait_for_timeout(200), d.evaluate("[Object.keys(W.kit.dumbbell).join(),W.own.length,W.days]"))[3]
    assert pull(one) == ['5,10', 2, 0] and pull(two) == ['5,10', 2, 0], 'two devices should join what each had'
    two.evaluate("delete W.kit.dumbbell['5'];W.days=4;keepW()")
    two.wait_for_timeout(1000)
    assert pull(one) == ['10', 2, 4], 'a change should reach the other device'
    assert list(shelf) == ['data/users/u1/settings'], 'settings belong in the private part of the store'
    assert not errors, errors
    browser.close()
print('Smoke test passed.')

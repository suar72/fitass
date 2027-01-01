/* Mats: push up and side plank get one of their own, and the others lie 1.6 cm lower so that a hand does not sink in: node tools/mats.js */
const fs=require('fs'),D=require('path').join(__dirname, '../public/moves/');
const src=fs.readFileSync(D+'front-plank-on-elbows.js','utf8');global.window={};eval(src);const E=window.EQ['set-b60a00fe7588'];
const [s,d]=E.p,a=new Int16Array(Uint8Array.from(Buffer.from(d,'base64')).buffer);for(let i=0;i<a.length;i+=3)a[i]=Math.round(a[i]*1.55);
const wide=JSON.stringify({...E,p:[s,Buffer.from(a.buffer).toString('base64')]});
const low=-.016,end=t=>{let d=0,q=false,i=0;for(let k=i;;k++){const c=t[k];if(q){if(c==='\\')k++;else if(c==='"')q=false}else if(c==='"')q=true;else if(c==='{')d++;else if(c==='}'&&!--d)return k+1}};
for(const [id,at,add] of [['push-up',[0,low,0,0,0,0,1],1],['elbow-side-plank',[0,low,0,0,Math.SQRT1_2,0,Math.SQRT1_2],1],['front-plank-on-elbows'],['lying-straight-leg-raise'],['reverse-crunch'],['glute-bridge']]){
 let t=fs.readFileSync(D+id+'.js','utf8');const k=t.indexOf(`["${id}"]=`)+id.length+5,rest=t.slice(k),n=end(rest),M=JSON.parse(rest.slice(0,n));
 if(add){if(!M.eq.some(e=>e.n==='mat-wide'))M.eq.push({k:'still',n:'mat-wide',at})}else{const e=M.eq[0];e.at=e.at||[0,0,0,0,0,0,1];e.at[1]=low}
 t=t.slice(0,k)+JSON.stringify(M)+rest.slice(n);if(add&&!t.includes('["mat-wide"]='))t=t.replace(/\s*$/,'')+';(window.EQ=window.EQ||{})["mat-wide"]='+wide+';\n';fs.writeFileSync(D+id+'.js',t);console.log(id,M.eq.length,JSON.stringify(M.eq))}

{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const F=[
 {k:'orina',n:'Orina',u:'ml',min:0,max:3000,c:'#b07a00'},
 {k:'fc',n:'Pulso',u:'lpm',min:30,max:200,c:'#d42a22'},
 {k:'sis',n:'Tensión alta',u:'mmHg',min:60,max:260,c:'#1240e0'},
 {k:'dia',n:'Tensión baja',u:'mmHg',min:30,max:160,c:'#6f8dff'},
 {k:'spo2',n:'Saturación O₂',u:'%',min:50,max:100,c:'#0a8f7a'},
 {k:'peso',n:'Peso',u:'kg',min:25,max:250,c:'#7a3fd1'}];
const FK=Object.fromEntries(F.map(f=>[f.k,f]));
/* Líneas de referencia tomadas del Excel original (Dashboard_Clínico). */
const REF={orina:[1100],fc:[50,90],spo2:[90],sis:[100,140]};
const pad=n=>String(n).padStart(2,'0');
const today=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const nowT=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
const toMs=(f,h)=>{const [y,m,d]=f.split('-').map(Number);const [H,M]=(h||'00:00').split(':').map(Number);return new Date(y,m-1,d,H||0,M||0).getTime()};
const fmtD=f=>{const p=String(f).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:String(f)};
const fmtN=(v,d=0)=>v==null||isNaN(v)?'':Number(v).toLocaleString('es-ES',{maximumFractionDigits:d,minimumFractionDigits:0});
const daysAgo=n=>{const d=new Date();d.setDate(d.getDate()-n);return today(d)};
const rid=(n=5)=>Math.random().toString(36).slice(2,2+n);

const N={orina:1,fc:3,sis:3,dia:3,spo2:3,peso:1};
const ORD=['orina','peso','fc','sis','dia','spo2'];
const FM=k=>`<button type="button" class="fm" data-k="${k}" hidden aria-label="Dictar ${FK[k].n}"><svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11h-2z"/></svg></button>`;
$('#fields').innerHTML=ORD.map(k=>{const f=FK[k];return N[k]===1?`<div class="f" id="w-${k}"><div class="fh"><label for="i-${k}-0">${f.n} <span class="u">${f.u}</span></label>${FM(k)}</div><input id="i-${k}-0" inputmode="decimal" autocomplete="off"></div>`:`<div class="f wide" id="w-${k}"><div class="fh"><label for="i-${k}-0">${f.n} <span class="u">${f.u} · 3 mediciones</span></label>${FM(k)}</div><div class="tri">${[0,1,2].map(j=>`<input id="i-${k}-${j}" inputmode="decimal" autocomplete="off" aria-label="${f.n} medición ${j+1}" placeholder="${j+1}ª">`).join('')}<span class="avg" id="a-${k}"></span></div></div>`}).join('');
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const r1=(k,v)=>k==='orina'?Math.round(v):Math.round(v*10)/10;
function vals(k){const out=[];for(let j=0;j<N[k];j++){const t=$('#i-'+k+'-'+j).value.trim().replace(',','.');if(t!=='')out.push(Number(t))}return out}
function showAvg(k){if(N[k]===1)return;const a=vals(k).filter(x=>!isNaN(x));$('#a-'+k).textContent=a.length>1?'media '+fmtN(mean(a),1):''}
const setBox=(k,arr)=>{for(let j=0;j<N[k];j++)$('#i-'+k+'-'+j).value=arr[j]==null?'':fmtN(arr[j],1).replace(/\./g,'');showAvg(k);if(k==='orina'&&typeof jornTxt==='function')try{jornTxt()}catch(e){}};

/* ---------- interpretar lo dictado ---------- */
const W={cero:0,un:1,uno:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,dieciseis:16,diecisiete:17,dieciocho:18,diecinueve:19,veinte:20,veintiun:21,veintiuno:21,veintidos:22,veintitres:23,veinticuatro:24,veinticinco:25,veintiseis:26,veintisiete:27,veintiocho:28,veintinueve:29,treinta:30,cuarenta:40,cincuenta:50,sesenta:60,setenta:70,ochenta:80,noventa:90,cien:100,ciento:100,doscientos:200,doscientas:200,trescientos:300,trescientas:300,cuatrocientos:400,cuatrocientas:400,quinientos:500,quinientas:500,seiscientos:600,seiscientas:600,setecientos:700,setecientas:700,ochocientos:800,ochocientas:800,novecientos:900,novecientas:900,mil:1000};
function wordsToDigits(s){
 const tk=s.split(/\s+/).filter(Boolean),out=[];let cur=null;
 const flush=()=>{if(cur){out.push(String(cur.total+cur.part)+(cur.dec?','+cur.dec:''));cur=null}};
 const fits=v=>{
  if(!cur||cur.inDec)return false;
  const any=cur.part>0||cur.total>0;
  if(v===1000)return cur.total===0;
  if(v>=100)return cur.part===0&&cur.total>0;
  if(v>=20&&v%10===0)return any&&cur.part%100===0;
  if(cur.part%100===0&&any)return true;
  return cur.lastTens&&v<10;
 };
 const add=v=>{if(v===1000){cur.total=(cur.part||1)*1000;cur.part=0}else cur.part+=v;cur.lastTens=v>=20&&v<100&&v%10===0};
 for(let i=0;i<tk.length;i++){
  const w=tk[i],v=W[w];
  if(v!==undefined){
   if(cur&&cur.inDec){cur.dec+=String(v);continue}
   if(!fits(v)){flush();cur={total:0,part:0,dec:'',lastTens:false}}
   add(v);continue;
  }
  if(w==='y'&&cur&&!cur.inDec&&W[tk[i+1]]!==undefined)continue;
  if((w==='coma'||w==='con')&&cur&&!cur.inDec&&W[tk[i+1]]!==undefined){cur.inDec=true;continue}
  flush();out.push(w);
 }
 flush();return out.join(' ');
}
const KW={};
const addK=(k,ws)=>ws.split(' ').forEach(w=>KW[w]=k);
addK('orina','orina orine orinado orinada pis pipi diuresis ml mililitros cc litro litros');
addK('fc','pulso pulsaciones frecuencia latidos corazon lpm ppm');
addK('ten','tension tensiones presion ta');
addK('sis','alta maxima sistolica');
addK('dia','baja minima diastolica');
addK('spo2','saturacion satura saturado oxigeno sat');
addK('peso','peso pesa peso kilos kilo kg kilogramos');
const POST=new Set(['ml','mililitros','cc','litro','litros','pulsaciones','lpm','ppm','kilos','kilo','kg','kilogramos']);
function parse(raw){
 let s=raw.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
 s=s.replace(/sp\s?o\s?2|sp02|\bo2\b/g,' saturacion ');
 s=s.replace(/(\d)\.(\d{3})(?!\d)/g,'$1$2');
 s=s.replace(/(\d)[,.'](\d)/g,'$1#$2').replace(/[^a-z0-9#\/ ]/g,' ').replace(/#/g,',');
 s=wordsToDigits(s);
 s=s.replace(/(\d+)\s+(?:coma|con)\s+(\d+)/g,'$1,$2');
 s=s.replace(/(\d+(?:,\d+)?)\s*\/\s*(\d+)/g,' tension $1 $2 ');
 const r={};let cur=null,pend=null;
 const A=k=>r[k]||(r[k]=[]),full=k=>(r[k]||[]).length>=N[k];
 for(const t of s.split(/\s+/).filter(Boolean)){
  if(/^\d+(,\d+)?$/.test(t)){
   const v=parseFloat(t.replace(',','.'));
   if(cur==='ten'){const k=(r.sis||[]).length>(r.dia||[]).length?'dia':'sis';if(!full(k))A(k).push(v);if(full('sis')&&full('dia'))cur=null;continue}
   if(cur&&!full(cur)){A(cur).push(v);if(full(cur))cur=null;pend=null;continue}
   pend=v;continue;
  }
  const k=KW[t];if(!k)continue;
  if(POST.has(t)&&pend!=null&&!full(k)){A(k).push(pend);pend=null;cur=null;continue}
  if(k==='ten'){if(!full('sis')||!full('dia'))cur='ten';continue}
  if(!full(k))cur=k;
 }
 if(r.orina&&r.orina[0]<10&&/litro/.test(s))r.orina[0]=Math.round(r.orina[0]*1000);
 if(r.sis)r.sis=r.sis.map(v=>v<30?Math.round(v*100)/10:v);
 if(r.dia)r.dia=r.dia.map(v=>v<25?Math.round(v*100)/10:v);
 return r;
}

/* ---------- formulario ---------- */
const CORTE='09:00';/* orina vaciada antes de esta hora cuenta para el día anterior (jornada 8:00 a 8:00) */
const prevDay=f=>{const [y,m,d]=f.split('-').map(Number);return today(new Date(y,m-1,d-1))};
let oPick=null;/* elección manual en el margen 7:00-10:00 */
const MARGEN=['07:00','10:00'];
const enMargen=h=>h>=MARGEN[0]&&h<MARGEN[1];
const jOrina=(f,h,manual)=>manual&&oPick&&enMargen(h)?(oPick==='ayer'?prevDay(f):f):h&&h<CORTE?prevDay(f):f;
document.addEventListener('click',e=>{if(e.target.id==='oAyer'||e.target.id==='oHoy'){oPick=e.target.id==='oAyer'?'ayer':'hoy';jornTxt()}});
const isVit=r=>r.fc!=null||r.sis!=null||r.dia!=null||r.spo2!=null;
const kind=r=>r.tipo==='orina'?'orina':r.tipo==='peso'?'peso':'toma '+(r.toma??'');
function jornTxt(){
 if(editId){$('#jorn').textContent='Corrigiendo: el día indicado es el día al que cuenta el registro.';return}
 const f=$('#fecha').value||today(),h=$('#hora').value||nowT();
 const ob=$('#ochoBox'),showB=enMargen(h)&&vals('orina').length>0;ob.hidden=!showB;
 if(showB){const ay=jOrina(f,h,true)!==f;$('#oAyer').textContent='Jornada del '+fmtD(prevDay(f));$('#oHoy').textContent='Jornada del '+fmtD(f);$('#oAyer').setAttribute('aria-pressed',ay);$('#oHoy').setAttribute('aria-pressed',!ay);$('#oAyer').style.cssText=$('#oHoy').style.cssText='flex:1;border:2px solid var(--line);background:var(--bg)';(ay?$('#oAyer'):$('#oHoy')).style.cssText='flex:1;background:var(--acc);color:#fff'}
 $('#jorn').textContent='Cuenta para: tomas y peso el '+fmtD(f)+' · orina el '+fmtD(jOrina(f,h,true))+'.';
}
let base='';let recs=[],editId=null,timeEdited=false,confirmWarn=false;
function resetForm(){
 editId=null;timeEdited=false;confirmWarn=false;
 F.forEach(f=>{setBox(f.k,[]);$('#w-'+f.k).classList.remove('bad','hit')});
 $('#dicta').value='';$('#nota').value='';lastP={};base='';oPick=null;
 $('#fecha').value=today();$('#hora').value=nowT();
 $('#save').textContent='Guardar';$('#editBar').hidden=true;$('#lfecha').textContent='Día de la medición';jornTxt();
}
let pt=0;
$('#dicta').addEventListener('input',()=>{base=$('#dicta').value;clearTimeout(pt);pt=setTimeout(fillFromText,250)});
$('#clr').addEventListener('click',()=>{$('#dicta').value='';base='';lastP={};F.forEach(f=>setBox(f.k,[]));say('')});
let lastP={};
function fillFromText(){
 const r=parse($('#dicta').value);
 for(const k in r){const key=JSON.stringify(r[k]);if(lastP[k]===key)continue;lastP[k]=key;const before=vals(k).join('|');setBox(k,r[k]);if(vals(k).join('|')!==before){const w=$('#w-'+k);w.classList.add('hit');setTimeout(()=>w.classList.remove('hit'),1200)}}
 confirmWarn=false;
}
F.forEach(f=>{for(let j=0;j<N[f.k];j++)$('#i-'+f.k+'-'+j).addEventListener('input',()=>{confirmWarn=false;$('#w-'+f.k).classList.remove('bad');showAvg(f.k);if(f.k==='orina')jornTxt()})});
['fecha','hora'].forEach(id=>$('#'+id).addEventListener('input',()=>{timeEdited=true;jornTxt()}));
setInterval(()=>{if(!timeEdited&&!editId){$('#fecha').value=today();$('#hora').value=nowT()}jornTxt()},60000);
const say=(t,c,el='#msg')=>{const m=$(el);m.textContent=t;m.className=c||''};
const savedWhere=()=>Store.DEMO?' (modo prueba: solo en este móvil)':Store.status().state==='ok'||Store.status().state==='sincronizando'?'':' (queda en el móvil y se subirá a OneDrive en cuanto se pueda)';

$('#save').addEventListener('click',async()=>{
 const o={};let any=false;const warns=[];
 for(const f of F){
  const a=vals(f.k);
  $('#w-'+f.k).classList.remove('bad');
  if(!a.length){o[f.k]=null;continue}
  if(a.some(isNaN)){$('#w-'+f.k).classList.add('bad');say(f.n+': no es un número.','w');return}
  o[f.k]=r1(f.k,mean(a));if(N[f.k]>1)o[f.k+'_m']=a;any=true;
  if(a.some(v=>v<f.min||v>f.max)){warns.push(f.n);$('#w-'+f.k).classList.add('bad')}
 }
 if(!any){say('No hay ningún dato que guardar.','w');return}
 if(o.sis!=null&&o.dia!=null&&o.sis<=o.dia){warns.push('la tensión alta es menor que la baja');$('#w-sis').classList.add('bad')}
 if(warns.length&&!confirmWarn){confirmWarn=true;say('Revise: '+warns.join(', ')+'. Si está bien, pulse otra vez.','w');$('#save').textContent='Guardar igualmente';return}
 if(!editId&&!timeEdited){$('#fecha').value=today();$('#hora').value=nowT()}
 const F0=$('#fecha').value||today(),H0=$('#hora').value||(editId?'':nowT()),nota=$('#nota').value.trim();
 const prev=editId?recs.find(r=>r.id===editId):null;
 const docs=[];
 const nextToma=f=>recs.filter(r=>r.fecha===f&&r.tipo!=='orina'&&r.tipo!=='peso'&&isVit(r)&&r.id!==editId).reduce((m,r)=>Math.max(m,r.toma||0),0)+1;
 const por=Store.userName();
 if(prev){
  for(const k in o)if(o[k]==null)delete o[k];
  o.fecha=F0;o.hora=H0;o.nota=nota;if(prev.tipo)o.tipo=prev.tipo;if(prev.fechaReal)o.fechaReal=prev.fechaReal;
  if(isVit(o))o.toma=prev.fecha===o.fecha&&prev.toma?prev.toma:nextToma(o.fecha);
  o.creado=prev.creado||Date.now();o.modificado=Date.now();if(por)o.por=por;docs.push([editId,o]);
 }else{
  const base0={hora:H0,fechaReal:F0,creado:Date.now(),modificado:Date.now()};if(por)base0.por=por;
  if(isVit(o)){const t={...base0,tipo:'toma',fecha:F0,toma:nextToma(F0),nota};for(const k of ['fc','sis','dia','spo2'])if(o[k]!=null){t[k]=o[k];if(o[k+'_m'])t[k+'_m']=o[k+'_m']}docs.push([F0+'_'+H0.replace(':','')+'_t_'+rid(),t])}
  if(o.orina!=null){const f=jOrina(F0,H0,true);docs.push([f+'_'+H0.replace(':','')+'_o_'+rid(),{...base0,tipo:'orina',fecha:f,orina:o.orina,nota:docs.length?'':nota}])}
  if(o.peso!=null){const f=F0;docs.push([f+'_'+H0.replace(':','')+'_p_'+rid(),{...base0,tipo:'peso',fecha:f,peso:o.peso,nota:docs.length?'':nota}])}
 }
 const btn=$('#save');btn.disabled=true;
 try{for(const [id,d] of docs)await Store.put('registros',id,d);resetForm();say((prev?'Cambios guardados':'Guardado: '+docs.map(([,d])=>kind(d).replace(/ \d*$/,'')+' ('+fmtD(d.fecha)+')').join(', '))+savedWhere()+'.','k')}
 catch(e){say('No se ha podido guardar. Inténtelo otra vez.','w')}
 finally{btn.disabled=false}
});
$('#cancel').addEventListener('click',()=>{resetForm();say('')});
let delArm=false;
$('#delete').addEventListener('click',async()=>{
 if(!editId)return;
 if(!delArm){delArm=true;$('#delete').textContent='Pulse otra vez para borrar';setTimeout(()=>{delArm=false;$('#delete').textContent='Borrar registro'},4000);return}
 delArm=false;$('#delete').textContent='Borrar registro';
 await Store.del('registros',editId);resetForm();say('Registro borrado.','k');
});
function edit(id){
 const r=recs.find(x=>x.id===id);if(!r)return;
 resetForm();editId=id;timeEdited=true;
 F.forEach(f=>setBox(f.k,Array.isArray(r[f.k+'_m'])?r[f.k+'_m']:r[f.k]==null?[]:[r[f.k]]));
 $('#fecha').value=r.fecha||'';$('#hora').value=r.hora||'';$('#nota').value=r.nota||'';
 $('#save').textContent='Guardar cambios';$('#editBar').hidden=false;$('#lfecha').textContent='Día al que cuenta';jornTxt();
 say('Corrigiendo: '+kind(r)+' del '+fmtD(r.fecha)+'.','');
 location.hash='anotar';scrollTo(0,0);
}

/* ---------- dictado con el micrófono (si el navegador lo permite) ----------
   En Android (Chrome) suele funcionar. En iPhone, instalada en la pantalla de inicio, puede no
   responder: si en 8 s no llega nada, se ocultan los botones y se recomienda el micrófono del teclado. */
function makeDict(){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR||localStorage.getItem('rc_nomic'))return null;
 let rec=null,wd=0,got=false;const cb={p:()=>{},f:()=>{},s:()=>{}};
 return{onPartial:f=>cb.p=f,onFinal:f=>cb.f=f,onState:f=>cb.s=f,onStall:()=>{},
  start(continuous){const self=this;return new Promise((res,rej)=>{
   rec=new SR();rec.lang='es-ES';rec.interimResults=true;rec.continuous=!!continuous;got=false;
   rec.onstart=()=>{cb.s({state:'listening'});res()};
   rec.onresult=e=>{got=true;clearTimeout(wd);let fin='',par='';for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript;if(e.results[i].isFinal)fin+=t;else par+=t}if(par)cb.p({text:par});if(fin)cb.f({text:fin})};
   rec.onerror=e=>{clearTimeout(wd);cb.s({state:'idle'});rej({code:e.error==='not-allowed'||e.error==='service-not-allowed'?'not_granted':e.error})};
   rec.onend=()=>{clearTimeout(wd);cb.s({state:'idle'})};
   wd=setTimeout(()=>{if(!got){try{rec.abort()}catch(e){}cb.s({state:'idle'});self.onStall()}},8000);
   try{rec.start()}catch(e){rej(e)}})},
  stop(){try{rec&&rec.stop()}catch(e){}return Promise.resolve()}};
}
let dict=null,listening=false,target=null;
function numsOf(t){
 let x=t.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
 x=x.replace(/(\d)\.(\d{3})(?!\d)/g,'$1$2').replace(/(\d)[,.'](\d)/g,'$1#$2').replace(/[^a-z0-9# ]/g,' ').replace(/#/g,',');
 x=wordsToDigits(x).replace(/(\d+)\s+(?:coma|con)\s+(\d+)/g,'$1,$2');
 return (x.match(/\d+(?:,\d+)?/g)||[]).map(n=>parseFloat(n.replace(',','.')));
}
function fieldFinal(k,text){
 let ns=numsOf(text);
 if(k==='sis')ns=ns.map(v=>v<30?Math.round(v*100)/10:v);
 if(k==='dia')ns=ns.map(v=>v<25?Math.round(v*100)/10:v);
 if(!ns.length)return;
 let cur=N[k]===1?[]:vals(k);
 cur=cur.concat(ns);cur=N[k]===1?cur.slice(-1):cur.slice(0,N[k]);
 setBox(k,cur);confirmWarn=false;
 const w=$('#w-'+k);w.classList.add('hit');setTimeout(()=>w.classList.remove('hit'),1200);
 if(cur.length>=N[k])dict.stop();
}
function micUI(){
 $('#mic').classList.toggle('on',listening&&!target);$('#micT').textContent=listening&&!target?'Parar':'Hablar';
 document.querySelectorAll('.fm').forEach(b=>b.classList.toggle('on',listening&&target===b.dataset.k));
}
function hideMics(){$('#mic').hidden=true;document.querySelectorAll('.fm').forEach(b=>b.hidden=true);$('#hint').textContent='Pulse el micrófono del teclado del móvil y diga los datos. Las casillas de abajo se rellenan solas; revíselas antes de guardar.'}
dict=makeDict();
if(dict){
 $('#mic').hidden=false;document.querySelectorAll('.fm').forEach(b=>b.hidden=false);
 $('#hint').textContent='Lo más fiable: pulse el micrófono de cada casilla y diga solo los números (por ejemplo «72 75 74»). También puede decirlo todo seguido con «Hablar», o usar el micrófono del teclado.';
 dict.onPartial(({text})=>{if(!target)$('#dicta').value=(base+' '+text).trim()});
 dict.onFinal(({text})=>{if(target){fieldFinal(target,text);return}base=(base+' '+text).trim();$('#dicta').value=base;fillFromText()});
 dict.onState(({state})=>{listening=state==='listening';micUI()});
 let stalls=0;
 dict.onStall=()=>{stalls++;target=null;micUI();say('El micrófono de la app no responde en este móvil. Use el micrófono del teclado.','w');if(stalls>=2){localStorage.setItem('rc_nomic','1');hideMics()}};
 const go=k=>{
  if(listening){dict.stop();return}
  target=k||null;if(!target)base=$('#dicta').value.trim();micUI();
  dict.start(!target).catch(e=>{target=null;micUI();if(e?.code==='not_granted'){hideMics();say('No hay permiso para el micrófono. Use el del teclado.','w')}else if(e?.code!=='no-speech'&&e?.code!=='aborted')say('No se ha podido usar el micrófono. Use el del teclado.','w')});
 };
 $('#mic').addEventListener('click',()=>go(null));
 $('#fields').addEventListener('click',e=>{const b=e.target.closest('.fm');if(b)go(b.dataset.k)});
}

/* ---------- fechas ---------- */
let from=daysAgo(29),to=today(),preset='30';
const PR=[['7','7 días'],['30','30 días'],['90','3 meses'],['0','Todo']];
function rangeHTML(n){return PR.map(([d,l])=>`<button type="button" data-d="${d}" aria-pressed="${preset===d}">${l}</button>`).join('')+`<div><label for="f${n}">Desde</label><input type="date" id="f${n}" value="${from}"></div><div><label for="h${n}">Hasta</label><input type="date" id="h${n}" value="${to}"></div>`}
function drawRanges(){[1,2].forEach(n=>{$('#range'+n).innerHTML=rangeHTML(n)})}
function minDate(){return recs.length?recs[0].fecha:today()}
document.addEventListener('click',e=>{
 const b=e.target.closest('.range button');if(!b)return;
 preset=b.dataset.d;to=today();from=preset==='0'?minDate():daysAgo(+preset-1);drawRanges();renderData();
});
document.addEventListener('change',e=>{
 const id=e.target.id;if(!/^[fh][12]$/.test(id))return;
 if(id[0]==='f')from=e.target.value||from;else to=e.target.value||to;
 if(from>to)[from,to]=[to,from];preset='';drawRanges();renderData();
});
const inRange=()=>recs.filter(r=>r.fecha>=from&&r.fecha<=to);

/* ---------- resumen por día ---------- */
// Orina del día = suma de los vaciados; resto = media de las tomas (como en el Excel).
function daily(rows){
 const m=new Map();
 for(const r of rows){if(!m.has(r.fecha))m.set(r.fecha,[]);m.get(r.fecha).push(r)}
 return [...m.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([fecha,rs])=>{
  const d={fecha,n:rs.filter(isVit).length,nota:rs.map(r=>r.nota).filter(Boolean).join(' · ')};
  for(const f of F){const v=rs.map(r=>r[f.k]).filter(x=>x!=null);d[f.k]=v.length?(f.k==='orina'?v.reduce((a,b)=>a+b,0):v.reduce((a,b)=>a+b,0)/v.length):null}
  return d;
 });
}

/* ---------- gráficos ---------- */
function chart(ser,w,h,ref,evs){
 const pts=ser.flatMap(s=>s.p);
 if(!pts.length)return '<p class="empty">Sin datos en estas fechas.</p>';
 let x0=Math.min(...pts.map(p=>p.t)),x1=Math.max(...pts.map(p=>p.t));
 if(x1===x0){x0-=864e5;x1+=864e5}
 const vs=pts.map(p=>p.v).concat(ref||[]);
 let y0=Math.min(...vs),y1=Math.max(...vs);
 const pd=(y1-y0)*0.12||Math.max(1,Math.abs(y1)*0.05);y0-=pd;y1+=pd;
 const L=46,R=12,T=10,B=26;
 const X=t=>L+(t-x0)/(x1-x0)*(w-L-R),Y=v=>T+(1-(v-y0)/(y1-y0))*(h-T-B);
 let g='';
 for(const e of evs||[]){
  const a=Math.max(x0,toMs(e.desde)),b=Math.min(x1,toMs(e.hasta||e.desde)+864e5*(e.hasta?1:0.5));
  if(b<x0||a>x1)continue;
  if(e.tipo==='Ingreso hospitalario')g+=`<rect class="band" x="${X(a).toFixed(1)}" y="${T}" width="${Math.max(2,X(b)-X(a)).toFixed(1)}" height="${h-T-B}"/>`;
  else g+=`<line x1="${X(a).toFixed(1)}" x2="${X(a).toFixed(1)}" y1="${T}" y2="${h-B}" stroke="#d42a22" stroke-width="1.5" stroke-dasharray="2 3"/>`;
 }
 for(let i=0;i<=3;i++){const v=y0+(y1-y0)*i/3,y=Y(v).toFixed(1);g+=`<line class="gl" x1="${L}" x2="${w-R}" y1="${y}" y2="${y}"/><text x="${L-6}" y="${+y+4}" text-anchor="end">${fmtN(v,(y1-y0)<6?1:0)}</text>`}
 for(const v of ref||[]){const y=Y(v).toFixed(1);g+=`<line class="ref" x1="${L}" x2="${w-R}" y1="${y}" y2="${y}"/><text x="${w-R-2}" y="${+y-4}" text-anchor="end">${v}</text>`}
 const dl=t=>{const d=new Date(t);return pad(d.getDate())+'/'+pad(d.getMonth()+1)};
 const xs=w>420?[x0,(x0+x1)/2,x1]:[x0,x1];
 xs.forEach((t,i)=>{g+=`<text x="${X(t).toFixed(1)}" y="${h-6}" text-anchor="${i===0?'start':i===xs.length-1?'end':'middle'}">${dl(t)}</text>`});
 for(const s of ser){
  if(!s.p.length)continue;
  const p=[...s.p].sort((a,b)=>a.t-b.t);
  let d='',prev=null;
  for(const q of p){d+=(prev&&q.t-prev<=2.5*864e5?' L':' M')+X(q.t).toFixed(1)+' '+Y(q.v).toFixed(1);prev=q.t}
  g+=`<path fill="none" stroke="${s.c}" stroke-width="2.5" stroke-linejoin="round" d="${d}"/>`;
  if(p.length<=60)g+=p.map(q=>`<circle cx="${X(q.t).toFixed(1)}" cy="${Y(q.v).toFixed(1)}" r="3.5" fill="${s.c}"/>`).join('');
 }
 return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">${g}</svg>`;
}
const series=(days,k)=>days.filter(r=>r[k]!=null).map(r=>({t:toMs(r.fecha,'12:00'),v:r[k]}));
const CH=[
 {n:'Orina total del día (ml)',s:['orina'],ref:REF.orina},
 {n:'Pulso, media del día (pulsaciones/min)',s:['fc'],ref:REF.fc},
 {n:'Tensión, media del día (mmHg)',s:['sis','dia'],ref:REF.sis,lg:true},
 {n:'Saturación de oxígeno, media del día (%)',s:['spo2'],ref:REF.spo2},
 {n:'Peso (kg)',s:['peso']}];
function chartsHTML(days,w,h){
 const evs=evRange();
 return CH.map(c=>`<div class="ch"><h3>${c.n}</h3>${c.lg?`<p class="lg"><span><i style="background:${FK.sis.c}"></i>alta</span><span><i style="background:${FK.dia.c}"></i>baja</span></p>`:''}<div class="box">${chart(c.s.map(k=>({c:FK[k].c,p:series(days,k)})),w,h,c.ref,evs)}</div></div>`).join('')
 +(evs.length?`<p class="lg"><span><i style="background:#f6b8ae;height:10px"></i>ingreso hospitalario</span><span><i style="background:#d42a22;width:2px;height:12px"></i>visita a UCA / otro</span><span>- - - valores de referencia del Excel</span></p>`:'');
}
function statRows(days){
 return F.map(f=>{const v=days.map(r=>r[f.k]).filter(x=>x!=null);
  if(!v.length)return {f,n:0};
  return {f,n:v.length,avg:v.reduce((a,b)=>a+b,0)/v.length,min:Math.min(...v),max:Math.max(...v)}});
}
const SN={orina:'Orina diaria',fc:'Pulso',sis:'Tensión alta',dia:'Tensión baja',spo2:'Saturación',peso:'Peso'};

/* ---------- ingresos y visitas ---------- */
let evs=[];
const evRange=()=>evs.filter(e=>(e.hasta||e.desde)>=from&&e.desde<=to);
const evTxt=e=>e.tipo+' · '+fmtD(e.desde)+(e.hasta&&e.hasta!==e.desde?' a '+fmtD(e.hasta):e.tipo==='Ingreso hospitalario'?' (sigue ingresado)':'')+(e.nota?' · '+e.nota:'');
function renderEv(){
 $('#evl').innerHTML=evs.length?[...evs].reverse().map(e=>`<li>${esc(evTxt(e))} <button type="button" class="del" data-ev="${esc(e.id)}" style="min-height:40px;padding:4px 10px;font-size:15px;margin-left:6px">Borrar</button></li>`).join(''):'<li class="empty">Ninguno.</li>';
}
$('#evs').addEventListener('click',async()=>{
 const d1=$('#ev1').value;if(!d1){$('#evm').textContent='Ponga la fecha de inicio.';return}
 const o={tipo:$('#evt').value,desde:d1,hasta:$('#ev2').value||'',nota:$('#evn').value.trim()};
 if(o.hasta&&o.hasta<o.desde)[o.desde,o.hasta]=[o.hasta,o.desde];
 await Store.put('eventos',o.desde+'_'+rid(),o);$('#evm').textContent='Guardado.';$('#ev1').value='';$('#ev2').value='';$('#evn').value='';
});
const armed=new Set();
$('#evl').addEventListener('click',async e=>{
 const b=e.target.closest('[data-ev]');if(!b)return;const id=b.dataset.ev;
 if(!armed.has(id)){armed.add(id);b.textContent='¿Seguro?';setTimeout(()=>{armed.delete(id);b.textContent='Borrar'},4000);return}
 await Store.del('eventos',id);
});

/* ---------- pauta de medicación ---------- */
let pauta={fecha:'',filas:[]},medEdit=null,hist=[];
const ML={med:'Nombre',des:'Desayuno',com:'Comida',cen:'Cena',frec:'Frecuencia',obs:'Observaciones'};
const show=v=>{const t=String(v??'').trim();return t===''||t==='0'?'–':t};
function diff(a,b){return Object.keys(ML).filter(k=>show(a?.[k])!==show(b?.[k])).map(k=>ML[k]+': '+show(a?.[k])+' → '+show(b?.[k]))}
const fmtTs=t=>{const d=new Date(t);return pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear()+' '+pad(d.getHours())+':'+pad(d.getMinutes())};
const histTxt=h=>{const ch=h.accion==='alta'?'Alta':h.accion==='baja'?'Baja':h.accion==='inicial'?'Pauta inicial':'Cambio';
 const det=h.accion==='alta'?['Desayuno '+show(h.despues?.des)+', comida '+show(h.despues?.com)+', cena '+show(h.despues?.cen),h.despues?.frec,h.despues?.obs].filter(Boolean).join(' · '):h.accion==='cambio'?(h.cambios||[]).join('; '):(h.detalle||'');
 return {ch,det};};
function lastUpd(){
 const h=hist.length?hist[hist.length-1]:null;
 if(h&&h.accion!=='inicial')return 'Última actualización: '+fmtTs(h.ts)+(h.med?' ('+h.med+')':'');
 return pauta.fecha?'Última actualización: '+fmtD(pauta.fecha):'Sin fecha de actualización';
}
function medAviso(){
 const h=hist.length?hist[hist.length-1]:null,el=$('#medAviso');
 const dias=h&&h.accion!=='inicial'?(Date.now()-h.ts)/864e5:99;
 el.hidden=dias>7;if(!el.hidden)el.textContent='La pauta de medicación cambió el '+fmtTs(h.ts)+'. Revísela en «Medicación».';
}
function renderHist(){
 $('#mhist').innerHTML=hist.length?[...hist].reverse().map(h=>{const {ch,det}=histTxt(h);return `<li><b>${esc(fmtTs(h.ts))} · ${esc(ch)}${h.med?' · '+esc(h.med):''}</b>${det?'<br>'+esc(det):''}${h.motivo?'<br><span class="small">Motivo: '+esc(h.motivo)+'</span>':''}${h.por?'<br><span class="small">Por: '+esc(h.por)+'</span>':''}</li>`}).join(''):'<li class="empty">Sin cambios registrados.</li>';
}
async function logHist(o){
 o.ts=Date.now();o.fecha=today();const por=Store.userName();if(por&&!Store.DEMO)o.por=por;
 await Store.put('pauta_hist',o.ts+'_'+rid(4),o);
}
const T0=x=>{const s=String(x??'').trim();return s===''||s==='0'?'':s};
function renderMed(){
 $('#pfecha').textContent=lastUpd();
 $('#mtb').innerHTML=pauta.filas.length?pauta.filas.map(f=>`<tr data-m="${esc(f.id)}"><td><b>${esc(f.med)}</b></td><td class="d${T0(f.des)===''?' z':''}">${esc(T0(f.des)||'–')}</td><td class="d${T0(f.com)===''?' z':''}">${esc(T0(f.com)||'–')}</td><td class="d${T0(f.cen)===''?' z':''}">${esc(T0(f.cen)||'–')}</td><td>${esc(f.frec||'')}</td><td>${esc(f.obs||'')}</td></tr>`).join(''):'<tr><td colspan="6" class="empty">Aún no hay medicamentos.</td></tr>';
}
function medForm(f){
 medEdit=f?f.id:null;
 $('#m-mot').value='';$('#m-med').value=f?.med||'';$('#m-des').value=f?.des??'';$('#m-com').value=f?.com??'';$('#m-cen').value=f?.cen??'';$('#m-frec').value=f?.frec||'Todos los días';$('#m-obs').value=f?.obs||'';
 $('#m-del').hidden=!f;$('#medd').open=true;$('#m-msg').textContent=f?'Corrigiendo '+f.med+'.':'';
 $('#m-med').focus();
}
async function savePauta(filas,msg,h){
 const o={fecha:today(),filas};
 try{await logHist(h);await Store.setPauta(o);pauta=o;renderMed();$('#m-msg').textContent=msg;return true}catch(e){$('#m-msg').textContent='No se ha podido guardar.';return false}
}
$('#mtb').addEventListener('click',e=>{const tr=e.target.closest('tr[data-m]');if(tr)medForm(pauta.filas.find(f=>f.id===tr.dataset.m))});
$('#m-new').addEventListener('click',()=>medForm(null));
$('#incMed').addEventListener('change',renderData);
$('#m-save').addEventListener('click',async()=>{
 const med=$('#m-med').value.trim();if(!med){$('#m-msg').textContent='Escriba el nombre del medicamento.';return}
 const f={id:medEdit||rid(7),med,des:$('#m-des').value.trim(),com:$('#m-com').value.trim(),cen:$('#m-cen').value.trim(),frec:$('#m-frec').value.trim(),obs:$('#m-obs').value.trim()};
 const prev=medEdit?pauta.filas.find(x=>x.id===medEdit):null;
 const ch=diff(prev,f);
 if(prev&&!ch.length){$('#m-msg').textContent='No ha cambiado nada.';return}
 const filas=medEdit?pauta.filas.map(x=>x.id===medEdit?f:x):[...pauta.filas,f];
 const h=prev?{accion:'cambio',med:f.med,cambios:ch,antes:{...prev},despues:f,motivo:$('#m-mot').value.trim()}:{accion:'alta',med:f.med,despues:f,motivo:$('#m-mot').value.trim()};
 if(await savePauta(filas,'Guardado y anotado en el historial. La fecha de la pauta pasa a hoy.',h)){medEdit=null;$('#medd').open=false}
});
let mArm=false;
$('#m-del').addEventListener('click',async()=>{
 if(!medEdit)return;
 if(!mArm){mArm=true;$('#m-del').textContent='Pulse otra vez para quitarlo';setTimeout(()=>{mArm=false;$('#m-del').textContent='Quitar de la pauta'},4000);return}
 mArm=false;$('#m-del').textContent='Quitar de la pauta';
 const prev=pauta.filas.find(x=>x.id===medEdit);
 if(await savePauta(pauta.filas.filter(x=>x.id!==medEdit),'Medicamento quitado y anotado en el historial.',{accion:'baja',med:prev?.med||'',antes:prev||null,detalle:'Se quita de la pauta',motivo:$('#m-mot').value.trim()})){medEdit=null;$('#medd').open=false}
});
const medTable=()=>pauta.filas.length?`<h3>Pauta de medicación</h3><p style="margin:0 0 4px;font-weight:700">${esc(lastUpd())}</p><table><thead><tr><th>Medicamento</th><th>Desayuno</th><th>Comida</th><th>Cena</th><th style="text-align:left">Frecuencia</th><th style="text-align:left">Observaciones</th></tr></thead><tbody>${pauta.filas.map(f=>`<tr><td>${esc(f.med)}</td><td>${esc(T0(f.des)||'–')}</td><td>${esc(T0(f.com)||'–')}</td><td>${esc(T0(f.cen)||'–')}</td><td style="text-align:left;white-space:normal">${esc(f.frec||'')}</td><td style="text-align:left;white-space:normal">${esc(f.obs||'')}</td></tr>`).join('')}</tbody></table>`+histReport():'';
function histReport(){const hs=hist.filter(h=>h.fecha>=from&&h.fecha<=to);if(!hs.length)return '';return '<h3>Cambios en la medicación en el periodo</h3><ul>'+hs.map(h=>{const {ch,det}=histTxt(h);return '<li>'+esc(fmtD(h.fecha))+' · '+esc(ch)+(h.med?' · '+esc(h.med):'')+(det?': '+esc(det):'')+(h.motivo?' (motivo: '+esc(h.motivo)+')':'')+'</li>'}).join('')+'</ul>'}

/* ---------- pantallas ---------- */
const VIEWS=['anotar','datos','medicacion','informe'];
const view=()=>(VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'anotar');
function route(){
 const v=view();
 VIEWS.forEach(s=>{$('#'+s).hidden=s!==v;const t=$('#t-'+s);if(s===v)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current')});
 renderData();
}
addEventListener('hashchange',route);
const tens=r=>r.sis!=null||r.dia!=null?fmtN(r.sis)+'/'+fmtN(r.dia):'';
const sum1=r=>[r.orina!=null?'orina '+fmtN(r.orina)+' ml':'',r.fc!=null?'pulso '+fmtN(r.fc):'',tens(r)?'tensión '+tens(r):'',r.spo2!=null?'sat. '+fmtN(r.spo2)+' %':'',r.peso!=null?fmtN(r.peso,1)+' kg':''].filter(Boolean).join(', ');
function renderLast(){
 const l=[...recs].sort((a,b)=>(b.creado||0)-(a.creado||0)||b.fecha.localeCompare(a.fecha)).slice(0,4);
 $('#last').innerHTML=l.length?l.map(r=>`<li><b>${esc(fmtD(r.fecha))} · ${esc(kind(r))}${r.hora?' · '+esc(r.hora):''}</b><br>${esc(sum1(r))}</li>`).join(''):'<li class="empty">Todavía no hay registros.</li>';
 const jo=jOrina(today(),nowT());
 const tv=recs.filter(r=>r.fecha===today()&&isVit(r)).length;
 const o=recs.filter(r=>r.fecha===jo).map(r=>r.orina).filter(x=>x!=null);
 $('#hoy').textContent='Hoy: '+tv+(tv===1?' toma':' tomas')+'. Orina de la jornada que empezó el '+fmtD(jo)+' a las 8:00: '+(o.length?fmtN(o.reduce((a,b)=>a+b,0))+' ml en '+o.length+(o.length===1?' vaciado':' vaciados'):'sin registros')+'.';
}
function renderData(){
 const v=view();
 if(v==='datos'){
  const rows=inRange(),days=daily(rows);
  $('#stats').innerHTML=statRows(days).map(s=>`<div class="stat"><span>${SN[s.f.k]} · media</span><b>${s.n?esc(fmtN(s.avg,s.f.k==='peso'?1:0)):'–'}</b><span>${s.n?'mín '+esc(fmtN(s.min,s.f.k==='peso'?1:0))+' · máx '+esc(fmtN(s.max,s.f.k==='peso'?1:0)):'sin datos'}</span></div>`).join('');
  const w=Math.max(280,$('#charts').clientWidth||600);
  $('#charts').innerHTML=chartsHTML(days,w,w<500?170:210);
  $('#tb').innerHTML=[...rows].reverse().slice(0,400).map(r=>`<tr data-id="${esc(r.id)}"><td>${esc(fmtD(r.fecha))}</td><td>${esc(r.tipo?kind(r):(r.toma??''))}${r.hora?' · '+esc(r.hora):''}</td><td>${esc(fmtN(r.orina))}</td><td>${esc(fmtN(r.fc))}</td><td>${esc(tens(r))}</td><td>${esc(fmtN(r.spo2,1))}</td><td>${esc(fmtN(r.peso,1))}</td></tr>`).join('')||'<tr><td colspan="7" class="empty">Sin registros en estas fechas.</td></tr>';
  renderEv();
 }
 if(v==='medicacion'){renderMed();renderHist()}
 if(v==='informe'){$('#preview').innerHTML=reportBody(Math.min(680,Math.max(280,$('#preview').clientWidth-40)));renderAcc()}
}
$('#tb').addEventListener('click',e=>{const tr=e.target.closest('tr[data-id]');if(tr)edit(tr.dataset.id)});
const ro=new ResizeObserver(()=>{if(view()!=='anotar')renderData()});ro.observe($('#charts'));ro.observe($('#preview'));

/* ---------- informe ---------- */
function reportBody(w){
 const nm=$('#nombre').value.trim();
 const rows=inRange(),days=daily(rows),st=statRows(days),ev=evRange();
 const flag=(k,v)=>{const r=REF[k];if(v==null||!r)return '';if(r.length===1)return v<r[0]?' style="font-weight:700"':'';return (v<r[0]||v>r[1])?' style="font-weight:700"':''};
 return `<h2 style="margin-top:0">Seguimiento domiciliario de constantes${nm?' · '+esc(nm):''}</h2>
<p>Del ${esc(fmtD(from))} al ${esc(fmtD(to))} · ${days.length} días con registro (${rows.length} tomas) · generado el ${esc(fmtD(today()))}<br>Cada día es una jornada de 8:00 a 8:00. Orina: suma de los vaciados de la jornada. Peso: el de la mañana de ese día. Pulso, tensión y saturación: media de las tomas del día (cada toma, media de 3 mediciones).</p>
<table><thead><tr><th>Variable</th><th>Media</th><th>Mínimo</th><th>Máximo</th><th>Días</th></tr></thead><tbody>${st.map(s=>`<tr><td>${SN[s.f.k]} (${s.f.u})</td><td>${s.n?esc(fmtN(s.avg,1)):'–'}</td><td>${s.n?esc(fmtN(s.min,1)):'–'}</td><td>${s.n?esc(fmtN(s.max,1)):'–'}</td><td>${s.n}</td></tr>`).join('')}</tbody></table>
${ev.length?'<h3>Ingresos y visitas</h3><ul>'+ev.map(e=>'<li>'+esc(evTxt(e))+'</li>').join('')+'</ul>':''}
${$('#incMed').checked?medTable():''}
${chartsHTML(days,w,160)}
<h3>Resumen diario</h3>
<p style="font-size:12px;margin:0 0 4px">En negrita, valores fuera de las referencias del Excel (orina &lt; 1100; pulso 50–90; tensión alta 100–140; saturación &lt; 90).</p>
<table><thead><tr><th>Día</th><th>Tomas</th><th>Orina ml</th><th>Pulso</th><th>Tensión</th><th>SpO₂ %</th><th>Peso kg</th><th>Nota</th></tr></thead><tbody>${days.map(r=>`<tr><td>${esc(fmtD(r.fecha))}</td><td>${r.n}</td><td${flag('orina',r.orina)}>${esc(fmtN(r.orina))}</td><td${flag('fc',r.fc)}>${esc(fmtN(r.fc))}</td><td${flag('sis',r.sis)}>${esc(tens(r))}</td><td${flag('spo2',r.spo2)}>${esc(fmtN(r.spo2,1))}</td><td>${esc(fmtN(r.peso,1))}</td><td style="text-align:left;white-space:normal">${esc(r.nota||'')}</td></tr>`).join('')}</tbody></table>`;
}
function reportFile(){
 return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Constantes ${esc(fmtD(from))} - ${esc(fmtD(to))}</title><style>
body{font:13px/1.45 Arial,sans-serif;color:#111;max-width:720px;margin:20px auto;padding:0 12px}h2{font-size:20px}h3{font-size:15px;margin:14px 0 4px}
table{border-collapse:collapse;width:100%;margin:8px 0}th,td{border-bottom:1px solid #ccc;padding:3px 6px;text-align:right}th:first-child,td:first-child{text-align:left}th{color:#555;font-size:12px}thead{display:table-header-group}tr{break-inside:avoid}
svg text{font:11px Arial,sans-serif;fill:#555}svg .gl{stroke:#ddd}svg .ref{stroke:#888;stroke-dasharray:5 4}svg .band{fill:#fde3df}.ch{break-inside:avoid}.ch h3{margin:10px 0 2px}.lg{display:flex;gap:14px;font-size:11px;color:#555;margin:0}.lg i{display:inline-block;width:14px;height:4px;margin-right:4px;vertical-align:middle}@page{size:A4;margin:14mm}
</style></head><body>${reportBody(680)}</body></html>`;
}
const n2=x=>x==null?'':Number(x);
const ROWH=['Día (jornada)','Registro','Hora','Orina (ml)','Pulso (lpm)','Tensión alta (mmHg)','Tensión baja (mmHg)','SpO2 (%)','Peso (kg)','Nota','Anotado por'];
const rowOf=r=>[fmtD(r.fecha),r.tipo?kind(r):(r.toma??''),r.hora||'',n2(r.orina),n2(r.fc),n2(r.sis),n2(r.dia),n2(r.spo2),n2(r.peso),r.nota||'',r.por||''];
const csvTxt=(sep)=>{
 const q=x=>{const s=String(x??'');return /[;"\t\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
 const n=x=>typeof x==='number'?String(x).replace('.',','):x;
 return [ROWH.join(sep),...inRange().map(r=>rowOf(r).map(n).map(q).join(sep))].join('\r\n');
};
const fname=ext=>'constantes_'+from+'_a_'+to+'.'+ext;
function download(name,data,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;document.body.appendChild(a);a.click();
 setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
}
$('#upHtml').addEventListener('click',async()=>{
 if(Store.DEMO){say('En modo prueba no hay OneDrive. Use «Descargar informe».','w','#msg2');return}
 say('Guardando en OneDrive…','','#msg2');
 try{await Store.saveFile('Informes/informe_'+from+'_a_'+to+'.html',reportFile(),'text/html');say('Guardado en JASF › '+Store.subName+' › Informes.','k','#msg2')}
 catch(e){say(e.code==='login'?'Pulse «Entrar» arriba y vuelva a intentarlo.':'No se ha podido guardar en OneDrive. Compruebe la conexión.','w','#msg2')}
});
$('#dlHtml').addEventListener('click',()=>{download(fname('html'),reportFile(),'text/html');say('Descargado: '+fname('html'),'k','#msg2')});
$('#dlCsv').addEventListener('click',()=>{download(fname('csv'),'﻿'+csvTxt(';'),'text/csv');say('Descargado: '+fname('csv'),'k','#msg2')});
$('#copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(csvTxt('\t'));say('Tabla copiada. Péguela en Excel.','k','#msg2')}catch(e){say('No se ha podido copiar.','w','#msg2')}});

/* ---------- Excel en OneDrive (se rehace tras cada cambio) ---------- */
function buildXlsx(){
 if(!window.XLSX)throw new Error('xlsx');
 const all=Store.list('registros').filter(r=>r.fecha).sort((a,b)=>a.fecha.localeCompare(b.fecha)||(a.hora||'').localeCompare(b.hora||''));
 const wb=XLSX.utils.book_new();
 const sh=(aoa,name,widths)=>{const s=XLSX.utils.aoa_to_sheet(aoa);if(widths)s['!cols']=widths.map(w=>({wch:w}));XLSX.utils.book_append_sheet(wb,s,name)};
 sh([ROWH,...all.map(rowOf)],'Registros',[12,10,7,10,10,12,12,9,9,30,16]);
 sh([['Día (jornada)','Tomas','Orina total (ml)','Pulso medio','Tensión alta media','Tensión baja media','SpO2 media','Peso (kg)','Notas'],...daily(all).map(d=>[fmtD(d.fecha),d.n,n2(d.orina),d.fc==null?'':Math.round(d.fc*10)/10,d.sis==null?'':Math.round(d.sis*10)/10,d.dia==null?'':Math.round(d.dia*10)/10,d.spo2==null?'':Math.round(d.spo2*10)/10,n2(d.peso),d.nota])],'Resumen diario',[12,7,14,11,16,16,11,9,40]);
 const p=Store.getPauta()||{filas:[]};
 sh([[lastUpd()],['Medicamento','Desayuno','Comida','Cena','Frecuencia','Observaciones'],...(p.filas||[]).map(f=>[f.med,T0(f.des)||'–',T0(f.com)||'–',T0(f.cen)||'–',f.frec||'',f.obs||''])],'Medicación',[28,10,10,10,18,40]);
 sh([['Fecha','Acción','Medicamento','Detalle','Motivo','Por'],...hist.map(h=>{const {ch,det}=histTxt(h);return [fmtTs(h.ts),ch,h.med||'',det,h.motivo||'',h.por||'']})],'Historial medicación',[17,12,24,60,30,16]);
 sh([['Tipo','Desde','Hasta','Nota'],...evs.map(e=>[e.tipo,fmtD(e.desde),e.hasta?fmtD(e.hasta):'',e.nota||''])],'Ingresos y visitas',[22,12,12,40]);
 return XLSX.write(wb,{type:'array',bookType:'xlsx'});
}
Store.setExcelBuilder(buildXlsx);

/* ---------- cuenta, importación y estado ---------- */
function renderAcc(){
 const fo=Store.folder();
 $('#acc').textContent=Store.DEMO?'Modo prueba: los datos solo se guardan en este móvil.':(Store.userName()?'Cuenta: '+Store.userName():'Sin sesión')+(fo?' · Carpeta: '+(fo.nombre||fo.path||'')+' › '+Store.subName:'');
 const ls=Store.lastSync(),bk=Store.lastBackup();
 $('#bkUlt').textContent=Store.DEMO?'':(ls?'Última vez guardado en OneDrive: '+fmtTs(ls)+'. ':'Aún no se ha guardado en OneDrive. ')+(bk?'Copia diaria: '+fmtD(bk)+'.':'');
 $('#syncBtn').hidden=$('#dirBtn').hidden=Store.DEMO;
}
$('#syncBtn').addEventListener('click',()=>Store.sync(true));
$('#dirBtn').addEventListener('click',()=>showGate('carpeta'));
let outArm=false;
$('#outBtn').addEventListener('click',()=>{
 if(!outArm){outArm=true;$('#outBtn').textContent='Pulse otra vez para cerrar sesión';setTimeout(()=>{outArm=false;$('#outBtn').textContent='Cerrar sesión en este móvil'},4000);return}
 Store.logout();
});
$('#expBtn').addEventListener('click',()=>download('copia_constantes_'+today()+'.json',Store.exportAll(),'application/json'));
$('#impBtn').addEventListener('click',()=>$('#impFile').click());
$('#impFile').addEventListener('change',async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const r=Store.importBackup(JSON.parse(await f.text()));say('Importado. Registros nuevos: '+r.registros+'. Total: '+r.total+'.','k','#accMsg')}
 catch(err){say('Ese archivo no es una copia de esta app.','w','#accMsg')}
});
function renderStatus(){
 const s=Store.status(),dot=$('#dot'),b=$('#stBtn');
 const n=recs.length,last=recs[recs.length-1];
 const info=n?n+' registros · último: '+fmtD(last.fecha)+' '+(last.hora||''):'Aún no hay registros.';
 let t='',c='',btn='';
 switch(s.state){
  case 'demo':t='MODO PRUEBA (solo en este móvil) · '+info;c='w';break;
  case 'ok':t='Guardado en OneDrive · '+info;c='ok';break;
  case 'sincronizando':t='Sincronizando con OneDrive…';break;
  case 'offline':t='Sin conexión: se guarda en el móvil y se subirá después · '+info;c='w';break;
  case 'sin-sesion':t=(s.msg||'Sesión caducada.')+' · '+info;c='w';btn='Entrar';break;
  case 'pendiente':t=s.msg+' · '+info;c='w';btn='Reintentar';break;
  case 'error':t=s.msg;c='e';btn='Reintentar';break;
  case 'carpeta':t='Falta elegir la carpeta de OneDrive.';c='w';btn='Elegir';break;
  default:t=info;
 }
 if(s.xl)t+=' · '+s.xl;
 $('#stT').textContent=t;dot.className='dot '+(c==='ok'?'ok':c==='e'?'e':c==='w'?'w':'');
 b.hidden=!btn;b.textContent=btn;b.dataset.a=s.state;
 $('#hdr').classList.toggle('demo',Store.DEMO);
 if(view()==='informe')renderAcc();
}
$('#stBtn').addEventListener('click',()=>{const a=$('#stBtn').dataset.a;if(a==='sin-sesion')Store.login();else if(a==='carpeta')showGate('carpeta');else Store.sync(true)});

function load(){
 recs=Store.list('registros').filter(r=>r.fecha).sort((a,b)=>a.fecha.localeCompare(b.fecha)||(a.toma||0)-(b.toma||0)||(a.hora||'').localeCompare(b.hora||''));
 evs=Store.list('eventos').filter(e=>e.desde).sort((a,b)=>a.desde.localeCompare(b.desde));
 hist=Store.list('pauta_hist').filter(h=>h.ts).sort((a,b)=>a.ts-b.ts);
 const p=Store.getPauta();pauta=p?{fecha:String(p.fecha||''),filas:Array.isArray(p.filas)?p.filas:[]}:{fecha:'',filas:[]};
 const nm=Store.getAjuste('nombre');if(nm!=null&&document.activeElement!==$('#nombre'))$('#nombre').value=nm;
 if(preset==='0'){from=minDate();drawRanges()}
 medAviso();renderLast();renderData();renderStatus();
}
let nt=0;
$('#nombre').addEventListener('input',()=>{clearTimeout(nt);nt=setTimeout(()=>{renderData();const v=$('#nombre').value.trim();if(v!==(Store.getAjuste('nombre')||''))Store.setAjuste('nombre',v)},800)});

/* ---------- pantalla de entrada y elección de carpeta ---------- */
function showGate(which){
 $('#gate').hidden=!which;$('#g-login').hidden=which!=='login';$('#g-carpeta').hidden=which!=='carpeta';
 if(which==='carpeta'){const fo=Store.folder();if(fo&&fo.mode==='own')$('#g-path').value=fo.path;$('#g-msg').textContent=''}
}
$('#g-entrar').addEventListener('click',()=>{$('#g-entrar').disabled=true;Store.login().catch(()=>{$('#g-entrar').disabled=false})});
$('#g-usar').addEventListener('click',async()=>{
 const mode=document.querySelector('input[name=gm]:checked').value;
 const arg=mode==='share'?{mode,link:$('#g-link').value}:{mode,path:$('#g-path').value};
 if(mode==='share'&&!/^https?:\/\//.test(arg.link.trim())){$('#g-msg').textContent='Pegue el enlace completo de la carpeta.';return}
 $('#g-usar').disabled=true;$('#g-msg').textContent='Comprobando la carpeta…';
 const r=await Store.setFolder(arg);$('#g-usar').disabled=false;
 if(r.ok){showGate(null);load()}
 else $('#g-msg').textContent=r.status===404?'No encuentro esa carpeta. Revise el nombre o el enlace.':r.status===403||r.status===401?'No tiene permiso para esa carpeta.':'No se ha podido comprobar. Revise la conexión e inténtelo de nuevo.';
});

/* ---------- arranque ---------- */
resetForm();drawRanges();route();
Store.onChange(load);
(async()=>{
 load();
 if(Store.DEMO){renderStatus();return}
 try{await Store.initAuth()}catch(e){console.warn(e)}
 if(!Store.isSigned()&&!Store.hasAccount()&&!recs.length){showGate('login');return}
 if(Store.isSigned()&&!Store.folder()){showGate('carpeta');return}
 await Store.sync();
 /* sesión caducada: si hay conexión, vuelve a entrar sola una vez (Microsoft recuerda la cuenta) */
 if(Store.status().state==='sin-sesion'&&navigator.onLine&&!sessionStorage.getItem('rc_auto')&&!$('#dicta').value){sessionStorage.setItem('rc_auto','1');Store.login().catch(()=>{})}
})();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}

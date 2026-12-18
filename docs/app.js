/* Trening – aplikacja PWA. Wszystkie dane zapisują się w pamięci telefonu (localStorage). */
{
'use strict';

/* ───────────── Słowniki ───────────── */
const PARTS = {
  chest:'Klatka', shoulders:'Barki', biceps:'Biceps', triceps:'Triceps', forearms:'Przedramiona',
  abs:'Brzuch', back:'Plecy', lower_back:'Dolny grzbiet', glutes:'Pośladki',
  quads:'Uda (przód)', hamstrings:'Uda (tył)', calves:'Łydki'
};
const PRESETS = [
  {id:'all', name:'Całe ciało', parts:[]},
  {id:'smart', name:'Sugerowane', parts:null},
  {id:'upper', name:'Góra', parts:['chest','back','shoulders','biceps','triceps']},
  {id:'lower', name:'Dół', parts:['quads','hamstrings','glutes','calves']},
  {id:'push', name:'Push', parts:['chest','shoulders','triceps']},
  {id:'pull', name:'Pull', parts:['back','biceps','forearms','lower_back']},
  {id:'core', name:'Brzuch i core', parts:['abs','lower_back']},
  {id:'arms', name:'Ramiona', parts:['biceps','triceps','forearms','shoulders']},
];
const EQUIP = {
  bodyweight:'Masa ciała', dumbbells:'Hantle / kettlebell', pullup_bar:'Drążek', resistance_bands:'Gumy oporowe',
  bench:'Ławka / krzesło', rings_trx:'Kółka / TRX', jump_rope:'Skakanka'
};
const LEVELS = {beginner:'Początkujący', intermediate:'Średni', advanced:'Zaawansowany'};
const LV = Object.keys(LEVELS);
const GOALS = {
  muscle:   {name:'Mięśnie',  sub:'8–12 powt.', sets:[3,3,4], rest:[75,60,60], rm:1,    ts:0},
  strength: {name:'Siła',     sub:'mniej powt.', sets:[3,4,4], rest:[90,75,60], rm:.7,   ts:0},
  fat_loss: {name:'Spalanie', sub:'krótkie przerwy', sets:[2,3,3], rest:[40,30,25], rm:1.25, ts:10},
  endurance:{name:'Kondycja', sub:'dużo powt.', sets:[2,3,3], rest:[30,25,20], rm:1.4,  ts:15},
};
const GOAL_NAMES = {...Object.fromEntries(Object.entries(GOALS).map(([k,v])=>[k,v.name])), fullbody:'Obwód FBW'};
const DURATIONS = [10,15,20,30,45,60];
const CARDIO_IDS = ['burpee','mountain_climber','jump_squat','high_knees','jumping_jack','bear_crawl','db_swing','db_thruster','shadow_boxing','jump_rope','lunge_jump','db_burpee'];
const WARMUP_IDS = ['jumping_jack','high_knees','inchworm','glute_bridge','bird_dog','squat','shadow_boxing','calf_raise','ski_step','step_back_forth','scapula_pushup','bridge_march','wall_pushup'];
const GROUP_ROT = {
  muscle:['chest','back','legs','shoulders','arms','core'],
  strength:['legs','chest','back','shoulders','arms','core'],
  fat_loss:['fullbody','legs','chest','cardio','back','core'],
  endurance:['cardio','legs','fullbody','core','shoulders','back'],
};
const RELATED = {chest:['triceps','shoulders'], back:['biceps','lower_back'], biceps:['back','forearms'], triceps:['chest','shoulders'],
  shoulders:['chest','back'], forearms:['biceps','back'], abs:['lower_back','glutes'], lower_back:['glutes','abs'], glutes:['hamstrings','quads'],
  quads:['glutes','calves'], hamstrings:['glutes','lower_back'], calves:['quads','glutes']};
const EX = Object.fromEntries(EXERCISES.map(e=>[e.id,e]));
const isCardio = e => e.group==='cardio' || CARDIO_IDS.includes(e.id);
const MODES = {sets:{name:'Serie', sub:'klasycznie'}, circuit:{name:'Obwód', sub:'40 s / 20 s', work:40, rest:20, rr:60}, tabata:{name:'Tabata', sub:'20 s / 10 s', work:20, rest:10, rr:60}};
const UP=['chest','back','shoulders','biceps','triceps'], LOW=['quads','hamstrings','glutes','calves','abs'], PUSH=['chest','shoulders','triceps'], PULL=['back','biceps','forearms','lower_back'], CORE=['abs','lower_back','glutes'];
const SPLITS = {1:[['Całe ciało',[]]], 2:[['Całe ciało A',[]],['Całe ciało B',[]]], 3:[['Góra',UP],['Dół',LOW],['Całe ciało',[]]],
  4:[['Góra',UP],['Dół',LOW],['Góra',UP],['Dół',LOW]], 5:[['Push',PUSH],['Pull',PULL],['Nogi',LOW],['Góra',UP],['Dół',LOW]],
  6:[['Push',PUSH],['Pull',PULL],['Nogi',LOW],['Push',PUSH],['Pull',PULL],['Nogi',LOW]], 7:[['Push',PUSH],['Pull',PULL],['Nogi',LOW],['Push',PUSH],['Pull',PULL],['Nogi',LOW],['Brzuch i core',CORE]]};
const DAYS=['Pn','Wt','Śr','Cz','Pt','So','Nd'], ICAL=['MO','TU','WE','TH','FR','SA','SU'];
const BODY=[['weight','Waga','kg'],['waist','Talia','cm'],['chest','Klatka','cm'],['hips','Biodra','cm'],['arm','Ramię','cm'],['thigh','Udo','cm']];
const weighted = e => e.eq.includes('dumbbells');

/* ───────────── Pamięć (localStorage) ───────────── */
const KEY = 'trening.v1';
const DEFAULT = {
  v:1, onboarded:false, equipment:['bodyweight'],
  plan:{goal:'muscle', duration:30, level:'intermediate', warmup:true, cooldown:true, mode:'sets', parts:[], cardio:false, focus:'all'},
  settings:{sound:true, voice:true, vibrate:true, wake:true, autostart:true, weekly:3, progress:true, dbKg:5},
  week:{days:[], duration:30, time:'18:00'}, body:[],
  history:[], favorites:[], prs:{}, draft:null, active:null
};
let S;
function load(){
  let raw=null;
  try{ raw = JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){}
  S = raw && typeof raw==='object' ? raw : structuredClone(DEFAULT);
  for(const k in DEFAULT) if(S[k]===undefined) S[k]=structuredClone(DEFAULT[k]);
  S.plan = {...DEFAULT.plan, ...S.plan};
  S.settings = {...DEFAULT.settings, ...S.settings};
  S.week = {...DEFAULT.week, ...S.week};
  if(!S.equipment.includes('bodyweight')) S.equipment.unshift('bodyweight');
}
let saveErr=false;
function save(){
  try{ localStorage.setItem(KEY, JSON.stringify(S)); saveErr=false; }
  catch(e){ if(!saveErr) toast('Nie udało się zapisać danych w telefonie'); saveErr=true; }
}
async function askPersist(){
  try{ if(navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist(); }catch(e){}
}

/* ───────────── Pomocnicze ───────────── */
const $ = s => document.querySelector(s);
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ico = (n,cls='') => `<svg class="${cls}"><use href="#i-${n}"/></svg>`;
const rnd = a => a[Math.floor(Math.random()*a.length)];
const shuffle = a => { a=[...a]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
const dayKey = d => { d=new Date(d); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const mmss = s => { s=Math.max(0,Math.ceil(s)); return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; };
const fmtDate = d => new Date(d).toLocaleDateString('pl-PL',{weekday:'short',day:'numeric',month:'short'});
const fmtTime = d => new Date(d).toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'});
const plural = (n,a,b,c) => n===1?a:(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20))?b:c;
const partsLabel = ps => ps.length ? ps.map(p=>PARTS[p]).join(', ') : 'Całe ciało';
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove('show'),2200); }
function gifHTML(e, cls='gif'){
  if(!e.gif) return `<div class="gif-miss">Brak animacji – wykonaj według opisu.</div>`;
  return `<img class="${cls}" src="${esc(e.gif)}" alt="${esc(e.name)}" loading="lazy" onerror="this.outerHTML='<div class=&quot;gif-miss&quot;>Animacja się nie wczytała – wykonaj według opisu.</div>'">`;
}

/* ───────────── Historia: ostatni trening każdej partii ───────────── */
function lastTrained(){
  const out={};
  for(const h of S.history){
    const t=new Date(h.date).getTime();
    for(const p of (h.parts||[])) if(!out[p]||out[p]<t) out[p]=t;
  }
  return out;
}
function freshParts(){ const lt=lastTrained(), now=Date.now(); return Object.keys(PARTS).filter(p=>lt[p] && now-lt[p] < 48*3600e3); }
function suggestedParts(){
  const lt=lastTrained(), now=Date.now();
  const main=['chest','back','shoulders','quads','hamstrings','glutes','abs','biceps','triceps'];
  const sorted = main.map(p=>[p, lt[p]?now-lt[p]:1e13]).filter(([,a])=>a>48*3600e3).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
  return sorted.slice(0,4).length ? sorted.slice(0,4) : ['abs','calves'];
}

/* ───────────── Generator treningu ───────────── */
function pool(plan){
  let p = EXERCISES.filter(e=>e.group!=='stretch' && e.eq.every(q=>S.equipment.includes(q)) && LV.indexOf(e.level)<=LV.indexOf(plan.level));
  if(plan.focus && plan.focus!=='all'){
    const f = p.filter(e=>e.eq.includes(plan.focus));
    p = f.length>=4 ? f : [...f, ...p.filter(e=>e.eq.length===1&&e.eq[0]==='bodyweight')];
  }
  return p;
}
/* pula do treningu: gdy wybrane są partie, a filtr sprzętu daje za mało ćwiczeń na nie,
   dołóż ćwiczenia z resztą sprzętu — ale tylko na wybrane partie */
function planPool(plan){
  const P = pool(plan);
  if(!plan.parts?.length || !plan.focus || plan.focus==='all') return P;
  const ids = new Set(P.map(e=>e.id));
  return [...P, ...pool({...plan, focus:'all'}).filter(e=>!ids.has(e.id) && plan.parts.includes(e.parts[0]))];
}
function prescribe(e, plan, wu=false){
  const g=GOALS[plan.goal]||GOALS.muscle, li=LV.indexOf(plan.level);
  if(e.group==='stretch') return {id:e.id, sets:1, rest:5, wu:true, cd:true, sec:30, reps:null};
  if(wu) return {id:e.id, sets:1, rest:15, wu:true, sec:e.timed?30:null, reps:e.timed?null:10};
  const it={id:e.id, sets:Math.max(2, g.sets[li]-(plan.duration<=15?1:0)), rest:g.rest[li], wu:false};
  if(e.timed){ it.sec = e.sec + g.ts + (li-1)*5; it.reps=null; }
  else { it.reps = Math.max(5, Math.round(e.reps*g.rm)); it.sec=null; }
  return it;
}
const workSec = it => it.sec ?? (it.reps*3+4);
const itemSec = it => it.sets*workSec(it) + (it.sets-1)*it.rest + it.rest*0.6 + 10;
const totalSec = items => items.reduce((a,it)=>a+itemSec(it),0);
function kcalOf(items){ return Math.round(items.reduce((a,it)=>a + it.sets*workSec(it)/60*(EX[it.id]?.kcal||6)*1.1 + it.sets*it.rest/60*1.6,0)); }

function generate(plan){
  const P = planPool(plan);
  const fb = e => plan.focus && plan.focus!=='all' && e.eq.includes(plan.focus) ? .6 : 0;
  const recent = new Set((S.history[0]?.ex||[]).map(x=>x.id));
  const used = new Set();
  const items = [];
  let warm=[];
  if(plan.warmup){
    warm = warmupFor(plan);
    warm.forEach(w=>used.add(w.id));
  }
  // sloty: partie (wybrane) albo rotacja grup zależna od celu
  let slots;
  if(plan.parts.length){
    slots = shuffle(plan.parts).map(p=>({score:e=>isCardio(e)?0:e.parts[0]===p?3+fb(e):0}));
    if(plan.cardio) slots.splice(Math.min(2,slots.length),0,{score:e=>isCardio(e)?3:0});
  } else {
    const rot=[...(GROUP_ROT[plan.goal]||GROUP_ROT.muscle)];
    if(plan.cardio && !rot.includes('cardio')) rot.splice(3,0,'cardio');
    slots = rot.map(g=>({score:e=>g==='cardio'?(isCardio(e)?3:0):(e.group===g?3:0)}));
  }
  const budget = plan.duration*60 - totalSec(warm);
  const fill = slots => {
    let si=0, misses=0;
    while(items.length<16 && misses<slots.length){
      const slot = slots[si % slots.length]; si++;
      const scored = P.filter(e=>!used.has(e.id)).map(e=>[e, slot.score(e) + (recent.has(e.id)?-.5:0) + (e.level===plan.level?.4:LV.indexOf(plan.level)-LV.indexOf(e.level)>1?-.4:0)]).filter(x=>x[1]>0);
      if(!scored.length){ misses++; continue; }
      misses=0;
      const best = Math.max(...scored.map(x=>x[1]));
      const e = rnd(scored.filter(x=>x[1]>=best-.5).map(x=>x[0]));
      const it = prescribe(e,plan);
      if(items.length>=3 && totalSec(items)+itemSec(it)*.6 > budget) return;
      items.push(it); used.add(e.id);
      if(totalSec(items) >= budget) return;
    }
  };
  fill(slots);
  // mało ćwiczeń na wybrane partie → dołóż mięśnie pokrewne
  if(plan.parts.length && items.length<4 && totalSec(items)<budget*.8){
    const rel=[...new Set(plan.parts.flatMap(p=>RELATED[p]||[]))].filter(p=>!plan.parts.includes(p));
    fill(rel.map(p=>({score:e=>isCardio(e)?0:e.parts[0]===p?3:0})));
  }
  // za mało ćwiczeń na wybrane partie → więcej serii zamiast pustego czasu
  for(let guard=0; items.length && totalSec(items) < budget*0.9 && guard<40; guard++){
    const it = items.filter(x=>x.sets<6).sort((a,b)=>a.sets-b.sets)[0];
    if(!it) break; it.sets++;
  }
  // kolejność: sąsiednie ćwiczenia na różne partie
  const ordered=[]; let rest=[...items];
  while(rest.length){
    const last = ordered.at(-1) && EX[ordered.at(-1).id].parts[0];
    const k = rest.findIndex(it=>EX[it.id].parts[0]!==last);
    ordered.push(rest.splice(k<0?0:k,1)[0]);
  }
  const name = plan.label || (plan.parts.length ? (plan.parts.length>3 ? `${plan.parts.length} partie` : plan.parts.map(p=>PARTS[p]).join(' + ')) : `Całe ciało · ${GOALS[plan.goal].name}`);
  let main;
  if(MODES[plan.mode]?.work){
    const n=Math.min(ordered.length, plan.duration<=15?4:plan.duration<=30?6:8), ids=ordered.slice(0,n).map(x=>x.id);
    const c=MODES[plan.mode], per=ids.length*(c.work+c.rest)+c.rr;
    main=circuitItems(ids, plan, Math.max(2,Math.min(10,Math.round(budget/per))));
  } else main=ordered.map(it=>progressItem(it,plan));
  const cool = plan.cooldown ? cooldownFor(main, plan) : [];
  return {id:'w'+Date.now(), created:new Date().toISOString(), name, plan:structuredClone(plan), items:[...warm,...main,...cool]};
}
function warmupFor(plan){
  const c = EXERCISES.filter(e=>WARMUP_IDS.includes(e.id) && e.eq.length===1 && e.eq[0]==='bodyweight');
  return shuffle(c).slice(0,plan.duration<=15?2:3).map(e=>prescribe(e,plan,true));
}
function circuitItems(ids, plan, rounds){
  const c=MODES[plan.mode], out=[];
  for(let r=1;r<=rounds;r++) ids.forEach((id,k)=>out.push({id, sets:1, sec:c.work, reps:null, rest:k===ids.length-1?(r===rounds?c.rest:c.rr):c.rest, wu:false, round:r}));
  return out;
}
const roundsOf = w => Math.max(0,...w.items.map(i=>i.round||0));
const mainIds = w => [...new Set(w.items.filter(i=>!i.wu).map(i=>i.id))];
function rebuildCircuit(w, ids){
  const warm=w.items.filter(i=>i.wu&&!i.cd), cool=w.items.filter(i=>i.cd);
  w.items=[...warm, ...(ids.length?circuitItems(ids, w.plan, roundsOf(w)||3):[]), ...cool];
}
function cooldownFor(main, plan){
  const sc={};
  for(const it of main){ const e=EX[it.id]; e.parts.forEach((p,k)=>sc[p]=(sc[p]||0)+(k?1:2)); }
  (plan.parts||[]).forEach(p=>sc[p]=(sc[p]||0)+100); // najpierw rozciąganie wybranych partii
  const top=Object.keys(sc).sort((a,b)=>sc[b]-sc[a]), st=EXERCISES.filter(e=>e.group==='stretch'&&e.eq.length===1&&e.eq[0]==='bodyweight'), used=new Set(), out=[];
  const n=plan.duration<=15?3:4;
  for(const p of top){ if(out.length>=n) break;
    const c=st.filter(e=>!used.has(e.id)&&e.id!=='st_wgs'&&e.parts[0]===p); const e=c.length?rnd(c):null;
    if(e){ used.add(e.id); out.push(prescribe(e,plan)); } }
  if(out.length<n) out.push(prescribe(EX.st_wgs,plan));
  return out.slice(0,n);
}
/* automatyczna progresja: na podstawie ostatniego wykonania tego ćwiczenia */
function lastPerf(id, goal){
  for(const h of S.history){
    const x=(h.ex||[]).find(e=>e.id===id); if(!x||!x.sets?.length) continue;
    const it=(h.items||[]).find(i=>i.id===id&&!i.wu&&!i.round); if(!it) return null;
    return h.goal===goal ? {sets:x.sets, it, rpe:h.rpe} : null;
  }
  return null;
}
function progressItem(it, plan){
  delete it.prog; delete it.kg;
  if(!S.settings.progress || it.wu || it.round) return it;
  const lp=lastPerf(it.id, plan.goal); if(!lp) return it;
  const e=EX[it.id], t=lp.it, easy=!lp.rpe||lp.rpe<=7, hard=lp.rpe>=9, all=lp.sets.length>=t.sets;
  if(it.sec!=null && t.sec){
    const hit=all&&lp.sets.every(s=>(s.sec||0)>=t.sec-1);
    it.sec = Math.max(15,Math.min(120, hit&&easy ? t.sec+5 : !hit&&hard ? t.sec-5 : t.sec));
    const d=it.sec-t.sec; it.prog = d>0?`+${d} s`:d<0?`${d} s`:'jak ostatnio';
  } else if(it.reps!=null && t.reps){
    const hit=all&&lp.sets.every(s=>(s.reps||0)>=t.reps);
    const kg=Math.max(0,...lp.sets.map(s=>s.kg||0));
    if(weighted(e) && kg){
      const step=kg<12?1:2;
      it.reps=t.reps; it.kg = hit&&easy ? kg+step : kg;
      it.prog = it.kg>kg ? `+${step} kg` : 'jak ostatnio';
    } else {
      const add = hit&&easy ? (lp.rpe&&lp.rpe<=5?2:1) : 0;
      const sub = !hit&&hard ? Math.min(2, t.reps-Math.max(...lp.sets.map(s=>s.reps||0))) : 0;
      it.reps = Math.max(3, Math.min(40, t.reps+add-Math.max(0,sub)));
      const d=it.reps-t.reps; it.prog = d>0?`+${d} powt.`:d<0?`${d} powt.`:'jak ostatnio';
    }
  }
  return it;
}
function alternativeFor(it, w){
  const e=EX[it.id], inW=new Set(w.items.map(x=>x.id));
  if(e.group==='stretch'){ const c=EXERCISES.filter(x=>x.group==='stretch'&&!inW.has(x.id)&&x.parts.some(p=>e.parts.includes(p))); return c.length?rnd(c):null; }
  const P = planPool(w.plan).filter(x=>!inW.has(x.id));
  let c = P.filter(x=>x.parts[0]===e.parts[0]);
  if(!c.length) c = P.filter(x=>x.parts.includes(e.parts[0]));
  if(!c.length) c = P.filter(x=>x.group===e.group);
  return c.length ? rnd(c) : null;
}

/* ───────────── Mapa ciała (SVG) ───────────── */
const FRONT = [
  ['n','<ellipse cx="80" cy="26" rx="15" ry="18"/>'],['n','<rect x="73" y="41" width="14" height="12" rx="4"/>'],
  ['shoulders','<ellipse cx="51" cy="66" rx="14" ry="12"/>'],['shoulders','<ellipse cx="109" cy="66" rx="14" ry="12"/>'],
  ['chest','<path d="M79 57 L62 59 Q51 63 53 77 Q57 92 71 93 L79 91 Z"/>'],['chest','<path d="M81 57 L98 59 Q109 63 107 77 Q103 92 89 93 L81 91 Z"/>'],
  ['biceps','<ellipse cx="44" cy="99" rx="8.5" ry="19" transform="rotate(10 44 99)"/>'],['biceps','<ellipse cx="116" cy="99" rx="8.5" ry="19" transform="rotate(-10 116 99)"/>'],
  ['forearms','<ellipse cx="36" cy="141" rx="7.5" ry="20" transform="rotate(13 36 141)"/>'],['forearms','<ellipse cx="124" cy="141" rx="7.5" ry="20" transform="rotate(-13 124 141)"/>'],
  ['n','<circle cx="30" cy="168" r="6"/>'],['n','<circle cx="130" cy="168" r="6"/>'],
  ...[96,109,122,135].flatMap(y=>[['abs',`<rect x="69" y="${y}" width="10.5" height="11.5" rx="3"/>`],['abs',`<rect x="80.5" y="${y}" width="10.5" height="11.5" rx="3"/>`]]),
  ['abs','<path d="M67 97 Q59 118 63 148 L67 148 Z"/>'],['abs','<path d="M93 97 Q101 118 97 148 L93 148 Z"/>'],
  ['n','<path d="M63 151 L97 151 L93 172 L80 179 L67 172 Z"/>'],
  ['quads','<ellipse cx="68" cy="214" rx="13" ry="36" transform="rotate(4 68 214)"/>'],['quads','<ellipse cx="92" cy="214" rx="13" ry="36" transform="rotate(-4 92 214)"/>'],
  ['n','<circle cx="67" cy="254" r="7"/>'],['n','<circle cx="93" cy="254" r="7"/>'],
  ['calves','<ellipse cx="66" cy="293" rx="9" ry="27"/>'],['calves','<ellipse cx="94" cy="293" rx="9" ry="27"/>'],
  ['n','<ellipse cx="64" cy="328" rx="9" ry="5"/>'],['n','<ellipse cx="96" cy="328" rx="9" ry="5"/>'],
];
const BACK = [
  ['n','<ellipse cx="80" cy="26" rx="15" ry="18"/>'],['n','<rect x="73" y="41" width="14" height="12" rx="4"/>'],
  ['back','<path d="M80 47 L64 58 L72 74 L80 90 L88 74 L96 58 Z"/>'],
  ['shoulders','<ellipse cx="51" cy="66" rx="14" ry="12"/>'],['shoulders','<ellipse cx="109" cy="66" rx="14" ry="12"/>'],
  ['back','<path d="M63 63 Q55 74 59 100 Q65 115 78 119 L78 93 L70 77 Z"/>'],['back','<path d="M97 63 Q105 74 101 100 Q95 115 82 119 L82 93 L90 77 Z"/>'],
  ['triceps','<ellipse cx="44" cy="99" rx="8.5" ry="19" transform="rotate(10 44 99)"/>'],['triceps','<ellipse cx="116" cy="99" rx="8.5" ry="19" transform="rotate(-10 116 99)"/>'],
  ['forearms','<ellipse cx="36" cy="141" rx="7.5" ry="20" transform="rotate(13 36 141)"/>'],['forearms','<ellipse cx="124" cy="141" rx="7.5" ry="20" transform="rotate(-13 124 141)"/>'],
  ['n','<circle cx="30" cy="168" r="6"/>'],['n','<circle cx="130" cy="168" r="6"/>'],
  ['lower_back','<rect x="65" y="121" width="30" height="27" rx="7"/>'],
  ['glutes','<ellipse cx="70" cy="167" rx="12.5" ry="15"/>'],['glutes','<ellipse cx="90" cy="167" rx="12.5" ry="15"/>'],
  ['hamstrings','<ellipse cx="68" cy="219" rx="12" ry="32" transform="rotate(3 68 219)"/>'],['hamstrings','<ellipse cx="92" cy="219" rx="12" ry="32" transform="rotate(-3 92 219)"/>'],
  ['n','<circle cx="67" cy="256" r="6"/>'],['n','<circle cx="93" cy="256" r="6"/>'],
  ['calves','<ellipse cx="66" cy="290" rx="10.5" ry="28"/>'],['calves','<ellipse cx="94" cy="290" rx="10.5" ry="28"/>'],
  ['n','<ellipse cx="64" cy="328" rx="9" ry="5"/>'],['n','<ellipse cx="96" cy="328" rx="9" ry="5"/>'],
];
function figure(shapes, label, sel, fresh){
  const body = shapes.map(([p,s])=> p==='n'
    ? s.replace('/>',' class="bm-n"/>')
    : s.replace('/>',` class="bm-p${sel.includes(p)?' on':''}${fresh.includes(p)?' fresh':''}" data-part="${p}" role="button" tabindex="0" aria-label="${PARTS[p]}" aria-pressed="${sel.includes(p)}"><title>${PARTS[p]}</title></${s.match(/^<(\w+)/)[1]}>`)).join('');
  return `<figure><svg viewBox="18 4 124 334" aria-label="Sylwetka – ${label}">${body}</svg><figcaption>${label}</figcaption></figure>`;
}

/* ───────────── Widoki ───────────── */
let tab='plan';
function render(){
  document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
  const v = {plan:viewPlan, library:viewLibrary, progress:viewProgress, settings:viewSettings}[tab]();
  $('#view').innerHTML = v;
  $('#title').textContent = {plan:'Trening', library:'Ćwiczenia', progress:'Postępy', settings:'Ustawienia'}[tab];
  const st = stats();
  $('#topInfo').textContent = st.streak ? `seria ${st.streak} ${plural(st.streak,'dzień','dni','dni')}` : '';
  if(tab==='settings') navigator.storage?.persisted?.().then(p=>{ const el=$('#persistInfo'); if(el) el.textContent=p?'Pamięć trwała jest włączona – system jej nie wyczyści.':''; }).catch(()=>{});
}

function viewPlan(){
  const p=S.plan, fresh=freshParts();
  const presetOn = id => { const pr=PRESETS.find(x=>x.id===id); return pr.parts && pr.parts.length===p.parts.length && pr.parts.every(x=>p.parts.includes(x)); };
  let h='';
  if(S.active){
    const it=S.active.w.items[S.active.i];
    h+=`<div class="card row between" style="border-color:var(--acc);margin-top:6px"><div><b>Niedokończony trening</b><p class="muted" style="margin:2px 0 0;font-size:14px">${esc(S.active.w.name)} · ćwiczenie ${S.active.i+1}/${S.active.w.items.length}: ${esc(EX[it.id].name)}</p></div>
      <div class="row"><button class="ibtn" data-act="dropActive" aria-label="Porzuć">${ico('x')}</button><button class="btn pri sm" data-act="resume">${ico('play')}Wznów</button></div></div>`;
  }
  h+=weekCard();
  h+=`<div class="bodymap" style="margin-top:8px">
      <span class="bm-sel">${p.parts.length?esc(partsLabel(p.parts)):'Całe ciało'}</span>
      ${figure(FRONT,'Przód',p.parts,fresh)}${figure(BACK,'Tył',p.parts,fresh)}
    </div>
    <div class="legend"><span><i style="background:var(--acc)"></i>Wybrane</span><span><i style="background:#5a4a2e"></i>Trenowane w ost. 48 h</span><span>Dotknij mięśnia, aby wybrać</span></div>
    <div class="presets">${PRESETS.map(pr=>`<button class="chip sm${(pr.id==='all'&&!p.parts.length)||(pr.parts&&pr.id!=='all'&&presetOn(pr.id))?' on':''}" data-act="preset" data-id="${pr.id}">${pr.name}</button>`).join('')}
      <button class="chip sm${p.cardio?' on':''}" data-act="cardio">+ Cardio</button></div>

    <h2>Cel</h2>
    <div class="seg">${Object.entries(GOALS).map(([k,g])=>`<button class="${p.goal===k?'on':''}" data-act="goal" data-v="${k}">${g.name}<small>${g.sub}</small></button>`).join('')}</div>
    <h2>Czas <small>${p.duration} min</small></h2>
    <div class="seg">${DURATIONS.map(d=>`<button class="${p.duration===d?'on':''}" data-act="dur" data-v="${d}">${d}</button>`).join('')}</div>
    <h2>Poziom</h2>
    <div class="seg">${LV.map(l=>`<button class="${p.level===l?'on':''}" data-act="level" data-v="${l}">${LEVELS[l]}</button>`).join('')}</div>
    <h2>Sprzęt <small><button data-act="tab" data-v="settings" style="color:var(--acc);font-weight:700">zmień</button></small></h2>
    <div class="chips"><button class="chip sm${p.focus==='all'?' on':''}" data-act="focus" data-v="all">Cały mój sprzęt</button>
      ${S.equipment.map(q=>`<button class="chip sm${p.focus===q?' on':''}" data-act="focus" data-v="${q}">Tylko ${EQUIP[q].toLowerCase()}</button>`).join('')}</div>
    <h2>Tryb</h2>
    <div class="seg">${Object.entries(MODES).map(([k,m])=>`<button class="${p.mode===k?'on':''}" data-act="mode" data-v="${k}">${m.name}<small>${m.sub}</small></button>`).join('')}</div>
    <div class="card" style="margin-top:14px;padding:4px 14px"><label class="switch"><span>Rozgrzewka<small>2–3 lekkie ćwiczenia na start</small></span><input type="checkbox" data-act="warmup" ${p.warmup?'checked':''}></label>
    <label class="switch"><span>Rozciąganie na koniec<small>3–4 ćwiczenia na trenowane partie</small></span><input type="checkbox" data-act="cooldown" ${p.cooldown?'checked':''}></label></div>
    <button class="btn pri block" style="margin-top:16px" data-act="generate">${ico('bolt')}${S.draft?'Ułóż nowy trening':'Ułóż trening'}</button>`;

  if(S.draft) h+=draftHTML(S.draft);

  if(S.favorites.length){
    h+=`<h2>Zapisane treningi</h2>`+S.favorites.map((f,i)=>`<div class="ex"><span class="n">${ico('star')}</span>
      <button style="text-align:left" data-act="loadFav" data-i="${i}"><h3>${esc(f.name)}</h3><p>${f.items.length} ćw. · ~${Math.round(totalSec(f.items)/60)} min · ${GOAL_NAMES[f.plan.goal]||''}</p></button>
      <div class="acts"><button data-act="delFav" data-i="${i}" aria-label="Usuń">${ico('trash')}</button></div></div>`).join('');
  }
  return h;
}
function draftHTML(w){
  const min=Math.round(totalSec(w.items)/60), circ=roundsOf(w), ids=mainIds(w), main=ids.length;
  const mode=MODES[w.plan.mode]||MODES.sets;
  const shown = circ ? w.items.filter(i=>i.wu||i.round===1) : w.items;
  let n=0;
  return `<div class="wo-head"><h2>${esc(w.name)}</h2><span class="tag acc">${circ?mode.name:GOAL_NAMES[w.plan.goal]}</span></div>
  <div class="stats3"><div class="stat"><b>~${min}</b><span>minut</span></div><div class="stat"><b>${main}</b><span>${plural(main,'ćwiczenie','ćwiczenia','ćwiczeń')}</span></div><div class="stat"><b>~${kcalOf(w.items)}</b><span>kcal</span></div></div>
  ${circ?`<div class="card row between" style="margin-bottom:8px"><span><b>${circ} ${plural(circ,'runda','rundy','rund')}</b> · ${mode.work} s pracy, ${mode.rest} s przerwy</span><span class="row"><button class="ibtn" data-act="rounds" data-v="-1" aria-label="Mniej rund">${ico('minus')}</button><button class="ibtn" data-act="rounds" data-v="1" aria-label="Więcej rund">${ico('plus')}</button></span></div>`:''}
  ${shown.map(it=>{const e=EX[it.id], i=w.items.indexOf(it); if(!it.wu) n++; return `<div class="ex${it.wu?' wu':''}"><span class="n">${it.cd?'S':it.wu?'R':n}</span>
    <button style="text-align:left" data-act="exInfo" data-id="${e.id}"><h3>${esc(e.name)}</h3><p>${circ&&!it.wu?`${it.sec} s w każdej rundzie`:`${it.sets} × ${it.sec?it.sec+' s':it.reps+' powt.'}${it.kg?' · '+it.kg+' kg':''}`}${it.cd?' · rozciąganie':it.wu?' · rozgrzewka':circ?'':' · przerwa '+it.rest+' s'} · ${esc(PARTS[e.parts[0]])}${it.prog?` <span class="tag ${it.prog==='jak ostatnio'?'':'acc'}">${it.prog}</span>`:''}</p></button>
    <div class="acts">${it.wu&&!it.cd?'':`<button data-act="swap" data-i="${i}" aria-label="Zamień">${ico('swap')}</button>`}<button data-act="rm" data-i="${i}" aria-label="Usuń">${ico('x')}</button></div></div>`;}).join('')}
  <button class="btn ghost block sm" data-act="addEx">${ico('plus')}Dodaj ćwiczenie</button>
  <div class="sticky-cta"><button class="btn pri" data-act="start">${ico('play')}Start treningu</button><button class="ibtn" style="width:52px;height:52px" data-act="saveFav" aria-label="Zapisz trening">${ico('star')}</button></div>`;
}

let libQ='', libPart='', libMine=true;
function viewLibrary(){
  return `<input type="search" id="libQ" placeholder="Szukaj ćwiczenia…" value="${esc(libQ)}" style="margin-top:6px">
  <div class="presets"><button class="chip sm${!libPart?' on':''}" data-act="libPart" data-v="">Wszystkie</button>${Object.entries(PARTS).map(([k,v])=>`<button class="chip sm${libPart===k?' on':''}" data-act="libPart" data-v="${k}">${v}</button>`).join('')}<button class="chip sm${libPart==='cardio'?' on':''}" data-act="libPart" data-v="cardio">Cardio</button><button class="chip sm${libPart==='stretch'?' on':''}" data-act="libPart" data-v="stretch">Rozciąganie</button></div>
  <div class="card" style="margin:10px 0;padding:4px 14px"><label class="switch"><span>Tylko z moim sprzętem</span><input type="checkbox" data-act="libMine" ${libMine?'checked':''}></label></div>
  <div id="libList">${libListHTML()}</div>`;
}
function libListHTML(){
  const q=libQ.trim().toLowerCase();
  const list=EXERCISES.filter(e=>(!libMine||e.eq.every(x=>S.equipment.includes(x)))
    && (!libPart || (libPart==='cardio'?isCardio(e):libPart==='stretch'?e.group==='stretch':e.parts.includes(libPart)))
    && (!q || e.name.toLowerCase().includes(q))).sort((a,b)=>a.name.localeCompare(b.name,'pl'));
  if(!list.length) return `<p class="muted">Brak ćwiczeń dla tych filtrów.</p>`;
  return `<p class="muted" style="font-size:13px;margin:4px 2px 8px">${list.length} ${plural(list.length,'ćwiczenie','ćwiczenia','ćwiczeń')}</p>`+list.map(e=>`<button class="lib-item" data-act="exInfo" data-id="${e.id}"><span class="lvl ${e.level}"></span><span class="grow"><h3>${esc(e.name)}</h3><p>${e.parts.slice(0,3).map(p=>PARTS[p]).join(' · ')} — ${e.eq.map(x=>EQUIP[x]).join(', ')}</p></span>${S.prs[e.id]?ico('trophy'):''}</button>`).join('');
}

function stats(){
  const now=new Date(), days=new Set(S.history.map(h=>dayKey(h.date)));
  let streak=0, d=new Date(now);
  if(!days.has(dayKey(d))) d.setDate(d.getDate()-1);
  while(days.has(dayKey(d))){ streak++; d.setDate(d.getDate()-1); }
  const mon=new Date(now); mon.setHours(0,0,0,0); mon.setDate(mon.getDate()-((mon.getDay()+6)%7));
  const week=S.history.filter(h=>new Date(h.date)>=mon);
  return {streak, week:week.length, weekMin:week.reduce((a,h)=>a+(h.min||0),0), total:S.history.length,
    totalMin:S.history.reduce((a,h)=>a+(h.min||0),0), mon};
}
function viewProgress(){
  const st=stats(), target=S.settings.weekly;
  let h=`<div class="card row" style="gap:16px;margin-top:6px"><div class="ring" style="--p:${Math.min(100,st.week/target*100)}"><b>${st.week}/${target}</b></div>
    <div><b style="font-size:18px">${st.week>=target?'Cel tygodnia osiągnięty':'Cel tygodnia'}</b><p class="muted" style="margin:2px 0 0;font-size:14px">${st.week>=target?'Świetna robota – tak trzymaj.':`Jeszcze ${target-st.week} ${plural(target-st.week,'trening','treningi','treningów')} do celu.`} W tym tygodniu ${st.weekMin} min.</p></div></div>
  <div class="stats3" style="margin-top:8px"><div class="stat"><b>${st.streak}</b><span>seria dni</span></div><div class="stat"><b>${st.total}</b><span>treningów</span></div><div class="stat"><b>${Math.round(st.totalMin/60*10)/10}</b><span>godzin łącznie</span></div></div>`;
  if(!S.history.length) return h+`<div class="card" style="text-align:center;padding:28px 16px;margin-top:12px"><b>Tu pojawią się Twoje postępy</b><p class="muted">Ukończ pierwszy trening, a zobaczysz wykresy, kalendarz i rekordy.</p><button class="btn pri" data-act="tab" data-v="plan">${ico('bolt')}Ułóż trening</button></div>`+bodyHTML();

  // minuty w ostatnich 8 tygodniach
  const weeks=[...Array(8)].map((_,i)=>{const s=new Date(st.mon); s.setDate(s.getDate()-7*(7-i)); const e=new Date(s); e.setDate(e.getDate()+7);
    return {s, m:S.history.filter(x=>{const d=new Date(x.date);return d>=s&&d<e;}).reduce((a,x)=>a+(x.min||0),0)};});
  const mx=Math.max(30,...weeks.map(w=>w.m));
  h+=`<h2>Minuty treningu <small>8 tygodni</small></h2><div class="card"><div class="bars">${weeks.map((w,i)=>`<div><b style="font-size:11px">${w.m||''}</b><i class="${i===7?'now':''}" style="height:${w.m/mx*100}%"></i><span>${w.s.getDate()}.${w.s.getMonth()+1}</span></div>`).join('')}</div></div>`;

  // partie – serie w 30 dni
  const since=Date.now()-30*864e5, cnt={};
  for(const x of S.history) if(new Date(x.date).getTime()>=since) for(const e of (x.ex||[])){ const ex=EX[e.id]; if(!ex) continue;
    ex.parts.forEach((p,k)=>cnt[p]=(cnt[p]||0)+(e.sets?.length||0)*(k===0?1:.5)); }
  const rows=Object.keys(PARTS).map(p=>[p,Math.round(cnt[p]||0)]).sort((a,b)=>b[1]-a[1]); const m2=Math.max(1,...rows.map(r=>r[1]));
  h+=`<h2>Partie mięśni <small>serie w 30 dni</small></h2><div class="card">${rows.map(([p,n])=>`<div class="hbar"><span>${PARTS[p]}</span><div><i style="width:${n/m2*100}%"></i></div><b>${n}</b></div>`).join('')}
    <p class="muted" style="font-size:13px;margin:8px 0 0">Mięśnie pomocnicze liczą się jako pół serii. Najmniej trenowane: ${rows.slice(-3).map(r=>PARTS[r[0]]).join(', ')}.</p></div>`;

  // kalendarz 5 tygodni
  const perDay={}; S.history.forEach(x=>{const k=dayKey(x.date);perDay[k]=(perDay[k]||0)+(x.min||0);});
  const start=new Date(st.mon); start.setDate(start.getDate()-28); const today=dayKey(new Date());
  h+=`<h2>Kalendarz</h2><div class="card"><div class="cal">${['Pn','Wt','Śr','Cz','Pt','So','Nd'].map(d=>`<span>${d}</span>`).join('')}${[...Array(35)].map((_,i)=>{const d=new Date(start);d.setDate(d.getDate()+i);const k=dayKey(d),m=perDay[k]||0;return `<i class="${m?(m>=30?'l2':'l1'):''}${k===today?' today':''}" title="${k}${m?': '+m+' min':''}"></i>`;}).join('')}</div></div>`;

  // rekordy
  const prs=Object.entries(S.prs).filter(([id])=>EX[id]).slice(0,12);
  if(prs.length) h+=`<h2>Rekordy</h2><div class="card">${prs.map(([id,r])=>`<div class="switch"><span>${esc(EX[id].name)}</span><b>${r.kg?r.kg+' kg × '+r.reps:r.sec?r.sec+' s':r.reps+' powt.'}</b></div>`).join('')}</div>`;

  h+=bodyHTML();
  h+=`<h2>Historia</h2>`+S.history.slice(0,60).map((x,i)=>`<details class="hist"><summary><div><h3>${esc(x.name||'Trening')}</h3><p>${fmtDate(x.date)}, ${fmtTime(x.date)} · ${x.min||0} min${x.kcal?' · ~'+x.kcal+' kcal':''}${x.rpe?' · RPE '+x.rpe:''}</p></div>${ico('info')}</summary>
    ${(x.ex||[]).length?`<ul>${x.ex.map(e=>`<li>${esc(EX[e.id]?.name||e.name||e.id)}: ${(e.sets||[]).map(s=>s.kg?`${s.kg}×${s.reps}`:s.sec?s.sec+'s':s.reps).join(', ')}</li>`).join('')}</ul>`:''}
    ${x.note?`<p style="margin:6px 0"><i>${esc(x.note)}</i></p>`:''}
    <div class="row" style="margin-top:8px">${(x.ex||[]).length?`<button class="btn sm" data-act="repeat" data-i="${i}">${ico('refresh')}Powtórz</button>`:''}<button class="btn sm danger" data-act="delHist" data-i="${i}">${ico('trash')}Usuń</button></div></details>`).join('');
  return h;
}

let installEvt=null;
function viewSettings(){
  const s=S.settings, sw=(k,t,sub)=>`<label class="switch"><span>${t}${sub?`<small>${sub}</small>`:''}</span><input type="checkbox" data-act="set" data-k="${k}" ${s[k]?'checked':''}></label>`;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return `<h2 style="margin-top:6px">Twój sprzęt</h2>${equipGrid()}
  <h2>Podczas treningu</h2><div class="card" style="padding:4px 14px">
    ${sw('progress','Automatyczna progresja','Gdy ostatnio poszło łatwo, dodaje powtórzenia, sekundy lub kilogramy')}
    ${sw('autostart','Automatyczny start','Po przerwie odliczanie 3-2-1 rusza samo')}
    ${sw('sound','Dźwięki','Sygnały odliczania i końca serii')}
    ${sw('voice','Komunikaty głosowe','Lektor czyta nazwę ćwiczenia')}
    ${sw('vibrate','Wibracje','Na Androidzie')}
    ${sw('wake','Nie wygaszaj ekranu','W trakcie treningu')}</div>
  <h2>Cel tygodniowy <small>${s.weekly} ${plural(s.weekly,'trening','treningi','treningów')}</small></h2>
  <div class="seg">${[2,3,4,5,6].map(n=>`<button class="${s.weekly===n?'on':''}" data-act="weekly" data-v="${n}">${n}</button>`).join('')}</div>
  <h2>Twoje dane</h2><div class="card">
    <p style="margin:0 0 10px">Wszystko zapisuje się <b>w pamięci tego telefonu</b> – nie znika po zamknięciu aplikacji. <span id="persistInfo" class="muted"></span></p>
    <p class="muted" style="margin:0 0 12px;font-size:14px">${S.history.length} ${plural(S.history.length,'trening','treningi','treningów')} w historii · ${S.favorites.length} zapisanych planów. Kopia zapasowa przyda się przy zmianie telefonu.</p>
    <div class="row wrap"><button class="btn sm" data-act="export">Zapisz kopię do pliku</button>${navigator.canShare?`<button class="btn sm" data-act="share">Udostępnij kopię</button>`:''}
    <label class="btn sm">Wczytaj kopię<input type="file" accept=".json,application/json" data-act="import" hidden></label></div>
    <p class="muted" style="font-size:13px;margin:10px 0 0">Wczytasz też plik kopii ze starej wersji aplikacji (Streamlit).</p></div>
  <h2>Animacje ćwiczeń</h2><div class="card"><p style="margin:0 0 10px">Animacje są częścią aplikacji. Pobierz je wszystkie naraz (ok. 16 MB), żeby działały bez internetu.</p>
    <button class="btn sm" data-act="dlAnim" id="dlAnim">Pobierz animacje do pracy offline</button></div>
  <h2>Zainstaluj na telefonie</h2><div class="card">${standalone?'<p style="margin:0">Aplikacja jest zainstalowana. Działa także bez internetu.</p>':
    `${installEvt?`<button class="btn pri block" data-act="install">Zainstaluj aplikację</button>`:''}
    <p style="margin:${installEvt?'10px':0} 0 0;font-size:15px"><b>iPhone:</b> w Safari dotknij Udostępnij, potem „Do ekranu początkowego”.<br><b>Android:</b> w Chrome menu ⋮, potem „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”.</p>
    <p class="muted" style="font-size:13px;margin:8px 0 0">Po instalacji aplikacja otwiera się jak zwykła apka i działa offline.</p>`}</div>
  <h2>Pozostałe</h2><div class="row wrap"><button class="btn sm" data-act="onboard">Pokaż powitanie</button><button class="btn sm danger" data-act="wipe">Usuń wszystkie dane</button></div>
  <p class="muted" style="font-size:12px;margin-top:20px">Trening · wersja 2.5 · animacje ćwiczeń: ExerciseGymGifsDB</p>`;
}
function equipGrid(){
  return `<div class="eq-grid">${Object.entries(EQUIP).map(([k,v])=>`<button class="eq${S.equipment.includes(k)?' on':''}" data-act="eq" data-v="${k}" ${k==='bodyweight'?'aria-disabled="true"':''}><span>${v}</span><span class="dot">${S.equipment.includes(k)?ico('check'):''}</span></button>`).join('')}</div>`;
}

/* ───────────── Plan tygodnia ───────────── */
const isoDay = d => (new Date(d).getDay()+6)%7+1;
function weekPlan(){ const days=S.week.days, sp=SPLITS[days.length]||[]; return days.map((d,k)=>({d, label:sp[k][0], parts:sp[k][1]})); }
function weekToday(){ return weekPlan().find(x=>x.d===isoDay(new Date())) || null; }
function weekCard(){
  if(!S.week.days.length) return `<div class="card row between" style="margin-top:6px"><div><b>Plan tygodnia</b><p class="muted" style="margin:2px 0 0;font-size:14px">Wybierz dni, a aplikacja rozpisze treningi i przypomni o nich.</p></div><button class="btn sm" data-act="weekEdit">Ustaw</button></div>`;
  const wp=weekPlan(), td=isoDay(new Date()), t=weekToday(), st=stats();
  const doneDays=new Set(S.history.filter(h=>new Date(h.date)>=st.mon).map(h=>isoDay(h.date)));
  const next = wp.find(x=>x.d>td) || wp[0];
  return `<div class="card" style="margin-top:6px"><div class="week">${DAYS.map((n,k)=>{const d=k+1, p=wp.find(x=>x.d===d);
    return `<div class="${d===td?'today':''}${doneDays.has(d)?' done':''}${p?' plan':''}"><span>${n}</span><i>${doneDays.has(d)?ico('check'):''}</i><small>${p?esc(p.label.replace('Całe ciało','FBW')):''}</small></div>`;}).join('')}</div>
    ${t?`<div class="row between" style="margin-top:12px"><div><b style="font-size:18px">Dziś: ${esc(t.label)}</b><p class="muted" style="margin:0;font-size:14px">${S.week.duration} min${doneDays.has(td)?' · dzisiejszy trening zrobiony':''}</p></div><button class="btn pri sm" data-act="weekGo">${ico('bolt')}Ułóż</button></div>`
      :`<p style="margin:12px 0 0"><b>Dziś odpoczynek.</b> <span class="muted">Następny: ${DAYS[next.d-1]} – ${esc(next.label)}</span></p>`}
    <button class="muted" style="font-size:13px;margin-top:8px;text-decoration:underline" data-act="weekEdit">Zmień plan tygodnia</button></div>`;
}
function weekSheet(){
  const wp=weekPlan();
  sheet(`<div class="row between"><h2 style="margin:0">Plan tygodnia</h2><button class="ibtn" data-act="weekDone" aria-label="Zamknij">${ico('x')}</button></div>
    <p class="muted">Wybierz dni treningowe – podział na partie ustawi się sam.</p>
    <div class="chips">${DAYS.map((n,k)=>`<button class="chip${S.week.days.includes(k+1)?' on':''}" data-act="weekDay" data-v="${k+1}">${n}</button>`).join('')}</div>
    ${wp.length?`<div class="card" style="margin-top:12px">${wp.map(x=>`<div class="switch"><span>${DAYS[x.d-1]}</span><b>${esc(x.label)}</b></div>`).join('')}</div>`:''}
    <h2>Czas treningu</h2><div class="seg">${DURATIONS.map(d=>`<button class="${S.week.duration===d?'on':''}" data-act="weekDur" data-v="${d}">${d}</button>`).join('')}</div>
    <h2>Przypomnienia</h2>
    <div class="row"><label for="weekTime" class="grow">Godzina treningu</label><input type="time" id="weekTime" value="${esc(S.week.time)}" style="width:130px;min-height:48px;border-radius:14px;border:1px solid var(--line);background:var(--s1);padding:8px 12px;font-size:16px"></div>
    <button class="btn block" style="margin-top:12px" data-act="ics">Dodaj przypomnienia do kalendarza</button>
    <p class="muted" style="font-size:13px;margin:8px 0 0">Pobierzesz plik kalendarza z powtarzającymi się treningami i powiadomieniem 10 minut wcześniej. Otwórz go, a telefon doda je do kalendarza – przypomnienia działają nawet przy zamkniętej aplikacji.</p>
    <button class="btn pri block" style="margin-top:14px" data-act="weekDone">Gotowe</button>`);
}
function buildICS(){
  const [hh,mm]=(S.week.time||'18:00').split(':').map(Number), pad=n=>String(n).padStart(2,'0');
  const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  const url=location.href.split('#')[0];
  const ev=weekPlan().map(x=>{
    const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()+((x.d-isoDay(d)+7)%7));
    const st=`${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}T${pad(hh)}${pad(mm)}00`;
    return ['BEGIN:VEVENT',`UID:trening-${x.d}-${stamp}@trening`,`DTSTAMP:${stamp}`,`DTSTART:${st}`,`DURATION:PT${S.week.duration}M`,
      `RRULE:FREQ=WEEKLY;BYDAY=${ICAL[x.d-1]}`,`SUMMARY:Trening – ${x.label}`,`DESCRIPTION:${S.week.duration} min. Otwórz aplikację: ${url}`,`URL:${url}`,
      'BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:Za 10 minut trening – ${x.label}`,'TRIGGER:-PT10M','END:VALARM','END:VEVENT'].join('\r\n');
  });
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Trening//PL','CALSCALE:GREGORIAN',...ev,'END:VCALENDAR'].join('\r\n')+'\r\n';
}

/* ───────────── Wykresy, pomiary ───────────── */
function lineChart(pts, unit){
  const W=320,H=150,L=34,Rr=10,T=14,B=24; let ys=pts.map(p=>p.y), mn=Math.min(...ys), mx=Math.max(...ys);
  if(mn===mx){ mn-=1; mx+=1; } const pad=(mx-mn)*.12; mn-=pad; mx+=pad;
  const X=i=>L+i*(W-L-Rr)/Math.max(1,pts.length-1), Y=v=>T+(mx-v)/(mx-mn)*(H-T-B), f=v=>Math.round(v*10)/10;
  const lab=d=>new Date(d).toLocaleDateString('pl-PL',{day:'numeric',month:'numeric'});
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Wykres">
    ${[mx-pad,mn+pad].map(v=>`<line x1="${L}" x2="${W-Rr}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end">${f(v)}</text>`).join('')}
    <polyline points="${pts.map((p,i)=>`${X(i)},${Y(p.y)}`).join(' ')}" class="ln"/>
    ${pts.map((p,i)=>`<circle cx="${X(i)}" cy="${Y(p.y)}" r="${i===pts.length-1?4.5:3}" class="${i===pts.length-1?'last':''}"/>`).join('')}
    <text x="${L}" y="${H-6}">${lab(pts[0].x)}</text><text x="${W-Rr}" y="${H-6}" text-anchor="end">${lab(pts.at(-1).x)}</text>
    <text x="${Math.min(X(pts.length-1),W-Rr)}" y="${Math.max(11,Y(pts.at(-1).y)-9)}" text-anchor="end" class="val">${f(pts.at(-1).y)} ${unit}</text></svg>`;
}
function exChart(id){
  const e=EX[id], pts=[]; let unit='powt.';
  for(const h of [...S.history].reverse()){
    const x=(h.ex||[]).find(z=>z.id===id); if(!x||!x.sets?.length) continue;
    const kg=Math.max(0,...x.sets.map(s=>s.kg||0)), sec=Math.max(0,...x.sets.map(s=>s.sec||0)), reps=Math.max(0,...x.sets.map(s=>s.reps||0));
    if(weighted(e)&&kg){ pts.push({x:h.date,y:kg}); unit='kg'; } else if(sec){ pts.push({x:h.date,y:sec}); unit='s'; } else if(reps) pts.push({x:h.date,y:reps});
  }
  if(pts.length<2) return `<p class="muted" style="font-size:14px">${pts.length?'Wykres postępu pojawi się po drugim treningu z tym ćwiczeniem.':'Po treningu z tym ćwiczeniem zobaczysz tu wykres postępu.'}</p>`;
  return `<h2 style="font-size:17px">Twój postęp <small>najlepsza seria</small></h2><div class="card" style="padding:8px">${lineChart(pts.slice(-20),unit)}</div>`;
}
function bodyHTML(){
  let h=`<h2>Pomiary ciała</h2>`;
  if(!S.body.length) return h+`<div class="card row between"><p class="muted" style="margin:0;font-size:14px">Waga i obwody raz w tygodniu pokażą postęp lepiej niż lustro.</p><button class="btn sm" data-act="bodyAdd">${ico('plus')}Dodaj</button></div>`;
  const last=k=>S.body.find(b=>b[k]>0), first=k=>[...S.body].reverse().find(b=>b[k]>0);
  h+=`<div class="stats3">${BODY.filter(([k])=>last(k)).map(([k,n,u])=>{const l=last(k)[k], f0=first(k)[k], d=Math.round((l-f0)*10)/10;
    return `<div class="stat"><b>${l}<small style="font-size:13px;font-weight:600"> ${u}</small></b><span>${n}${d?` · ${d>0?'+':''}${d}`:''}</span></div>`;}).join('')}</div>`;
  const wpts=[...S.body].reverse().filter(b=>b.weight>0).map(b=>({x:b.date,y:b.weight}));
  if(wpts.length>=2) h+=`<div class="card" style="padding:8px;margin-bottom:8px">${lineChart(wpts.slice(-30),'kg')}</div>`;
  h+=`<div class="row"><button class="btn sm" data-act="bodyAdd">${ico('plus')}Dodaj pomiar</button></div>
    <details class="hist" style="margin-top:8px"><summary><span class="muted">Wszystkie pomiary (${S.body.length})</span>${ico('info')}</summary>
    ${S.body.slice(0,40).map((b,i)=>`<div class="switch"><span>${fmtDate(b.date)}<small>${BODY.filter(([k])=>b[k]).map(([k,n,u])=>`${n} ${b[k]} ${u}`).join(' · ')}</small></span><button class="ibtn" data-act="bodyDel" data-i="${i}" aria-label="Usuń pomiar">${ico('trash')}</button></div>`).join('')}</details>`;
  return h;
}
function bodySheet(){
  const prev=k=>S.body.find(b=>b[k]>0)?.[k]??'';
  sheet(`<div class="row between"><h2 style="margin:0">Nowy pomiar</h2><button class="ibtn" data-act="closeSheet" aria-label="Zamknij">${ico('x')}</button></div>
    <p class="muted">Wpisz to, co mierzysz – resztę zostaw pustą. Najlepiej rano, przed jedzeniem.</p>
    <div class="eq-grid">${BODY.map(([k,n,u])=>`<label style="font-size:14px;font-weight:600">${n} (${u})<input type="text" inputmode="decimal" id="b_${k}" placeholder="${esc(prev(k))}" style="margin-top:4px"></label>`).join('')}</div>
    <button class="btn pri block" style="margin-top:16px" data-act="bodySave">Zapisz pomiar</button>`);
}

/* ───────────── Ciężary przed treningiem ───────────── */
function kgSheet(){
  const D=S.draft, seen=new Set();
  for(const x of D.items) if(!x.wu&&weighted(EX[x.id])&&x.kg==null) x.kg = lastKg(x.id) || +S.settings.dbKg || 0;
  const rows=D.items.map((x,i)=>[x,i]).filter(([x])=>!x.wu&&weighted(EX[x.id])&&!seen.has(x.id)&&seen.add(x.id));
  sheet(`<div class="row between"><h2 style="margin:0">Ciężary na dziś</h2><button class="ibtn" data-act="closeSheet" aria-label="Zamknij">${ico('x')}</button></div>
    <p class="muted" style="margin:6px 0 12px">Ustaw ciężar raz dla wszystkich ćwiczeń albo popraw pojedyncze. W trakcie treningu nadal możesz go zmienić.</p>
    <div class="card"><p class="pl-phase" style="margin:0 0 8px">Wszystkim ćwiczeniom z hantlami</p>
      <div class="row" style="justify-content:center"><button class="ibtn" data-act="kgAll" data-v="-1" aria-label="Mniej">${ico('minus')}</button><b style="font-size:26px;min-width:90px;text-align:center">${kgFmt(S.settings.dbKg)} kg</b><button class="ibtn" data-act="kgAll" data-v="1" aria-label="Więcej">${ico('plus')}</button></div>
      <p class="muted" style="font-size:13px;margin:8px 0 0">Zmiana tutaj ustawia ten ciężar we wszystkich ćwiczeniach poniżej.</p></div>
    <div style="margin-top:10px">${rows.map(([x,i])=>{const e=EX[x.id], last=lastSetInfo(x.id); return `<div class="ex" style="grid-template-columns:1fr auto"><div><h3>${esc(e.name)}</h3><p>${x.round?`${x.sec} s w rundzie`:`${x.sets} × ${x.sec?x.sec+' s':x.reps+' powt.'}`}${last?' · ostatnio '+esc(last.split(' (')[0]):''}</p></div>
      <div class="row" style="gap:6px"><button class="ibtn" data-act="kgOne" data-i="${i}" data-v="-1" aria-label="Mniej">${ico('minus')}</button><b style="min-width:58px;text-align:center">${kgFmt(x.kg)} kg</b><button class="ibtn" data-act="kgOne" data-i="${i}" data-v="1" aria-label="Więcej">${ico('plus')}</button></div></div>`;}).join('')}</div>
    <button class="btn pri block" style="margin-top:8px" data-act="kgGo">${ico('play')}Start treningu</button>`);
}

/* ───────────── Arkusze (okna) ───────────── */
function sheet(html){ $('#sheetCard').innerHTML=html; $('#sheet').hidden=false; }
function closeSheet(){ $('#sheet').hidden=true; }
function confirmSheet(title, body, okLabel, onOk, danger=true){
  sheet(`<h2>${title}</h2><p class="muted">${body}</p><div class="row" style="margin-top:16px"><button class="btn grow" data-act="closeSheet">Anuluj</button><button class="btn grow ${danger?'danger':'pri'}" data-act="ok">${okLabel}</button></div>`);
  sheet.ok=onOk;
}
function exInfo(id){
  const e=EX[id], pr=S.prs[id];
  sheet(`<div class="row between"><h2 style="margin:0">${esc(e.name)}</h2><button class="ibtn" data-act="closeSheet" aria-label="Zamknij">${ico('x')}</button></div>
    <div class="chips" style="margin:10px 0">${e.parts.map((p,i)=>`<span class="tag ${i?'':'acc'}">${PARTS[p]}</span>`).join('')}<span class="tag">${LEVELS[e.level]}</span></div>
    ${gifHTML(e)}<h2 style="font-size:17px">Jak wykonać</h2><p style="margin:0">${esc(e.how)}</p>
    ${e.tip?`<h2 style="font-size:17px">Bezpieczeństwo</h2><p style="margin:0">${esc(e.tip)}</p>`:''}
    ${e.group==='stretch'?'':exChart(id)}
    <p class="muted" style="font-size:14px">Sprzęt: ${e.eq.map(x=>EQUIP[x]).join(', ')}${pr?` · Rekord: ${pr.kg?pr.kg+' kg × '+pr.reps:pr.sec?pr.sec+' s':pr.reps+' powt.'}`:''}</p>
    ${S.draft&&tab==='plan'&&!S.draft.items.some(x=>x.id===id)?`<button class="btn block" data-act="addThis" data-id="${id}">${ico('plus')}Dodaj do treningu</button>`:''}`);
}
function onboarding(){
  sheet(`<h2 style="font-size:28px;line-height:1.1">Witaj! Ustawmy Twój trening.</h2>
    <p class="muted">Zaznacz sprzęt, który masz w domu. Plany będą układane tylko z ćwiczeń, które możesz zrobić.</p>
    <div id="obEq">${equipGrid()}</div><h2>Twój poziom</h2>
    <div class="seg" id="obLv">${LV.map(l=>`<button class="${S.plan.level===l?'on':''}" data-act="level" data-v="${l}">${LEVELS[l]}</button>`).join('')}</div>
    <p class="muted" style="font-size:14px;margin-top:14px">Postępy zapisują się w pamięci telefonu. Zainstaluj aplikację na ekranie głównym, a będzie działać także offline.</p>
    <button class="btn pri block" style="margin-top:8px" data-act="obDone">Zaczynamy</button>`);
}
function addExSheet(){
  const inW=new Set(S.draft.items.map(x=>x.id));
  const list=planPool(S.draft.plan).filter(e=>!inW.has(e.id)).sort((a,b)=>a.name.localeCompare(b.name,'pl'));
  sheet(`<div class="row between"><h2 style="margin:0">Dodaj ćwiczenie</h2><button class="ibtn" data-act="closeSheet" aria-label="Zamknij">${ico('x')}</button></div><div style="margin-top:12px">`+
   list.map(e=>`<button class="lib-item" data-act="addThis" data-id="${e.id}"><span class="lvl ${e.level}"></span><span class="grow"><h3>${esc(e.name)}</h3><p>${e.parts.slice(0,2).map(p=>PARTS[p]).join(' · ')}</p></span>${ico('plus')}</button>`).join('')+'</div>');
}

/* ───────────── Dźwięk, głos, wibracja, ekran ───────────── */
let actx=null;
function unlockAudio(){ try{ if(!actx) actx=new (window.AudioContext||window.webkitAudioContext)(); if(actx.state==='suspended') actx.resume(); }catch(e){} }
function beep(f=880,d=.15,v=.25){
  if(!S.settings.sound||!actx) return;
  try{ const o=actx.createOscillator(), g=actx.createGain(); o.frequency.value=f; o.type='sine';
    g.gain.setValueAtTime(v,actx.currentTime); g.gain.exponentialRampToValueAtTime(.001,actx.currentTime+d);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime+d+.02); }catch(e){}
}
function say(t){ if(!S.settings.voice||!('speechSynthesis' in window)) return; try{ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(t); u.lang='pl-PL'; u.rate=1.05; speechSynthesis.speak(u);}catch(e){} }
function buzz(p){ if(S.settings.vibrate&&navigator.vibrate) try{navigator.vibrate(p);}catch(e){} }
let wake=null;
async function keepAwake(on){
  try{ if(on&&S.settings.wake&&'wakeLock' in navigator&&!wake){ wake=await navigator.wakeLock.request('screen'); wake.addEventListener('release',()=>wake=null); }
       if(!on&&wake){ await wake.release(); wake=null; } }catch(e){}
}

/* ───────────── Odtwarzacz treningu ───────────── */
let A=null, timer=null, lastSec=null;
const cur = () => A.w.items[A.i];
function openPlayer(){
  $('#player').hidden=false; document.body.style.overflow='hidden';
  keepAwake(true); clearInterval(timer); timer=setInterval(tick,200); drawPlayer();
}
function closePlayer(){ clearInterval(timer); $('#player').hidden=true; document.body.style.overflow=''; keepAwake(false); A=null; }
function persistA(){ S.active=A; save(); }
function startWorkout(w){
  unlockAudio(); askPersist();
  A={w:structuredClone(w), i:0, set:1, phase:'work', mode:'idle', endAt:0, left:0, startedAt:Date.now(), log:{}, done:false};
  enterWork(true); openPlayer();
}
function enterWork(first){
  const it=cur(), e=EX[it.id];
  A.phase='work'; A.reps=it.reps; A.kg = A.kg && weighted(e) && A.kgFor===it.id ? A.kg : (it.kg ?? lastKg(it.id) ?? '');
  A.kgFor=it.id;
  A.prep = false;
  if(A.prep){ A.mode='idle'; if(it.sec) A.left=it.sec; }
  else if(it.sec){ A.left=it.sec; if(it.round && !first){ A.mode='run'; A.endAt=Date.now()+it.sec*1000; lastSec=null; } else if(S.settings.autostart && !first) startReady(); else A.mode='idle'; }
  else A.mode='idle';
  say(it.round||it.cd ? `${e.name}. ${it.sec} sekund.` : `${A.set===1?e.name+'. ':''}Seria ${A.set} z ${it.sets}. ${it.sec?it.sec+' sekund':it.reps+' powtórzeń'}${it.kg?', '+it.kg+' kilogramów':''}.`);
  persistA(); drawPlayer();
}
function lastSetInfo(id){ for(const h of S.history){ const x=(h.ex||[]).find(e=>e.id===id); const s=x?.sets?.filter(s=>s.kg); if(s?.length){ const b=s.reduce((m,q)=>q.kg>m.kg||q.kg===m.kg&&q.reps>m.reps?q:m); return `${b.kg} kg × ${b.reps} (${fmtDate(h.date)})`; } } return ''; }
const kgFmt = v => String(Math.round((+v||0)*10)/10).replace('.',',');
function lastKg(id){ for(const h of S.history){ const x=(h.ex||[]).find(e=>e.id===id); const s=x?.sets?.findLast?.(s=>s.kg); if(s) return s.kg; } return ''; }
function startReady(){ unlockAudio(); A.mode='ready'; A.endAt=Date.now()+3000; lastSec=null; drawPlayer(); }
function startRun(){ A.mode='run'; A.endAt=Date.now()+A.left*1000; lastSec=null; persistA(); drawPlayer(); }
function tick(){
  if(!A) return;
  const now=Date.now();
  if(A.mode==='ready'){
    const s=Math.ceil((A.endAt-now)/1000);
    if(s!==lastSec){ lastSec=s; if(s>0){beep(660,.12); buzz(40);} }
    if(now>=A.endAt){ beep(1046,.25,.3); buzz(150); startRun(); return; }
    const c=$('#clock'); if(c) c.firstChild.nodeValue=String(Math.max(1,s));
    return;
  }
  if(A.mode!=='run') return;
  const left=(A.endAt-now)/1000, s=Math.ceil(left);
  if(s!==lastSec){ lastSec=s; if(s<=3&&s>0){ beep(660,.12); } if(A.phase==='rest'&&s===10&&A.restTotal>15) say('10 sekund'); }
  if(left<=0){
    beep(1046,.3,.3); buzz([120,60,120]);
    if(A.phase==='work') finishSet(); else endRest();
    return;
  }
  A.left=left;
  const c=$('#clock'); if(c) c.firstChild.nodeValue=mmss(left);
  const r=$('#restBar'); if(r && A.phase==='rest') r.style.width=(100-left/A.restTotal*100)+'%';
}
function finishSet(){
  const it=cur(), e=EX[it.id];
  (A.log[A.i] ||= []).push(it.sec ? {sec: A.mode==='idle' ? it.sec : Math.max(1,Math.round(it.sec-Math.max(0,A.left)))} : {reps:A.reps, ...(weighted(e)&&+A.kg?{kg:+A.kg}:{})});
  const lastSet=A.set>=it.sets, lastEx=A.i>=A.w.items.length-1;
  if(lastSet&&lastEx){ finishWorkout(); return; }
  if(lastSet){ A.nextI=A.i+1; A.nextSet=1; } else { A.nextI=A.i; A.nextSet=A.set+1; }
  A.phase='rest'; A.restTotal=it.rest; A.left=it.rest; A.mode='run'; A.endAt=Date.now()+it.rest*1000; lastSec=null;
  const nx=A.w.items[A.nextI];
  say(nx.round&&nx.round>(it.round||0) ? `Koniec rundy ${it.round}. Odpocznij.` : it.round ? `Następne: ${EX[nx.id].name}` : `Przerwa. ${A.nextSet===1?'Następne: '+EX[nx.id].name:''}`);
  persistA(); drawPlayer();
}
function endRest(){ A.i=A.nextI; A.set=A.nextSet; enterWork(); }
function jump(d){
  const ni=A.i+d; if(ni<0||ni>=A.w.items.length) return;
  A.i=ni; A.set=1; enterWork(true);
}
function finishWorkout(){
  A.phase='done'; A.mode='idle'; A.done=true; A.min=Math.max(1,Math.round((Date.now()-A.startedAt)/60000)); A.rpe=A.rpe||0;
  beep(784,.15); setTimeout(()=>beep(1046,.3),180); say('Brawo! Trening ukończony.'); keepAwake(false);
  persistA(); drawPlayer();
}
function buildEntry(){
  const m={};
  for(const [i,sets] of Object.entries(A.log)) if(sets.length){ const id=A.w.items[i].id; (m[id] ||= {id, sets:[]}).sets.push(...sets); }
  const ex=Object.values(m);
  const parts=[...new Set(ex.filter(x=>!A.w.items.find(it=>it.id===x.id)?.wu).flatMap(x=>EX[x.id].parts.slice(0,2)))];
  const doneItems=ex.map(x=>({...A.w.items.find(it=>it.id===x.id), sets:x.sets.length}));
  return {id:'s'+Date.now(), date:new Date().toISOString(), min:A.min||Math.max(1,Math.round((Date.now()-A.startedAt)/60000)),
    name:A.w.name, goal:A.w.plan.goal, level:A.w.plan.level, parts, ex, items:A.w.items, plan:A.w.plan,
    kcal:kcalOf(doneItems), rpe:A.rpe||null, note:(A.note||'').trim(),
    done:ex.reduce((a,x)=>a+x.sets.length,0), total:A.w.items.reduce((a,it)=>a+it.sets,0)};
}
function newPRs(entry){
  const out=[];
  for(const x of entry.ex){
    const wi=A.w.items.find(it=>it.id===x.id); if(wi?.wu||wi?.round) continue;
    const best=x.sets.reduce((b,s)=>{const sc=s.kg?s.kg*1000+s.reps:s.sec?s.sec:s.reps; return sc>b.sc?{...s,sc}:b;},{sc:0});
    const old=S.prs[x.id], oldSc=old?(old.kg?old.kg*1000+old.reps:old.sec?old.sec:old.reps):0;
    if(best.sc>oldSc){ const {sc,...r}=best; out.push([x.id,r,!!old]); }
  }
  return out;
}
function saveWorkout(){
  const entry=buildEntry();
  if(!entry.ex.length){ discardWorkout(); return; }
  for(const [id,r] of newPRs(entry)) S.prs[id]=r;
  S.history.unshift(entry); S.active=null; S.draft=null; save(); closePlayer(); tab='progress'; render();
  toast('Trening zapisany w telefonie');
}
function discardWorkout(){ S.active=null; save(); closePlayer(); render(); }

function drawPlayer(){
  if(!A) return;
  const P=$('#player');
  if(A.phase==='done'){
    const entry=buildEntry(), prs=newPRs(entry), vol=entry.ex.reduce((a,x)=>a+x.sets.reduce((b,s)=>b+(s.kg||0)*(s.reps||0),0),0);
    P.innerHTML=`<div class="pl"><div class="done-hero"><p class="pl-phase">Trening ukończony</p><div class="big">Brawo!</div><p class="muted" style="margin:0">${esc(A.w.name)}</p></div>
      <div class="stats3"><div class="stat"><b>${A.min}</b><span>minut</span></div><div class="stat"><b>${entry.done}</b><span>serii</span></div><div class="stat"><b>~${entry.kcal}</b><span>kcal</span></div></div>
      ${vol?`<p class="muted" style="margin:0;text-align:center">Objętość: <b style="color:var(--ink)">${vol} kg</b></p>`:''}
      ${prs.filter(x=>x[2]).map(([id,r])=>`<div class="pr">${ico('trophy')}<span><b>Nowy rekord:</b> ${esc(EX[id].name)} – ${r.kg?r.kg+' kg × '+r.reps:r.sec?r.sec+' s':r.reps+' powt.'}</span></div>`).join('')}
      ${prs.some(x=>!x[2])?`<p class="muted" style="margin:0;text-align:center;font-size:14px">Pierwsze wyniki zapisane dla ${prs.filter(x=>!x[2]).length} ${plural(prs.filter(x=>!x[2]).length,'ćwiczenia','ćwiczeń','ćwiczeń')} – następnym razem pobijesz rekord.</p>`:''}
      <h2>Jak ciężko było? <small>RPE 1–10</small></h2>
      <div class="rpe">${[...Array(10)].map((_,i)=>`<button class="${A.rpe===i+1?'on':''}" data-act="rpe" data-v="${i+1}">${i+1}</button>`).join('')}</div>
      <p class="muted" style="font-size:13px;margin:0">1–3 lekko · 4–6 umiarkowanie · 7–8 ciężko · 9–10 maksymalnie</p>
      <textarea id="note" placeholder="Notatka (opcjonalnie) – np. samopoczucie, ciężar">${esc(A.note||'')}</textarea>
      <div style="margin-top:auto;display:grid;gap:8px"><button class="btn pri block" data-act="saveW">${ico('check')}Zapisz trening</button><button class="btn ghost block danger" data-act="askDiscard">Nie zapisuj</button></div></div>`;
    return;
  }
  const it=cur(), e=EX[it.id], items=A.w.items;
  const totalSets=items.reduce((a,x)=>a+x.sets,0), doneSets=items.slice(0,A.i).reduce((a,x)=>a+x.sets,0)+A.set-1+(A.phase==='rest'?1:0);
  const rest=A.phase==='rest', nx=rest?items[A.nextI]:null, nxe=nx&&EX[nx.id];
  let mid='';
  if(rest){
    mid=`<div class="clock" id="clock">${mmss(A.left)}<small>przerwa</small></div>
      <div class="pl-prog" style="flex:none"><i id="restBar" style="width:${100-A.left/A.restTotal*100}%;background:var(--rest)"></i></div>
      <div class="row" style="justify-content:center"><button class="btn sm" data-act="restAdd" data-v="-10">−10 s</button><button class="btn sm" data-act="restAdd" data-v="15">+15 s</button></div>
      <p class="pl-phase" style="color:var(--mut);margin-top:6px">${nx.round&&nx.round>(it.round||0)?`Koniec rundy ${it.round} · następna runda`:'Następne'}</p>
      <div class="next-up">${nxe.gif?`<img src="${esc(nxe.gif)}" alt="" onerror="this.remove()">`:''}<div><b>${esc(nxe.name)}</b><span class="muted" style="font-size:14px">${nx.round?`Runda ${nx.round}`:`Seria ${A.nextSet}/${nx.sets}`} · ${nx.sec?nx.sec+' s':nx.reps+' powt.'}${nx.kg?' · '+nx.kg+' kg':''}</span></div></div>`;
  } else if(A.prep){
    const last=lastSetInfo(it.id), sug=it.kg;
    mid=`<div class="media">${gifHTML(e)}</div>
      <div class="card" style="padding:12px 14px"><p class="pl-phase" style="margin:0 0 6px">Dobierz ciężar przed startem</p>
      <div class="stepper"><button data-act="kg" data-v="-1" aria-label="Mniej o 1 kg">${ico('minus')}</button><output>${kgFmt(A.kg)}<small>kg ${it.sec?'· '+it.sec+' s':'· '+it.reps+' powt. × '+it.sets}</small></output><button data-act="kg" data-v="1" aria-label="Więcej o 1 kg">${ico('plus')}</button></div>
      <div class="chips" style="justify-content:center;margin-top:10px"><button class="chip sm" data-act="kg" data-v="-0.5">−0,5</button>${sug?`<button class="chip sm${+A.kg===sug?' on':''}" data-act="kgSet" data-v="${sug}">Proponowane ${kgFmt(sug)} kg</button>`:''}<button class="chip sm" data-act="kg" data-v="0.5">+0,5</button></div>
      ${last?`<p class="muted" style="text-align:center;font-size:13px;margin:8px 0 0">Ostatnio: ${esc(last)}</p>`:`<p class="muted" style="text-align:center;font-size:13px;margin:8px 0 0">Pierwszy raz – wybierz ciężar, z którym zrobisz wszystkie powtórzenia technicznie.</p>`}</div>`;
  } else if(it.sec){
    const rd=A.mode==='ready';
    mid=`<div class="media">${gifHTML(e)}</div>
      ${weighted(e)?`<div class="kg"><span>Ciężar</span><button class="ibtn" data-act="kg" data-v="-1" aria-label="Mniej o 1 kg">${ico('minus')}</button><b style="font-size:20px;color:var(--ink);min-width:70px;text-align:center">${kgFmt(A.kg)} kg</b><button class="ibtn" data-act="kg" data-v="1" aria-label="Więcej o 1 kg">${ico('plus')}</button></div>`:''}
      <div class="clock${rd?' ready':''}" id="clock">${rd?Math.max(1,Math.ceil((A.endAt-Date.now())/1000)):mmss(A.left)}<small>${rd?'przygotuj się':A.mode==='pause'?'pauza':'sekund'}</small></div>`;
  } else {
    mid=`<div class="media">${gifHTML(e)}</div>
      <div class="stepper"><button data-act="reps" data-v="-1" aria-label="Mniej">${ico('minus')}</button><output>${A.reps}<small>powtórzeń · cel ${it.reps}${it.kg?' · '+it.kg+' kg':''}</small></output><button data-act="reps" data-v="1" aria-label="Więcej">${ico('plus')}</button></div>
      ${weighted(e)?`<div class="kg"><span>Ciężar</span><button class="ibtn" data-act="kg" data-v="-1" aria-label="Mniej o 1 kg">${ico('minus')}</button><b style="font-size:20px;color:var(--ink);min-width:70px;text-align:center">${kgFmt(A.kg)} kg</b><button class="ibtn" data-act="kg" data-v="1" aria-label="Więcej o 1 kg">${ico('plus')}</button></div>`:''}`;
  }
  let main;
  if(A.prep) main=`<button class="btn pri" data-act="prepDone">${ico('check')}Zaczynam z ${kgFmt(A.kg)} kg</button>`;
  else if(rest) main=`<button class="btn pri" data-act="skipRest">${ico('next')}Pomiń przerwę</button>`;
  else if(it.sec) main = A.mode==='run' ? `<button class="btn" data-act="pause">${ico('pause')}Pauza</button>`
     : A.mode==='ready' ? `<button class="btn" data-act="pause">${ico('pause')}Wstrzymaj</button>`
     : `<button class="btn pri" data-act="go">${ico('play')}${A.mode==='pause'?'Wznów':'Start'}</button>`;
  else main=`<button class="btn pri" data-act="setDone">${ico('check')}Seria zrobiona</button>`;
  const sideR = (!rest && !A.prep && it.sec && A.mode!=='idle') ? `<button class="ibtn" data-act="setDone" aria-label="Zakończ serię">${ico('check')}</button>` : `<button class="ibtn" data-act="jump" data-v="1" aria-label="Następne ćwiczenie" ${A.i>=items.length-1?'disabled':''}>${ico('next')}</button>`;
  P.innerHTML=`<div class="pl${rest?' rest':''}${A.prep?' prep':''}">
    <div class="pl-top"><button class="ibtn" data-act="exit" aria-label="Zakończ">${ico('x')}</button><div class="pl-prog"><i style="width:${doneSets/totalSets*100}%"></i></div><span class="muted" style="font-size:14px;font-weight:700">${A.i+1}/${items.length}</span></div>
    ${rest?'':`<div><p class="pl-phase">${it.cd?'Rozciąganie':it.wu?'Rozgrzewka':esc(PARTS[e.parts[0]])} · ${it.round?`runda ${it.round}/${roundsOf(A.w)}`:`seria ${A.set}/${it.sets}`}${it.prog&&it.prog!=='jak ostatnio'?` · <span style="color:var(--warm)">${it.prog} vs ostatnio</span>`:''}</p><h2>${esc(e.name)}</h2></div>`}
    ${mid}
    <div class="pl-ctl"><button class="ibtn" data-act="jump" data-v="-1" aria-label="Poprzednie ćwiczenie" ${A.i===0?'disabled':''}>${ico('prev')}</button>${main}${sideR}</div>
    ${rest?'':`<details><summary class="muted" style="cursor:pointer;font-size:14px">Jak wykonać${e.tip?' i bezpieczeństwo':''}</summary><p style="margin:6px 0 0">${esc(e.how)}</p>${e.tip?`<p style="margin:6px 0 0;color:var(--warm)">${esc(e.tip)}</p>`:''}
      ${it.wu?'':`<button class="btn sm" style="margin-top:8px" data-act="pswap">${ico('swap')}Zamień na inne</button>`}</details>`}
  </div>`;
}

/* ───────────── Kopia zapasowa ───────────── */
function backupJSON(){ return JSON.stringify({app:'trening', v:1, exported:new Date().toISOString(), history:S.history, favorites:S.favorites, prs:S.prs, equipment:S.equipment, settings:S.settings, plan:S.plan, week:S.week, body:S.body},null,1); }
function backupName(){ return `trening-kopia-${dayKey(new Date())}.json`; }
function importBackup(txt){
  let d; try{ d=JSON.parse(txt); }catch(e){ toast('To nie jest plik kopii'); return; }
  if(!d||typeof d!=='object'||!Array.isArray(d.history)){ toast('Nieprawidłowy plik kopii'); return; }
  let hist=d.history.map(h=>h.min!==undefined?h:{ // stary format (Streamlit)
    id:h.id||'s'+Math.random().toString(36).slice(2), date:h.date, min:h.duration_minutes||0, name:h.workout_name||'Trening',
    goal:h.goal, level:h.level, parts:[], ex:[], kcal:h.estimated_calories||0, rpe:h.rpe||null, note:h.note||'',
    done:h.exercises_completed||0, total:h.total_exercises||0});
  const ids=new Set(S.history.map(h=>h.id));
  const added=hist.filter(h=>h.date&&!ids.has(h.id));
  S.history=[...S.history,...added].sort((a,b)=>new Date(b.date)-new Date(a.date));
  if(Array.isArray(d.favorites)) S.favorites=[...S.favorites,...d.favorites.filter(f=>Array.isArray(f.items)&&!S.favorites.some(x=>x.name===f.name))];
  if(d.prs&&typeof d.prs==='object') for(const [k,v] of Object.entries(d.prs)) if(!S.prs[k]) S.prs[k]=v;
  if(Array.isArray(d.body)){ const bi=new Set(S.body.map(b=>b.id)); S.body=[...S.body,...d.body.filter(b=>b&&b.date&&!bi.has(b.id))].sort((a,b)=>new Date(b.date)-new Date(a.date)); }
  if(d.week&&!S.week.days.length) S.week={...S.week,...d.week};
  if(Array.isArray(d.equipment)) S.equipment=[...new Set(['bodyweight',...S.equipment,...d.equipment.filter(x=>EQUIP[x])])];
  save(); render(); toast(`Wczytano ${added.length} ${plural(added.length,'trening','treningi','treningów')}`);
}
function download(name, text, type='application/json'){
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type})); a.download=name;
  document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();},500);
}

/* ───────────── Zdarzenia ───────────── */
function setParts(parts){
  S.plan.parts=parts;
  // ułożony (jeszcze nie rozpoczęty) trening od razu dopasuj do nowo wybranych partii
  if(S.draft && !S.active) S.draft=generate({...S.plan});
  save(); render();
}
function togglePart(p){ const s=new Set(S.plan.parts); s.has(p)?s.delete(p):s.add(p); setParts(Object.keys(PARTS).filter(x=>s.has(x))); }

document.addEventListener('click', ev=>{
  const t=ev.target.closest('[data-act],[data-tab],[data-part]'); if(!t) return;
  if(t.dataset.tab){ tab=t.dataset.tab; render(); scrollTo(0,0); return; }
  if(t.dataset.part){ togglePart(t.dataset.part); return; }
  const a=t.dataset.act, v=t.dataset.v, i=+t.dataset.i;
  const D=S.draft;
  switch(a){
    case 'tab': tab=v; render(); scrollTo(0,0); break;
    case 'preset': { const pr=PRESETS.find(x=>x.id===t.dataset.id); setParts(pr.parts??suggestedParts()); if(pr.id==='smart') toast('Partie, które najdłużej odpoczywały'); break; }
    case 'cardio': S.plan.cardio=!S.plan.cardio; save(); render(); break;
    case 'goal': S.plan.goal=v; save(); render(); break;
    case 'dur': S.plan.duration=+v; save(); render(); break;
    case 'level': S.plan.level=v; save(); if($('#sheet').hidden) render(); else $('#obLv').innerHTML=LV.map(l=>`<button class="${S.plan.level===l?'on':''}" data-act="level" data-v="${l}">${LEVELS[l]}</button>`).join(''); break;
    case 'focus': S.plan.focus=v; save(); render(); break;
    case 'generate': {
      const w=generate(S.plan), n=w.items.filter(x=>!x.wu).length;
      if(!n){ toast('Brak ćwiczeń na te partie z Twoim sprzętem – dodaj sprzęt w Ustawieniach'); break; }
      S.draft=w; save(); render();
      if(n<3 || totalSec(w.items) < S.plan.duration*60*.7) toast('Mało ćwiczeń na te partie z Twoim sprzętem – plan jest krótszy');
      setTimeout(()=>document.querySelector('.wo-head')?.scrollIntoView({behavior:'smooth',block:'start'}),50); break; }
    case 'swap': { const old=D.items[i], alt=alternativeFor(old,D); if(!alt){ toast('Brak zamiennika z Twoim sprzętem'); break; }
      if(old.round) rebuildCircuit(D, mainIds(D).map(x=>x===old.id?alt.id:x)); else D.items[i]=progressItem(prescribe(alt,D.plan),D.plan);
      save(); render(); toast('Zamieniono na: '+alt.name); break; }
    case 'rm': { const old=D.items[i]; if(old.round) rebuildCircuit(D, mainIds(D).filter(x=>x!==old.id)); else D.items.splice(i,1);
      if(!D.items.length) S.draft=null; save(); render(); break; }
    case 'rounds': { const r=Math.max(1,Math.min(12,roundsOf(D)+ +v)); const ids=mainIds(D); const warm=D.items.filter(x=>x.wu&&!x.cd), cool=D.items.filter(x=>x.cd); D.items=[...warm,...circuitItems(ids,D.plan,r),...cool]; save(); render(); break; }
    case 'mode': S.plan.mode=v; save(); render(); break;
    case 'weekGo': { const t=weekToday(); if(!t) break; S.plan={...S.plan, parts:t.parts, duration:S.week.duration}; const w=generate({...S.plan, label:t.label}); S.draft=w; save(); render(); setTimeout(()=>document.querySelector('.wo-head')?.scrollIntoView({behavior:'smooth'}),50); break; }
    case 'weekEdit': weekSheet(); break;
    case 'weekDay': { const d=+v, s2=new Set(S.week.days); s2.has(d)?s2.delete(d):s2.add(d); S.week.days=[...s2].sort(); if(S.week.days.length) S.settings.weekly=Math.min(6,Math.max(2,S.week.days.length)); save(); weekSheet(); break; }
    case 'weekDur': S.week.duration=+v; save(); weekSheet(); break;
    case 'weekDone': closeSheet(); render(); break;
    case 'ics': if(!S.week.days.length){ toast('Najpierw wybierz dni treningowe'); break; } download('trening-przypomnienia.ics', buildICS(), 'text/calendar'); toast('Otwórz pobrany plik, aby dodać przypomnienia do kalendarza'); break;
    case 'bodyAdd': bodySheet(); break;
    case 'bodySave': { const r={id:'b'+Date.now(), date:new Date().toISOString()}; let any=false;
      for(const [k] of BODY){ const x=parseFloat(String($('#b_'+k).value).replace(',','.')); if(x>0){ r[k]=x; any=true; } }
      if(!any){ toast('Wpisz przynajmniej jeden pomiar'); break; }
      S.body.unshift(r); save(); closeSheet(); render(); toast('Pomiar zapisany'); break; }
    case 'bodyDel': confirmSheet('Usunąć pomiar?', fmtDate(S.body[i].date), 'Usuń', ()=>{ S.body.splice(i,1); save(); render(); }); break;
    case 'addEx': addExSheet(); break;
    case 'addThis': if(S.draft){ const e=EX[t.dataset.id];
        if(e.group==='stretch') S.draft.items.push(prescribe(e,S.draft.plan));
        else if(roundsOf(S.draft)) rebuildCircuit(S.draft,[...mainIds(S.draft),e.id]);
        else { const it=progressItem(prescribe(e,S.draft.plan),S.draft.plan); const k=S.draft.items.findIndex(x=>x.cd); k<0?S.draft.items.push(it):S.draft.items.splice(k,0,it); }
        save(); closeSheet(); render(); toast('Dodano'); } break;
    case 'exInfo': exInfo(t.dataset.id); break;
    case 'start': if(!D) break; if(D.items.some(x=>!x.wu&&weighted(EX[x.id]))) kgSheet(); else startWorkout(D); break;
    case 'kgAll': { const v2=Math.max(0,Math.round(((+S.settings.dbKg||0)+ +v)*10)/10); S.settings.dbKg=v2; for(const x of D.items) if(!x.wu&&weighted(EX[x.id])) x.kg=v2; save(); kgSheet(); break; }
    case 'kgAllApply': { for(const x of D.items) if(!x.wu&&weighted(EX[x.id])) x.kg=+S.settings.dbKg||0; save(); kgSheet(); toast(`Ustawiono ${kgFmt(S.settings.dbKg)} kg we wszystkich ćwiczeniach`); break; }
    case 'kgOne': { const x=D.items[i]; const nv=Math.max(0,Math.round(((+x.kg||0)+ +v)*10)/10); for(const y of D.items) if(y.id===x.id) y.kg=nv; save(); kgSheet(); break; }
    case 'kgGo': closeSheet(); startWorkout(D); break;
    case 'saveFav': {
      sheet(`<h2>Zapisz trening</h2><p class="muted">Zapisany trening uruchomisz później jednym dotknięciem – z tymi samymi ćwiczeniami.</p><input type="text" id="favName" value="${esc(D.name)}" maxlength="40"><div class="row" style="margin-top:14px"><button class="btn grow" data-act="closeSheet">Anuluj</button><button class="btn pri grow" data-act="favOk">Zapisz</button></div>`); break; }
    case 'favOk': { const n=($('#favName').value||D.name).trim(); S.favorites=[{name:n,plan:structuredClone(D.plan),items:structuredClone(D.items)},...S.favorites.filter(f=>f.name!==n)].slice(0,30); save(); closeSheet(); render(); toast('Zapisano trening'); break; }
    case 'loadFav': { const f=S.favorites[i]; S.draft={id:'w'+Date.now(),created:new Date().toISOString(),name:f.name,plan:structuredClone(f.plan),items:structuredClone(f.items).map(it=>progressItem(it,f.plan))}; save(); render(); setTimeout(()=>document.querySelector('.wo-head')?.scrollIntoView({behavior:'smooth'}),50); break; }
    case 'delFav': confirmSheet('Usunąć zapisany trening?', esc(S.favorites[i].name), 'Usuń', ()=>{ S.favorites.splice(i,1); save(); render(); }); break;
    case 'repeat': { const h=S.history[i]; S.draft={id:'w'+Date.now(),created:new Date().toISOString(),name:h.name,plan:{...S.plan,...(h.plan||{})},items:structuredClone(h.items||h.ex.map(x=>prescribe(EX[x.id],{...S.plan,...(h.plan||{})})))}; S.draft.items.forEach(it=>progressItem(it,S.draft.plan)); save(); tab='plan'; render(); setTimeout(()=>document.querySelector('.wo-head')?.scrollIntoView({behavior:'smooth'}),50); break; }
    case 'delHist': confirmSheet('Usunąć trening z historii?', `${esc(S.history[i].name)} – ${fmtDate(S.history[i].date)}`, 'Usuń', ()=>{ S.history.splice(i,1); save(); render(); }); break;
    case 'libPart': libPart=v; render(); break;
    case 'eq': if(v!=='bodyweight'){ S.equipment=S.equipment.includes(v)?S.equipment.filter(x=>x!==v):[...S.equipment,v]; if(S.plan.focus===v&&!S.equipment.includes(v)) S.plan.focus='all'; save();
        if(!$('#sheet').hidden) $('#obEq').innerHTML=equipGrid(); else render(); } break;
    case 'weekly': S.settings.weekly=+v; save(); render(); break;
    case 'export': download(backupName(), backupJSON()); toast('Kopia zapisana w Pobranych'); break;
    case 'share': { const f=new File([backupJSON()],backupName(),{type:'application/json'});
        if(navigator.canShare?.({files:[f]})) navigator.share({files:[f],title:'Kopia – Trening'}).catch(()=>{}); else download(backupName(),backupJSON()); break; }
    case 'install': installEvt?.prompt(); installEvt?.userChoice.finally(()=>{installEvt=null; render();}); break;
    case 'onboard': onboarding(); break;
    case 'dlAnim': (async()=>{ const b=$('#dlAnim'), list=[...new Set(EXERCISES.map(e=>e.gif).filter(Boolean))]; let ok=0;
      for(let k=0;k<list.length;k++){ try{ const r=await fetch(list[k]); if(r.ok) ok++; }catch(e){} if(b) b.textContent=`Pobieranie… ${k+1}/${list.length}`; }
      if(b) b.textContent=ok===list.length?'Wszystkie animacje są w telefonie':`Pobrano ${ok}/${list.length} – spróbuj ponownie`; })(); break;
    case 'obDone': S.onboarded=true; save(); closeSheet(); render(); askPersist(); break;
    case 'wipe': confirmSheet('Usunąć wszystkie dane?', 'Historia, rekordy i zapisane treningi znikną z tego telefonu. Najpierw zapisz kopię, jeśli chcesz je zachować.', 'Usuń wszystko', ()=>{ S=structuredClone(DEFAULT); S.onboarded=true; save(); render(); toast('Dane usunięte'); }); break;
    case 'closeSheet': closeSheet(); break;
    case 'ok': closeSheet(); sheet.ok?.(); break;
    case 'resume': A=S.active; if(A.phase==='rest'){ endRest(); } else if(A.phase==='work'&&cur().sec){ A.mode='idle'; A.left=cur().sec; } openPlayer(); break;
    case 'dropActive': confirmSheet('Porzucić niedokończony trening?', 'Wykonane serie nie zostaną zapisane.', 'Porzuć', ()=>{ S.active=null; save(); render(); }); break;
    // odtwarzacz
    case 'go': if(A.mode==='pause') startRun(); else startReady(); break;
    case 'pause': if(A.mode==='run') A.left=(A.endAt-Date.now())/1000; else if(A.mode==='ready') A.left=cur().sec; A.mode='pause'; persistA(); drawPlayer(); break;
    case 'setDone': unlockAudio(); if(A.mode==='run'&&A.phase==='work') A.left=(A.endAt-Date.now())/1000; beep(880,.12); finishSet(); break;
    case 'reps': A.reps=Math.max(0,A.reps+ +v); drawPlayer(); break;
    case 'kg': A.kg=Math.max(0,Math.round(((+A.kg||0)+ +v)*10)/10); for(const y of A.w.items) if(y.id===cur().id) y.kg=A.kg; persistA(); drawPlayer(); break;
    case 'kgSet': A.kg=+v; persistA(); drawPlayer(); break;
    case 'prepDone': { unlockAudio(); A.prep=false; const it=cur(); say(`${kgFmt(A.kg)} kilogramów. ${it.sec?it.sec+' sekund':it.reps+' powtórzeń'}.`);
      if(it.sec){ A.left=it.sec; if(S.settings.autostart) startReady(); else A.mode='idle'; } persistA(); drawPlayer(); break; }
    case 'skipRest': endRest(); break;
    case 'restAdd': A.endAt+= +v*1000; A.restTotal=Math.max(A.restTotal+ +v,1); persistA(); tick(); break;
    case 'jump': unlockAudio(); jump(+v); break;
    case 'pswap': { const alt=alternativeFor(cur(),A.w); if(alt){ A.w.items[A.i]={...prescribe(alt,A.w.plan)}; enterWork(true); toast('Zamieniono na: '+alt.name);} else toast('Brak zamiennika z Twoim sprzętem'); break; }
    case 'exit': {
      const any=Object.values(A.log).some(s=>s.length);
      sheet(`<h2>Zakończyć trening?</h2><p class="muted">${any?'Możesz zapisać to, co już zrobiłeś.':'Nie wykonałeś jeszcze żadnej serii.'}</p><div style="display:grid;gap:8px;margin-top:14px">
        ${any?`<button class="btn pri" data-act="finishNow">${ico('check')}Zakończ i zapisz</button>`:''}<button class="btn" data-act="closeSheet">Ćwiczę dalej</button><button class="btn danger" data-act="discardNow">Porzuć trening</button></div>`); break; }
    case 'finishNow': closeSheet(); finishWorkout(); break;
    case 'discardNow': closeSheet(); discardWorkout(); break;
    case 'rpe': A.rpe=+v; A.note=$('#note').value; persistA(); drawPlayer(); break;
    case 'saveW': A.note=$('#note')?.value||''; saveWorkout(); break;
    case 'askDiscard': confirmSheet('Nie zapisywać treningu?','Ten trening nie pojawi się w historii.','Nie zapisuj',discardWorkout); break;
  }
});
document.addEventListener('pointerdown', ev=>{ if(ev.target.closest('button,[data-part],.eq,.chip')) buzz(8); }, {passive:true});
{ let y0=null, card=null;
  document.addEventListener('touchstart', ev=>{ card=ev.target.closest('.sheet-card'); y0 = card && card.scrollTop<=0 ? ev.touches[0].clientY : null; }, {passive:true});
  document.addEventListener('touchmove', ev=>{ if(y0==null) return; const dy=ev.touches[0].clientY-y0; if(dy>0) card.style.transform=`translateY(${dy}px)`; }, {passive:true});
  document.addEventListener('touchend', ev=>{ if(y0==null) return; const dy=ev.changedTouches[0].clientY-y0; card.style.transform=''; y0=null; if(dy>110) closeSheet(); });
}
document.addEventListener('keydown', ev=>{
  if((ev.key==='Enter'||ev.key===' ') && ev.target.dataset?.part){ ev.preventDefault(); togglePart(ev.target.dataset.part); }
  if(ev.key==='Escape' && !$('#sheet').hidden) closeSheet();
});
document.addEventListener('change', ev=>{
  const t=ev.target, a=t.dataset.act;
  if(a==='warmup'){ S.plan.warmup=t.checked;
    if(S.draft){ const D=S.draft; D.plan.warmup=t.checked; D.items=D.items.filter(x=>!(x.wu&&!x.cd)); if(t.checked) D.items=[...warmupFor(D.plan),...D.items]; render(); toast(t.checked?'Dodano rozgrzewkę':'Usunięto rozgrzewkę'); }
    save(); }
  if(a==='cooldown'){ S.plan.cooldown=t.checked;
    if(S.draft){ const D=S.draft; D.plan.cooldown=t.checked; D.items=D.items.filter(x=>!x.cd); if(t.checked) D.items=[...D.items,...cooldownFor(D.items.filter(x=>!x.wu),D.plan)]; render(); toast(t.checked?'Dodano rozciąganie':'Usunięto rozciąganie'); }
    save(); }
  if(t.id==='weekTime'){ S.week.time=t.value||'18:00'; save(); }
  if(a==='set'){ S.settings[t.dataset.k]=t.checked; save(); if(t.dataset.k==='sound'&&t.checked){unlockAudio();beep();} }
  if(a==='libMine'){ libMine=t.checked; $('#libList').innerHTML=libListHTML(); }
  if(a==='import' && t.files[0]){ const r=new FileReader(); r.onload=()=>importBackup(r.result); r.readAsText(t.files[0]); t.value=''; }
  if(t.id==='kg' && A){ A.kg=t.value; persistA(); }
});
document.addEventListener('input', ev=>{
  if(ev.target.id==='libQ'){ libQ=ev.target.value; $('#libList').innerHTML=libListHTML(); }
});
document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible'&&A&&A.phase!=='done') keepAwake(true); });
addEventListener('beforeinstallprompt', e=>{ e.preventDefault(); installEvt=e; if(tab==='settings') render(); });
addEventListener('storage', e=>{ if(e.key===KEY && !A){ load(); render(); } });

/* ───────────── Start ───────────── */
if('scrollRestoration' in history) history.scrollRestoration='manual';
load();
render();
if(!S.onboarded) onboarding();
if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(()=>{});
}

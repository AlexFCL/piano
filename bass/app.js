'use strict';
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(act,text,cls='',attrs='')=>`<button data-do="${act}" class="${cls}" ${attrs}>${text}</button>`;
const select=(id,label,opts,v)=>`<label>${label}<select id="${id}">${opts.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`;
const num=(id,label,value,min,max)=>`<label>${label}<input type="number" id="${id}" value="${value}" min="${min}" max="${max}"></label>`;
const check=(id,label,v)=>`<label class="check"><input type="checkbox" id="${id}" ${v?'checked':''}>${label}</label>`;
const heading=(name,sub='')=>`<div class="kicker">Basse · ${esc(sub||'Travail libre')}</div><h1>${name}</h1>`;
const titles=id=>catalog.modules[id]?.[0]||({tech:'Technique',arp:'Arpèges'})[id]||'Ancien exercice';
const time=s=>[Math.floor(s/60),s%60].map(n=>String(n).padStart(2,0)).join(':');
const dateLabel=()=>new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
const key='music-training.bass.1';
const initial=()=>({version:2,results:{},intervals:[3,4,5,7,12],direction:"Les deux",log:[],stats:{},minutes:19,dailyMap:{delay:2,show:1.5},extras:[],noteCount:3,plan:null,
  settings:{cords:['E','A','D','G'],lo:0,hi:11,natural:true,sharps:true,flats:true,delay:5,show:3,sound:true,visual:true,five:false},bpm:{},mode:'Jam'});
let state=initial(),remote=false,rev=0,queue=Promise.resolve(),blocked=false;
let route='home',active=null,task=null,timer=null,started=0,round=null,context,voices=[],filters={},lastMap,ear,answerGiven=false;
function warn(msg){$('#warn').textContent=msg}
const dirs=['Les deux','Montants','Descendants'];
const stringName=k=>k+' ('+({E:'Mi',A:'La',D:'Ré',G:'Sol',B:'Si'})[k]+')';
function validate(s){
  const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
  if(!s||![1,2].includes(s.version)||!Array.isArray(s.log)||!s.log.every(x=>typeof x.id==='string'&&typeof x.title==='string'&&int(x.seconds,1e7)&&/^\d{4}-\d\d-\d\d$/.test(x.day))||
    !s.settings||!Array.isArray(s.settings.cords)||!s.settings.cords.every(k=>Object.hasOwn(strings,k))||
    !['lo','hi','delay','show'].every(k=>int(s.settings[k],60))||!int(s.minutes,100000)||!s.stats||typeof s.stats!=='object')throw Error('Sauvegarde non valide');
  const next=initial();if(s.results)next.results=validCounts(s.results);
  for(const k of ['log','stats','settings','minutes','mode'])if(s[k]!=null)next[k]=s[k];
  if(s.version===1){warn('Journal et réglages V1 repris. Recompose la routine avec les nouveaux ateliers.');return next}
  if(!s.intervals?.length||!Array.isArray(s.intervals)||!s.intervals.every(x=>int(x,12)&&x>0)||!dirs.includes(s.direction))throw Error('Paramètres des intervalles incorrects.');
  next.intervals=s.intervals;next.direction=s.direction;
  if(s.dailyMap&&halfStep(s.dailyMap.delay)&&halfStep(s.dailyMap.show))next.dailyMap=s.dailyMap;
  if([2,3,4,5].includes(s.noteCount))next.noteCount=s.noteCount;
  if(Array.isArray(s.extras))next.extras=['ear','melody','track'].filter(id=>s.extras.includes(id));
  if(s.plan?.layout===3&&s.plan.day===day()&&Array.isArray(s.plan.steps)){
    if(s.plan.steps[0]?.id!=='map'||!int(s.plan.steps[0].task?.cursor,4))return next;
    for(const x of s.plan.steps){
      if(!catalog.routine.some(r=>r.id===x.id)||!int(x.min,180)||!int(x.sec,10800)||!x.task||typeof x.task.title!=='string')return next;
      const list=records(x.id);
      if(list){
        const item=list.find(y=>y.id===x.task.item?.id);
        if(!item)return next;
        x.task.item=item;x.task.title=item.title;
      }
    }
    next.plan=s.plan;
  }
  return next;
}
function save(){
  const data=JSON.stringify(state);
  if(!remote){
    try{localStorage.setItem(key,data)}catch{warn('Stockage indisponible. Exporte ta sauvegarde avant de quitter.')}
    return;
  }
  queue=queue.then(async()=>{
    if(blocked)return;
    const r=await fetch('/api/bass',{method:'PUT',headers:{'Content-Type':'application/json'},body:'{"rev":'+rev+',"state":'+data+'}'});
    if(!r.ok)throw Error(r.status===409?'Une autre fenêtre a modifié la séance.':'Serveur indisponible ou sauvegarde trop volumineuse.');
    rev=(await r.json()).rev;
  }).catch(e=>{blocked=true;warn(e.message+' Sauvegarde suspendue. Exporte tes données avant de recharger.')});
}
async function boot(){
  if(location.protocol==='file:'&&typeof embedded==='undefined'){
    location.replace('Basse_V4.html'+location.hash);return;
  }
  const [songs,tracks,exercises]=await Promise.all(['repertoire','backings','exercices'].map(async name=>{
    if(typeof embedded!=='undefined')return embedded[name];
    const r=await fetch('bass/'+name+'.json',{cache:'no-store'});
    if(!r.ok)throw Error('Catalogue absent · '+name);
    return r.json();
  }));
  Object.assign(catalog,{songs,tracks,exercises});
  if(location.protocol==='http:'&&location.host==='127.0.0.1:8765'){
    const r=await fetch('/api/bass');
    if(!r.ok)throw Error('Base indisponible');
    const data=await r.json();
    if(data.state)state=validate(data.state);
    remote=true;rev=data.rev;$('#storage').textContent='Base SQLite · sur cet ordinateur';
  }else{
    let raw;
    try{raw=localStorage.getItem(key)}catch{warn('Stockage indisponible. Pense à exporter ta séance.')}
    if(raw)state=validate(JSON.parse(raw));
    $('#storage').textContent='Sauvegarde dans ce navigateur';
  }
  window.addEventListener('hashchange',render);
  render();
}
function records(id){return ({song:catalog.songs,track:catalog.tracks,bank:catalog.exercises})[id]}
const filterDefaults={style:'Tous',difficulty:'Toutes',acoustic:'Toutes',mode:'Jam'};
function candidates(id){
  const f=filters[id]||filterDefaults;
  return records(id).filter(x=>(f.style==='Tous'||(x.styles||[x.style]).includes(f.style))&&
    (id!=='song'||((f.difficulty==='Toutes'||f.difficulty===x.difficulty)&&(f.acoustic==='Toutes'||x.acoustic===(f.acoustic==='Oui')))));
}
function draw(id,last,free=false){
  if(records(id)){
    const mode=free?(filters[id]?.mode||'Jam'):state.mode;
    const weight=x=>id==='song'?songWeight(x,mode,state.stats):1;
    let list=(free?candidates(id):records(id)).filter(x=>weight(x)>0);
    if(list.length>1)list=list.filter(x=>x.id!==last?.item?.id);
    const item=weighted(list,weight);
    return item?{item,title:item.title,constraint:pick(catalog.constraints.filter(x=>x!==last?.constraint))}:null;
  }
  return {title:({map:'Repères sur le manche',ear:'Intervalles · '+state.direction.toLowerCase(),melody:'Retrouve la suite sur le manche'})[id]};
}
const cycle=['B','D','E','G','A'];
const halfStep=n=>Number.isFinite(n)&&n>=.5&&n<=60&&Number.isInteger(2*n);
function generate(){
  const previous=state.plan?.steps||[];
  const steps=[];
  const add=(id,min,custom)=>{
    const task=custom||draw(id,previous.find(y=>y.id===id)?.task);
    if(task)steps.push({id,min,sec:min*60,task,done:false});
  };
  add('map',4,{title:'B → D → E → G → A',cursor:0});
  add('song',15);
  for(const item of catalog.exercises){
    if(item.daily)add('bank',item.minutes||5,{title:item.title,item});
  }
  for(const id of ['ear','melody','track'])if(state.extras.includes(id))add(id,5);
  state.minutes=steps.reduce((n,x)=>n+x.min,0);
  state.plan={day:day(),layout:3,steps};save();return true;
}
function daily(){
  if(!state.plan||state.plan.day!==day())generate();
  const steps=state.plan.steps,count=steps.filter(x=>x.done).length;
  const first=steps.findIndex(x=>!x.done);
  return heading('Daily Routine',dateLabel())+`<section class="panel">
  <div class="row"><h2>${first<0?'Séance terminée':'Ta séance'}</h2><span class="tag">${count} / ${steps.length} · ${state.minutes} min</span></div>
  <progress value="${count}" max="${steps.length}"></progress>
  ${steps.map((x,i)=>`<div class="step"><div><strong class="${x.done?'good':''}">${x.done?'✓ ':''}${x.id==='map'?'Daily Mapping':x.id==='song'?'Morceau à travailler':titles(x.id)}</strong>
  <p>${x.id==='song'?esc(x.task.item.artist)+' · ':''}${esc(x.task.title)} · ${x.min} min</p></div>
  ${x.done?'<span class="good">Terminé</span>':`<a class="btn ${first===i?'primary':''}" href="#step-${i}">${x.sec<x.min*60?'Reprendre':'Ouvrir'} →</a>`}</div>`).join('')}
  <div id="routineMsg" role="status"></div></section>
  <details><summary>Personnaliser la séance</summary>
  <div class="fields">${select('mode','Sélection du morceau',['Jam','Aléatoire','Points faibles'],state.mode)}</div>
  <p>En mode Jam, la fréquence favorise les titres les plus joués. Ce réglage concerne uniquement le morceau.</p>
  <h3 style="margin-top:20px">Après le morceau · au choix</h3>
  <div class="fields">${['ear','melody','track'].map(id=>check('extra-'+id,titles(id)+' · 5 min',state.extras.includes(id))).join('')}</div>
  <p>Les futures études de gammes, d’arpèges, de slap et de raking trouveront leur place après le morceau.</p>
  <div class="actions">${button('generate','Recomposer','primary')}</div></details>`;
}
function dailyMapping(){
  const control=(k,label)=>`<label>${label} (s)<input type="number" step="0.5" min="0.5" max="60" required id="${k}" value="${state.dailyMap[k]}"></label>`;
  return `<section class="panel" id="dailySetup"><h2>4 minutes · 5 cordes</h2>
  <p>B → D → E → G → A, en boucle. Cases 0 à 11, avec dièses et bémols.</p>
  <div class="fields">${control('delay','Temps de réponse')}${control('show','Temps de correction')}</div></section>
  <section class="stage"><div id="question" aria-live="polite"><div class="string">Corde ${stringName(cycle[task.cursor])}</div><p>Démarre le minuteur pour lancer le premier tirage.</p></div></section>`;
}
function startDaily(){
  if(!active.sec)return;
  for(const k of ['delay','show'])if(!$('#'+k).reportValidity())return;
  const delay=Number($('#delay').value),show=Number($('#show').value);
  if(!halfStep(delay)||!halfStep(show))return;
  state.dailyMap={delay,show};
  if(!context)context=new (window.AudioContext||window.webkitAudioContext)();
  context.resume();save();toggleClock();
  $('#dailySetup').hidden=true;
  const until=started+active.sec*1000;
  function ask(){
    if(!timer||Date.now()>=until)return;
    const s=cycle[task.cursor];
    const o={cords:[s],five:true,lo:0,hi:11,natural:true,sharps:true,flats:true};
    const q=question(o),a=q.answers[0];
    const line=cycle.map(k=>'<span class="tag '+(s===k?'current':'')+'">'+k+'</span>').join('');
    const chips=`<div class="actions cycle">${line}</div>`;
    $('#question').innerHTML=promptView(q,o,delay,chips);
    round=setTimeout(()=>{
      if(!timer||Date.now()>=until)return;
      task.cursor=(task.cursor+1)%cycle.length;
      $('#question').innerHTML=promptView(q,o,delay,chips,`<div><div class="kicker">Correction</div><h2>Case ${a.fret}</h2><p>${pitch(a.midi)} · ${hz(a.midi).toFixed(2).replace('.',',')} Hz</p></div>${neck(q,o)}`);
      sound(a.midi,0,Math.min(2.7,show-.025));
      round=setTimeout(ask,show*1000);
    },delay*1000);
  }
  ask();
}
function notice(msg){$('#routineMsg').textContent=msg}
function stopNotes(){clearTimeout(round);round=null;for(const osc of voices)try{osc.stop()}catch{}voices=[]}
function sound(m,after=0,duration=2.7,pure=false){
  if(!context)context=new (window.AudioContext||window.webkitAudioContext)();
  context.resume();
  const data=samples(m,context.sampleRate,duration,pure);
  const buffer=context.createBuffer(1,data.length,context.sampleRate);
  buffer.getChannelData(0).set(data);
  const src=context.createBufferSource();
  src.buffer=buffer;src.connect(context.destination);
  src.onended=()=>{voices=voices.filter(o=>o!==src)};
  voices.push(src);src.start(context.currentTime+after);
}
function pause(){
  engine?.stop();
  if($('#playSong'))$('#playSong').textContent='▶　Travailler ce morceau';
  if(route==='map')app.classList?.remove('practicing');
  if(timer){clearInterval(timer);timer=null;save()}
  stopNotes();
  if(active&&route==='map'&&$('#dailySetup'))$('#dailySetup').hidden=active.sec===0;
  if($('#clockToggle'))$('#clockToggle').textContent='Démarrer';
  if($('#mapStart'))$('#mapStart').textContent='Relancer les notes';
}
function toggleClock(){
  if(timer){pause();return}
  if(active&&active.sec<=0)return;
  if(route==='map'){app.classList?.add('practicing');$('#clockToggle')?.blur?.();window.scrollTo(0,0)}
  if(route==='song'&&$('#playSong'))$('#playSong').textContent='Ⅱ　Pause';
  started=Date.now();$('#clockToggle').textContent='Pause';
  timer=setInterval(()=>{
    const elapsed=Math.floor((Date.now()-started)/1000);
    if(elapsed<1)return;
    started+=elapsed*1000;
    runSeconds+=elapsed;
    if(active)active.sec=Math.max(0,active.sec-elapsed);
    $('#clock').textContent=time(active?active.sec:runSeconds);
    if(active&&!active.sec){pause();if(route==='song'&&$('#playSong'))$('#playSong').disabled=true;if(route==='song'&&$('[data-do=changeSong]'))$('[data-do=changeSong]').disabled=true;markKey='';if(route==='map')$('#question').innerHTML='<h2>4 minutes terminées</h2><p>Passe au morceau quand tu es prêt.</p>';$('#clock').textContent='Temps écoulé';$('#clockToggle').disabled=true}
    else if(active&&Math.floor(runSeconds/10)!==Math.floor((runSeconds-elapsed)/10))save();
  },250);
}
let runSeconds=0;
function bar(){
  return `<div class="bar"><span>${active&&route==='map'?'Daily Mapping · 4 min':active?'Daily Routine · '+active.min+' min':'Travail libre'}</span><strong class="clock" id="clock">${time(active?active.sec:runSeconds)}</strong><button id="clockToggle" class="primary" data-do="clock" ${!task||active&&!active.sec?'disabled':''}>${active&&active.sec<active.min*60?'Reprendre':'Démarrer'}</button>${button('finish',active?'Suivant →':'Enregistrer','',!task?'disabled':'')}${button('expand','⛶','','title="Plein écran" aria-label="Plein écran"')}</div>`;
}
function recordProgress(){
  const seconds=active?active.min*60-active.sec-(active.counted||0):runSeconds;
  const record={day:day(),id:route,seconds:Math.max(0,seconds),title:task.title};
  if(route==='song'){
    const level=Number($('#level').value);
    state.stats[task.item.id]={date:day(),level};record.level=level;record.title=task.item.artist+' · '+task.title;
  }
  state.log.unshift(record);
  if(active)active.counted=active.min*60-active.sec;
}
function finish(second=false){
  pause();
  if(!active&&!runSeconds&&!confirm('Enregistrer cet exercice sans durée chronométrée ?'))return;
  if(!active||active.min*60-active.sec>(active.counted||0))recordProgress();
  if(active){
    active.done=true;
    const steps=state.plan.steps,index=steps.indexOf(active);
    if(second){
      const another=draw('song',task);
      steps.splice(index+1,0,{id:'song',min:15,sec:900,task:another,done:false});
      state.minutes+=15;
    }
    const next=steps.findIndex((x,i)=>i>index&&!x.done);
    save();location.hash=next<0?'daily':'step-'+next;
  }else{save();location.hash='journal'}
}
function changeSong(){
  if(!active.sec)return;
  const choice=draw('song',task);
  if(!choice||choice.item.id===task.item.id){alert('Aucun autre titre disponible.');return}
  const playing=!!timer;
  pause();
  if(active.min*60-active.sec>(active.counted||0))recordProgress();
  task=active.task=choice;save();paint();
  if(playing&&active.sec)toggleClock();
}
function mapping(){
  if(active)return dailyMapping();
  if(review.length)return `<section class="panel"><h2>Revoir mes erreurs</h2><p>${review.length} position(s) · ${period} derniers jours · délais du Mapping libre</p><a href="#map">Retour au Mapping libre</a></section><div class="stage"><div id="question">Lance le minuteur pour commencer.</div></div>`;
  const o=state.settings;
  return `<section class="panel"><div class="fields" style="margin-top:0">${select('instrument','Basse',['4 cordes','5 cordes'],o.five?'5 cordes':'4 cordes')}${Object.keys(strings).map(s=>`<div id="str${s}" ${s==='B'&&!o.five?'hidden':''}>${check('cord'+s,s+' · '+({B:'Si',E:'Mi',A:'La',D:'Ré',G:'Sol'})[s],o.cords.includes(s))}</div>`).join('')}</div>
  <div class="fields">${num('lo','Première case',o.lo,0,24)}${num('hi','Dernière case',o.hi,0,24)}${num('delay','Réflexion (s)',o.delay,1,60)}${num('show','Correction (s)',o.show,1,15)}</div>
  <div class="fields">${check('natural','Naturelles',o.natural)}${check('sharps','Dièses ♯',o.sharps)}${check('flats','Bémols ♭',o.flats)}${check('sound','Son',o.sound)}${check('visual','Manche',o.visual)}</div></section>
  <div class="stage"><div id="question" aria-live="polite"><h2>À toi de jouer</h2><p>Retrouve la note sur la corde indiquée. La case 0 correspond à la corde à vide.</p></div>
  <div class="actions">${button('map','Lancer les notes','primary','id="mapStart"')}${button('stop','Arrêter')}</div></div>`;
}
function neck(q,o){
  const cords=(o.five?'GDAEB':'GDAE').split('');
  const n=o.hi-o.lo+1,w=44*n+55,h=cords.length*30+50;
  let g='';
  for(let i=0;i<n;i++){
    const f=i+o.lo,x=50+i*44;
    g+=`<path d="M${x+22} 12V${h-40}" stroke="#cdbac0" stroke-width="${f?1:4}"/><text x="${x}" y="${h-12}">${f}</text>`;
  }
  cords.forEach((s,i)=>{
    const y=25+i*30;
    g+=`<text x="13" y="${y+5}">${s}</text><path d="M28 ${y}H${w-27}" stroke="${s===q.s?'#ffab6b':'#97939a'}" stroke-width="${1+i*.7}"/>`;
    if(s===q.s)for(const a of q.answers)g+=`<circle cx="${50+44*(a.fret-o.lo)}" cy="${y}" r="11" fill="#ffab6b" stroke="white" stroke-width="2"/>`;
  });
  return `<div class="neck"><svg viewBox="0 0 ${w} ${h}" style="min-width:${n>13?w*.74:0}px;max-width:${w*1.35}px;margin:auto" text-anchor="middle" font-size="15" role="img" aria-label="Cases sur la corde ${q.s}">${g}</svg></div>`;
}
function startMap(){
  if(active)return startDaily();
  let o;if(review.length)o={...state.settings,five:true,visual:true};else{
  o={five:$('#instrument').value==='5 cordes'};
  o.cords=Object.keys(strings).filter(s=>(s!=='B'||o.five)&&$('#cord'+s).checked);
  for(const k of ['lo','hi','delay','show']){
    const el=$('#'+k);el.required=true;if(!el.reportValidity())return;o[k]=Number(el.value);
  }
  for(const k of ['sound','visual','natural','flats','sharps'])o[k]=$('#'+k).checked;
  if(!pool(o).length){pause();$('#question').textContent='Sélectionne une corde et des notes disponibles dans cette zone.';return}
  state.settings=o;
  save();}
  if(o.sound){if(!context)context=new (window.AudioContext||window.webkitAudioContext)();context.resume()}
  stopNotes();
  if(!timer)toggleClock();
  function ask(){
    stopNotes();
    const q=review.length?pick(review.filter(x=>review.length===1||x.key!==lastMap)):question(o,lastMap);lastMap=q.key;
    if(review.length){const f=q.answers[0].fret;o.lo=Math.max(0,f-5);o.hi=Math.min(24,o.lo+11)}
    $('#question').innerHTML=promptView(q,o,o.delay);
    round=setTimeout(()=>{
      $('#question').innerHTML=promptView(q,o,o.delay,'',`<div><h2>${q.answers.map(x=>'Case '+x.fret).join(' ou ')}</h2><div class="actions">${q.answers.map(a=>button('hear:'+a.midi,'▷ '+q.name+(Math.floor(a.midi/12)-1)+' · '+hz(a.midi).toFixed(2).replace('.',',')+' Hz')).join('')}</div></div>${o.visual?neck(q,o):''}`);
      if(o.sound)q.answers.forEach((a,i)=>sound(a.midi,i*Math.min(.8,o.show/q.answers.length)));
      round=setTimeout(ask,o.show*1000);
    },o.delay*1000);
  }
  if($('#mapStart'))$('#mapStart').textContent='Actualiser les notes';
  ask();
}
let phrase=null;
function hearing(){
  return `<section class="panel"><div class="row"><h2>Intervalles à travailler</h2>${select('direction','Sens',dirs,state.direction)}</div>
  <div class="actions">${button('all','Tout sélectionner')}${button('none','Tout désélectionner')}</div>
  <div class="intervals">${catalog.intervals.slice(1).map((label,i)=>check('gap'+(i+1),label,state.intervals.includes(i+1))).join('')}</div>
  <div class="actions">${button('ear','Écouter deux notes','primary')}${button('replay','Réécouter','','disabled id="replay"')}</div></section>
  <div class="stage"><h2 id="feedback" aria-live="polite">Quel intervalle entends-tu ?</h2><div class="actions" id="options"></div></div>`;
}
function pair(choices,direction){
  const gap=pick(choices),sign=direction==='Montants'?1:direction==='Descendants'?-1:pick([-1,1]);
  const base=40+Math.floor(Math.random()*10);
  return {base,gap,second:base+gap*sign};
}
function sequence(notes){
  stopNotes();
  notes.forEach((m,i)=>sound(m,i*1.65,i===notes.length-1?2.7:1.6));
}
function hearingMenu(){
  return heading('Oreille musicale')+`<div class="grid">
  <a class="tile" href="#ear"><b>01</b><h3>Intervalles</h3><p>Identifie la distance entre deux notes.</p></a>
  <a class="tile" href="#melody"><b>02</b><h3>Notes sur le manche</h3><p>De 2 à 5 notes. Place la suite à partir de la première note.</p></a></div>
  <details><summary>Vérifier le son · La 440 Hz</summary><p>Compare chaque corde à vide avec ta basse. Le son pur isole la fondamentale. Les haut-parleurs d’un téléphone peuvent rendre le grave difficile à entendre.</p>
  ${Object.entries(strings).map(([s,m])=>`<div class="step"><strong>${stringName(s)} · ${hz(m).toFixed(2).replace('.',',')} Hz</strong>${button('hear:'+m,'Basse')}${button('pure:'+m,'Son pur')}</div>`).join('')}
  <div class="actions">${button('pure:69','La de référence · 440 Hz')}</div></details>`;
}
function listen(replay){
  if(!replay){
    const choices=catalog.intervals.map((_,i)=>i).filter(i=>i&&$('#gap'+i).checked);
    if(!choices.length){$('#feedback').textContent='Choisis au moins un intervalle.';return}
    state.intervals=choices;state.direction=$('#direction').value;
    task.title='Intervalles · '+state.direction.toLowerCase();save();
    ear=pair(choices,state.direction);answerGiven=false;
    $('#options').innerHTML=choices.map(i=>button('guess:'+i,catalog.intervals[i])).join('');
    $('#feedback').textContent='Quel intervalle entends-tu ?';$('#replay').disabled=false;
    if(!timer)toggleClock();
  }
  if(ear)sequence([ear.base,ear.second]);
}
function melody(){
  return `<section class="panel"><h2>Retrouve la suite</h2><p>La première note est indiquée. Clique sur les suivantes dans l’ordre. Une note peut revenir, même sur la même case. Une même hauteur est acceptée sur toutes les cordes, à la bonne octave.</p>
  <div class="fields">${select('lengthChoice','Nombre de notes',[2,3,4,5],state.noteCount)}${select('bassSize','Instrument',['4 cordes','5 cordes'],state.settings.five?'5 cordes':'4 cordes')}${select('range','Zone',['Cases 0 à 5','Cases 0 à 12'],'Cases 0 à 5')}
  ${button('phrase','Écouter la suite','primary')}${button('again','Réécouter','','disabled id="again"')}</div></section>
  <div id="game" class="stage"><h2>Le manche apparaîtra à la première écoute.</h2></div>`;
}
function makePhrase(five,hi,length=3){
  const cords=(five?'GDAEB':'GDAE').split('');
  const cells=cords.flatMap(s=>Array.from({length:hi+1},(_,f)=>({s,f,m:strings[s]+f})));
  const start=pick(cells),notes=[start.m];
  const pitches=[...new Set(cells.map(x=>x.m))];
  for(let i=1;i<length;i++){
    const choices=pitches.filter(m=>Math.abs(m-notes[i-1])<=9);
    const earlier=choices.filter(m=>notes.includes(m));
    notes.push(pick(i>=2&&Math.random()<.24?earlier:choices));
  }
  return {cords,hi,notes,start,picks:[],error:null};
}
function pitch(m){return sharp[m%12]+(Math.floor(m/12)-1)}
function place(s,f){
  if(!phrase||phrase.picks.length>=phrase.notes.length-1)return;
  const q=phrase,m=strings[s]+f;
  const target=q.notes[q.picks.length+1];
  if(!q.error)score('melody.'+target,m===target);
  if(m===q.notes[q.picks.length+1]){q.picks.push({s,f});q.error=null}
  else q.error={s,f};
  showGame();
}
function showGame(){
  const {start,notes,picks,cords,hi,error}=phrase;
  const done=picks.length===notes.length-1;
  const labels=[start,...picks];
  const scroll=$('#fretScroll')?.scrollLeft||0;
  $('#game').innerHTML=`<div class="row notes">${notes.map((m,i)=>`<div><small>${i?'Note '+(i+1):'Départ'}</small><h2>${i<labels.length?pitch(m):'?'}</h2></div>`).join('')}</div>
  <p aria-live="polite">${done?'Bravo, tu as retrouvé toute la suite !':error?'Réessaie la note '+(picks.length+2)+' · '+(strings[error.s]+error.f>notes[picks.length+1]?'trop aigu':'trop grave'):'À toi de placer la note '+(picks.length+2)}</p>
  <div id="fretScroll" class="neck"><div class="fretboard" style="--n:${hi+1}"><b></b>${Array.from({length:hi+1},(_,i)=>'<small>'+i+'</small>').join('')}
  ${cords.map(s=>'<b>'+s+'</b>'+Array.from({length:hi+1},(_,f)=>{
    const index=labels.findIndex(l=>l.s===s&&l.f===f);
    const passes=labels.flatMap((l,i)=>l.s===s&&l.f===f?[i+1]:[]).join('·');
    return button('place:'+s+':'+f,passes,index===0?'start':index>0?'found':error?.s===s&&error.f===f?'miss':'', 'aria-label="Corde '+s+', case '+f+'" '+(done?'disabled':''));
  }).join('')).join('')}</div></div>
  <p>Départ · corde ${stringName(start.s)}, case ${start.f}. Les chiffres indiquent l’ordre des passages.</p>
  ${done?'<div class="actions">'+notes.map((m,i)=>button('hear:'+m,(i+1)+' · '+pitch(m)+' · '+hz(m).toFixed(2).replace('.',',')+' Hz')).join('')+'</div>':''}`;
  $('#fretScroll').scrollLeft=scroll;
}
function bank(){
  if(!catalog.exercises.length)return '<section class="panel"><h2>Bibliothèque d’exercices</h2><p>Les premières études de technique et d’arpèges seront ajoutées ici avec leurs tablatures.</p></section>';
  return (active?[task.item]:catalog.exercises).map(x=>`<section class="panel"><div class="kicker">${esc(x.group)}</div><h2>${esc(x.title)}</h2><p>${esc(x.description)}</p>${/^(https:\/\/|[\w/-]+\.)/.test(x.file||'')?`<a class="btn" href="${esc(x.file)}" download>Ouvrir la tablature</a>`:''}${!active?button('study:'+catalog.exercises.indexOf(x),task?.item===x?'Exercice sélectionné':'Travailler cet exercice'):''}</section>`).join('');
}
function library(id){
  const f=filters[id]||filterDefaults,song=id==='song';
  const styles=[...new Set(records(id).flatMap(x=>x.styles||[x.style]))];
  const x=task?.item, count=candidates(id).filter(a=>!song||songWeight(a,f.mode,state.stats)>0).length;
  const controls=active?'':`<div class="fields">${song?select('drawMode','Tirage',['Jam','Aléatoire','Découverte','Révision','Points faibles'],f.mode):''}${select('style','Style',['Tous',...styles],f.style)}
  ${song?select('difficulty','Difficulté',['Toutes','Facile','Moyen','Difficile'],f.difficulty)+select('acoustic','Adaptation acoustique',['Toutes','Oui','Non'],f.acoustic):''}</div>
  <p>${count} choix possible${count===1?'':'s'}${!count?' · Modifie tes filtres.':song&&f.mode==='Jam'?' · Un indice Jam élevé favorise le tirage.':''}</p>`;
  const options=active?'':`<details class="generator" ${x?'':'open'}><summary>Filtres · ${count} choix</summary>${controls}</details>`;
  return options+`${!x||!song?'<div class="actions">'+button('draw',x?'Autre grille':song?'Proposer un morceau':'Proposer une grille','primary',!active&&!count?'disabled':'')+'</div>':''}
  ${x?song?`${songCard(x)}<section class="panel"><div class="row"><div><h3>Maîtrise du morceau</h3><p>De 0 · à découvrir à 5 · prêt pour la scène.</p></div>${select('level','Après la séance',[0,1,2,3,4,5],state.stats[x.id]?.level??0)}</div>${active?'<div class="actions">'+button('second','Terminer et ajouter un deuxième morceau · 15 min')+'</div>':''}</section>`:
  `<section class="panel">${playerView(x)}<div class="stage"><div class="kicker">Défi d’improvisation</div><h3 id="challenge">${esc(task.constraint)}</h3><div class="actions">${button('constraint','Autre contrainte')}</div></div></section>`:
  `<div class="stage"><h2>${song?'Quel morceau travailler ?':'Quelle grille travailler ?'}</h2><p>${song?'Ajuste les filtres puis lance le tirage.':'Les grilles de démonstration sont proposées sans audio.'}</p></div>`}`;
}
function media(x){
  const id=video(x.youtube);
  const mp3=/^https:\/\//i.test(x.mp3||'');
  return (id?`<div class="actions">${button('embed','Charger la vidéo')}<a target="_blank" rel="noopener noreferrer" href="https://youtu.be/${id}">Ouvrir YouTube ↗</a></div><div id="player"></div>`:'')+
    (mp3?`<audio id="backAudio" preload="none" src="${esc(x.mp3)}"></audio>`:'')+
    (!id&&!mp3?'<p>Grille sans piste audio. Active le clic pour entendre les temps.</p>':'');
}
function files(){
  return heading('Mes données','Sauvegardes')+`<section class="panel"><h2>Sauvegarde complète</h2><p>Le fichier JSON contient ta routine, tes réglages, ton journal, tes statistiques et tes paramètres d’écoute. Garde-le privé. Pour changer d’appareil ou de mode de stockage, exporte-le puis importe-le sur la destination.</p><div class="actions">${button('export','Exporter en JSON','primary')}<label>Restaurer un fichier<input id="restore" type="file" accept=".json"></label></div></section>`;
}

function render(){
  document.body?.classList.remove('focus');
  pause();phrase=null;ear=null;markKey='';review=[];engine=null;
  const hash=location.hash.slice(1);
  active=/^step-\d+$/.test(hash)&&state.plan?.day===day()?state.plan.steps[Number(hash.slice(5))]:null;
  if(active?.done)active=null;
  route=active?active.id:Object.hasOwn(catalog.modules,hash)||['daily','journal','data','hearing'].includes(hash)?hash:'home';
  if(hash==='review'){route='map';review=reviewNotes()}
  task=active?active.task:['map','ear','melody'].includes(route)?draw(route,null,true):null;
  if(!active&&['song','track'].includes(route))task=draw(route,null,true);
  runSeconds=0;
  const inEar=['ear','melody'].includes(route);
  $('#back').href=active?'#daily':inEar?'#hearing':'#home';
  $('#back').textContent=active?'← Séance':inEar?'← Oreille musicale':route==='home'?'Basse':'← Basse';
  paint();window.scrollTo(0,0);
}
function paint(){
  const pages={home,daily,journal,data:files,hearing:hearingMenu};
  if(Object.hasOwn(pages,route))app.innerHTML=pages[route]();
  else{
    const body=({map:mapping,bank,melody,ear:hearing,song:()=>library('song'),track:()=>library('track')})[route]();
    app.innerHTML=heading(active&&route==='map'?'Daily Mapping':titles(route),active?'Daily Routine':'Travail libre')+bar()+body;
  }
  engine=route==='track'&&task?makeEngine(task.item):null;
  document.title=(catalog.modules[route]?.[0]||$('h1').textContent)+' · Music Training';
}
function replaceTask(next){
  pause();if(task&&runSeconds&&!active&&['song','track'].includes(route)){recordProgress();save()}task=next;
  if(active){active.task=next;save()}else runSeconds=0;
  paint();
}
function download(name,data,type){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}));
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function chooseOptions(on){
  for(let i=1;i<=12;i++)$('#gap'+i).checked=on;
  resetEar();
}
function resetEar(){
  stopNotes();ear=null;$('#options').innerHTML='';$('#replay').disabled=true;
  $('#feedback').textContent='Lance une nouvelle écoute.';
}
app.addEventListener('change',async e=>{
  const el=e.target,id=el.id;
  try{
    if(id==='metric'){metric=el.value;paint()}
    if(['fromBar','toBar','tempo'].includes(id))engine?.adjust(id);
    if(id==='instrument'){
      $('#strB').hidden=el.value!=='5 cordes';
      if(el.value==='5 cordes')$('#cordB').checked=true;
    }
    if(id==='direction'||id.startsWith('gap'))resetEar();
    if(['bassSize','range','lengthChoice'].includes(id)){phrase=null;stopNotes();$('#again').disabled=true;$('#game').textContent='Lance une nouvelle écoute.'}
    if(['style','difficulty','acoustic','drawMode'].includes(id)){
      filters[route]={style:$('#style').value,difficulty:$('#difficulty')?.value,acoustic:$('#acoustic')?.value,mode:$('#drawMode')?.value};
      replaceTask(null);
    }
    if(id==='restore'&&el.files[0]){
      const f=el.files[0];
      if(f.size>2800000)throw Error('Fichier trop volumineux.');
      const s=validate(JSON.parse(await f.text()));
      if(confirm('Remplacer ta progression par cette sauvegarde ? Les catalogues resteront inchangés.')){state=s;filters={};save();render()}
    }
  }catch(err){alert(err.message)}
});
app.addEventListener('click',e=>{
  const b=e.target.closest('button[data-do]');if(!b)return;
  const [action,arg,extra]=b.dataset.do.split(':'),i=Number(arg);
  try{
    switch(action){
      case 'expand':
        if(document.fullscreenElement)document.exitFullscreen();
        else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>document.body.classList.toggle('focus'));
        else document.body.classList.toggle('focus');
        break;
      case 'transport':engine?.toggle();break;
      case 'seek':engine?.seek(i);break;
      case 'rewind':engine?.rewind();break;
      case 'rate':mark(i===1);break;
      case 'period':period=i;paint();break;
      case 'remix':
        if(state.plan.steps.some(x=>x.done||x.sec<x.min*60)&&!confirm('Remplacer la séance commencée ? Le journal sera conservé.'))return;
        generate();paint();break;
      case 'generate':{
        if(state.plan?.steps.some(x=>x.done||x.sec<x.min*60)&&!confirm('Remplacer la séance commencée ? Le journal sera conservé.'))return;
        state.extras=['ear','melody','track'].filter(id=>$('#extra-'+id).checked);
        state.mode=$('#mode').value;generate();render();notice('Nouveau programme prêt.');break;
      }
      case 'changeSong':changeSong();break;
      case 'second':finish(true);break;
      case 'pure':stopNotes();sound(i,0,2.7,true);break;
      case 'clock':if(route==='map'&&!timer)startMap();else toggleClock();break;
      case 'finish':if(task)finish();break;
      case 'map':startMap();break;
      case 'stop':pause();break;
      case 'hear':stopNotes();sound(i);break;
      case 'all':chooseOptions(true);break;
      case 'none':chooseOptions(false);break;
      case 'ear':listen(false);break;
      case 'replay':listen(true);break;
      case 'guess':
        if(answerGiven||!ear)return;
        answerGiven=true;score('ear.'+ear.gap,i===ear.gap);
        $('#feedback').textContent=(i===ear.gap?'Bravo ! ':'Réponse attendue · ')+catalog.intervals[ear.gap]+' · '+pitch(ear.base)+' → '+pitch(ear.second);
        $('#options').querySelectorAll('button').forEach(x=>{x.disabled=true;if(x.dataset.do==='guess:'+ear.gap)x.classList.add('on')});break;
      case 'phrase':
        state.noteCount=Number($('#lengthChoice').value);save();
        phrase=makePhrase($('#bassSize').selectedIndex===1,$('#range').selectedIndex?12:5,state.noteCount);
        showGame();$('#again').disabled=false;
        if(!timer)toggleClock();
        sequence(phrase.notes);break;
      case 'again':if(phrase)sequence(phrase.notes);break;
      case 'place':place(arg,Number(extra));break;
      case 'export':download('MusicTraining-'+day()+'.json',JSON.stringify(state),'application/json');break;
      case 'draw':{
        const choice=draw(route,task,!active);
        if(!choice){alert('Aucune fiche compatible. Essaie un autre filtre.');return}
        replaceTask(choice);break;
      }
      case 'study':{
        const item=catalog.exercises[i];replaceTask({item,title:item.title});break;
      }
      case 'constraint':
        task.constraint=pick(catalog.constraints.filter(x=>x!==task.constraint));$('#challenge').textContent=task.constraint;if(active)save();break;
      case 'embed':{
        const id=video(task.item.youtube);
        if(!id)throw Error('Lien incorrect');
        $('#player').innerHTML=`<iframe title="Backing track" referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/${id}" allowfullscreen></iframe>`;break;
      }
    }
  }catch(err){warn(err.message)}
});
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.target.matches('input,select,textarea'))return;
  if(e.key==='Escape')document.body.classList.remove('focus');
  if(route==='map'&&markKey&&['1','2'].includes(e.key))mark(e.key==='1');
  if(e.code==='Space'&&route==='map'&&!e.target.matches('button,a')){
    e.preventDefault();$('#clockToggle').click();
  }
});
window.addEventListener('pagehide',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
boot().catch(err=>warn('Ouverture impossible · '+err.message));

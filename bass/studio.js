'use strict';
function home(){
  if(!state.plan||state.plan.day!==day())generate();
  const steps=state.plan.steps,index=steps.findIndex(x=>!x.done);
  const items=[
    ['map','Mapping libre','Repérer les notes','M2 4h20M2 9h20M2 14h20M2 19h20M6 2v20M12 2v20M18 2v20M9 8a1 1 0 1 1-.01 0M15 13a1 1 0 1 1-.01 0'],
    ['song','Morceaux','Préparer une jam','M12 2a10 10 0 1 0 .01 0M12 9a3 3 0 1 0 .01 0M5 12a7 7 0 0 1 7-7m0 14a7 7 0 0 0 7-7'],
    ['track','Backing tracks','Improviser sur une grille','M2 11v2M6 8v8M10 3v18M14 6v12M18 9v6M22 11v2'],
    ['hearing','Oreille musicale','Intervalles et mélodies','M3 15v-3a9 9 0 1 1 18 0v3M3 13h4v8H5q-2 0-2-2zM21 13h-4v8h2q2 0 2-2z']
  ];
  return `<section class="cover"><div class="kicker">Ta séance du jour</div>
  <div class="titleline"><h1>Daily Routine</h1><a href="#daily" class="duration">◷　${state.minutes} min</a></div>
  <div class="playlist">${steps.map((x,i)=>`<a href="#${x.done?'daily':'step-'+i}"><strong>${x.done?'✓':String(i+1).padStart(2,'0')}</strong><span>${esc(x.id==='map'?'Mapping du manche':x.id==='song'||x.id==='bank'?x.task.title:titles(x.id))}</span><span>${x.sec===60*x.min||x.done?x.min+' min':time(x.sec)}</span></a>`).join('')}</div>
  <div class="actions"><a class="btn primary" href="#${index<0?'daily':'step-'+index}">${index<0?'Voir le bilan':index||steps[0].sec<240?'▶　Reprendre':'▶　Commencer'}</a>${button('remix','⤨　Recomposer','quiet')}<a class="edit" href="#daily">Personnaliser</a></div></section>
  <div class="row free"><h2>Pratique libre</h2><a href="#bank">Bibliothèque d’exercices　→</a></div>
  <div class="grid tiles">${items.map(([id,name,sub,path])=>`<a class="tile" href="#${id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg><b>↗</b><h3>${name}</h3><p>${sub}</p></a>`).join('')}</div>
  <a class="row summary" href="#journal"><span>${dateLabel()}　·　${time(state.log.filter(x=>x.day===day()).reduce((a,b)=>a+b.seconds,0))} de pratique (min:s)</span><strong>Mes statistiques →</strong></a>`;
}

let period=7,metric='Durée',markKey='',review=[];
function validCounts(days){
  if(!days||typeof days!=='object'||Array.isArray(days))throw Error('Historique incorrect.');
  for(const [date,group] of Object.entries(days)){
    if(!/^\d{4}-\d\d-\d\d$/.test(date)||!group||typeof group!=='object'||Array.isArray(group))throw Error('Jour incorrect.');
    for(const [k,v] of Object.entries(group)){
      if(!/^(?:map\.[BEADG]\.[0-9]{1,2}|melody\.[0-9]{1,2}|ear\.(?:[1-9]|1[0-2]))$/.test(k)||!Array.isArray(v)||v.length!==2||!v.every(n=>Number.isSafeInteger(n)&&n>=0)||v[1]>v[0])throw Error('Résultats incorrects.');
    }
  }
  return days;
}
// Group by local day and expected target. [first attempts, first attempts missed]
function score(k,correct){
  const d=state.results[day()]??={};
  const v=d[k]??=[0,0];
  v[0]++;if(!correct)v[1]++;
  save();
}
function mark(ok){
  if(!markKey)return;
  score(markKey,ok);markKey='';
  $('#rating').textContent=ok?'✓ Réussite notée':'À revoir · erreur notée';
}
function promptView(q,o,delay,line='',solution=''){
  markKey=solution?'map.'+q.s+'.'+q.answers[0].midi:'';
  return `${line}<div class="string">Corde ${stringName(q.s)}</div><div class="big">${q.name.replace('#','♯').replace('b','♭')}</div>
    ${solution?`<div class="solution">${solution}</div><div id="rating" class="actions">${button('rate:1','✓ Trouvé · 1')}${button('rate:0','À revoir · 2')}</div>`:
    `<div class="waiting"><div>Cases ${o.lo} à ${o.hi}　·　${delay} s</div><div class="line"><div style="animation-duration:${delay}s"></div></div><small>À la correction, note ta réponse avec 1 ou 2 si tu le souhaites.</small></div>`}`;
}
function series(n){
  const days=[];
  for(let i=n-1;i>=0;i--){
    const d=new Date();d.setDate(d.getDate()-i);
    const date=day(d),group=state.results[date]||{};
    const row={date,group,seconds:0,attempts:0,errors:0};
    for(const [total,miss] of Object.values(group)){row.attempts+=total;row.errors+=miss}
    days.push(row);
  }
  const byDay=new Map(days.map(d=>[d.date,d]));
  for(const entry of state.log){const d=byDay.get(entry.day);if(d)d.seconds+=entry.seconds}
  return days;
}
const rate=(a,b)=>a?Math.round(100*(a-b)/a)+' %':'—';
const friendlyDate=d=>d.slice(5).split('-').reverse().join('/');
function curve(days){
  const values=days.map(x=>metric==='Durée'?x.seconds:metric==='Erreurs'?x.errors:x.attempts?100*(1-x.errors/x.attempts):null);
  const max=metric==='Réussite'?100:Math.max(1,...values);
  const txt=v=>v==null?'—':metric==='Durée'?time(v):Math.round(v)+(metric==='Réussite'?' %':'');
  const points=values.map((v,i)=>[14+i*670/(days.length-1),122-108*v/max]);
  return `<div class="chart"><svg viewBox="0 0 700 136" role="img" aria-label="${metric} par jour, détail dans le tableau"><path stroke="var(--line)" d="M14 14H684M14 68H684M14 122H684"/>${values.map((v,i)=>{
    const [x,y]=points[i];
    return v===null?'':`${i&&values[i-1]!=null?`<path stroke="var(--wine)" stroke-width="3" d="M${points[i-1].join(' ')}L${x} ${y}"/>`:''}<circle cx="${x}" cy="${y}" r="5" fill="var(--wine)"><title>${friendlyDate(days[i].date)} · ${txt(v)}</title></circle>`;
  }).join('')}</svg><div class="row"><small>${friendlyDate(days[0].date)}</small><small>${values.some(x=>x!=null)?'Maximum · '+txt(Math.max(...values)):'Aucune réponse'}</small><small>Aujourd’hui</small></div></div>`;
}
function journal(){
  const days=series(period),sum=k=>days.reduce((a,x)=>a+x[k],0),totals={};
  for(const d of days)for(const [k,[a,b]] of Object.entries(d.group)){
    const v=totals[k]??=[0,0];v[0]+=a;v[1]+=b;
  }
  const misses=Object.entries(totals).filter(x=>x[1][1]).sort((a,b)=>b[1][1]-a[1][1]||a[1][0]-b[1][0]);
  const section=(id,title,link)=>{
    const rows=misses.filter(([k])=>k.startsWith(id+'.'));
    return `<div class="panel"><div class="row"><h3>${title}</h3><a href="#${link}">${id==='map'&&rows.length?'Rejouer les erreurs':'Pratiquer'} →</a></div>${rows.slice(0,6).map(([k,[a,b]])=>{
      const [,s,m]=k.split('.');
      const label=id==='ear'?catalog.intervals[+s]:id==='map'?pitch(+m)+' · corde '+s+' · case '+(+m-strings[s]):pitch(+s);
      return `<div class="step"><strong>${esc(label)}</strong><span>${b} / ${a} raté${b>1?'s':''}</span></div>`;
    }).join('')||'<p>Aucune erreur enregistrée sur cette période.</p>'}</div>`;
  };
  const n=sum('attempts'),b=sum('errors');
  return heading('Journal & statistiques','Progression')+`<div class="actions">${[7,30,90].map(t=>button('period:'+t,t+' jours',period===t?'on':'')).join('')}</div>
  <div class="metrics">${[[time(sum('seconds')),'Pratique · min:s'],[days.filter(x=>x.seconds||x.attempts).length,'Jours actifs'],[rate(n,b),'Réussite'],[b+' / '+n,'Erreurs / réponses']].map(([v,k])=>`<div><strong>${v}</strong><small>${k}</small></div>`).join('')}</div>
  <section class="panel"><div class="row"><h2>Jour par jour</h2>${select('metric','Courbe',['Durée','Réussite','Erreurs'],metric)}</div>
  ${curve(days)}<details><summary>Détail quotidien</summary><table><thead><tr><th>Jour</th><th>Min:s</th><th>Erreurs</th><th>Réussite</th></tr></thead><tbody>${days.reverse().map(d=>`<tr><td>${friendlyDate(d.date)}</td><td>${time(d.seconds)}</td><td>${d.errors} / ${d.attempts}</td><td>${rate(d.attempts,d.errors)}</td></tr>`).join('')}</tbody></table></details>
  <p>Les durées sont ajoutées à la validation d’un exercice. L’oreille compte le premier essai par cible. Le Mapping compte uniquement tes réponses déclarées. Un tiret indique une journée sans réponse.</p></section>
  <h2 class="free">À retravailler</h2><p>Jusqu’à six cibles par exercice, par nombre d’erreurs. Les notes sont regroupées par hauteur et octave.</p>
  ${section('map','Mapping · autoévaluation',misses.some(([k])=>k.startsWith('map.'))?'review':'map')}
  ${section('melody','Notes sur le manche','melody')}${section('ear','Intervalles','ear')}
  <section class="panel"><h2>Historique complet</h2>${state.log.map(x=>`<div class="step"><div><strong>${esc(x.title)}</strong><p>${x.day.split('-').reverse().join('/')} · ${titles(x.id)}${x.level!=null?' · Maîtrise '+esc(x.level)+'/5':''}</p></div><b>${time(x.seconds)}</b></div>`).join('')||'<p>Termine une étape ou enregistre un exercice libre.</p>'}</section>`;
}
function reviewNotes(){
  const keys=new Set();
  for(const d of series(period))for(const [k,v] of Object.entries(d.group))if(k.startsWith('map.')&&v[1])keys.add(k);
  return [...keys].map(k=>{
    const [,s,m]=k.split('.'),midi=+m,fret=midi-strings[s];
    return {s,key:k,name:sharp[midi%12],answers:[{s,midi,fret}]};
  }).filter(x=>x.answers[0].fret>=0&&x.answers[0].fret<=24);
}

function sleeve(x){
  const n=catalog.songs.indexOf(x)%3;
  return `<div class="artwork art${n}" aria-hidden="true"><div class="disc"></div><svg viewBox="0 0 300 300"><rect width="300" height="300" fill="#ffe5b4"/><circle cx="208" cy="82" r="63" fill="#fc892d"/>
  ${['#b44324','#fa9b27','#ffe7b0','#e5762f','#a03622','#201923','#ffe7b0','#201923','#d94e25','#fa9927','#ffdb95','#b13124'].map((c,i)=>`<path d="M-25 ${-110+i*48} C 50 ${160+i*20} 154 ${130+i*9} 330 ${140+i*5}" fill="none" stroke="${c}" stroke-width="${56-i*4.5}"/>`).join('')}</svg></div>`;
}
function songCard(x){
  return `<section class="album">${sleeve(x)}<div><div class="kicker">${esc(x.styles.join(' · '))}</div><h2>${esc(x.title)}</h2><p class="artist">${esc(x.artist)}</p>
  <div class="row"><strong>Fréquence en jam</strong><strong>${x.jam}/10</strong></div><div class="meter">${Array.from({length:10},(_,i)=>'<span class="'+(i<x.jam?'filled':'')+'"></span>').join('')}</div>
  <p>${esc(x.difficulty)}　·　${x.acoustic?'Acoustique possible':'Groupe électrique'}${active?'　·　15 min':''}</p>
  <div class="actions">${button('clock','▶　Travailler ce morceau','primary','id="playSong" '+(active&&!active.sec?'disabled':''))}${button(active?'changeSong':'draw','⤨　Autre morceau','',active&&!active.sec?'disabled':'')}</div>
  ${active?'<p>Changer de titre conserve le temps restant.</p>':''}</div></section>`;
}

let engine=null;
function playerView(x){
  const opts=x.grid.map((_,i)=>i+1);
  return `<div class="row"><div><div class="kicker">${esc(x.style)}　·　${esc(x.key)}　·　4/4</div><h2>${esc(x.title)}</h2></div><strong id="counter">Mesure 1 · temps 1</strong></div>
  <div class="changes">${x.grid.map((c,i)=>`<button data-do="seek:${i}" id="cell${i}" class="${i?'':'playing'}"><small>${String(i+1).padStart(2,'0')}</small><strong>${esc(c)}</strong></button>`).join('')}</div>
  <div class="beats">${[0,1,2,3].map(i=>`<span id="beat${i}"></span>`).join('')}</div>
  <div class="fields">${button('transport','▶　Lire la grille','primary','id="transport"')}${button('rewind','↺ Début')}${num('tempo','BPM',x.bpm,30,300)}${select('fromBar','De',opts,1)}${select('toBar','À',opts,opts.length)}${check('clickBeat','Clic',false)}</div>
  <p>Une mesure par accord. Clique sur une case pour y aller. La plage sélectionnée tourne en boucle.</p>
  ${media(x)}
  ${/^https:\/\//i.test(x.mp3||'')?'<p>Le MP3 suit la grille à partir de la première mesure. Le tempo est limité à 50–150 %.</p>':''}
  ${video(x.youtube)?'<p>La vidéo se pilote séparément. Lance la grille sur son premier temps.</p>':''}`;
}
function makeEngine(x){
  const audio=$('#backAudio'),tempo=$('#tempo'),offset=Number(x.offset)||0;
  let bpm=x.bpm,lo=0,hi=x.grid.length,pos=0,start=0,tick=null,last=-1,waiting=false;
  const seconds=()=>240/bpm,original=240/x.bpm;
  if(audio){
    tempo.min=Math.ceil(x.bpm*.5);tempo.max=Math.floor(x.bpm*1.5);
    audio.addEventListener('ended',()=>{stop();seek(lo)});
    audio.addEventListener('error',()=>{stop();warn('Piste indisponible. Vérifie le lien MP3.')});
  }
  function display(sound=false){
    const beat=Math.floor(pos*4);
    if(beat===last)return;
    last=beat;
    const bar=Math.floor(pos),beatNum=beat%4;
    $('#counter').textContent='Mesure '+(bar+1)+' · temps '+(beatNum+1);
    for(let i=0;i<4;i++)$('#beat'+i).classList.toggle('lit',i===beatNum);
    x.grid.forEach((_,i)=>{
      const el=$('#cell'+i);
      el.classList.toggle('playing',i===bar);
      el.classList.toggle('outside',i<lo||i>=hi);
    });
    if(sound&&context&&$('#clickBeat').checked){
      if(!context)context=new (window.AudioContext||window.webkitAudioContext)();
      const osc=context.createOscillator(),gain=context.createGain(),t=context.currentTime;
      osc.frequency.value=beatNum?740:1150;
      gain.gain.setValueAtTime(.14,t);gain.gain.exponentialRampToValueAtTime(.001,t+.045);
      osc.connect(gain);gain.connect(context.destination);osc.start(t);osc.stop(t+.05);
    }
  }
  function sync(){
    start=performance.now()/1000-pos*seconds();
    if(audio){audio.currentTime=offset+pos*original;audio.playbackRate=bpm/x.bpm}
  }
  function frame(){
    pos=audio?Math.max(0,(audio.currentTime-offset)/original):(performance.now()/1000-start)/seconds();
    if(pos>=hi){pos=lo+(pos-lo)%(hi-lo);sync();last=-1}
    display(true);
  }
  function stop(){
    clearInterval(tick);tick=null;waiting=false;
    if(audio)audio.pause();
    $('#transport').textContent='▶　Lire la grille';
  }
  async function toggle(){
    if(tick||waiting){pause();return}
    if(active&&!active.sec)return;
    waiting=true;
    try{
      if(!context&&(window.AudioContext||window.webkitAudioContext))context=new (window.AudioContext||window.webkitAudioContext)();
      context?.resume();sync();
      if(audio)await audio.play();
      if(!waiting)return;
      waiting=false;last=-1;display(true);tick=setInterval(frame,20);
      $('#transport').textContent='Ⅱ　Pause grille';
      if(!timer)toggleClock();
    }catch{if(waiting){stop();warn('Lecture impossible. Vérifie le média ou la sortie audio.')}}
  }
  function seek(i){
    if(i<lo||i>=hi){lo=0;hi=x.grid.length;$('#fromBar').value=1;$('#toBar').value=hi}
    pos=i;last=-1;sync();display(!!tick);
  }
  function adjust(id){
    if(id==='tempo'){
      if(!tempo.value||!tempo.reportValidity()){tempo.value=bpm;return}
      bpm=Number(tempo.value);sync();return;
    }
    lo=Number($('#fromBar').value)-1;hi=Number($('#toBar').value);
    if(hi<=lo){
      if(id==='fromBar')$('#toBar').value=hi=lo+1;
      else{$('#fromBar').value=hi;lo=hi-1}
    }
    seek(lo);
  }
  display();
  return {toggle,stop,seek,adjust,rewind:()=>seek(lo)};
}

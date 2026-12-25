const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const data={};
for(const name of ['repertoire','backings','exercices'])data[name]=JSON.parse(fs.readFileSync(__dirname+'/'+name+'.json'));
const els={},handlers={};
const env={assert,console,URL,location:{hash:'',protocol:'file:'},localStorage:{getItem(){},setItem(){}},
  embedded:data,window:{addEventListener(){},scrollTo(){}},alert:console.log,confirm:()=>true,
  clearTimeout,clearInterval,setInterval,setTimeout};
env.document={addEventListener(){},querySelector:k=>k==='#backAudio'?null:els[k]??={classList:{add(){},remove(){},toggle(){}},addEventListener(k,fn){handlers[k]=fn},textContent:'',innerHTML:''}};
vm.createContext(env);
for(const file of ['catalog','core','studio','app'])vm.runInContext(fs.readFileSync(__dirname+'/'+file+'.js','utf8'),env);
setImmediate(()=>vm.runInContext(`
assert.equal(catalog.songs.length,3);
assert.equal(hz(69),440);
assert.equal(hz(strings.A+6).toFixed(2),'77.78');
assert.equal(hz(strings.B).toFixed(2),'30.87');
assert.equal(pool(state.settings).length,48);
for(const s of Object.keys(strings)){
 const o={...state.settings,cords:[s],hi:24};
 const all=pool(o);assert.equal(all.length,25);
 for(let i=0;i<100;i++){
   const q=question(o);
   assert(q.answers.every(a=>a.names.includes(q.name)&&a.s===s&&a.midi===strings[s]+a.fret));
   assert.notEqual(q.key,question(o,q.key).key);
 }
}
for(const hash of ['home','daily','map','ear','hearing','melody','bank','song','track','data','journal']){
 location.hash='#'+hash;render();assert(app.innerHTML.includes('<h1>'),hash);
 if(hash==='home'){assert(!app.innerHTML.includes('#melody'));assert(app.innerHTML.includes('#hearing'))}
 if(hash==='hearing')assert(app.innerHTML.includes('#melody'));
}
for(let n=0;n<400;n++){
 state.extras=n%2?[]:['ear','melody','track'];
 const last=state.plan?.steps[1].task.item.id;
 generate();const steps=state.plan.steps;
 assert.equal(steps[0].id,'map');assert.equal(steps[0].sec,240);
 assert.equal(steps[1].id,'song');assert.equal(steps[1].sec,900);
 assert.notEqual(steps[1].task.item.id,last);
 assert.equal(state.minutes,n%2?19:34);
 assert.equal(steps.reduce((s,x)=>s+x.min,0),state.minutes);
 assert(validate(JSON.parse(JSON.stringify(state))).plan);
}
assert(halfStep(.5)&&halfStep(1.5)&&halfStep(2)&&!halfStep(.75));
location.hash='#step-0';render();
assert.equal(app.innerHTML.match(/<input/g).length,2);
assert(!app.innerHTML.includes('id="instrument"'));
const old=JSON.stringify(state.settings);
const realTimeout=setTimeout,realInterval=setInterval;
let timeout;
setTimeout=(f,delay)=>{timeout={f,delay};return 1};setInterval=()=>1;
context={sampleRate:24000,currentTime:0,resume(){},createBuffer(n,length){return {getChannelData(){return new Float32Array(length)}}},createBufferSource(){return {start(){},stop(){},connect(){}}}};
for(const name of ['delay','show'])Object.assign($('#'+name),{value:name==='show'?'0.5':'1.5',reportValidity:()=>true});
startDaily();
for(const k of 'BDEGABDEGA'){
 assert($('#question').innerHTML.includes('Corde '+k+' ('));
 assert.equal(timeout.delay,1500);timeout.f();
 assert.equal(timeout.delay,500);timeout.f();
}
pause();setTimeout=realTimeout;setInterval=realInterval;
assert.equal(JSON.stringify(state.settings),old);
active.sec=0;finish();assert.equal(location.hash,'step-1');
location.hash='#step-1';render();
$('#level').value='3';let previous=task.item.id;
changeSong();assert.notEqual(task.item.id,previous);assert.equal(active.sec,900);
active.sec=840;changeSong();assert.equal(active.sec,840);
assert.equal(state.log[0].seconds,60);
active.sec=810;finish(true);assert.equal(state.log[0].seconds,30);
assert.equal(state.plan.steps[2].sec,900);assert.equal(location.hash,'step-2');
assert.equal(state.minutes,34);
for(const dir of dirs)for(let i=1;i<=12;i++){
 const x=pair([i],dir);assert.equal(Math.abs(x.base-x.second),i);
 if(dir!=='Les deux')assert.equal(x.base<x.second,dir==='Montants');
}
for(let i=0;i<400;i++){
 const count=2+i%4;
 phrase=makePhrase(i%5<2,i%3?5:12,count);
 assert.equal(phrase.notes.length,count);
 const bad=phrase.cords.find(s=>strings[s]!==phrase.notes[1]);
 place(bad,0);assert.equal(phrase.picks.length,0);
 for(const note of phrase.notes.slice(1)){
   const s=phrase.cords.find(s=>note>=strings[s]&&note-strings[s]<=phrase.hi);
   place(s,note-strings[s]);
 }
 assert.equal(phrase.picks.length,count-1);
}
phrase=makePhrase(true,5,5);phrase.start={s:'E',f:5};phrase.notes=[33,38,33,33,33];
place('D',0);place('E',5);place('E',5);place('A',0);
assert.equal(phrase.picks.length,4);assert($('#game').innerHTML.includes('1·3·4'));
const counts=[0,0,0];for(let i=0;i<30000;i++)counts[catalog.songs.indexOf(draw('song').item)]++;
assert(counts[0]>counts[1]&&counts[1]>counts[2]);
filters.song={...filterDefaults,acoustic:'Oui',difficulty:'Facile'};
assert.equal(draw('song',null,true).title,'Stand By Me');
assert(!media(catalog.tracks[0]).includes('<audio'));
assert(media({mp3:'https://example.org/a.mp3'}).includes('<audio'));
assert(media({youtube:'https://youtu.be/0123456789A'}).includes('YouTube'));
const v1=validate({...state,version:1,songs:[{}]});assert(!v1.songs&&!v1.plan&&v1.log.length===3);
state=initial();
phrase=makePhrase(true,5,4);
phrase.start={s:'E',f:5};phrase.notes=[33,38,33,33];
place('E',1);place('E',2);place('D',0);place('A',0);place('A',0);
const today=state.results[day()];
assert.deepEqual(today['melody.38'],[1,1]);
assert.deepEqual(today['melody.33'],[2,0]);
markKey='map.D.42';mark(false);mark(true);
assert.deepEqual(today['map.D.42'],[1,1]);
assert.equal(reviewNotes()[0].answers[0].fret,4);
assert.equal(rate(0,0),'—');
assert.equal(rate(4,2),'50 %');
assert.equal(series(7).at(-1).attempts,4);
assert.equal(series(7).at(-1).errors,2);
assert.equal(series(90).length,90);
assert.deepEqual(validate(JSON.parse(JSON.stringify(state))).results,state.results);
assert.throws(()=>validCounts({'2026-01-02':{'map.D.42':[1,2]}}));
assert.equal(validate({...state,results:undefined}).results.constructor,Object);
for(const value of ['Durée','Réussite','Erreurs']){
  metric=value;assert(!journal().includes('NaN'));assert(journal().includes('F#2 · corde D · case 4'));
}
location.hash='#review';render();assert.equal(review.length,1);
location.hash='#track';render();
assert(engine);assert(app.innerHTML.includes('Lire la grille'));
let now=0,tickGrid;
globalThis.performance={now:()=>now};
$('#tempo').reportValidity=()=>true;
$('#tempo').value='120';engine.adjust('tempo');
$('#fromBar').value='2';$('#toBar').value='3';engine.adjust('fromBar');
assert.equal($('#counter').textContent,'Mesure 2 · temps 1');
setInterval=(cb,ms)=>{if(ms===20)tickGrid=cb;return 1};
engine.toggle();assert(tickGrid);
now=501;tickGrid();assert.equal($('#counter').textContent,'Mesure 2 · temps 2');
now=2100;tickGrid();assert.equal($('#counter').textContent,'Mesure 3 · temps 1');
now=4040;tickGrid();assert.equal($('#counter').textContent,'Mesure 2 · temps 1');
engine.toggle();assert(!timer);
setInterval=realInterval;engine=null;
console.log('OK · stats, premier essai, révision, tempo et boucle 2–3');

console.log('OK · 400 séances, 400 séquences, intervalles, écrans simulés, filtres, migration, médias. Tirages Jam sur 30 000 essais',counts);
`,env));

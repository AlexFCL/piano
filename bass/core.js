const sharp='C C# D D# E F F# G G# A A# B'.split(' ');
const flat='C Db D Eb E F Gb G Ab A Bb B'.split(' ');
const strings={B:23,E:28,A:33,D:38,G:43};
const hz=m=>440*2**((m-69)/12);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function weighted(items,weight=()=>1){
  const total=items.reduce((s,x)=>s+weight(x),0);
  let r=Math.random()*total;
  for(const x of items) if((r-=weight(x))<0)return x;
}
function pool(o){
  const out=[];
  for(const s of o.cords){
    for(let fret=o.lo;fret<=o.hi;fret++){
      const midi=strings[s]+fret, pc=midi%12;
      const names=sharp[pc]===flat[pc]?(o.natural?[sharp[pc]]:[]):[...(o.sharps?[sharp[pc]]:[]),...(o.flats?[flat[pc]]:[])];
      if(names.length)out.push({s,fret,midi,names});
    }
  }
  return out;
}
// La question porte sur une classe de hauteur. Toutes les octaves de la zone sont admises.
function question(o,last){
  const groups=new Map();
  for(const x of pool(o)){
    const key=x.s+x.midi%12;
    if(!groups.has(key))groups.set(key,{key,s:x.s,answers:[]});
    groups.get(key).answers.push(x);
  }
  if(groups.size>1)groups.delete(last);
  const q=pick([...groups.values()]);
  if(q)q.name=pick(q.answers[0].names);
  return q;
}
function songWeight(x,mode,stats){
  const s=stats[x.id]||{};
  switch(mode){
    case 'Jam':return x.jam;
    case 'Découverte':return s.date?0:1;
    case 'Révision':return s.date?1+Math.min(60,Math.max(0,(Date.now()-Date.parse(s.date))/86400000)):0;
    case 'Points faibles':return 6-(s.level??x.level??0);

    default:return 1;
  }
}
function video(url){
  try{
    const u=new URL(url),host=u.hostname.toLowerCase();
    if(u.protocol!=='https:')return '';
    const id=host==='youtu.be'?u.pathname.slice(1):['www.youtube.com','youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(host)?
      (u.pathname==='/watch'?u.searchParams.get('v'):/^\/(?:shorts|embed|live)\/([^/]+)$/.exec(u.pathname)?.[1]):'';
    return /^[\w-]{11}$/.test(id)?id:'';
  }catch{return ''}
}

// One generated buffer per note, at the device rate. Test the same samples sent to Web Audio.
function samples(m,rate,duration=2.7,pure=false){
  const out=new Float32Array(Math.round(rate*duration));
  const omega=2*Math.PI*hz(m)/rate;
  const levels=pure?[1]:[1,.62,.34,.15,.07];
  const release=Math.min(.52,duration*.18),end=duration-release;
  for(let i=0;i<out.length;i++){
    const t=i/rate;
    const env=Math.min(1,t/.018)*Math.min(1,(duration-t)/release)**2;
    let v=0;
    for(let k=0;k<levels.length;k++){
      const decay=Math.exp(-Math.min(t,end)*(.51+.36*k));
      v+=levels[k]*Math.sin(omega*i*(k+1))*decay;
    }
    out[i]=.155*env*v;
  }
  return out;
}

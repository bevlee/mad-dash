// Seeded, three-round games, rotating first seat, classic board, no items.
const {Race,racers,classicBoard}=require('../race')
const {Series,highlights}=require('../series')
let seed=72459
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const games=2000
for(let n=2;n<=6;n++){
 const titles={},lastTitles={}
 let fallback=0,last=0,lastFallback=0,any=0
 for(let k=0;k<games;k++){
  const pool=racers.map((_,i)=>i)
  const team=Array.from({length:n},(_,id)=>({id,character:pool.splice(Math.floor(random()*pool.length),1)[0]}))
  const s=new Series(team.map(p=>p.id),3)
  for(let round=0;round<3;round++){
   const race=new Race(team,random,undefined,{enabled:false},classicBoard)
   while(!race.over)race.play(race.botMove())
   s.record(race)
   team.push(team.shift())
  }
  const rows=highlights(s.results())
  if(rows.some(p=>p.award.personal))any++
  for(const {award:{title,personal},total} of rows){
   titles[title]=(titles[title]||0)+1
   if(personal)fallback++
   if(total===rows.at(-1).total){
    last++
    lastTitles[title]=(lastTitles[title]||0)+1
    if(personal)lastFallback++
   }
  }
 }
 console.log(JSON.stringify({n,games,any,fallback,last,lastFallback,titles,lastTitles}))
}

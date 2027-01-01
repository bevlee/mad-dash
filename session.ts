// A socket can drop in any race phase. Keep the last round until the server resyncs.
type Connection = 'connecting' | 'connected' | 'retrying' | 'handoff' | 'closed'
type Phase =
 | { kind:'lobby' }
 | { kind:'turn', roundId:number, deadline:number }
 | { kind:'pending' | 'animating' | 'results', roundId:number }

type Snapshot = {roundId:number, busy:boolean, deadline:number, game:{over:boolean}}
class RoomSession {
 connection:Connection='connecting'
 private phase:Phase={kind:'lobby'}
 requestId=0
 attempt=0

 get connected(){return this.connection==='connected'}
 get finished(){return this.connection==='closed'}
 get canResume(){return !this.finished && this.connection!=='handoff'}
 get roundId(){return this.phase.kind==='lobby'?undefined:this.phase.roundId}
 get busy(){return this.phase.kind!=='turn' && this.phase.kind!=='results'}
 get deadline(){return this.phase.kind==='turn'?this.phase.deadline:undefined}

 lobby(){this.phase={kind:'lobby'}}
 sync({roundId,busy,game,deadline}:Snapshot){
  if(busy) this.phase={kind:'animating',roundId}
  else if(game.over) this.phase={kind:'results',roundId}
  else this.phase={kind:'turn',roundId,deadline}
 }
 beginRoll(){
  if(!this.connected || this.phase.kind!=='turn')return false
  this.phase={kind:'pending',roundId:this.phase.roundId}
  return true
 }
 unlock(deadline:number){
  if(this.phase.kind==='lobby'||this.phase.kind==='results')return false
  this.phase={kind:'turn',roundId:this.phase.roundId,deadline}
  return true
 }
}

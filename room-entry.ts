const formatLabels = {single:'Single Race', gauntlet:'Gauntlet · 3 races', laps:'Laps · 2 laps'}
const roomCodePattern = /^[BCDFGHJKLMNPQRSTVWXYZ]{4}$/

type Profile = {name: string, character: number}
type Settings = {
 format: keyof typeof formatLabels
 board: Record<number, number | 'box' | 'mud' | {to: number}>
 items: {enabled: boolean, selected: string[]}
}
type Entry =
 | {type: 'invalid', field: 'nick' | 'code', message: string}
 | {type: 'solo'}
 | ({type: 'create'} & Profile & Settings)
 | ({type: 'join', code: string} & Profile)
 | {type: 'resume', code: string, token: string}

function roomEntry(mode: 0 | 1 | 2, player: Profile, settings: Settings, code: string, token?: string): Entry {
 if (mode && !player.name) return {type:'invalid', field:'nick', message:'Enter a nickname.'}
 if ([...player.name].length > 24) return {type:'invalid', field:'nick', message:'Choose a name up to 24 characters.'}
 switch (mode) {
  case 0: return {type:'solo'}
  case 1: return {type:'create', ...player, ...settings}
  case 2:
   if (!roomCodePattern.test(code)) return {type:'invalid', field:'code', message:'Enter four consonants, like BCDF.'}
   return token ? {type:'resume', code, token} : {type:'join', code, ...player}
 }
}

function stored(key:string){
 for(const storage of ['localStorage','sessionStorage'] as const){
  try{const value=window[storage].getItem(key);if(value)return value}catch{}
 }
 return undefined
}
function remember(key:string,value:string|null){
 for(const storage of ['localStorage','sessionStorage'] as const){
  try{if(value)window[storage].setItem(key,value);else window[storage].removeItem(key)}catch{}
 }
}
function forgetRoom(code:string){
 remember('seat-'+code,null)
 if(stored('lastRoom')===code)remember('lastRoom',null)
 try{sessionStorage.removeItem(code)}catch{}
}

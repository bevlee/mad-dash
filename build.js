// @ts-check
const fs=require('node:fs')
/** @param {string} name */
const read=name=>fs.readFileSync(name,'utf8')
const ios=process.argv.includes('--ios')
if(ios)fs.mkdirSync('mobile/www',{recursive:true})
// Only the hosted release externalizes media. The portable and native builds stay offline.
const hosted=process.argv.includes('--hosted')
if(hosted)fs.mkdirSync('media',{recursive:true})
/** @param {string} file */
function asset(file){
 const bytes=fs.readFileSync(file)
 const ext=require('node:path').extname(file).slice(1)
 if(!hosted){
  const prefix={mp3:'',webp:'data:image/webp;base64,',woff2:'data:font/woff2;base64,'}[ext]
  if(prefix===undefined)throw Error('Unsupported asset '+file)
  return prefix+bytes.toString('base64')
 }
 const hash=require('node:crypto').createHash('sha256').update(bytes).digest('hex')
 const name=hash+'.'+ext
 fs.writeFileSync('media/'+name,bytes)
 return 'https://assets.bevsoft.com/assets/mad-dash/__ENV__/'+name
}
const ts=require('typescript')
/** @param {string} file */
const compile=file=>ts.transpile(read(file),{target:ts.ScriptTarget.ES2022})
const versions=require('./game-version')
const gameVersion=versions.local()
const versionNumber=gameVersion.version.split(/[-+]/)[0]
const news=JSON.stringify(require('./release-notes').read()).replaceAll('<','\\u003c')
const template=read('page.html').replace('/* RELEASE_ENTRIES */[]',()=>news)
const divider='</script><script>'
if(!template.includes(divider))throw Error('Cannot insert feature policy after the game engine')
const page=template
 .replace(divider,()=>divider+require('./protocol').clientScript())
 .replace('"__VERSION_NUMBER__"',()=>JSON.stringify(versionNumber))
 .replace('<!-- GAME_VERSION -->',()=>`v${gameVersion.version} · ${gameVersion.rules} · ${gameVersion.id}`)
const clips=Object.fromEntries(fs.readdirSync('sounds').filter(name=>name.endsWith('.mp3')).sort().map(name=>
 [name.slice(0,-4),asset('sounds/'+name)]))
const audio='const clips='+JSON.stringify(clips)+'\n'+compile('audio.ts')
const hints=hosted?'<link rel="preconnect" href="https://assets.bevsoft.com">':''
/** @param {string} family @param {string} path @param {string} file @param {string} weight */
function font(family,path,file,weight){
 const license=read('node_modules/'+path+'/LICENSE').replace(/[ \t]+$/gm,'')
 const url=asset(require.resolve(path+'/files/'+file+'.woff2'))
 return `/* ${license} */\n@font-face{font-family:${family};font-weight:${weight};src:url(${url}) format('woff2');font-display:swap}`
}
const fontCSS=font('Rubik','@fontsource-variable/rubik','rubik-latin-wght-normal','300 900')+
 font('Movement','@fontsource/archivo-black','archivo-black-latin-400-normal','900')+
 font("'Lilita One'",'@fontsource/lilita-one','lilita-one-latin-400-normal','400')
// Store each portrait once, shared by the board, picker and animation overlays.
// Artwork follows the roster ID even if a racer gets a nickname later.
const animals=['fox','dog','penguin','raccoon','bear','frog','dragon','seal','piglet','donkey','elephant','eagle','scorpion','beaver','turtle','horse','cat','hedgehog','bat','kangaroo','bee','armadillo']
const portraits=animals.map((_,id)=>{
 const data=asset('portraits/'+animals[id]+'.webp')
 return `<image id="portrait-${id}" x="5" y="5" width="40" height="40" href="${data}"/>`
}).join('')
fs.writeFileSync(ios?'mobile/www/index.html':'index.html',page
 .replace('<head>','<head>'+hints)
 .replace('<!-- PORTRAITS -->',()=>portraits+
  `<image id="snakeHead" width="1" height="1" href="${asset('snake.webp')}"/>`)
 .replace('/* SKILL_PREVIEW */',()=>read('skill-preview.js'))
 .replace('/* GUIDE */',()=>read('guide.js'))
 .replace('/* UX_CSS */',()=>read('ux.css'))
 .replace('/* ITEMS */',()=>read('item-reveal.js'))
 .replace('/* ITEM_CSS */',()=>read('item-reveal.css'))
 .replace('/* SERIES */',()=>read('series.js'))
 .replace('/* RESULTS */',()=>read('results.js'))
 .replace('/* RESULTS_CSS */',()=>read('results.css'))
 .replace('/* UI_CSS */',()=>read('ui.css'))
 .replace('/* FONT */',()=>fontCSS)
 .replace('/* LEVELS */',()=>read('levels.js'))
 .replace('/* NETWORK */',()=>compile('session.ts')+compile('room-entry.ts')+read('network.js').replace('/* CLIENT_PROTOCOL */null',JSON.stringify(require('./protocol').client)))
 .replace('/* ENGINE */',()=>read('race.js'))
 .replace('/* MOTION_JS */',()=>compile('movement.ts')+audio+'\n'+read('motion.js'))
 .replace('/* MOTION_CSS */',()=>read('motion.css')))

const fs=require('node:fs')
const read=name=>fs.readFileSync(name,'utf8')
const ios=process.argv.includes('--ios')
if(ios)fs.mkdirSync('mobile/www',{recursive:true})
const versions=require('./game-version')
const gameVersion=versions.local()
const template=read('page.html')
const divider='</script><script>'
if(!template.includes(divider))throw Error('Cannot insert feature policy after the game engine')
const page=template
 .replace(divider,()=>divider+require('./protocol').clientScript())
 .replace('<!-- GAME_VERSION -->',()=>`v${gameVersion.version} · ${gameVersion.rules} · ${gameVersion.id}`)
const clips=Object.fromEntries(fs.readdirSync('sounds').filter(name=>name.endsWith('.mp3')).sort().map(name=>
 [name.slice(0,-4),fs.readFileSync('sounds/'+name).toString('base64')]))
const audio=read('audio.js').replace('/* SOUND_DATA */{}',()=>JSON.stringify(clips))
const fontData=fs.readFileSync(require.resolve('@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2')).toString('base64')
const movementFont=fs.readFileSync(require.resolve('@fontsource/archivo-black/files/archivo-black-latin-400-normal.woff2')).toString('base64')
const rubik=fs.readFileSync(require.resolve('@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2')).toString('base64')
const fontCSS='/* '+read('node_modules/@fontsource-variable/rubik/LICENSE').replace(/[ \t]+$/gm,'')+' */\n'+
 `@font-face{font-family:Rubik;font-weight:300 900;src:url(data:font/woff2;base64,${rubik}) format('woff2');font-display:swap}`+
 '/* '+read('node_modules/@fontsource/archivo-black/LICENSE')+' */\n'+
 `@font-face{font-family:Movement;src:url(data:font/woff2;base64,${movementFont}) format('woff2');font-display:swap}`+
 '/* '+read('node_modules/@fontsource/lilita-one/LICENSE')+' */\n'+
 `@font-face{font-family:'Lilita One';src:url(data:font/woff2;base64,${fontData}) format('woff2');font-display:swap}`
// Store each portrait once, shared by the board, picker and animation overlays.
// Artwork follows the roster ID even if a racer gets a nickname later.
const animals=['fox','dog','penguin','raccoon','bear','frog','dragon','seal','piglet','donkey','elephant','eagle','scorpion','beaver','turtle','horse','cat']
const portraits=require('./race.js').racers.map((_,id)=>{
 const data=fs.readFileSync('portraits/'+animals[id]+'.webp').toString('base64')
 return `<image id="portrait-${id}" x="5" y="5" width="40" height="40" href="data:image/webp;base64,${data}"/>`
}).join('')
fs.writeFileSync(ios?'mobile/www/index.html':'index.html',page
 .replace('<!-- PORTRAITS -->',()=>portraits+
  `<image id="snakeHead" width="1" height="1" href="data:image/webp;base64,${fs.readFileSync('snake.webp').toString('base64')}"/>`)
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
 .replace('/* NETWORK */',()=>read('network.js').replace('/* CLIENT_PROTOCOL */null',JSON.stringify(require('./protocol').client)))
 .replace('/* ENGINE */',()=>read('race.js'))
 .replace('/* MOTION_JS */',()=>audio+'\n'+read('motion.js'))
 .replace('/* MOTION_CSS */',()=>read('motion.css')))

const fs=require('node:fs')
const read=name=>fs.readFileSync(name,'utf8')
const page=read('page.html')
const fontData=fs.readFileSync(require.resolve('@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2')).toString('base64')
const fontCSS='/* '+read('node_modules/@fontsource/lilita-one/LICENSE')+' */\n'+
 `@font-face{font-family:'Lilita One';src:url(data:font/woff2;base64,${fontData}) format('woff2');font-display:swap}`
fs.writeFileSync('index.html',page
 .replace('/* SERIES */',()=>read('series.js'))
 .replace('/* RESULTS */',()=>read('results.js'))
 .replace('/* RESULTS_CSS */',()=>read('results.css'))
 .replace('/* UI_CSS */',()=>read('ui.css'))
 .replace('/* FONT */',()=>fontCSS)
 .replace('/* NETWORK */',()=>read('network.js'))
 .replace('/* ENGINE */',()=>read('race.js'))
 .replace('/* MOTION_JS */',()=>read('motion.js'))
 .replace('/* MOTION_CSS */',()=>read('motion.css')))

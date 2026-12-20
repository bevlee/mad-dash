"""Run node analysis/turtle.cjs N 1000 > analysis/turtle-N.json for N=2..6 first."""
from pathlib import Path
import json
root=Path(__file__).parent
data={}
for n in range(2,7):
    results=json.loads((root/f'turtle-{n}.json').read_text())
    a,b=results['result']
    rows=[[x['name'],100*x['wins']/x['count'],100*y['wins']/y['count']] for x,y in zip(a['rows'],b['rows'])]
    data[n]=sorted(rows,key=lambda r:-r[2])
html=(root/'item-balance.html').read_text().split('</style>')[0]
html+='''nav{display:flex;gap:4px;flex-wrap:wrap}button{padding:6px 10px}.row{grid-template-columns:70px 1fr 46px 46px 47px}.track:before{z-index:3;border-color:#122a28}.row.hi{background:#d9efd8;border-radius:4px}h2{font-size:18px;margin-top:4px}h3{font-size:15px;margin:17px 0 6px}.row.head{font-weight:bold}p{line-height:1.35}</style>
<h2>Turtle · Three-round win rate</h2>
<p>Orange marks show the 1–3 die. Green bars show 1–4. The dashed line marks equal odds for that room size.</p>
<div id=summary></div>
<h3>All racers</h3><nav></nav><div id=rows></div>
<p>Classic board · All 11 items · 17,000 matched lineups per room size. Tied wins split equally. Δ pp = change in percentage points.</p>
<script>const data='''+json.dumps(data)+'''
const head='<div class="row head"><b>Players</b><span></span><span class=old>1–3</span><span class=new>1–4</span><span>Δ pp</span></div>'
function row(n,[name,a,b]){
return `<div class="row ${name==='Turtle'?'hi':''}"><b>${name}</b><div class=track style="--fair:${125/n}%"><i class=bar style="width:${b*1.25}%"></i><i class=tick style="left:${a*1.25}%"></i></div><span class=old>${a.toFixed(1)}%</span><span class=new>${b.toFixed(1)}%</span><span>${b>a?'+':''}${(b-a).toFixed(1)}</span></div>`
}
document.querySelector('#summary').innerHTML=head+Object.keys(data).map(n=>row(n,[n+' players',...data[n].find(r=>r[0]==='Turtle').slice(1)])).join('')
function show(n){
 document.querySelector('nav').innerHTML=Object.keys(data).map(i=>`<button aria-pressed="${i==n}" onclick="show(${i})">${i}P</button>`).join('')
 document.querySelector('#rows').innerHTML=head.replace('Players','Racer')+data[n].map(r=>row(n,r)).join('')
}
show(4)</script>'''
(root/'turtle-balance.html').write_text(html)

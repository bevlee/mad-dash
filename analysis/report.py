"""Combine the simulator's JSON lines into a standalone interactive report."""
import json, sys, pathlib
data = [json.loads(line) for line in sys.stdin if line.strip()]
assert len(data)==22
for d in data:
    assert d['games']==20160
    d.setdefault('stalled',0)
assert len({(d['n'],d['board'],d['enabled'],d['duplicates']) for d in data})==22
out = pathlib.Path(__file__).with_name('balance.html')
out.write_text('''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tumble Track balance</title>
<style>
*{box-sizing:border-box}
body{margin:0;color:var(--foreground,#263343);font:14px/1.4 var(--font-sans,system-ui)}
header,footer,.filters,.key{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
header,footer{justify-content:space-between}
h2{font-size:16px;margin:0}select,button{color:inherit;font:inherit;background:var(--card,transparent);border:1px solid var(--border,#aaa8);border-radius:8px;padding:6px 8px;cursor:pointer}
select{max-width:100%}button[aria-pressed=true]{background:var(--secondary,#8493b22b);font-weight:600}
.filters{margin:12px 0 9px}table{border-spacing:3px;width:100%;table-layout:fixed;font-variant-numeric:tabular-nums}
td,th{padding:9px 0;text-align:center;border-radius:5px}th:first-child{text-align:left;width:17%}
td{font-weight:550}thead th,small,p,footer{color:var(--muted-foreground,#798492);font-size:12px}
tbody tr:last-child{font-size:12px;color:var(--muted-foreground,#798492)}
p{margin:9px 0 0}footer{margin:8px 0}.key i{width:13px;height:13px;border-radius:3px}
@media(max-width:500px){body{font-size:12px}td,th{padding:8px 0}table{border-spacing:2px}select,button{padding:6px 4px}thead th,tbody tr:last-child{font-size:11px}th:first-child{width:18%}}
</style>
<header><h2 id="metric">Three-round series</h2><small>20,160 starts per setting</small></header>
<div class="filters">
<select id="board" aria-label="Board"><option>Classic</option><option>Snakes &amp; Ladders</option></select>
<button id="items" aria-pressed="true">Items on</button>
<select id="mode" aria-label="Measure"><option>Series win rate</option><option>Points per series</option><option>Race win rate</option></select>
</div>
<table aria-label="Character results by player count"><thead><tr><th>Racer</th><th>2P</th><th>3P</th><th>4P</th><th>5P</th><th>6P</th></tr></thead><tbody id="rows"></tbody></table>
<footer><div class="key"><i id="low"></i>Below fair share <i id="high"></i>Above fair share</div><span>Deeper color = larger gap</span></footer>
<p id="note"></p><p id="dup"></p>
<p>The main table gives every distinct lineup and starting order equal representation. Tied series split win credit. Bots use items on their turns.</p>
<script>
const data='''+json.dumps(data,separators=(',',':'))+'''
const el=id=>document.getElementById(id)
const color=r=>'color-mix(in srgb,var('+(r>=1?'--chart-2,#079a86':'--chart-5,#e78a36')+') '+Math.min(52,Math.abs(Math.log2(r))*22)+'%,transparent)'
el('low').style.background=color(.25);el('high').style.background=color(4)
let on=true
function formatPct(x){return (100*x).toFixed(1)+'%'}
function draw(){
 const m=el('mode').selectedIndex
 const format=x=>m===1?x.toFixed(1):(100*x).toFixed(1)+'%'
 const value=r=>[r.wins,r.points,r.firsts/3][m]/r.count
 const cells=data.filter(d=>d.board===el('board').value&&d.enabled===on&&!d.duplicates).sort((a,b)=>a.n-b.n)
 const baseline=d=>m===1?d.rows.reduce((a,r)=>a+r.points,0)/(d.n*(d.games-d.stalled)):1/d.n
 const order=cells[4].rows.map((_,i)=>i).sort((a,b)=>value(cells[4].rows[b])-value(cells[4].rows[a]))
 el('rows').innerHTML=order.map(i=>'<tr><th>'+cells[0].rows[i].name+'</th>'+cells.map(d=>{
 const r=d.rows[i],v=value(r)
 return '<td style="background:'+color(v/baseline(d))+'" title="'+r.count.toLocaleString()+' series played">'+format(v)+'</td>'
 }).join('')+'</tr>').join('')+'<tr><th>Fair share</th>'+cells.map(d=>'<td>'+format(baseline(d))+'</td>').join('')+'</tr>'
 const dup=data.find(d=>d.duplicates&&d.enabled===on&&d.board===el('board').value)
 el('dup').textContent=dup?'With random duplicate picks in 6P, per seat: '+dup.rows.slice().sort((a,b)=>value(b)-value(a)).map(r=>r.name+' '+format(value(r))).join(' · ')+'.'+(dup.stalled?' Excludes '+formatPct(dup.stalled/dup.games)+' over the 1,000-action limit.':''):''
 const stalled=cells.some(d=>d.stalled)
 el('note').textContent=stalled?'Completed series only. Excluded series with a race over 1,000 bot actions (2P to 6P): '+cells.map(d=>formatPct(d.stalled/d.games)).join(' · ')+'. Results may be biased.':'Each column is a room size. '+(m===1?'Points include all three rounds.':'Rates count only games that include that racer.')+' Sorted by six-player results.'
}
el('items').onclick=()=>{on=!on;el('items').textContent=on?'Items on':'Items off';el('items').setAttribute('aria-pressed',on);draw()}
el('board').onchange=el('mode').onchange=draw
draw()
</script></html>''')

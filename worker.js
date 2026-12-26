const PAGE = String.raw`<!doctype html>
<html lang="hi-Latn"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Domain Khoj</title>
<style>
:root{color-scheme:light dark;--a:#0b6e4f}
body{font:16px system-ui,sans-serif;max-width:720px;margin:auto;padding:16px}
input,select,button{font:inherit;padding:10px;border-radius:8px;border:1px solid #8886}
button{background:var(--a);color:#fff;border:0}button:disabled{opacity:.5}
.row{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.row>input{flex:1;min-width:140px}
li{padding:10px 0;border-bottom:1px solid #8884}
a{font-weight:600;word-break:break-all}small{display:block;opacity:.75}
</style></head><body>
<h1>Domain Khoj</h1>
<form class="row" id="f"><input id="q" placeholder="jaise: happy" required><button>Search</button></form>
<div class="row">
<select id="src"><option value="world">Duniya (Tranco)</option><option value="in">India ke visitors (Chrome)</option></select>
<label><input type="checkbox" id="dotin"> Sirf .in domains</label>
<select id="sort">
<option value="pop">Sabse popular</option><option value="new">Latest created</option>
<option value="old">Oldest created</option><option value="up">Sabse zyada rank badhi</option>
<option value="az">A to Z</option></select>
<select id="period"><option value="">Trend: band</option><option value="7">1 week</option>
<option value="30">1 month</option><option value="365">1 year</option></select>
<button id="dates" type="button" disabled>Creation date lao (50)</button>
</div>
<p id="status" role="status"></p><ol id="list"></ol>
<small>Data: Tranco top 10 lakh domains (rank = andaazan popularity, visitor count nahi). Dates: RDAP. India data: Chrome UX Report (InternetHealthReport), sirf andaazan bucket.</small>
<script>
var $=function(i){return document.getElementById(i)};
var india=null, latest=null, old=null, results=[], busy=false, cache={};
try{cache=JSON.parse(localStorage.getItem("dates")||"{}")}catch(e){}
function say(t){$("status").textContent=t}
async function getList(days){
  var url="/api/list";
  if(days){url+="?date="+new Date(Date.now()-(Number(days)+1)*864e5).toISOString().slice(0,10)}
  var r=await fetch(url);
  if(!r.ok) throw new Error(await r.text());
  var map=new Map();
  (await r.text()).split("\n").forEach(function(line){
    var p=line.trim().split(",");
    if(p[1]) map.set(p[1],Number(p[0]));
  });
  if(!map.size) throw new Error("List khali mili");
  return map;
}
function reg(h){
  var p=h.split("."), n=(p.length>2&&p[p.length-1].length===2&&/^(co|com|net|org|gov|ac|edu|res|nic|gen|firm|ind)$/.test(p[p.length-2]))?3:2;
  return p.slice(-n).join(".");
}
async function getIndia(){
  var r=await fetch("/api/india");
  if(!r.ok) throw new Error(await r.text());
  var text=await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).text();
  var map=new Map();
  text.split("\n").forEach(function(line){
    var p=line.trim().split(",");
    if(!p[1]||p[0]==="origin") return;
    var h=p[0].replace(/^https?:\/\//,"").replace(/^www\./,""), n=Number(p[1]);
    if(!map.has(h)||n<map.get(h)) map.set(h,n);
  });
  return map;
}
function change(d){
  if(!old) return null;
  return old.has(d.name)?old.get(d.name)-d.rank:null;
}
function render(){
  var s=$("sort").value;
  var far=function(v,x){return v===undefined||v===null?x:v};
  results.sort(function(a,b){
    var x=cache[a.name]||null, y=cache[b.name]||null;
    if(s==="az") return a.name.localeCompare(b.name);
    if(s==="new") return far(y,"").localeCompare(far(x,""))||a.rank-b.rank;
    if(s==="old") return far(x,"9999").localeCompare(far(y,"9999"))||a.rank-b.rank;
    if(s==="up") return far(change(b),-1e9)-far(change(a),-1e9)||a.rank-b.rank;
    return a.rank-b.rank;
  });
  $("list").textContent="";
  results.slice(0,200).forEach(function(d){
    var li=document.createElement("li"), a=document.createElement("a"), m=document.createElement("small");
    a.textContent=d.name; a.href="https://"+d.name; a.target="_blank"; a.rel="noopener noreferrer";
    var t=$("src").value==="in"?"India top "+d.rank.toLocaleString("en-IN")+" mein":"Rank #"+d.rank;
    if(d.name in cache) t+=" · Created: "+(cache[d.name]||"pata nahi");
    if(old){var c=change(d); t+=" · "+(c===null?"purani list mein nahi tha":(c>=0?"▲ ":"▼ ")+Math.abs(c))}
    m.textContent=t; li.append(a,m); $("list").append(li);
  });
  $("dates").disabled=busy||!results.length;
}
async function search(){
  var q=$("q").value.trim().toLowerCase().replace(/\s+/g,"");
  if(!q) return;
  try{
    var src=$("src").value;
    say("List taiyaar ho rahi hai (pehli baar thoda time lagega)…");
    if(src==="in"){if(!india) india=await getIndia()} else if(!latest) latest=await getList();
    if(src!==$("src").value) return;
    var only=$("dotin").checked;
    results=[];
    (src==="in"?india:latest).forEach(function(rank,name){
      if(name.includes(q)&&(!only||name.endsWith(".in"))) results.push({name:name,rank:rank});
    });
    say(results.length+" domains mile"+(results.length>200?" (200 dikh rahe hain)":""));
    render();
  }catch(e){say("Error: "+e.message)}
}
$("f").onsubmit=function(e){e.preventDefault();search()};
$("sort").onchange=function(){
  if($("sort").value==="up"&&!old) say("Pehle Trend mein week, month ya year chuniye.");
  render();
};
$("dotin").onchange=search;
$("src").onchange=function(){
  var isIn=$("src").value==="in";
  $("period").value=""; $("period").disabled=isIn; old=null; results=[]; render();
  if(isIn&&$("sort").value==="up") $("sort").value="pop";
  search();
};
$("period").onchange=async function(){
  var v=$("period").value; old=null; render();
  if(!v) return;
  say("Purani list aa rahi hai…");
  try{var m=await getList(v); if($("period").value!==v) return; old=m; say("Trend jud gaya"); render()}
  catch(e){say("Error: "+e.message)}
};
$("dates").onclick=async function(){
  busy=true; render();
  var todo=results.slice(0,50).filter(function(d){return !cache[d.name]});
  for(var i=0;i<todo.length;i++){
    say("Dates: "+(i+1)+"/"+todo.length);
    try{
      var r=await fetch("https://rdap.org/domain/"+encodeURIComponent(reg(todo[i].name)));
      if(r.status===429){say("RDAP limit lag gayi. 1 minute baad dobara dabaiye.");break}
      if(r.status===404) cache[todo[i].name]="";
      if(r.ok){
        var ev=((await r.json()).events||[]).find(function(x){return x.eventAction==="registration"});
        cache[todo[i].name]=ev?ev.eventDate.slice(0,10):"";
      }
    }catch(e){}
    try{localStorage.setItem("dates",JSON.stringify(cache))}catch(e){}
    render();
    await new Promise(function(ok){setTimeout(ok,1500)});
  }
  if(i===todo.length) say("Dates ho gayi");
  busy=false; render();
};
</script></body></html>`;

const T = "https://tranco-list.eu";

async function indiaResponse() {
  const now = new Date();
  // sabse naya mahina jo uplabdh ho
  for (let back = 0; back < 6; back++) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1));
    const ym = d.toISOString().slice(0, 7).replace("-", "");
    const res = await fetch(`https://raw.githubusercontent.com/InternetHealthReport/crux-top-lists-country/main/data/country/in/${ym}.csv.gz`,
      { cf: { cacheTtlByStatus: { "200-299": 86400 }, cacheEverything: true } });
    if (res.ok) return new Response(res.body, { headers: { "content-type": "application/octet-stream" } });
  }
  return new Response("India list nahi mili", { status: 502 });
}

async function listResponse(date) {
  const idUrl = date ? `${T}/daily_list_id?date=${date}&subdomains=false` : `${T}/top-1m-id`;
  const idRes = await fetch(idUrl, { cf: { cacheTtlByStatus: { "200-299": 3600 }, cacheEverything: true } });
  const id = (await idRes.text()).trim();
  if (!idRes.ok || !/^[A-Z0-9]+$/i.test(id)) return new Response("Tranco list ID nahi mila", { status: 502 });
  const res = await fetch(`${T}/download/${id}/1000000`, { cf: { cacheTtlByStatus: { "200-299": 86400 }, cacheEverything: true } });
  if (!res.ok) return new Response("Tranco download fail: " + res.status, { status: 502 });
  // body seedha aage bhejte hain, taaki Worker ka CPU kam lage
  return new Response(res.body, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/api/india") return indiaResponse();
    if (url.pathname === "/api/list") {
      const date = url.searchParams.get("date");
      if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return new Response("Galat date", { status: 400 });
      return listResponse(date);
    }
    if (url.pathname !== "/") return new Response("Not found", { status: 404 });
    return new Response(PAGE, { headers: { "content-type": "text/html; charset=utf-8" } });
  },
};

(function(){
const G=window.G={busy:false,histKey:null};
G.$=id=>document.getElementById(id);
G.esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
G.load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}};
G.save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
G.tier=n=>{n=String(n);if(/機票/.test(n))return'頭獎';if(/貴賓室/.test(n))return'貳獎';const m=n.match(/(\d+)\s*元/)||n.match(/NT\$\s*(\d+)/);const t={500:'參獎',150:'肆獎',100:'伍獎',50:'陸獎',30:'柒獎',10:'捌獎',5:'玖獎'};return(m&&t[+m[1]])||''};
G.lose=n=>/謝謝|再接再厲/.test(n);
G.shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
G.msg=t=>{G.$('result').innerHTML='<p>'+G.esc(t)+'</p>'};
G.hist=()=>{const el=G.$('hist');if(!el||!G.histKey)return;const h=G.load(G.histKey,[]);el.innerHTML=h.map((x,k)=>'<span>'+(k?'':'最新：')+G.esc(x)+'</span>').join('')};
G.result=(name,o={})=>{
 const lose=o.lose??G.lose(name);
 G.$('result').innerHTML=lose?`<h2>${G.esc(name)}</h2><p>${G.esc(o.loseText||'差一點點，再試一次')}</p>`:`<h2>恭喜${G.tier(name)?'中'+G.tier(name):''}！${G.esc(name)}</h2><p>${G.esc(o.winText||'')}</p>`;
 if(!lose)G.confetti();
 if(window.HUB)HUB.done(name,lose);
 if(G.histKey){const h=G.load(G.histKey,[]);h.unshift(name);G.save(G.histKey,h.slice(0,10));G.hist()}
};
G.prizes=o=>{
 const el=G.$(o.mount||'set'),wl=o.wLabel||'權重';
 let items=G.load(o.key,null);
 if(!Array.isArray(items)||!items.length||(o.fixed&&items.length!==o.def.length))items=o.def.map(x=>({...x}));
 const w=it=>Math.max(0,+it.w||0),total=()=>items.reduce((a,it)=>a+w(it),0);
 const pct=it=>{const T=total();return(T?w(it)/T*100:0).toFixed(1)+'%'};
 const api={get items(){return items},total,
  pickIndex(){const T=total();if(T<=0)return Math.floor(Math.random()*items.length);let r=Math.random()*T;for(let i=0;i<items.length;i++){r-=w(items[i]);if(r<0)return i}return items.length-1},
  pick(){return items[api.pickIndex()]}};
 function render(){
  el.innerHTML=`<summary>獎項與機率設定</summary><p class="note">${G.esc(o.note||'「權重」決定抽中機率，權重 2 的獎項被抽中的機會是權重 1 的兩倍。設定會保存在這台裝置的瀏覽器。')}</p><table><thead><tr>${o.labels?'<th></th>':''}<th>獎項</th><th>${G.esc(wl)}</th><th>機率</th>${o.fixed?'':'<th></th>'}</tr></thead><tbody>`+
  items.map((it,i)=>`<tr>${o.labels?`<td class="lb">${G.esc(o.labels[i]||'')}</td>`:''}<td><input data-i="${i}" data-k="n" value="${G.esc(it.n)}" aria-label="獎項名稱"></td><td><input type="number" min="0" step="1" data-i="${i}" data-k="w" value="${G.esc(it.w)}" aria-label="${G.esc(wl)}"></td><td data-p="${i}">${pct(it)}</td>${o.fixed?'':`<td><button class="x" data-del="${i}" aria-label="刪除">×</button></td>`}</tr>`).join('')+
  `</tbody></table><div class="row left">${o.fixed?'':'<button class="b1" data-a="add">新增獎項</button>'}<button class="b2" data-a="def">恢復預設</button></div>`;
 }
 const changed=s=>{G.save(o.key,items);if(s)render();if(o.onChange)o.onChange(s)};
 el.addEventListener('input',e=>{const t=e.target,i=+t.dataset.i;if(t.dataset.i===undefined||!items[i])return;
  items[i][t.dataset.k]=t.dataset.k==='w'?Math.max(0,parseFloat(t.value)||0):t.value;
  el.querySelectorAll('[data-p]').forEach(c=>{c.textContent=pct(items[+c.dataset.p])});changed(false)});
 el.addEventListener('click',e=>{const d=e.target.dataset;if(G.busy)return;
  if(d.del!==undefined){if(items.length<=(o.min||2))return;items.splice(+d.del,1);changed(true)}
  else if(d.a==='add'){if(items.length>=(o.max||12))return;items.push({n:'新獎項',w:1});changed(true)}
  else if(d.a==='def'){items=o.def.map(x=>({...x}));changed(true)}});
 render();return api;
};
G.confetti=()=>{
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 let c=G.$('conf');if(!c){c=document.createElement('canvas');c.id='conf';document.body.appendChild(c)}
 const x=c.getContext('2d'),W=c.width=innerWidth,H=c.height=innerHeight,cols=['#0E7490','#14B8C4','#FFD23F','#F2545B'];
 const ps=Array.from({length:140},()=>({x:Math.random()*W,y:-20-Math.random()*H*.5,vx:(Math.random()-.5)*3,vy:2+Math.random()*4,r:Math.random()*6.28,s:5+Math.random()*7,c:cols[Math.floor(Math.random()*4)]}));
 let f=0;(function tick(){x.clearRect(0,0,W,H);for(const p of ps){p.x+=p.vx;p.y+=p.vy;p.r+=.1;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);x.restore()}if(++f<200)requestAnimationFrame(tick);else x.clearRect(0,0,W,H)})();
};
})();

{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const E=window.EPS,K=window.WK,A=$('#au'),PLAY='<path d="M7 4v16l13-8z"/>',PAUSE='<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>';
const mm=s=>{s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const store={get(k,d){try{return JSON.parse(localStorage.getItem(K.id+'_'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem(K.id+'_'+k,JSON.stringify(v))}catch{}}};

/* ---------- 分頁（hash 路由，播放不中斷） ---------- */
const home=$('#home'),arts=$$('.art-p'),base=document.title;let backY=0,first=true;
function route(){
  const id=location.hash.slice(1),a=id.startsWith('t-')&&document.getElementById(id);
  const wasHome=!home.hidden;
  if(a){if(wasHome&&!first)backY=lastY;home.hidden=true;arts.forEach(x=>x.hidden=x!==a);document.title=$('h1',a).textContent+'｜'+base;scrollTo({top:0,behavior:'instant'})}
  else{home.hidden=false;arts.forEach(x=>x.hidden=true);document.title=base;
    const el=id&&document.getElementById(id);
    if(el)el.scrollIntoView({behavior:wasHome?'auto':'instant'});else if(!wasHome)scrollTo({top:backY,behavior:'instant'})}
  first=false;draw();
}
let lastY=0;addEventListener('scroll',()=>{if(!home.hidden)lastY=scrollY},{passive:true});
addEventListener('hashchange',route);

/* ---------- 播放器 ---------- */
let cur=store.get('ep',0),want=null,drag=false;
const pos=store.get('pos',{}),rates=[1,1.15,1.3,1.5,1.75,2,.85];let rate=store.get('rate',1);
const chIdx=(e,t)=>{let i=0;e.chapters.forEach((c,k)=>{if(t>=c.t-.2)i=k});return i};
function load(n,t){
  cur=n;store.set('ep',n);A.src=E[n].src;A.playbackRate=A.defaultPlaybackRate=rate;want=t??pos[n]??0;if(want>E[n].dur-8)want=0;
  sheet();paint(want);
  if('mediaSession' in navigator)navigator.mediaSession.metadata=new MediaMetadata({title:E[n].title,artist:'一週消化筆記',album:K.range,artwork:[{src:'og.png',sizes:'1200x630',type:'image/png'}]});
}
A.addEventListener('loadedmetadata',()=>{if(want!=null){if(want>0)A.currentTime=want;want=null}});
function play(n,t){
  if(n!==cur||!A.src)load(n,t);else if(t!=null){if(A.readyState>0)A.currentTime=t;else want=t}
  A.play().catch(()=>{});
}
const toggle=()=>{if(A.paused)play(cur);else A.pause()};
const now=()=>want??A.currentTime;
function paint(t=now()){
  const e=E[cur],i=chIdx(e,t);
  $('#pt').textContent=e.title;$('#ps').textContent=`${mm(t)} / ${mm(e.dur)}　${e.chapters[i].title}`;
  if(!drag){$('#sk').max=e.dur;$('#sk').value=t}
  $('#sk').style.setProperty('--p',100*(drag?$('#sk').value:t)/e.dur+'%');$('#sk').setAttribute('aria-valuetext',mm(t));
  $$('#chs button').forEach((b,k)=>b.classList.toggle('on',k===i));
  let on=null;$$('#tsc button').forEach(b=>{b.classList.remove('on');if(t>=+b.dataset.t-.2)on=b});
  if(on){on.classList.add('on');if(!$('#sh').hidden&&on!==paint.l&&!A.paused){const s=$('#sh'),r=on.getBoundingClientRect(),q=s.getBoundingClientRect();if(r.top<q.top||r.bottom>q.bottom-40)s.scrollTop+=r.top-q.top-70}paint.l=on}
}
function icons(){
  const p=!A.paused;$('#pp svg').innerHTML=p?PAUSE:PLAY;$('#pp').setAttribute('aria-label',p?'暫停':'播放');
  $$('[data-ep]').forEach(b=>{const on=p&&+b.dataset.ep===cur&&b.classList.contains('pb'),s=$('svg',b);if(s)s.innerHTML=on?PAUSE:PLAY});
}
function sheet(){
  const e=E[cur],c=$('#chs'),t=$('#tsc');c.replaceChildren();t.replaceChildren();
  const mk=(box,at,txt,stamp)=>{const b=document.createElement('button');b.dataset.t=at;if(stamp){const s=document.createElement('time');s.textContent=mm(at);b.append(s)}b.append(txt);b.onclick=()=>play(cur,at);box.append(b)};
  e.chapters.forEach(x=>{mk(c,x.t,x.title,true);const h=document.createElement('h3');h.textContent=x.title;t.append(h);x.paras.forEach(p=>mk(t,p.t,p.x))});
}
A.ontimeupdate=()=>{if(want!=null)return;paint();if(Math.abs((pos[cur]??0)-A.currentTime)>4){pos[cur]=Math.round(A.currentTime);store.set('pos',pos)}};
A.onplay=A.onpause=()=>{icons();if(A.paused&&want==null){pos[cur]=Math.round(A.currentTime);store.set('pos',pos)}};
A.onended=()=>{pos[cur]=0;store.set('pos',pos);if(cur<E.length-1)play(cur+1,0);else icons()};
A.onerror=()=>{if(A.src)$('#ps').textContent='音檔載入失敗，請檢查網路後再按一次播放'};
$('#pp').onclick=toggle;
const skip=d=>play(cur,Math.min(E[cur].dur-1,Math.max(0,now()+d)));
$('#b15').onclick=()=>skip(-15);$('#f30').onclick=()=>skip(30);
$('#sk').oninput=e=>{drag=true;e.target.style.setProperty('--p',100*e.target.value/E[cur].dur+'%')};
$('#sk').onchange=e=>{drag=false;const v=+e.target.value;if(!A.src)load(cur,v);else if(A.readyState>0)A.currentTime=v;else want=v;paint(v)};
const showRate=()=>{$('#rt').textContent=rate+'×'};showRate();
$('#rt').onclick=()=>{rate=rates[(rates.indexOf(rate)+1)%rates.length];A.playbackRate=A.defaultPlaybackRate=rate;store.set('rate',rate);showRate()};
$('#cb').onclick=()=>$('#tt').click();
$('#tt').onclick=()=>{const s=$('#sh');s.hidden=!s.hidden;$('#tt').setAttribute('aria-expanded',!s.hidden);$('#cb').textContent=s.hidden?'章節':'收起';paint()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-ep]');if(!b)return;const n=+b.dataset.ep;
  if(b.classList.contains('pb')&&n===cur&&!A.paused)A.pause();else play(n,b.dataset.at!=null?+b.dataset.at:undefined)});
document.addEventListener('keydown',e=>{if(e.target.closest('input,button,a,summary'))return;if(e.code==='Space'){e.preventDefault();toggle()}});
if('mediaSession' in navigator)for(const[k,f]of[['play',()=>play(cur)],['pause',()=>A.pause()],['seekbackward',()=>skip(-15)],['seekforward',()=>skip(30)],['previoustrack',()=>play(Math.max(0,cur-1),0)],['nexttrack',()=>play(Math.min(E.length-1,cur+1),0)]])try{navigator.mediaSession.setActionHandler(k,f)}catch{}
want=pos[cur]??0;sheet();paint(want);

/* ---------- 圖：一週走勢、法人買賣超 ---------- */
const N='http://www.w3.org/2000/svg';
const el=(p,t,a,x)=>{const n=document.createElementNS(N,t);for(const k in a)n.setAttribute(k,a[k]);if(x!=null)n.textContent=x;p.append(n);return n};
const W=K.week||[],F=K.flow||[];
const f0=n=>Math.round(n).toLocaleString('en-US'),sg=n=>(n>0?'+':'−')+f0(Math.abs(n));
/* W：[日期 星期, 最低, 最高, 收盤, 漲跌]，第一列是上週最後交易日 */
function week(s){
  const w=s.clientWidth;if(!w||!W.length)return;const small=w<480,h=small?330:Math.min(430,Math.max(330,innerHeight-400)),L=small?8:46,R=8,T=34,B=44,n=W.length,z=n-1;
  const mi=W.reduce((m,d,i)=>d[1]<W[m][1]?i:m,0),mx=W.reduce((m,d,i)=>d[2]>W[m][2]?i:m,0),sp=W[mx][2]-W[mi][1],lo=W[mi][1]-sp*.12,hi=W[mx][2]+sp*.08,st=sp>3000?1000:sp>1200?500:200;
  s.setAttribute('viewBox',`0 0 ${w} ${h}`);s.style.height=h+'px';s.replaceChildren();
  s.setAttribute('aria-label','加權指數：'+W.map(d=>`${d[0]} 收 ${f0(d[3])}，高 ${f0(d[2])}，低 ${f0(d[1])}`).join('；'));
  const X=i=>L+(w-L-R)*(i+.5)/n,Y=v=>T+(h-T-B)*(hi-v)/(hi-lo),nm=i=>'週'+W[i][0].split(' ')[1];
  for(let v=Math.ceil(lo/st)*st;v<hi;v+=st){el(s,'line',{x1:L,x2:w-R,y1:Y(v),y2:Y(v),stroke:'var(--line)'});if(!small)el(s,'text',{x:L-8,y:Y(v)+4,'text-anchor':'end',class:'m'},f0(v))}
  W.forEach((d,i)=>{const bw=small?14:20;el(s,'rect',{x:X(i)-bw/2,y:Y(d[2]),width:bw,height:Math.max(3,Y(d[1])-Y(d[2])),rx:4,fill:'var(--rng)'});
    const[a,b]=d[0].split(' ');el(s,'text',{x:X(i),y:h-22,'text-anchor':'middle'},a);el(s,'text',{x:X(i),y:h-5,'text-anchor':'middle',class:'m'},b)});
  el(s,'polyline',{points:W.map((d,i)=>X(i)+','+Y(d[3])).join(' '),fill:'none',stroke:'var(--red)','stroke-width':2.5,'stroke-linejoin':'round'});
  W.forEach((d,i)=>el(s,'circle',{cx:X(i),cy:Y(d[3]),r:5.5,fill:'var(--red)',stroke:'var(--bg)','stroke-width':2}));
  const tx=(i,y,c)=>el(s,'text',{x:i===z?X(i)+(small?22:30):X(i),y,'text-anchor':i===z?'end':'middle'},c);
  tx(mx,Y(W[mx][2])-9,(small?'':nm(mx)+'最高 ')+f0(W[mx][2]));
  tx(mi,Y(W[mi][1])+18,(small?'':nm(mi)+'最低 ')+f0(W[mi][1]));
  if(mi!==0)tx(0,Y(W[0][1])+19,(small?'':'上週收 ')+f0(W[0][3]));
  tx(z,Y(W[z][1])+(mi===z?35:19),'收 '+f0(W[z][3]));
  W.forEach((d,i)=>{const r=el(s,'rect',{x:X(i)-(w-L-R)/(2*n),y:T-20,width:(w-L-R)/n,height:h-T,fill:'transparent'});el(r,'title',{},`${d[0]}　收 ${f0(d[3])}${d[4]!=null?'（'+sg(d[4])+'）':''}　高 ${f0(d[2])}　低 ${f0(d[1])}`)});
}
/* F：[週幾, 外資, 投信]（億元） */
function flow(s){
  const w=s.clientWidth;if(!w||!F.length)return;const h=300,T=24,B=34,m=Math.max(...F.flatMap(d=>[Math.abs(d[1]),Math.abs(d[2])]),1)*1.1,Y=v=>T+(h-T-B)*(m-v)/(2*m);
  s.setAttribute('viewBox',`0 0 ${w} ${h}`);s.style.height=h+'px';s.replaceChildren();s.setAttribute('aria-label',F.map(d=>`${d[0]} 外資 ${d[1]}、投信 ${d[2]} 億元`).join('；'));
  el(s,'line',{x1:0,x2:w,y1:Y(0),y2:Y(0),stroke:'var(--mut)'});
  F.forEach((d,i)=>{const c=w*(i+.5)/F.length,bw=Math.min(22,w/16);
    [[1,'var(--bar)',-bw-1,'外資'],[2,'var(--red)',1,'投信']].forEach(([k,col,dx,nm])=>{const v=d[k],y=Math.min(Y(v),Y(0)),r=el(s,'rect',{x:c+dx,y,width:bw,height:Math.max(2,Math.abs(Y(v)-Y(0))),rx:3,fill:col});el(r,'title',{},`${d[0]} ${nm} ${v} 億元`);
      if(Math.abs(v)>m*.28)el(s,'text',{x:c+dx+bw/2,y:v>0?y-6:Y(v)+16,'text-anchor':'middle'},(v>0?'+':'−')+Math.round(Math.abs(v)))});
    el(s,'text',{x:c,y:h-6,'text-anchor':'middle',class:'m'},d[0])});
}
function draw(){const a=$('#wk'),b=$('#fl');if(a)week(a);if(b)flow(b)}
const ro=new ResizeObserver(draw);for(const s of $$('svg.ch'))ro.observe(s.parentElement);
route();icons();
}

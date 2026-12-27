let token=localStorage.token,me=localStorage.me,timer,posts={},pc={},stream;
const $=id=>document.getElementById(id),main=$('main');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
async function api(a,d={}){const r=await fetch('/api',{method:'POST',body:JSON.stringify({a,token,...d})}),j=await r.json();if(!r.ok){if(j.error==='دووبارە بچۆ ژوورەوە')logout();throw Error(j.error)}return j}
onunhandledrejection=e=>alert(e.reason.message);
async function upload(file){main.style.opacity=.5;try{const r=await fetch('/upload',{method:'POST',headers:{'Content-Type':file.type,'X-Token':token},body:file}),j=await r.json();if(!r.ok)throw Error(j.error);return j.url}finally{main.style.opacity=1}}
function logout(){localStorage.clear();token=null;auth()}
function stop(){clearInterval(timer);if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;api('live_off')}Object.values(pc).forEach(p=>p.close());pc={}}
function auth(){stop();$('nav').innerHTML='';main.innerHTML=`<div class="box" style="text-align:center"><img src="icon.png" width="120" style="border-radius:28px"><h1>ڕووناکی</h1><input id="n" placeholder="ناوی بەکارهێنەر"><input id="p" type="password" placeholder="وشەی نهێنی"><button onclick="enter('login')">چوونەژوورەوە</button><button onclick="enter('register')">دروستکردنی ئەکاونت</button></div>`}
async function enter(a){const j=await api(a,{name:$('n').value,pass:$('p').value});token=localStorage.token=j.token;me=localStorage.me=j.me;start()}
function start(){$('nav').innerHTML=[['home','🏠 سەرەکی'],['find','🔍 گەڕان'],['create','➕'],['liveTab','🔴 لایڤ'],['profile','👤 من']].map(([f,t])=>`<button onclick="stop();${f}()">${t}</button>`).join('');home()}
const av=(n,a)=>`<img class="av" src="${a||'icon.png'}" onclick="profile('${n}')">`;
const media=(p,extra='')=>p.type==='video'?`<video src="${p.url}" playsinline loop preload="metadata" ${extra}></video>`:`<img src="${p.url}" ${extra}>`;
function card(p){posts[p.id]=p;const b=(k,on,t)=>`<button class="${on?'on':''}" onclick="act('${p.id}','${k}')">${t}</button>`;
return `<div class="card" id="c${p.id}" data-id="${p.id}">${media(p,'onclick="tap(this)"')}<div class="acts">${av(p.user,p.avatar)} <b>${esc(p.user)}</b> ${esc(p.text)}<br>${b('likes',p.liked,'❤️ '+p.likes)}${b('saves',p.saved,'🔖 سەیڤ')}${b('reposts',p.reposted,'🔁 '+p.reposts)}${b('flower',0,'🌹 '+p.flowers)} <small>👁 ${p.views}</small></div></div>`}
function tap(v){if(v.play){v.muted=false;v.paused?v.play():v.pause()}}
async function act(id,k){const p=await api(k==='flower'?'flower':'toggle',{id,k}),el=$('c'+id),m=el.firstChild,t=document.createElement('div');t.innerHTML=card(p);el.lastChild.replaceWith(t.firstChild.lastChild)}
function watch(){const o=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target.firstChild;if(e.isIntersecting){api('view',{id:e.target.dataset.id});if(v.play){v.muted=true;v.play().catch(()=>{})}}else v.pause&&v.pause()}),{threshold:.6});document.querySelectorAll('.card').forEach(x=>o.observe(x))}
function show(list){main.innerHTML=`<div class="feed">${list.map(card).join('')}</div>`;watch()}
async function home(){const[f,s]=await Promise.all([api('feed'),api('stories')]);window.stories=s;
main.innerHTML=`<div style="height:100%;display:flex;flex-direction:column">${s.length?`<div style="display:flex;overflow:auto;flex:none;padding:6px">${s.map((x,i)=>`<button onclick="show([stories[${i}]])">⭕ ${esc(x.user)}</button>`).join('')}</div>`:''}<div class="feed" style="flex:1">${f.map(card).join('')||'<p class="box">هێشتا پۆست نییە. دوگمەی ➕ دابگرە و یەکەم ڤیدیۆ بلاو بکەرەوە.</p>'}</div></div>`;watch()}
function create(){main.innerHTML=`<div class="box"><h2>بلاوکردنەوە</h2><input type="file" id="f" accept="image/*,video/*"><input id="t" placeholder="نووسین"><label><input type="checkbox" id="s"> ستۆری (٢٤ کاتژمێر)</label><br><button id="go" onclick="publish()">بلاوی بکەرەوە</button></div>`}
async function publish(){const f=$('f').files[0];if(!f)return alert('وێنە یان ڤیدیۆ هەڵبژێرە');const g=$('go');g.disabled=true;g.textContent='چاوەڕێ بکە…';try{await api('post',{url:await upload(f),text:$('t').value,story:$('s').checked});home()}finally{g.disabled=false;g.textContent='بلاوی بکەرەوە'}}
const userRow=u=>`<div class="row">${av(u.name,u.avatar)}<b>${esc(u.name)}${u.friend?' 🤝':''}</b><button class="${u.isFollowed?'on':''}" onclick="follow('${u.name}',find)">${u.isFollowed?'لابردن':'فۆڵۆ'}</button><button onclick="chat('${u.name}')">💬</button></div>`;
async function follow(n,then){await api('follow',{user:n});then(n)}
async function find(){if(!$('q'))main.innerHTML='<div class="box"><input id="q" placeholder="بە ناو بگەڕێ" oninput="find()"><div id="r"></div></div>';const q=$('q').value,l=await api('search',{q});if($('q')&&$('q').value===q)$('r').innerHTML=l.map(userRow).join('')}
async function profile(n){stop();n=typeof n==='string'?n:me;const u=await api('profile',{user:n});
const grid=l=>`<div class="grid">${l.map(p=>media(p,`onclick="show([posts['${p.id}']])"`)).join('')}</div>`;[...u.posts,...u.saved].forEach(p=>posts[p.id]=p);
main.innerHTML=`<div class="box">${av(n,u.avatar)} <b>${esc(n)}</b><p>فۆڵۆوەر ${u.followers} | فۆڵۆکراو ${u.following}${n===me?` | 🪙 ${u.coins}`:''}</p>${n===me?`<label class="btn">وێنەی پرۆفایل<input type="file" accept="image/*" hidden onchange="setAv(this)"></label><button onclick="logout()">چوونەدەرەوە</button>`:`<button onclick="follow('${n}',profile)">${u.isFollowed?'لابردنی فۆڵۆ':'فۆڵۆ / زیادکردنی هاوڕێ'}</button><button onclick="chat('${n}')">💬 چات</button>`}<h3>پۆست و ریپۆست</h3>${grid(u.posts)}${n===me?'<h3>سەیڤکراو</h3>'+grid(u.saved):''}</div>`}
async function setAv(i){await api('avatar',{url:await upload(i.files[0])});profile()}
async function chat(n){stop();main.innerHTML=`<div class="box"><h3>💬 ${esc(n)}</h3><div id="ms"></div><input id="m" placeholder="نامە"><button onclick="send('${n}')">ناردن</button><label class="btn">📎 وێنە / ڤیدیۆ<input type="file" accept="image/*,video/*" hidden onchange="sendFile('${n}',this)"></label></div>`;let last;
const load=async()=>{const l=await api('chat',{user:n});if($('ms')&&l.length+':'+l.at(-1)?.t!==last){last=l.length+':'+l.at(-1)?.t;$('ms').innerHTML=l.map(m=>`<div class="msg ${m.from===me?'mine':''}">${esc(m.text)}${m.url?media(m,'controls'):''}</div>`).join('');main.scrollTop=main.scrollHeight}};await load();timer=setInterval(load,2500);window.reload=load}
async function send(n){await api('send',{user:n,text:$('m').value});$('m').value='';reload()}
async function sendFile(n,i){await api('send',{user:n,url:await upload(i.files[0])});reload()}
async function liveTab(){const[l,u]=await Promise.all([api('lives'),api('me')]);main.innerHTML=`<div class="box"><video id="live" autoplay playsinline controls></video><br>${u.canLive?'<button onclick="goLive()">🔴 دەستپێکردنی لایڤ</button>':`<p>لایڤ لە ١٠٠ فۆڵۆوەر دەکرێتەوە. ئێستا ${u.followers} دانەت هەیە.</p>`}${l.filter(n=>n!==me).map(n=>`<button onclick="joinLive('${n}')">▶ ${esc(n)}</button>`).join('')}</div>`}
function peer(n){const p=pc[n]=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});return p}
async function reply(n,p,d){await p.setLocalDescription(d);await new Promise(r=>{if(p.iceGatheringState==='complete')r();p.onicegatheringstatechange=()=>p.iceGatheringState==='complete'&&r();setTimeout(r,3000)});await api('signal',{user:n,data:p.localDescription})}
function listen(fn){clearInterval(timer);timer=setInterval(async()=>{for(const s of await api('poll'))await fn(s);if(stream)api('live_on')},2000)}
async function goLive(){if(!navigator.mediaDevices)return alert('کامێرا تەنها لەسەر HTTPS کاردەکات');stream=await navigator.mediaDevices.getUserMedia({video:true,audio:true});$('live').muted=true;$('live').srcObject=stream;await api('live_on');
listen(async({from,data})=>{if(data==='join'){const p=peer(from);stream.getTracks().forEach(t=>p.addTrack(t,stream));await reply(from,p,await p.createOffer())}else if(data.type==='answer'&&pc[from])await pc[from].setRemoteDescription(data)})}
async function joinLive(n){stop();await api('poll');await api('signal',{user:n,data:'join'});listen(async({from,data})=>{if(from===n&&data.type==='offer'){const p=peer(n);p.ontrack=e=>$('live').srcObject=e.streams[0];await p.setRemoteDescription(data);await reply(n,p,await p.createAnswer())}})}
token?start():auth();

const http=require('http'),fs=require('fs'),path=require('path'),c=require('crypto'),zlib=require('zlib');
const zipped={};
const DATA=process.env.DATA_DIR||process.env.RAILWAY_VOLUME_MOUNT_PATH||__dirname;
const MEDIA=path.join(DATA,'media'),DB=path.join(DATA,'data.json');
const STATIC=['index.html','app.js','manifest.json','icon.png'];
const LIVE_FOLLOWERS=100,REWARD_VIEWS=1000,REWARD=10,FLOWER=5,WELCOME=20,MAX=100e6,DAY=864e5;
fs.mkdirSync(MEDIA,{recursive:true});
let db={users:{},tokens:{},posts:[],msgs:[]};try{db=JSON.parse(fs.readFileSync(DB))}catch(e){if(e.code!=='ENOENT')throw e}
const save=()=>{fs.writeFileSync(DB+'.tmp',JSON.stringify(db));fs.renameSync(DB+'.tmp',DB)};
const lives={},signals={};
const TYPES={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'};
const MIME={html:'text/html; charset=utf-8',svg:'image/svg+xml',json:'application/json',js:'text/javascript'};for(const k in TYPES)MIME[TYPES[k]]=k;
const hash=(p,s)=>c.scryptSync(p,s,32).toString('hex');
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const followers=n=>Object.keys(db.users).filter(u=>db.users[u].following.includes(n));
const pub=(n,me)=>{const u=db.users[n],f=followers(n);return{name:n,avatar:u.avatar,followers:f.length,likes:db.posts.reduce((t,p)=>t+(p.user===n?p.likes.length:0),0),following:u.following.length,isFollowed:f.includes(me),friend:f.includes(me)&&u.following.includes(me),coins:n===me?u.coins:undefined,canLive:f.length>=LIVE_FOLLOWERS}};
const view=(p,me)=>({id:p.id,user:p.user,avatar:db.users[p.user].avatar,url:p.url,type:p.type,text:p.text,story:p.story,likes:p.likes.length,liked:p.likes.includes(me),saved:p.saves.includes(me),reposts:p.reposts.length,reposted:p.reposts.includes(me),views:p.views.length,flowers:p.flowers,comments:(p.comments||[]).length});
const isMedia=u=>/^\/m\/[a-f0-9]{24}\.(jpg|png|webp|gif|mp4|webm|mov)$/.test(u)&&fs.existsSync(path.join(MEDIA,u.slice(3)));
const kind=u=>/(mp4|webm|mov)$/.test(u)?'video':'image';
const fail=m=>{throw new Error(m)};
function api(b){
 const name=String(b.name||'').trim(),pass=String(b.pass||'');
 if(b.a==='register'||b.a==='login'){
  if(!/^[\p{L}\p{N}_]{2,20}$/u.test(name)||name in {})fail('ناو دەبێت ٢ تا ٢٠ پیت یان ژمارە بێت');
  if(b.a==='register'){if(has(db.users,name))fail('ئەم ناوە گیراوە');if(pass.length<6)fail('وشەی نهێنی لانیکەم ٦ پیت بێت');const s=c.randomBytes(16).toString('hex');db.users[name]={s,h:hash(pass,s),avatar:'',coins:WELCOME,following:[]}}
  else if(!has(db.users,name)||hash(pass,db.users[name].s)!==db.users[name].h)fail('ناو یان وشەی نهێنی هەڵەیە');
  const t=c.randomBytes(24).toString('hex');db.tokens[t]=name;save();return{token:t,me:name};
 }
 const me=has(db.tokens,b.token)?db.tokens[b.token]:fail('دووبارە بچۆ ژوورەوە'),U=db.users[me];
 const other=()=>has(db.users,b.user)?b.user:fail('بەکارهێنەر نەدۆزرایەوە');
 const post=()=>db.posts.find(p=>p.id===b.id)||fail('پۆست نەماوە');
 const live=p=>!p.story||Date.now()-p.t<DAY;
 switch(b.a){
  case'me':return pub(me,me);
  case'feed':return db.posts.filter(p=>!p.story).slice(-100).reverse().map(p=>view(p,me));
  case'stories':return db.posts.filter(p=>p.story&&live(p)).reverse().map(p=>view(p,me));
  case'post':if(!isMedia(b.url))fail('فایل نەدۆزرایەوە');db.posts.push({id:c.randomUUID(),user:me,url:b.url,type:kind(b.url),text:String(b.text||'').slice(0,300),story:!!b.story,t:Date.now(),likes:[],saves:[],reposts:[],views:[],paid:false,flowers:0});break;
  case'avatar':if(!isMedia(b.url)||kind(b.url)!=='image')fail('تەنها وێنە');U.avatar=b.url;break;
  case'toggle':{if(!['likes','saves','reposts'].includes(b.k))fail('هەڵە');const p=post(),a=p[b.k],i=a.indexOf(me);i<0?a.push(me):a.splice(i,1);save();return view(p,me)}
  case'comment':{const p=post(),text=String(b.text||'').trim().slice(0,300);if(!text)fail('کۆمێنتەکە بەتاڵە');(p.comments||(p.comments=[])).push({user:me,text,t:Date.now()});save()}
  case'comments':return (post().comments||[]).slice(-200).map(c=>({...c,avatar:db.users[c.user].avatar}));
  case'view':{const p=post();if(p.user!==me&&!p.views.includes(me)){p.views.push(me);if(!p.paid&&!p.story&&p.views.length>=REWARD_VIEWS){p.paid=true;db.users[p.user].coins+=REWARD}save()}return{}}
  case'flower':{const p=post();if(p.user===me)fail('ناتوانیت گوڵ بۆ خۆت بنێریت');if(U.coins<FLOWER)fail('کۆینت بەس نییە');U.coins-=FLOWER;db.users[p.user].coins+=FLOWER;p.flowers++;save();return view(p,me)}
  case'follow':{const n=other();if(n===me)fail('ئەمە خۆتی');const i=U.following.indexOf(n);i<0?U.following.push(n):U.following.splice(i,1);save();return pub(n,me)}
  case'search':return Object.keys(db.users).filter(n=>n!==me&&n.toLowerCase().includes(String(b.q||'').toLowerCase())).slice(0,30).map(n=>pub(n,me));
  case'profile':{const n=other();return{...pub(n,me),posts:db.posts.filter(p=>!p.story&&(p.user===n||p.reposts.includes(n))).reverse().map(p=>view(p,me)),saved:n===me?db.posts.filter(p=>p.saves.includes(me)&&live(p)).map(p=>view(p,me)):[]}}
  case'send':{const to=other(),text=String(b.text||'').slice(0,1000),url=isMedia(b.url)?b.url:'';if(!text&&!url)fail('نامەکە بەتاڵە');db.msgs.push({from:me,to,text,url,type:url?kind(url):'',t:Date.now()});break}
  case'chat':{const n=other();return db.msgs.filter(m=>(m.from===me&&m.to===n)||(m.from===n&&m.to===me)).slice(-100)}
  case'lives':return Object.keys(lives).filter(n=>Date.now()-lives[n]<10000);
  case'live_on':if(!pub(me,me).canLive)fail('بۆ لایڤ ١٠٠ فۆڵۆوەرت پێویستە');lives[me]=Date.now();return{};
  case'live_off':delete lives[me];return{};
  case'signal':{const q=signals[other()]||(signals[b.user]=[]);if(q.length<200)q.push({from:me,data:b.data});return{}}
  case'poll':{const q=signals[me]||[];delete signals[me];return q}
  default:fail('داواکاری نەناسراو')
 }
 save();return{};
}
function sendFile(req,res,f){
 const name=path.basename(f),gz=/gzip/.test(req.headers['accept-encoding']||'');
 if(gz&&path.dirname(f)===__dirname&&/^(index\.html|app\.js|manifest\.json)$/.test(name)){
  const b=zipped[name]||(zipped[name]=zlib.gzipSync(fs.readFileSync(f)));
  res.writeHead(200,{'Content-Type':MIME[path.extname(f).slice(1)],'Content-Encoding':'gzip','Cache-Control':'no-cache'});return res.end(b)}
 fs.stat(f,(e,s)=>{if(e||!s.isFile()){res.writeHead(404);return res.end()}
  const h={'Content-Type':MIME[path.extname(f).slice(1)]||'application/octet-stream','Accept-Ranges':'bytes','Cache-Control':req.url.startsWith('/m/')?'public, max-age=31536000, immutable':'no-cache','X-Content-Type-Options':'nosniff'};
  const m=/bytes=(\d*)-(\d*)/.exec(req.headers.range||'');let a=0,z=s.size-1,code=200;
  if(m&&(m[1]||m[2])){if(m[1]){a=+m[1];if(m[2])z=Math.min(+m[2],z)}else a=Math.max(0,s.size-+m[2]);if(a>z){res.writeHead(416);return res.end()}code=206;h['Content-Range']=`bytes ${a}-${z}/${s.size}`}
  h['Content-Length']=Math.max(0,z-a+1);res.writeHead(code,h);if(!s.size)return res.end();fs.createReadStream(f,{start:a,end:z}).pipe(res)});
}
const json=(res,code,o)=>{let b=JSON.stringify(o);const h={'Content-Type':'application/json'};
 if(b.length>1024&&/gzip/.test(res.req.headers['accept-encoding']||'')){b=zlib.gzipSync(b);h['Content-Encoding']='gzip'}
 res.writeHead(code,h);res.end(b)};
http.createServer((req,res)=>{
 const url=req.url.split('?')[0];
 if(req.method==='POST'&&url==='/upload'){
  const ext=TYPES[req.headers['content-type']];
  if(!has(db.tokens,req.headers['x-token']||''))return json(res,401,{error:'دووبارە بچۆ ژوورەوە'});
  if(!ext)return json(res,400,{error:'ئەم جۆرە فایلە پشتگیری ناکرێت'});
  if(+req.headers['content-length']>MAX)return json(res,413,{error:'فایل دەبێت لە ١٠٠MB کەمتر بێت'});
  const n=c.randomBytes(12).toString('hex')+'.'+ext,f=path.join(MEDIA,n),out=fs.createWriteStream(f);let size=0;
  req.on('data',d=>{size+=d.length;if(size>MAX)req.destroy()});
  req.on('close',()=>{if(!req.complete){out.destroy();fs.unlink(f,()=>{})}});
  out.on('finish',()=>{if(req.complete)json(res,200,{url:'/m/'+n})});
  return req.pipe(out);
 }
 if(req.method==='POST'&&url==='/api'){
  let d=[],n=0;req.on('data',x=>{n+=x.length;n>1e5?req.destroy():d.push(x)});
  return req.on('end',()=>{try{json(res,200,api(JSON.parse(Buffer.concat(d))))}catch(e){json(res,400,{error:e.message})}});
 }
 if(url.startsWith('/m/'))return sendFile(req,res,path.join(MEDIA,path.basename(url)));
 const f=url==='/'?'index.html':url.slice(1);
 if(!STATIC.includes(f)){res.writeHead(404);return res.end()}
 sendFile(req,res,path.join(__dirname,f));
}).listen(process.env.PORT||3000,()=>console.log('ڕووناکی: http://localhost:'+(process.env.PORT||3000)));

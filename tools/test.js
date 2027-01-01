// Έλεγχοι σε προσομοιωμένα κινητά, τάμπλετ και υπολογιστή:  node tools/test.js [φάκελος για εικόνες]
const {chromium,devices}=require('playwright'),fs=require('fs'),path=require('path'),os=require('os'),http=require('http');
const S=process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'stavro-')),ROOT=path.join(__dirname,'..');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
let U,patch=(f,b)=>b;
const server=http.createServer((q,r)=>{let f=decodeURIComponent(q.url.split('?')[0]);if(f==='/')f='/index.html';try{const b=fs.readFileSync(path.join(ROOT,path.normalize(f)));r.writeHead(200,{'content-type':MIME[path.extname(f)]||'text/plain'});r.end(patch(f,b,q))}catch{r.writeHead(404);r.end()}});
let bad=0;const ok=(c,m)=>{if(!c||/^FAIL/.test(m))bad++;console.log(c?'ok  ':'FAIL',m)};
const T={
 async 'no word in two puzzles, enough words in each'(p){return p.evaluate(()=>{const f=Object.values(FRESH),a=f.flatMap(q=>q.words.map(w=>w[4]));return a.length===new Set(a).size&&f.every(q=>q.words.length>=8)})},
 async 'renewed puzzles: started and solved old ones are kept'(p){await p.evaluate(()=>{const put=(id,n,done,typo)=>{const q=OLD_PUZZLES[id],v={};q.words.slice(0,n).forEach(([,r,c,d,a])=>[...a].forEach((h,i)=>v[key(r+i*d,c+i*(1-d))]=h));store.set('p:'+id,{sig:q.words.map(w=>typo&&w[4]===typo?'ΟΔΗ':w[4]).join(''),v,shown:[],done})};put('E1',2,false);put('E2',99,true);put('H5',99,true,'ΩΔΗ');store.set('p:E3',{sig:sig(OLD_PUZZLES.E3),v:{},shown:[],done:false})});await p.reload();
  return p.evaluate(()=>{const kept=byId('E1')===OLD_PUZZLES.E1&&progress(byId('E2')).done&&progress(byId('H5')).done&&byId('E3')===FRESH.E3&&byId('E4')===FRESH.E4;openPuzzle('E1');const some=Object.keys(S.v).length>0;ACT.wipe();return kept&&some&&P===FRESH.E1&&byId('E1')===P&&!Object.keys(S.v).length&&words.length===P.words.length})},
 async 'reading aloud: best voice, choice, natural text'(p){await p.addInitScript(()=>{window.SP=[];const V=[{lang:'en-US',name:'Sam',voiceURI:'s'},{lang:'el-GR',name:'Melina',voiceURI:'compact.m'},{lang:'el-GR',name:"Microsoft Athina Online (Natural) - Greek",voiceURI:'a"<b>\'',localService:false}];Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>V,speak:u=>{if(u.volume)SP.push(u)},cancel(){}}});window.SpeechSynthesisUtterance=function(t){this.text=t;this.volume=1}});
  await p.goto(U);await p.reload();await p.evaluate(()=>showSettings());const hid=!await p.isVisible('[data-set=rate]');await p.tap('[data-set=read][data-v=true]');const best=await p.evaluate(()=>SP.at(-1).voice.voiceURI);await p.screenshot({path:S+'/voice.png'});
  await p.tap('[data-set=voice]:nth-child(2)');const pick2=await p.evaluate(()=>SP.at(-1).voice.voiceURI);await p.tap('[data-set=voice]:nth-child(1)');const back=await p.evaluate(()=>SP.at(-1).voice.voiceURI);await p.tap('[data-set=rate]:nth-child(1)');const rate=await p.evaluate(()=>SP.at(-1).rate);
  const odd=await p.evaluate(()=>ALL.flatMap(q=>q.words).map(x=>{w={clue:x[5],a:x[4]};return clueSpeech()}).filter(t=>/[«»()A-Za-z0-9]*[«»()]|π\.|\.\.|undefined|\d γράμ/.test(t)));const pc=await p.evaluate(()=>{const t=spoken('Ναυμαχία του 480 π.Χ.');w=null;return t});
  const good=hid&&best==='a"<b>\''&&pick2==='compact.m'&&back===best&&rate===.78&&!odd.length&&pc==='Ναυμαχία του 480 προ Χριστού';if(!good)console.log(JSON.stringify({hid,best,pick2,back,rate,odd,pc}));return good},
 async 'reading aloud: setting, each new question once, repeat, stop'(p){await p.addInitScript(()=>{window.SP=[];const T={getVoices:()=>[{lang:'el-GR'}],speak:u=>{if(u.volume)SP.push(u.text)},cancel(){}};Object.defineProperty(window,'speechSynthesis',{value:T});window.SpeechSynthesisUtterance=function(t){this.text=t;this.volume=1}});
  await p.goto(U+'#E1');await p.reload();await p.waitForTimeout(400);const n0=await p.evaluate(()=>SP.length),hid=!await p.isVisible('.say');
  await p.evaluate(()=>showSettings());await p.tap('[data-set=read][data-v=true]');await p.evaluate(()=>closeDlg());
  const r=await p.evaluate(async()=>{const z=t=>new Promise(r=>setTimeout(r,t)),a=SP.splice(0).join();const first=clueSpeech();step(1);step(1);step(1);await z(350);const b=SP.splice(0),want=clueSpeech();type(w.a[0]);await z(350);return{a:a===first,b:b.length===1&&b[0]===want,typing:SP.length}});
  await p.tap('.say');const rep=await p.evaluate(()=>SP.splice(0).length);const wide=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);await p.screenshot({path:S+'/read.png'});
  await p.evaluate(()=>{step(1);goHome()});await p.waitForTimeout(400);const home=await p.evaluate(()=>SP.length);const good=n0===0&&hid&&r.a&&r.b&&r.typing===0&&rep===1&&wide&&home===0;if(!good)console.log(JSON.stringify({n0,hid,...r,rep,wide,home}));return good},
 async 'haptics: Android pattern, setting, off'(p){await p.addInitScript(()=>{window.V=[];Object.defineProperty(Navigator.prototype,'vibrate',{value(x){V.push(JSON.stringify(x));return true},configurable:true})});await p.goto(U+'#E1');await p.reload();await p.waitForTimeout(200);
  const a=await p.evaluate(()=>w.a);for(const c of a)await p.tap(`[data-key=${c}]`);const v=await p.evaluate(()=>V.splice(0));
  await p.evaluate(()=>showSettings());await p.tap('[data-set=haptic][data-v=false]');await p.evaluate(()=>{V.length=0;closeDlg();step(1);type('Ψ')});const off=await p.evaluate(()=>V.length);
  return v.filter(x=>x==='15').length===a.length&&v.at(-1)==='[30,60,45]'&&off===0},
 async 'haptics: iPhone fallback ticks and disturbs nothing'(p){const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(()=>{Object.defineProperty(Navigator.prototype,'vibrate',{value:undefined,configurable:true});Object.defineProperty(HTMLInputElement.prototype,'switch',{value:true,configurable:true})});await p.goto(U+'#E1');await p.reload();await p.waitForTimeout(200);
  await p.tap(`[data-key=${await p.evaluate(()=>lettersFor(w).find(c=>c!==w.a[0]))}]`);return !errs.length&&await p.evaluate(()=>tick.firstChild.checked===true&&!!val(w.keys[0])&&cur===w.keys[1]&&!dlg.open)},
 async 'sounds: right one each time, clean level, silent when off'(p){await p.evaluate(()=>{location.hash='E1'});await p.waitForTimeout(200);const r=await p.evaluate(async()=>{
   const log=[],real=play;play=n=>{log.push(n);real(n)};const a=w;[...a.a].forEach((c,i)=>type(i?c:c));const k=words.find(x=>!right(x)&&x!==a);pick(k);type('Ψ');remove(k.keys.find(q=>val(q)==='Ψ'));for(const q in cells)S.v[q]=cells[q].a;after([k]);play=real;
   const peak={};for(const n in SOUND){const o=new OfflineAudioContext(1,48000*3.5,48000);SOUND[n](o,o.destination,0);const d=(await o.startRendering()).getChannelData(0);peak[n]=d.reduce((m,v)=>Math.max(m,Math.abs(v)),0)}
   const had=AC?.state;AC=null;cfg.sound=false;play('tap');return{log:log.join(),peak,had,off:AC===null}});
  const good=/^(tap,)+good,tap,del,win$/.test(r.log)&&Object.values(r.peak).every(v=>v>.05&&v<.95)&&!!r.had&&r.off;if(!good)console.log(JSON.stringify(r));return good},
 async 'solved puzzle can be replayed on a phone'(p){await p.evaluate(()=>{const q=byId('E1'),v={};q.words.forEach(([n,r,c,d,a])=>[...a].forEach((h,i)=>v[key(r+i*d,c+i*(1-d))]=h));store.set('p:E1',{sig:sig(q),v,shown:[],done:true});location.hash='E1'});await p.waitForTimeout(200);
  return p.evaluate(()=>[...document.querySelectorAll('#game button')].some(b=>/restart/.test(b.dataset.act)&&b.checkVisibility({visibilityProperty:true})))},
 async 'leaving right after the win: no error, no popup at home'(p){let err=0;p.on('pageerror',()=>err++);await p.evaluate(()=>{location.hash='E1'});await p.waitForTimeout(200);await p.evaluate(()=>{for(const k in cells)S.v[k]=cells[k].a;win();goHome()});await p.waitForTimeout(1100);return !err&&await p.evaluate(()=>!dlg.open)},
 async 'arrows move when all is filled and instant check is off'(p){await p.evaluate(()=>{cfg.auto=false;location.hash='E1'});await p.waitForTimeout(200);return p.evaluate(()=>{for(const k in cells)S.v[k]='Ψ';const a=w;step(1);return w!==a})},
 async 'Enter on focused Help opens help'(p){await p.evaluate(()=>{location.hash='E1'});await p.waitForTimeout(200);await p.keyboard.press('Tab');await p.focus('#helpBtn');await p.keyboard.press('Enter');await p.waitForTimeout(100);return p.evaluate(()=>dlg.open)},
 async 'double tap on last letter does not skip ahead'(p){await p.evaluate(()=>{location.hash='E1'});await p.waitForTimeout(200);return p.evaluate(()=>{const a=w;for(const c of w.a)type(c);const was=right(a);nextBig.click();return was&&w===a})},
 async 'double tap on a letter deletes without changing word'(p){await p.evaluate(()=>{location.hash='E1'});await p.waitForTimeout(200);return p.evaluate(()=>{const x=words.find(x=>x.keys.some(k=>cells[k].words[1])),k=x.keys.find(k=>cells[k].words[1]);pick(x,k);S.v[k]='Ψ';draw();cells[k].el.click();cells[k].el.click();return w===x&&!val(k)})},
 async 'level finished: next level offered'(p){return p.evaluate(()=>{PUZZLES.E.forEach(q=>store.set('p:'+q.id,{sig:sig(q),v:{},shown:[],done:true}));cfg.last='E24';cfg.level='E';drawHome();return !resume.hidden&&resume.dataset.go==='M1'})},
 async 'Back leaves no pile of history'(p){const n=await p.evaluate(()=>history.length);for(let i=0;i<3;i++){await p.tap('#resume');await p.waitForTimeout(150);await p.tap('#game [data-act=home]');await p.waitForTimeout(150)}return await p.evaluate(()=>history.length)<=n+1&&p.isVisible('#home')},
 async 'side list follows the word (desktop)'(p){await p.setViewportSize({width:1280,height:700});await p.evaluate(()=>{location.hash='H1'});await p.waitForTimeout(200);return p.evaluate(()=>{pick(words.at(-1));const a=side.getBoundingClientRect(),b=side.querySelector('.sel').getBoundingClientRect();return b.top>=a.top-1&&b.bottom<=a.bottom+1})},
 async 'contrast ≥4.5 on every background'(p){const bad=await p.evaluate(()=>{const L=h=>{h=h.trim().slice(1);if(h.length===3)h=[...h].map(x=>x+x).join('');const c=[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]},R=(a,b)=>{a=L(a);b=L(b);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05)},out=[];
  for(const d of[false,true])for(const s in SCENES){cfg.dark=d;cfg.scene=s;applyCfg();const g=n=>getComputedStyle(document.documentElement).getPropertyValue('--'+n);
   for(const[a,b]of[[g('onbg'),g('bg')],['#fffaf0',g('head')],['#ffffff',g('sea')],[g('strong'),g('panel')],[g('ink'),g('panel')],[g('soft'),g('panel')],[g('good'),g('goodbg')],['#22201a',g('cur')],['#22201a',g('word')]])if(R(a,b)<4.5)out.push([s,d,a,b,R(a,b).toFixed(2)].join())}return out});if(bad.length)console.log(bad);return !bad.length},
};
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));U=`http://127.0.0.1:${server.address().port}/crossword.html`;
try{require('child_process').execFileSync('python3',[path.join(__dirname,'version.py'),'--check'],{stdio:'pipe'});ok(1,'sw.js version is current')}catch{ok(0,'sw.js version is stale: run tools/version.py')}
const b=await chromium.launch();
async function bugs(){await Promise.all(Object.entries(T).map(async([n,f])=>{const x=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined}),p=await x.newPage();p.setDefaultTimeout(4000);await p.goto(U);await p.evaluate(()=>store.set('seen',true));await p.reload();try{ok(await f(p),n)}catch(e){ok(0,n+' '+e.message.slice(0,150))}await x.close()}))}
// Νέα έκδοση: δεν μπαίνει στη μέση του παιχνιδιού, μπαίνει στην αρχική, και η πρόοδος μένει.
async function update(){const x=await b.newContext(),p=await x.newPage();p.setDefaultTimeout(5000);let v=0;
 patch=(f,buf,q)=>v&&q.headers['x-upd']===undefined&&f==='/sw.js'?buf.toString().replace(/VERSION = '.*?'/,"VERSION = 'new'"):v&&/v=new/.test(q.url)&&f==='/crossword.js'?buf+'\nwindow.NEW=1;':buf;
 await p.goto(U);await p.evaluate(()=>{store.set('seen',true);return navigator.serviceWorker.ready});await p.reload();await p.click('#resume');await p.waitForSelector('.cell');await p.evaluate(()=>type('Ψ'));
 v=1;await p.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>r.update()));await p.waitForFunction(()=>stale);
 ok(await p.isVisible('.cell')&&!await p.evaluate(()=>window.NEW),'update waits while playing');
 await p.click('#game [data-act=home]');await p.waitForFunction(()=>window.NEW);ok(await p.locator('.tile.part').count()===1,'update applied at home, progress kept');await x.close()}
async function flow(){
 const x=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined}),p=await x.newPage();p.setDefaultTimeout(4000);
 p.on('pageerror',e=>ok(0,'pageerror '+e.message));p.on('console',m=>m.type()=='error'&&ok(0,'console '+m.text()));
 await p.goto(U);await p.waitForTimeout(400);await p.screenshot({path:S+'/home.png'});
 await p.tap('#resume');await p.waitForTimeout(300);ok(await p.isVisible('#coach'),'coach on first game');await p.screenshot({path:S+'/how.png'});
 const a=await p.evaluate(()=>w.a);
 for(const c of a)await p.tap(`[data-key=${c}]`);
 ok(await p.evaluate(()=>right(w)),'type word');await p.screenshot({path:S+'/game.png'});
 ok(!await p.isVisible('#keys')&&await p.isVisible('#nextBig'),'found: one next action');await p.waitForTimeout(500);await p.tap('#nextBig');ok(await p.isVisible('#keys')&&await p.evaluate(()=>!right(w)&&lesson===2),'next goes to unsolved');
 // wrong letter + check
 const bad=await p.evaluate(()=>lettersFor(w).find(c=>c!==cells[cur].a));await p.tap(`[data-key=${bad}]`);
 await p.tap('[data-act=help]');await p.waitForTimeout(150);await p.screenshot({path:S+'/help.png'});await p.tap('summary');await p.tap('[data-help=check]');
 ok(await p.locator('.cell.wrong').count()===1,'check marks error');await p.screenshot({path:S+'/check.png'});
 await p.tap('[data-act=help]');ok(await p.locator('[data-help=clear]').count()===0,'clear word only when full');await p.tap('.dhead [data-act=close]');await p.tap('.cell.wrong');ok(await p.locator('.cell.wrong').count()===0&&await p.evaluate(()=>cur===w.keys[0]&&!val(cur)),'tap grid letter deletes, cursor there');await p.waitForTimeout(500);
 ok(await p.evaluate(()=>{w.keys.forEach(k=>{if(!val(k))S.v[k]='Ψ'});draw();HELP.clear();return w.keys.every(k=>!val(k)||locked(k))}),'clear word');
 ok(await p.evaluate(()=>{const c=w,k=cur;tap(k);const f=w!==c;if(f)tap(k);return !cells[k].words[1]||f&&w===c}),'grid: empty crossing still flips');
 await p.tap('[data-act=help]');await p.tap('[data-help=letter]');ok(await p.locator('.cell.shown').count()===1,'reveal letter');
 await p.tap('[data-act=help]');await p.tap('[data-help=few]');ok(await p.evaluate(()=>[...document.querySelectorAll('.krow button:not(:disabled)')].length===new Set(w.a).size),'fewer keys');await p.screenshot({path:S+'/few.png'});
 await p.tap('[data-act=list]');await p.waitForTimeout(150);await p.screenshot({path:S+'/list.png'});await p.tap('#dlgBody [data-w="3"]');ok(await p.evaluate(()=>words.indexOf(w)===3),'list jump');
 await p.reload();ok(await p.locator('.cell.shown').count()===1,'progress persists on reload');
 await p.goBack();ok(await p.isVisible('#home'),'phone back → home');ok(await p.locator('.tile.part').count()===1,'half tile');await p.waitForTimeout(150);await p.screenshot({path:S+'/home.png'});
 await p.goForward();await p.waitForTimeout(200);
 for(let i=0;i<40&&!await p.evaluate(()=>S.done);i++){ if(await p.evaluate(()=>right(w))){await p.waitForTimeout(460);await p.tap('#nextBig');continue}
   await p.tap('[data-act=help]');await p.tap('[data-help=word]')}
 await p.waitForTimeout(1000);ok(await p.isVisible('text=Μπράβο!')&&await p.isVisible('text=χωρίς βοήθεια')===(await p.evaluate(()=>words.filter(x=>!x.keys.some(k=>S.shown.includes(k))).length>1)),'win');await p.screenshot({path:S+'/win.png'});
 await p.evaluate(()=>0);await p.tap('#dlgBody [data-go]');await p.waitForTimeout(200);ok(await p.evaluate(()=>P.id==='E2'),'next puzzle');
 await p.evaluate(()=>{const s=[...w.a].filter((_,i)=>!val(w.keys[i])).join('').toLowerCase();for(const c of s)document.dispatchEvent(new KeyboardEvent('keydown',{key:c,bubbles:true}))});ok(await p.evaluate(()=>right(w)),'physical keyboard (Greek)');
 await p.keyboard.press('Enter');const k0=await p.evaluate(()=>[cur,val(cur)]);await p.keyboard.press('a');ok(k0[1]===''&&await p.evaluate(k=>val(k)==='Α',k0[0]),'physical keyboard (Latin)');
 await p.tap('[data-act=help]');await p.tap('summary');await p.tap('#dlgBody [data-act=settings]');await p.tap('[data-set=size][data-v="3"]');await p.waitForTimeout(150);await p.screenshot({path:S+'/set.png'});await p.tap('[data-act=restart]');await p.tap('[data-act=wipe]');ok(await p.evaluate(()=>!Object.keys(S.v).length),'restart');
 await p.waitForTimeout(500);await x.setOffline(true);await p.reload();ok(await p.isVisible('#grid .cell'),'offline reload');
 await x.close();}
async function solveAll(){const p=await b.newPage();p.on('pageerror',e=>ok(0,'pageerror '+e.message));await p.goto(U);await p.evaluate(()=>store.set('seen',true));
 ok(await p.evaluate(()=>ALL.every(q=>{openPuzzle(q.id);return words.every(x=>{const l=lettersFor(x);return l.length===KEYCOUNT[q.id[0]]&&[...x.a].every(c=>l.includes(c))})})),'every word typable with its own keys');const r=await p.evaluate(()=>ALL.filter(q=>{openPuzzle(q.id);for(let g=0;g<60&&!S.done;g++){if(right(w)){step(1);continue}for(const c of [...w.a].filter((_,i)=>!val(w.keys[i])))type(c)}return !S.done}).map(q=>q.id));
 ok(!r.length,'all '+await p.evaluate(()=>ALL.length)+' solvable by typing '+r);await p.close()}
async function sizes(){await Promise.all([['se',375,553,'H1',1],['small',320,568,'H1',1],['xl',390,664,'M1',3],['ipad',820,1180,'M1',2],['ipadL',1180,820,'H1',1,true],['land',844,390,'H1',1],['s8',360,640,'E1',2],['tall',412,800,'M1',1],['desk',1440,800,'H1',1],['full',390,664,'H1',1,false,'alpha']].map(async([n,W,H,id,sz,dark,let_])=>{
 const x=await b.newContext({viewport:{width:W,height:H},hasTouch:true}),p=await x.newPage();p.setDefaultTimeout(4000);p.on('console',m=>console.log(m.text()));
 await p.addInitScript(([s,d,l])=>{localStorage.setItem('stavro:seen','true');localStorage.setItem('stavro:cfg',JSON.stringify({size:s,dark:!!d,letters:l||'smart'}))},[sz,dark,let_]);
 await p.goto(U+'#'+id);await p.waitForTimeout(400);
 const m=await p.evaluate(async()=>{const bd={get left(){return board.getBoundingClientRect().left},get right(){return board.getBoundingClientRect().right},get top(){return board.getBoundingClientRect().top},get bottom(){return board.getBoundingClientRect().bottom},height:board.clientHeight};0&&board.getBoundingClientRect(),off=[...document.querySelectorAll('#keys button,.help,.listbtn,.ghost,#strip button')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.bottom>innerHeight+1)}).length;
  let hid=0;for(const q of words){pick(q);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const c=cells[cur].el.getBoundingClientRect();if(c.left<bd.left-1||c.right>bd.right+1||c.top<bd.top-1||c.bottom>bd.bottom+1){hid++;console.log(q.a,q.d,[c.left,c.right,c.top,c.bottom,bd.left,bd.right,bd.top,bd.bottom].join())}}pick(words[0]);
  return{cell:cells[cur].el.offsetWidth,off,hid,sx:document.documentElement.scrollWidth>innerWidth,key:document.querySelector('.krow button').offsetWidth+'x'+document.querySelector('.krow button').offsetHeight,board:bd.height|0}});
 ok(!m.off&&!m.hid&&!m.sx,n+' '+JSON.stringify(m));await p.screenshot({path:`${S}/z-${n}.png`});await x.close()}))}
await Promise.all([flow(),solveAll(),sizes(),bugs()]);await update();{const p=await b.newPage({viewport:{width:1180,height:820}});await p.goto(U);await p.waitForTimeout(300);await p.screenshot({path:S+'/homeL.png'})}await b.close();server.close();console.log(bad?bad+' failed':'all passed');process.exit(bad?1:0)})().catch(e=>{console.log('FAIL',e);process.exit(1)})

'use strict'
const $=id=>document.getElementById(id)
const catalog=ScratchCatalog
const conversions=new Map(catalog.units.map(u=>[u.id,u]))
Blockly.common.defineBlocksWithJsonArray([...catalog.blocks.map(b=>b.def),...catalog.units.map(u=>({type:u.id,message0:'convert %1 '+u.from+' to '+u.to,args0:[{type:'input_value',name:'N'}],output:'Number',colour:195,tooltip:u.group+' conversion'}))])
const all=[...catalog.blocks.map(b=>({id:b.type,label:b.label,group:b.group,def:b.def})),...catalog.units.map(u=>({...u,group:'Convert: '+u.group}))]
const categories=['All','Favorites','Core','Extensions',...new Set(all.map(b=>b.group))]
for(const c of categories)$('category').add(new Option(c,c))
let page=0
const presetIds=new Set(catalog.presets)
const limit=32
let mouse={x:0,y:0,down:false},keys=new Set(),timerStart=performance.now(),lists=Object.create(null),eventCount=0
let favorites=new Set();try{favorites=new Set(JSON.parse(localStorage.getItem('scrach-block-favorites')||'[]'))}catch{}
function toolbox(){
 let entries=all.filter(b=>($('category').value==='All'||($('category').value==='Favorites'?favorites.has(b.id):$('category').value==='Core'?!presetIds.has(b.id)&&!conversions.has(b.id):$('category').value==='Extensions'?presetIds.has(b.id)||conversions.has(b.id):b.group===$('category').value))&&(b.label+' '+b.id+' '+b.group).toLowerCase().includes($('search').value.toLowerCase().trim()))
 if($('sort').value!=='default')entries.sort((a,b)=>a.label.localeCompare(b.label)*($('sort').value==='asc'?1:-1))
 const pages=Math.max(1,Math.ceil(entries.length/limit));page=Math.max(0,Math.min(page,pages-1))
 $('count').textContent=entries.length+' / '+all.length+' blocks'
 $('page').textContent=(page+1)+' / '+pages;$('prev').disabled=page===0;$('next').disabled=page>=pages-1
 return {kind:'flyoutToolbox',contents:entries.slice(page*limit,(page+1)*limit).map(b=>{
 const inputs={};const names=b.def?.args0?.filter(a=>a.type==='input_value').map(a=>a.name)||['N']
 for(const name of names){const isText=((b.group==='Text'&&b.id!=='text')||(b.id==='rgb_mix'&&name!=='N'))||['say','selectsprite','color','penColor','join','upper','lower','length'].includes(b.id);inputs[name]={shadow:{type:isText?'text':'num',fields:{VALUE:isText?(b.id.toLowerCase().includes('color')?'#5678ff':'hello'):b.id==='tone'&&name==='A'?440:10}}}}
 return {kind:'block',type:b.id,inputs}
 })}
}
$('category').value='Core'
const ws=Blockly.inject('workspace',{toolbox:toolbox(),renderer:'zelos',trashcan:true,scrollbars:true,grid:{spacing:24,length:3,colour:'#9297a9',snap:false},zoom:{controls:true,wheel:true,startScale:.85},media:'/vendor/blockly/media/'})
function filter(){ws.updateToolbox(toolbox())}
for(const id of ['search','category','sort'])$(id).addEventListener(id==='search'?'input':'change',()=>{page=0;filter()})
$('prev').onclick=()=>{page--;filter()};$('next').onclick=()=>{page++;filter()}
new ResizeObserver(()=>Blockly.svgResize(ws)).observe($('workspace'))
const canvas=$('stage'),ctx=canvas.getContext('2d')
const ink=document.createElement('canvas');ink.width=480;ink.height=360;const pen=ink.getContext('2d')
const cleanSprite=(name='Sprite 1')=>({name,shape:'cat',x:0,y:0,dir:90,size:100,color:'#ee9944',visible:true,say:'',pen:false,penColor:'#4444ff'})
let sprites=[cleanSprite()],selected=0,variables=Object.create(null),generation=0,running=false,cloudId=null,user=null,audio=null
const active=()=>sprites[selected]||sprites[0]
function draw(){
 ctx.fillStyle=$('backdrop').value;ctx.fillRect(0,0,480,360);ctx.drawImage(ink,0,0)
 for(const s of sprites){if(!s.visible)continue;ctx.save();ctx.translate(240+s.x,180-s.y);ctx.rotate((s.dir-90)*Math.PI/180);ctx.scale(s.size/100,s.size/100);ctx.fillStyle=s.color;ctx.beginPath()
 if(s.shape==='square')ctx.rect(-18,-18,36,36)
 else if(s.shape==='triangle'){ctx.moveTo(0,-22);ctx.lineTo(22,19);ctx.lineTo(-22,19);ctx.closePath()}
 else{ctx.arc(0,0,20,0,Math.PI*2);if(s.shape==='cat'){ctx.moveTo(-18,-7);ctx.lineTo(-20,-30);ctx.lineTo(-4,-17);ctx.moveTo(18,-7);ctx.lineTo(20,-30);ctx.lineTo(4,-17)}}
 ctx.fill()
 if(s.shape==='cat'){ctx.fillStyle='#222';ctx.beginPath();ctx.arc(-7,-2,2.5,0,Math.PI*2);ctx.arc(7,-2,2.5,0,Math.PI*2);ctx.fill()}
 ctx.restore();if(s.say){ctx.font='14px system-ui';const msg=String(s.say).slice(0,70);ctx.fillStyle='#fff';ctx.strokeStyle='#999';const x=Math.max(2,Math.min(480-ctx.measureText(msg).width-16,240+s.x)),y=Math.max(2,140-s.y);ctx.fillRect(x,y,ctx.measureText(msg).width+14,24);ctx.strokeRect(x,y,ctx.measureText(msg).width+14,24);ctx.fillStyle='#222';ctx.fillText(msg,x+7,y+16)}}
 $('coords').textContent='x: '+Math.round(active().x)+' · y: '+Math.round(active().y)+' · direction: '+Math.round(active().dir)
 $('vars').textContent=JSON.stringify({variables,lists},null,2)
}
function spriteUI(){$('sprites').replaceChildren();sprites.forEach((s,i)=>{const b=document.createElement('button');b.textContent=s.name;b.className=i===selected?'active':'';b.onclick=()=>{selected=i;spriteUI();draw()};$('sprites').append(b)});$('spriteName').value=active().name;$('shape').value=active().shape;draw()}
$('addSprite').onclick=()=>{if(sprites.length>=32)return;sprites.push(cleanSprite('Sprite '+(sprites.length+1)));selected=sprites.length-1;spriteUI()}
$('spriteName').onchange=()=>{active().name=$('spriteName').value.trim()||'Sprite';spriteUI()}
$('shape').onchange=()=>{active().shape=$('shape').value;draw()};$('backdrop').oninput=draw
const n=v=>{const x=Number(v);return Number.isFinite(x)?Math.max(-1e100,Math.min(1e100,x)):0}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,n(v)))
const val=(b,k)=>evaluate(b.getInputTargetBlock(k))
function evaluate(b){
 if(!b)return 0
 const t=b.type
 if(catalog.extra[t]){const e=catalog.extra[t];return e.fn(...e.args.map(k=>val(b,k)))}
 if(conversions.has(t))return n(val(b,'N'))*conversions.get(t).factor
 const a=()=>val(b,'A'),c=()=>val(b,'B'),v=()=>val(b,'N')
 switch(t){
 case 'num':return n(b.getFieldValue('VALUE'));case 'text':return b.getFieldValue('VALUE')
 case 'add':return n(a())+n(c());case 'sub':return n(a())-n(c());case 'mul':return n(a())*n(c());case 'div':return n(c())?n(a())/n(c()):0;case 'mod':return n(c())?n(a())%n(c()):0;case 'pow':return n(Math.pow(n(a()),n(c())))
 case 'lt':return n(a())<n(c());case 'gt':return n(a())>n(c());case 'eq':return String(a())===String(c());case 'and':return Boolean(a()&&c());case 'or':return Boolean(a()||c());case 'not':return !v()
 case 'join':return (String(a())+String(c())).slice(0,10000);case 'length':return String(v()).length;case 'upper':return String(v()).toUpperCase();case 'lower':return String(v()).toLowerCase()
 case 'random':{const x=n(a()),y=n(c());return Math.min(x,y)+Math.random()*Math.abs(x-y)}
 case 'abs':return Math.abs(n(v()));case 'sqrt':return Math.sqrt(Math.max(0,n(v())));case 'round':return Math.round(n(v()));case 'floor':return Math.floor(n(v()));case 'ceil':return Math.ceil(n(v()));case 'sin':return Math.sin(n(v())*Math.PI/180);case 'cos':return Math.cos(n(v())*Math.PI/180)
 case 'sprite_count':return sprites.length;case 'sprite_name':return active().name;case 'sprite_touch_edge':return Math.abs(active().x)>=239||Math.abs(active().y)>=179;case 'mouse_distance':return Math.hypot(active().x-mouse.x,active().y-mouse.y);case 'list_contains':return (lists[b.getFieldValue('LIST')]||[]).some(x=>String(x)===String(v()));case 'mouse_x':return mouse.x;case 'mouse_y':return mouse.y;case 'mouse_down':return mouse.down;case 'key_down':return keys.has(String(b.getFieldValue('KEY')).toLowerCase());case 'timer_value':return (performance.now()-timerStart)/1000
 case 'list_get':return (lists[b.getFieldValue('LIST')]||[])[Math.trunc(n(v()))-1]??'';case 'list_length':return (lists[b.getFieldValue('LIST')]||[]).length
 case 'direction_value':return active().dir;case 'sprite_size':return active().size
 case 'getvar':return variables[b.getFieldValue('VAR')]??0;case 'xpos':return active().x;case 'ypos':return active().y
 default:return 0
 }}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
function move(s,x,y){x=clamp(x,-240,240);y=clamp(y,-180,180);if(s.pen){pen.strokeStyle=s.penColor;pen.lineWidth=2;pen.beginPath();pen.moveTo(240+s.x,180-s.y);pen.lineTo(240+x,180-y);pen.stroke()}s.x=x;s.y=y}
const safeColor=v=>/^#[0-9a-f]{6}$/i.test(String(v))?String(v):'#7777ff'
async function execute(first,token){
 for(let b=first;b&&token===generation;b=b.getNextBlock()){
  const s=active(),v=()=>val(b,'N'),sub=k=>execute(b.getInputTargetBlock(k),token)
  switch(b.type){
   case 'move':move(s,s.x+Math.sin(s.dir*Math.PI/180)*n(v()),s.y+Math.cos(s.dir*Math.PI/180)*n(v()));break
   case 'turn':s.dir=(s.dir+n(v()))%360;break;case 'direction':s.dir=n(v())%360;break
   case 'goto':move(s,val(b,'X'),val(b,'Y'));break;case 'setx':move(s,v(),s.y);break;case 'sety':move(s,s.x,v());break;case 'changex':move(s,s.x+n(v()),s.y);break;case 'changey':move(s,s.x,s.y+n(v()));break
   case 'bounce':if(Math.abs(s.x)>=239)s.dir=-s.dir;if(Math.abs(s.y)>=179)s.dir=180-s.dir;break
   case 'say':s.say=String(v()).slice(0,70);break;case 'show':s.visible=true;break;case 'hide':s.visible=false;break;case 'size':s.size=clamp(v(),5,400);break;case 'color':s.color=safeColor(v());break
   case 'selectsprite':{const i=sprites.findIndex(x=>x.name===String(v()));if(i>=0){selected=i;spriteUI()}break}
   case 'wait':await sleep(clamp(v(),0,30)*1000);break
   case 'repeat':{const count=Math.floor(clamp(v(),0,10000));for(let i=0;i<count&&token===generation;i++){if(await sub('DO')===false)return false;await sleep(16)}break}
   case 'forever':while(token===generation){if(await sub('DO')===false)return false;await sleep(16)}break
   case 'if':if(v()&&await sub('DO')===false)return false;break;case 'ifelse':if(await sub(v()?'DO':'ELSE')===false)return false;break
   case 'point_mouse':s.dir=Math.atan2(mouse.x-s.x,mouse.y-s.y)*180/Math.PI;break;case 'move_mouse':move(s,mouse.x,mouse.y);break;case 'random_position':move(s,Math.random()*480-240,Math.random()*360-180);break;case 'change_direction':s.dir=(s.dir+n(v()))%360;break;case 'say_clear':s.say='';break;case 'wait_until':while(token===generation&&!v())await sleep(16);break;case 'list_set':{const l=lists[b.getFieldValue('LIST')];const i=Math.floor(n(val(b,'A')))-1;if(l&&i>=0&&i<l.length)l[i]=v();break}case 'reset_timer':timerStart=performance.now();break
   case 'list_add':{const k=b.getFieldValue('LIST');const l=lists[k]||(lists[k]=[]);if(l.length<1000)l.push(v());break}
   case 'list_clear':lists[b.getFieldValue('LIST')]=[];break
   case 'list_remove':{const l=lists[b.getFieldValue('LIST')];const i=Math.trunc(n(v()))-1;if(l&&i>=0&&i<l.length)l.splice(i,1);break}
   case 'change_size':s.size=clamp(s.size+n(v()),5,400);break
   case 'clone_sprite':if(sprites.length<32){sprites.push({...s,name:s.name+' copy'});spriteUI()}break
   case 'delete_sprite':if(sprites.length>1){sprites.splice(selected,1);selected=Math.max(0,Math.min(selected,sprites.length-1));spriteUI()}break
   case 'repeat_until':while(token===generation&&!v()){if(await sub('DO')===false)return false;await sleep(16)}break
   case 'broadcast_msg':{const msg=b.getFieldValue('MSG');for(const hat of ws.getTopBlocks(false).filter(h=>h.type==='receive_msg'&&h.getFieldValue('MSG')===msg)){if(eventCount>=32)break;eventCount++;execute(hat.getNextBlock(),token).catch(e=>status(e.message)).finally(()=>{if(token===generation)eventCount=Math.max(0,eventCount-1)})}break}
   case 'stop':return false
   case 'setvar':variables[b.getFieldValue('VAR')]=v();break;case 'changevar':{const k=b.getFieldValue('VAR');variables[k]=n(variables[k])+n(v());break}
   case 'penDown':s.pen=true;break;case 'penUp':s.pen=false;break;case 'clearPen':pen.clearRect(0,0,480,360);break;case 'penColor':s.penColor=safeColor(v());break
   case 'tone':{if(audio){const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=clamp(val(b,'A'),20,4000);g.gain.value=.035;o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+clamp(val(b,'B'),.02,2));await sleep(clamp(val(b,'B'),.02,2)*1000)}break}
  }draw();await sleep(16)
 }}
function stop(){generation++;running=false;eventCount=0;if(audio){audio.close().catch(()=>{});audio=null}$('status').textContent='Stopped'}
$('stop').onclick=stop
$('run').onclick=async()=>{stop();running=true;timerStart=performance.now();const token=generation;try{audio=new AudioContext();await audio.resume()}catch{}$('status').textContent='Running';const tops=ws.getTopBlocks(true);const flags=tops.filter(b=>b.type==='flag');try{await Promise.all((flags.length?flags.map(b=>b.getNextBlock()):tops.filter(b=>b.previousConnection)).map(b=>execute(b,token)));if(token===generation)$('status').textContent='Ready'}catch(e){$('status').textContent='Script error: '+e.message}}
window.addEventListener('keydown',e=>{keys.add(e.key===' '?'space':e.key.toLowerCase());if(!running||e.repeat||e.target.matches('input,textarea,select'))return;const k=e.key===' '?'space':e.key.toLowerCase();for(const b of ws.getTopBlocks(false))if(b.type==='key'&&b.getFieldValue('KEY').toLowerCase()===k)execute(b.getNextBlock(),generation).catch(()=>{})})
window.addEventListener('keyup',e=>keys.delete(e.key===' '?'space':e.key.toLowerCase()))
window.addEventListener('blur',()=>{keys.clear();mouse.down=false})
canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();mouse.x=(e.clientX-r.left)*480/r.width-240;mouse.y=180-(e.clientY-r.top)*360/r.height})
canvas.addEventListener('pointerdown',()=>mouse.down=true);window.addEventListener('pointerup',()=>mouse.down=false)
$('reset').onclick=()=>{stop();lists=Object.create(null);sprites=sprites.map(s=>({...cleanSprite(s.name),shape:s.shape,color:s.color}));variables=Object.create(null);lists=Object.create(null);pen.clearRect(0,0,480,360);spriteUI()}
function snapshot(){return{version:1,workspace:Blockly.serialization.workspaces.save(ws),sprites,selected,backdrop:$('backdrop').value}}
function load(data){if(!data||data.version!==1||!data.workspace)throw Error('Unsupported project');stop();Blockly.serialization.workspaces.load(data.workspace,ws);sprites=Array.isArray(data.sprites)?data.sprites.slice(0,32).map(s=>({...cleanSprite(String(s.name||'Sprite').slice(0,40)),shape:['cat','circle','square','triangle'].includes(s.shape)?s.shape:'cat',x:clamp(s.x,-240,240),y:clamp(s.y,-180,180),dir:n(s.dir),size:clamp(s.size,5,400),color:safeColor(s.color),visible:s.visible!==false})):[];if(!sprites.length)sprites=[cleanSprite()];selected=Math.floor(clamp(data.selected,0,sprites.length-1));$('backdrop').value=safeColor(data.backdrop);variables=Object.create(null);lists=Object.create(null);pen.clearRect(0,0,480,360);spriteUI()}
let projectEpoch=0;
function switchCloudProject(id=null){projectEpoch++;cloudId=id;}
function local(){localStorage.setItem('scrach-draft',JSON.stringify({title:$('title').value,data:snapshot()}))}
function status(s){$('status').textContent=s}
async function api(path,method='GET',body){const r=await fetch('/api/'+path,{method,headers:method==='GET'?{}:{'Content-Type':'application/json'},body:method==='GET'?undefined:JSON.stringify(body||{})});const data=await r.json().catch(()=>({error:'Request failed'}));if(!r.ok)throw Error(data.error||'Request failed');return data}
$('new').onclick=()=>{if(!confirm('Start a new project? Export or save first if needed.'))return;stop();ws.clear();sprites=[cleanSprite()];selected=0;variables=Object.create(null);lists=Object.create(null);switchCloudProject();$('title').value='Untitled project';$('backdrop').value='#ffffff';pen.clearRect(0,0,480,360);spriteUI()}
$('save').onclick=async()=>{
 const button=$('save');
 if(button.disabled)return;
 button.disabled=true;
 const epoch=projectEpoch;
 try{
  local();
  if(user){
   const p=await api('projects','POST',{id:cloudId,title:$('title').value.trim()||'Untitled project',data:snapshot()});
   if(epoch!==projectEpoch)return;
   cloudId=p.id;
   status('Saved to Neon and device');
  }else status('Saved locally. Sign in for cloud saving.');
 }catch(e){if(epoch===projectEpoch)status(e.message);}
 finally{button.disabled=false;}
};
$('download').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({title:$('title').value,data:snapshot()},null,2)],{type:'application/json'}));a.download='scrach-project.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
$('import').onchange=async e=>{try{const file=e.target.files[0];if(!file||file.size>2e6)throw Error('File too large');const p=JSON.parse(await file.text());load(p.data);cloudId=null;$('title').value=String(p.title||'Imported project').slice(0,100);status('Imported')}catch(err){status(err.message)}e.target.value=''}
$('account').onclick=()=>$('auth').showModal()
function accountUI(){$('account').textContent=user?(user.role==='owner'?'★ ':'')+user.username:'Account';if(user?.theme&&typeof applyTheme==='function')applyTheme(user.theme,false);if($('ownerNav'))$('ownerNav').hidden=user?.role!=='owner';$('authMessage').textContent=user?'Signed in as '+user.username:'Sign in to save projects online.'}
$('authForm').onsubmit=async e=>{e.preventDefault();try{user=await api(e.submitter?.value||'login','POST',{username:$('username').value,password:$('password').value});switchCloudProject();$('password').value='';accountUI();$('auth').close()}catch(err){$('authMessage').textContent=err.message}}
$('logout').onclick=async()=>{try{await api('logout','POST');user=null;switchCloudProject();accountUI();$('auth').close()}catch(e){$('authMessage').textContent=e.message}}
$('library').onclick=async()=>{if(!user){$('auth').showModal();return}const list=$('projectList');list.textContent='Loading…';$('projects').showModal();try{const rows=await api('projects');list.replaceChildren();if(!rows.length)list.textContent='No saved projects';for(const p of rows){const row=document.createElement('div');row.className='projectrow';const b=document.createElement('button');b.textContent=p.title;b.onclick=async()=>{try{const project=await api('projects/'+p.id);load(project.data);switchCloudProject(p.id);$('title').value=p.title;$('projects').close()}catch(e){status(e.message)}};const del=document.createElement('button');del.textContent='Delete';del.onclick=async()=>{if(confirm('Delete this cloud project?'))try{await api('projects/'+p.id,'DELETE');if(cloudId===p.id)switchCloudProject();row.remove()}catch(e){status(e.message)}};row.append(b,del);list.append(row)}}catch(e){list.textContent=e.message}}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close())
try{const p=JSON.parse(localStorage.getItem('scrach-draft'));if(p){load(p.data);$('title').value=p.title}}catch{}
api('me').then(a=>{user=a;accountUI()}).catch(()=>{})
spriteUI()

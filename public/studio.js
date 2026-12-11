'use strict'
const themeNames=['midnight','light','oled','ocean','violet','forest']
function applyTheme(theme,save=true){if(!themeNames.includes(theme))theme='light';document.documentElement.dataset.theme=theme;$('theme').value=theme;try{localStorage.setItem('scrach-theme',theme)}catch{}if(save&&user)api('preferences','PATCH',{theme}).catch(e=>status(e.message))}
try{applyTheme(localStorage.getItem('scrach-theme')||'light',false)}catch{applyTheme('light',false)}
$('theme').onchange=()=>applyTheme($('theme').value)
api('me').then(a=>{if(a.theme)applyTheme(a.theme,false)}).catch(()=>{})
const categoryRail=$('categoryRail')
function renderRail(){categoryRail.replaceChildren();for(const name of ['Core','All','Favorites','Events','Motion','Looks','Control','Sensors','Variables','Lists','Math','Advanced','Geometry','Logic','Text','Colors','Sound','Pen','Presets','Extensions']){const b=document.createElement('button');const dot=document.createElement('span');dot.className='catDot';dot.dataset.group=name;b.append(dot,document.createTextNode(name));b.className=$('category').value===name?'active':'';b.onclick=()=>{$('category').value=name;page=0;filter();renderRail()};categoryRail.append(b)}}
$('category').addEventListener('change',renderRail);renderRail()
$('undo').onclick=()=>ws.undo(false);$('redo').onclick=()=>ws.undo(true)
$('favBlock').onclick=()=>{const b=Blockly.getSelected();if(!b||!all.some(x=>x.id===b.type)){status('Select a block first');return}if(favorites.has(b.type))favorites.delete(b.type);else favorites.add(b.type);localStorage.setItem('scrach-block-favorites',JSON.stringify([...favorites]));status(favorites.has(b.type)?'Block favorited':'Block removed');if($('category').value==='Favorites')filter()}
$('fullStage').onclick=()=>{if(canvas.requestFullscreen)canvas.requestFullscreen().catch(e=>status(e.message))}
let autoTimer
function queueLocal(){clearTimeout(autoTimer);autoTimer=setTimeout(()=>{try{local()}catch{}},900)}
ws.addChangeListener(e=>{if(!e.isUiEvent&&e.type!=='finished_loading')queueLocal()})
for(const id of ['title','shape','spriteName','backdrop'])$(id).addEventListener('change',queueLocal)
window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();$('save').click()}})
const shadow=(type,VALUE)=>({shadow:{type,fields:{VALUE}}})
const block=(type,inputs={},fields={})=>({type,inputs,fields})
function chain(...blocks){for(let i=0;i<blocks.length-1;i++)blocks[i].next={block:blocks[i+1]};return blocks[0]}
const templates=[
 {id:'hello',title:'Hello world',description:'Say hello when the flag is clicked.',art:'Hi',build:()=>[chain(block('flag'),block('say',{N:shadow('text','Hello world!')}))]},
 {id:'square',title:'Draw a square',description:'Learn repeat loops and pen drawing.',art:'□',build:()=>[chain(block('flag'),block('penDown'),block('repeat',{N:shadow('num',4),DO:{block:chain(block('move',{N:shadow('num',80)}),block('turn',{N:shadow('num',90)}))}}))]},
 {id:'arrows',title:'Arrow controls',description:'Move a sprite with arrow keys.',art:'↔',build:()=>[['arrowleft','changex',-10],['arrowright','changex',10],['arrowup','changey',10],['arrowdown','changey',-10]].map(([KEY,type,v])=>chain(block('key',{},{KEY}),block(type,{N:shadow('num',v)})))},
 {id:'score',title:'Score counter',description:'Press space to increase the score.',art:'01',build:()=>[chain(block('flag'),block('setvar',{N:shadow('num',0)},{VAR:'score'})),chain(block('key',{},{KEY:'space'}),block('changevar',{N:shadow('num',1)},{VAR:'score'}))]}
]
let view='home',activeStudio=null,projectRows=[],studioRows=[],studioData=null,requestNo=0,detailCallback=null
const content=$('dashContent'),message=$('dashMessage')
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
function btn(text,fn,cls){const b=el('button',text,cls);b.onclick=async()=>{try{await fn()}catch(e){message.textContent=e.message}};return b}
function grid(){const g=el('div',undefined,'dashgrid');content.append(g);return g}
function empty(text){content.append(el('p',text,'empty'))}
function filtered(rows){let r=rows.filter(x=>(x.title+' '+(x.description||'')).toLowerCase().includes($('dashSearch').value.toLowerCase().trim()));const sort=$('dashSort').value;if(sort==='favorites')r=r.filter(x=>x.favorite);if(sort==='az'||sort==='za')r.sort((a,b)=>a.title.localeCompare(b.title)*(sort==='az'?1:-1));else r.sort((a,b)=>String(b.updated_at||b.created_at||'').localeCompare(String(a.updated_at||a.created_at||'')));return r}
function card(g,title,desc,art,tag){const c=el('article',undefined,'dashcard');const copy=el('div',undefined,'dashcopy');copy.append(el('h3',title),el('p',desc||''),el('span',tag,'tag'));c.append(el('div',art,'dashart'),copy);const a=el('div',undefined,'cardactions');c.append(a);g.append(c);return a}
function details(kind,row,onSave){$('detailTitle').textContent=kind;$('detailName').value=row.title||'';$('detailName').maxLength=kind.includes('studio')?80:100;$('detailDesc').value=row.description||'';$('detailFavorite').checked=!!row.favorite;$('favoriteLabel').hidden=kind.includes('studio');$('detailError').textContent='';detailCallback=onSave;$('details').showModal()}
$('detailsForm').onsubmit=async e=>{e.preventDefault();try{await detailCallback({title:$('detailName').value.trim(),description:$('detailDesc').value,favorite:$('detailFavorite').checked});$('details').close();await refresh()}catch(e){$('detailError').textContent=e.message}}
async function refresh(){const seq=++requestNo;message.textContent='';if(user){try{const [p,s]=await Promise.all([api('projects'),api('studios')]);if(seq!==requestNo)return;projectRows=p;studioRows=s;if(activeStudio){const d=await api('studios/'+activeStudio);if(seq!==requestNo)return;studioData=d}}catch(e){if(seq!==requestNo)return;message.textContent=e.message}}else{projectRows=[];studioRows=[];studioData=null}renderDash()}
async function show(which){view=which;activeStudio=null;studioData=null;$('dashSearch').value='';$('dashSort').value='recent';if(!$('dashboard').open)$('dashboard').showModal();await refresh()}
async function openProject(p){if(!confirm('Open this project? Save current work first if needed.'))return;const row=await api('projects/'+p.id);load(row.data);cloudId=row.id;$('title').value=row.title;$('dashboard').close();local();status('Opened '+row.title)}
function newProject(){$('dashboard').close();$('new').click()}
function requireAccount(){if(user)return true;$('dashboard').close();$('auth').showModal();return false}
function projectCard(g,p,studioId){const a=card(g,p.title,p.description,'<>',p.favorite?'★ FAVORITE':'PRIVATE PROJECT');a.append(btn('Open',()=>openProject(p),'primary'),btn(p.favorite?'Unfavorite':'Favorite',async()=>{await api('projects/'+p.id,'PATCH',{title:p.title,description:p.description||'',favorite:!p.favorite});await refresh()}),btn('Details',()=>details('Edit project',p,x=>api('projects/'+p.id,'PATCH',x))),btn('Duplicate',async()=>{await api('projects/'+p.id+'/duplicate','POST');await refresh()}));if(studioId)a.append(btn('Remove',async()=>{await api('studios/'+studioId+'/projects/'+p.id,'DELETE');await refresh()}));else a.append(btn('Delete',async()=>{if(confirm('Permanently delete this project?')){await api('projects/'+p.id,'DELETE');if(cloudId===p.id)cloudId=null;await refresh()}},'danger'))}
function createStudio(){if(requireAccount())details('Create studio',{},x=>api('studios','POST',x))}
function renderDash(){
 content.replaceChildren();for(const b of document.querySelectorAll('[data-view]'))b.classList.toggle('active',b.dataset.view===view)
 $('dashTitle').textContent={home:'Your workspace',projects:'My projects',studios:'My studios',templates:'Starter templates'}[view]
 $('dashSubtitle').textContent={home:'Everything you create, in one place.',projects:'Manage private cloud projects and favorites.',studios:'Organize projects into private collections.',templates:'Start with working code and make it your own.'}[view]
 $('dashCreate').textContent=view==='studios'?'+ New studio':'+ New project';$('dashCreate').onclick=view==='studios'?createStudio:newProject
 $('dashSort').hidden=view==='templates'||view==='home';$('dashSearch').hidden=view==='home'
 if(view==='home'){const stats=el('div',undefined,'stats');for(const [n,label] of [[all.length,'Available blocks'],[projectRows.length,'Saved projects'],[studioRows.length,'Private studios']]){const s=el('div',undefined,'stat');s.append(el('strong',String(n)),el('span',label));stats.append(s)}content.append(stats);const g=grid();for(const [title,desc,art,tag,target] of [['Create a project','Start with a blank canvas.','+','CREATE','new'],['My projects','Search and organize saved work.','<>','LIBRARY','projects'],['Studios','Keep related projects together.','▤','COLLECTIONS','studios'],['Templates','Try prebuilt scripts.','✦','LEARN','templates']])card(g,title,desc,art,tag).append(btn('Open',()=>target==='new'?newProject():show(target),'primary'));if(!user)content.append(btn('Sign in for cloud storage',requireAccount));return}
 if(view==='templates'){const g=grid();for(const t of templates.filter(t=>(t.title+' '+t.description).toLowerCase().includes($('dashSearch').value.toLowerCase())))card(g,t.title,t.description,t.art,'TEMPLATE').append(btn('Use template',()=>{if(!confirm('Replace the current workspace?'))return;const blocks=t.build().map((b,i)=>({...b,x:45+(i%2)*320,y:40+Math.floor(i/2)*180}));load({version:1,workspace:{blocks:{languageVersion:0,blocks}},sprites:[cleanSprite()],selected:0,backdrop:'#ffffff'});cloudId=null;$('title').value=t.title;$('dashboard').close();local()},'primary'));return}
 if(!user){empty('Sign in to access your cloud library.');content.append(btn('Sign in',requireAccount,'primary'));return}
 if(view==='projects'){const rows=filtered(projectRows);if(!rows.length){empty('No matching projects. Save a project from the editor first.');return}const g=grid();for(const p of rows)projectCard(g,p);return}
 if(activeStudio&&studioData){const s=studioData,tools=el('div',undefined,'studioTools');tools.append(btn('← All studios',()=>{activeStudio=null;studioData=null;renderDash()}),el('h2',s.title),el('p',s.description||'Private studio'),btn('Edit studio',()=>details('Edit studio',s,x=>api('studios/'+s.id,'PATCH',x))),btn('Delete studio',async()=>{if(confirm('Delete studio? Its projects remain saved.')){await api('studios/'+s.id,'DELETE');activeStudio=null;studioData=null;await refresh()}},'danger'));const pick=el('select');pick.setAttribute('aria-label','Project to add');pick.add(new Option('Select a project',''));for(const p of projectRows.filter(p=>!s.projects.some(x=>x.id===p.id)))pick.add(new Option(p.title,p.id));tools.append(pick,btn('Add project',async()=>{if(!pick.value)return;await api('studios/'+s.id+'/projects','POST',{projectId:pick.value});await refresh()},'primary'));content.append(tools);const rows=filtered(s.projects);if(!rows.length){empty('No matching projects in this studio.');return}const g=grid();for(const p of rows)projectCard(g,p,s.id);return}
 let rows=studioRows.filter(s=>(s.title+' '+s.description).toLowerCase().includes($('dashSearch').value.toLowerCase()));if($('dashSort').value==='az'||$('dashSort').value==='za')rows.sort((a,b)=>a.title.localeCompare(b.title)*($('dashSort').value==='az'?1:-1));if(!rows.length){empty('No matching studios. Create a collection.');return}const g=grid();for(const s of rows)card(g,s.title,s.description,'▤',s.project_count+' PROJECTS').append(btn('Open studio',async()=>{const d=await api('studios/'+s.id);activeStudio=s.id;studioData=d;renderDash()},'primary'))
}
$('home').onclick=()=>{location.href='/'};$('library').onclick=()=>show('projects');$('studiosNav').onclick=()=>show('studios')
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>show(b.dataset.view))
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close())
$('dashSearch').oninput=renderDash;$('dashSort').onchange=renderDash

$('ownerNav').onclick=async()=>{try{const [s,a]=await Promise.all([api('owner/stats'),api('announcement')]);$('ownerStats').replaceChildren();for(const [k,v] of Object.entries(s)){$('ownerStats').append(el('div',k.replaceAll('_',' ')+': '+v,'stat'))}$('announcementInput').value=a.announcement;$('ownerDialog').showModal()}catch(e){status(e.message)}}
$('ownerForm').onsubmit=async e=>{e.preventDefault();try{await api('owner/announcement','PATCH',{announcement:$('announcementInput').value});$('ownerMessage').textContent='Announcement saved'}catch(err){$('ownerMessage').textContent=err.message}}
const initial=new URLSearchParams(location.search).get('view');if(['projects','studios','templates'].includes(initial)){api('me').then(a=>{user=a;accountUI();show(initial)}).catch(()=>show(initial))}

const initialProject=new URLSearchParams(location.search).get('project');if(initialProject&&/^[0-9a-f-]{36}$/i.test(initialProject))api('me').then(async a=>{user=a;accountUI();const p=await api('projects/'+initialProject);load(p.data);cloudId=p.id;$('title').value=p.title;local();status('Opened '+p.title)}).catch(e=>status(e.message))

const directParams=new URLSearchParams(location.search)
if(directParams.get('view')==='account')$('auth').showModal()
if(directParams.get('new')==='1')$('new').click()
const templateId=directParams.get('template')
if(templateId){const t=templates.find(x=>x.id===templateId);if(t&&confirm('Open '+t.title+'? Save your current work first if needed.')){const blocks=t.build().map((b,i)=>({...b,x:45+(i%2)*320,y:40+Math.floor(i/2)*180}));load({version:1,workspace:{blocks:{languageVersion:0,blocks}},sprites:[cleanSprite()],selected:0,backdrop:'#ffffff'});cloudId=null;$('title').value=t.title;local()}}
const studioId=directParams.get('studio')
if(studioId&&/^[0-9a-f-]{36}$/i.test(studioId))api('me').then(async a=>{user=a;accountUI();await show('studios');const d=await api('studios/'+studioId);activeStudio=studioId;studioData=d;renderDash()}).catch(()=>{$('auth').showModal()})

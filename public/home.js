'use strict'
const $=id=>document.getElementById(id)
const themes=['midnight','light','oled','ocean','violet','forest']
const theme=$('homeTheme')
function setTheme(t){if(!themes.includes(t))t='light';theme.value=t;document.documentElement.dataset.theme=t;try{localStorage.setItem('scrach-theme',t)}catch{}}
let signedIn=false
function showLocalDraft(){
  try{
    const draft=JSON.parse(localStorage.getItem('scrach-draft'));
    if(!draft||typeof draft.data!=='object'||draft.data===null)return;
    const title=typeof draft.title==='string'?draft.title.trim():'';
    $('draftTitle').textContent=title||'Untitled project';
    $('localDraft').hidden=false;
  }catch{}
}
showLocalDraft()
try{setTheme(localStorage.getItem('scrach-theme')||'light')}catch{setTheme('light')}
theme.onchange=()=>{setTheme(theme.value);if(signedIn)fetch('/api/preferences',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({theme:theme.value})}).catch(()=>{})}
async function get(path){const r=await fetch('/api/'+path);if(!r.ok)throw Object.assign(Error('Unavailable'),{status:r.status});return r.json()}
function node(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e}
function glyph(path){const ns='http://www.w3.org/2000/svg';const s=document.createElementNS(ns,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');const p=document.createElementNS(ns,'path');p.setAttribute('d',path);s.append(p);return s}
function projects(rows){const grid=$('recentProjects');grid.replaceChildren();if(!rows.length){grid.hidden=true;$('projectState').hidden=false;return;}for(const p of rows.slice(0,4)){const a=node('a',null,'projectTile');a.href='/editor?project='+encodeURIComponent(p.id);const preview=node('div',null,'projectPreview');preview.append(glyph('M3 4h18v16H3zM3 8h18M9 12l-3 3 3 3m6-6 3 3-3 3'));const meta=node('div',null,'templateMeta');let date='Saved project';try{date=new Date(p.updated_at).toLocaleDateString(undefined,{month:'short',day:'numeric'})}catch{}meta.append(node('strong',p.title),node('span',p.favorite?'Favorite · '+date:date));a.append(preview,meta);grid.append(a)}grid.hidden=false;$('projectState').hidden=true}
function studios(rows){if(!rows.length)return;const list=$('studioList');list.replaceChildren();for(const s of rows.slice(0,4)){const a=node('a',null,'studioRow');a.href='/editor?studio='+encodeURIComponent(s.id);const d=node('div');d.append(node('strong',s.title),node('span',s.project_count+' projects'));a.append(glyph('M3 6h7l2 3h9v11H3z'),d,node('span','›','rowArrow'));list.append(a)}}
get('announcement').then(a=>{if(a.announcement){$('announcement').textContent=a.announcement;$('announcement').hidden=false}}).catch(()=>{})
async function loadHome(){
  const retry=$('retryCloud'),status=$('cloudStatus');
  retry.disabled=true;status.textContent='Checking cloud workspace…';status.hidden=false;
  try{
    const a=await get('me');signedIn=true;
    $('homeAccount').textContent=a.username+(a.role==='owner'?' · Owner':'');
    $('welcomeText').textContent='Signed in as '+a.username;
    $('emptyText').textContent='Create a project and save it to your account.';
    $('emptyLink').textContent='Create a project';$('emptyLink').href='/editor?new=1';
    if(a.theme)setTheme(a.theme);
    const results=await Promise.allSettled([get('projects').then(projects),get('studios').then(studios)]);
    if(results.some(r=>r.status==='rejected'))throw Error('Cloud lists are temporarily unavailable.');
    status.hidden=true;retry.hidden=true;
  }catch(e){
    if(!signedIn&&(e.status===401||e.status===403)){status.hidden=true;retry.hidden=true;return;}
    status.textContent='Could not load your cloud workspace. You can still open the editor and work locally.';
    retry.hidden=false;
  }finally{retry.disabled=false;}
}
$('retryCloud').addEventListener('click',loadHome);
loadHome();

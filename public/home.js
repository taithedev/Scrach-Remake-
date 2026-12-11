'use strict'
const theme=document.getElementById('homeTheme')
const themes=['midnight','light','oled','ocean','violet','forest']
function setTheme(t){if(!themes.includes(t))t='midnight';theme.value=t;document.documentElement.dataset.theme=t;try{localStorage.setItem('scrach-theme',t)}catch{}}
let signedIn=false
try{setTheme(localStorage.getItem('scrach-theme')||'midnight')}catch{setTheme('midnight')}
theme.onchange=()=>{setTheme(theme.value);if(signedIn)fetch('/api/preferences',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({theme:theme.value})}).catch(()=>{})}
async function get(path){const r=await fetch('/api/'+path);if(!r.ok)throw Error('Unavailable');return r.json()}
get('announcement').then(a=>{if(a.announcement){const e=document.getElementById('announcement');e.textContent=a.announcement;e.hidden=false}}).catch(()=>{})
get('me').then(async a=>{signedIn=true;document.getElementById('homeAccount').textContent=(a.role==='owner'?'★ ':'')+a.username;if(a.theme)setTheme(a.theme);const rows=await get('projects');const grid=document.getElementById('recentProjects');for(const p of rows.slice(0,3).reverse()){const card=document.createElement('article');card.className='homeCard';const art=document.createElement('div');art.className='homeArt';art.textContent='<> ';const title=document.createElement('h3');title.textContent=p.title;const desc=document.createElement('p');desc.textContent=p.description||'Saved cloud project';const a=document.createElement('a');a.textContent='Open project →';a.href='/editor?project='+encodeURIComponent(p.id);card.append(art,title,desc,a);grid.prepend(card)}}).catch(()=>{})

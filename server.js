require('dotenv').config()
const express=require('express')
const helmet=require('helmet')
const {rateLimit}=require('express-rate-limit')
const {neon}=require('@neondatabase/serverless')
const {randomBytes,createHash,scrypt,timingSafeEqual}=require('node:crypto')
const {promisify}=require('node:util')
const path=require('node:path')
const app=express()
const derive=promisify(scrypt)
const sql=process.env.DATABASE_URL?neon(process.env.DATABASE_URL):null
const production=process.env.NODE_ENV==='production'
const hash=s=>createHash('sha256').update(s).digest('hex')
app.disable('x-powered-by')
app.use(helmet({contentSecurityPolicy:{directives:{defaultSrc:["'self'"],scriptSrc:["'self'"],styleSrc:["'self'","'unsafe-inline'"],imgSrc:["'self'","data:","blob:"],connectSrc:["'self'"],upgradeInsecureRequests:production?[]:null}}}))
app.use(express.json({limit:'2mb'}))
app.use('/vendor/blockly',express.static(path.join(__dirname,'node_modules','blockly')))
app.use(express.static(path.join(__dirname,'public')))
app.use('/api', (req,res,next)=>{
 if(!sql)return res.status(503).json({error:'Cloud storage not configured. Local editor still works.'})
 if(!['GET','HEAD'].includes(req.method)){
  const origin=req.get('origin')
  // Browser sandboxed frames can send Origin: null; malformed origins must
  // fail closed with a useful 403 rather than an unhandled URL parsing error.
  let originAllowed=true
  if(origin!==undefined){
   try{const parsed=new URL(origin);originAllowed=['https:','http:'].includes(parsed.protocol)&&parsed.origin===origin&&parsed.host===req.get('host')}
   catch{originAllowed=false}
  }
  if(req.get('sec-fetch-site')==='cross-site'||!originAllowed)return res.status(403).json({error:'Cross-origin write denied'})
  if(!req.is('application/json'))return res.status(415).json({error:'JSON required'})
 }
 next()
})
app.use('/api',rateLimit({windowMs:60000,limit:120,standardHeaders:'draft-7',legacyHeaders:false}))
const authLimit=rateLimit({windowMs:600000,limit:12,standardHeaders:'draft-7',legacyHeaders:false,message:{error:'Too many attempts. Try later.'}})
const route=fn=>(req,res,next)=>Promise.resolve(fn(req,res)).catch(next)
const cookie=req=>req.headers.cookie?.split(';').map(s=>s.trim()).find(s=>s.startsWith('scratch_session='))?.slice(16)||''
const cookieOptions={httpOnly:true,secure:production,sameSite:'strict',path:'/',maxAge:7*86400000}
async function session(res,id){
 const token=randomBytes(32).toString('hex')
 await sql`INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (${hash(token)},${id},now()+interval '7 days')`
 res.cookie('scratch_session',token,cookieOptions)
}
async function account(req){
 const token=cookie(req)
 if(!/^[a-f0-9]{64}$/.test(token))return null
 const [a]=await sql`SELECT a.id,a.username,a.theme,a.role FROM accounts a JOIN sessions s ON s.account_id=a.id WHERE s.token_hash=${hash(token)} AND s.expires_at>now()`
 return a||null
}
const auth=route(async(req,res,next)=>{req.account=await account(req);if(!req.account)return res.status(401).json({error:'Sign in first'});next()})
function valid(u,p){return typeof u==='string'&&/^[a-zA-Z0-9_]{3,24}$/.test(u)&&typeof p==='string'&&p.length>=12&&Buffer.byteLength(p)<=256}
async function passwordHash(p){const salt=randomBytes(16).toString('hex');return salt+':'+(await derive(p,salt,64)).toString('hex')}
async function verify(p,stored){const [salt,h]=stored.split(':');const actual=await derive(p,salt,64);return timingSafeEqual(actual,Buffer.from(h,'hex'))}
async function attempt(u){const key=hash(u.toLowerCase());const [r]=await sql`INSERT INTO auth_limits(key,attempts,window_start) VALUES (${key},1,now()) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN auth_limits.window_start < now()-interval '10 minutes' THEN 1 ELSE auth_limits.attempts+1 END,window_start=CASE WHEN auth_limits.window_start < now()-interval '10 minutes' THEN now() ELSE auth_limits.window_start END RETURNING attempts`;return r.attempts<=10}
app.post('/api/register',authLimit,route(async(req,res)=>{
 const {username,password}=req.body||{}
 if(!valid(username,password))return res.status(400).json({error:'Username: 3–24 letters, numbers or underscores. Password: 12+ characters.'})
 if(!await attempt(username))return res.status(429).json({error:'Try later'})
 const digest=await passwordHash(password)
 const [a]=await sql`INSERT INTO accounts(username,password_hash) VALUES (${username},${digest}) ON CONFLICT DO NOTHING RETURNING id,username`
 if(!a)return res.status(409).json({error:'Username unavailable'})
 await session(res,a.id);res.status(201).json(a)
}))
app.post('/api/login',authLimit,route(async(req,res)=>{
 const {username,password}=req.body||{}
 if(!valid(username,password))return res.status(400).json({error:'Invalid credentials'})
 if(!await attempt(username))return res.status(429).json({error:'Try later'})
 const [a]=await sql`SELECT id,username,password_hash,theme,role FROM accounts WHERE lower(username)=lower(${username})`
 const ok=await verify(password,a?.password_hash||'00000000000000000000000000000000:'+ '00'.repeat(64))
 if(!a||!ok)return res.status(401).json({error:'Invalid credentials'})
 await sql`DELETE FROM auth_limits WHERE key=${hash(username.toLowerCase())}`
 await session(res,a.id);res.json({id:a.id,username:a.username,theme:a.theme,role:a.role})
}))
app.get('/api/me',auth,(req,res)=>res.json(req.account))
app.post('/api/logout',route(async(req,res)=>{const token=cookie(req);if(token)await sql`DELETE FROM sessions WHERE token_hash=${hash(token)}`;res.clearCookie('scratch_session',{httpOnly:true,secure:production,sameSite:'strict',path:'/'});res.json({ok:true})}))
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
app.get('/api/projects',auth,route(async(req,res)=>{res.json(await sql`SELECT id,title,description,favorite,updated_at FROM projects WHERE account_id=${req.account.id} ORDER BY updated_at DESC LIMIT ${req.account.role==='owner'?500:100}`)}))
app.get('/api/projects/:id',auth,route(async(req,res)=>{
 if(!uuid.test(req.params.id))return res.sendStatus(400)
 const [p]=await sql`SELECT id,title,description,favorite,data FROM projects WHERE id=${req.params.id} AND account_id=${req.account.id}`
 if(!p)return res.status(404).json({error:'Project not found'});res.json(p)
}))
app.post('/api/projects',auth,route(async(req,res)=>{
 const {id,title,data}=req.body||{}
 if(typeof title!=='string'||!title.trim()||title.length>100||!data||typeof data!=='object'||Array.isArray(data)||(id!=null&&!uuid.test(id)))return res.status(400).json({error:'Invalid project'})
 const json=JSON.stringify(data)
 const [p]=id?await sql`UPDATE projects SET title=${title.trim()},data=${json}::jsonb,updated_at=now() WHERE id=${id} AND account_id=${req.account.id} RETURNING id,title`:await sql`INSERT INTO projects(account_id,title,data) SELECT ${req.account.id},${title.trim()},${json}::jsonb WHERE (SELECT count(*) FROM projects WHERE account_id=${req.account.id})<${req.account.role==='owner'?500:100} RETURNING id,title`
 if(!p)return res.status(id?404:409).json({error:id?'Project not found':'Project limit reached'});res.json(p)
}))
app.delete('/api/projects/:id',auth,route(async(req,res)=>{if(!uuid.test(req.params.id))return res.sendStatus(400);const [p]=await sql`DELETE FROM projects WHERE id=${req.params.id} AND account_id=${req.account.id} RETURNING id`;if(!p)return res.sendStatus(404);res.json({ok:true})}))

app.patch('/api/preferences',auth,route(async(req,res)=>{
 const {theme}=req.body||{}
 if(!['midnight','light','oled','ocean','violet','forest'].includes(theme))return res.status(400).json({error:'Unknown theme'})
 await sql`UPDATE accounts SET theme=${theme} WHERE id=${req.account.id}`
 res.json({theme})
}))
app.patch('/api/projects/:id',auth,route(async(req,res)=>{
 const {title,description,favorite}=req.body||{}
 if(!uuid.test(req.params.id)||typeof title!=='string'||!title.trim()||title.length>100||typeof description!=='string'||description.length>500||typeof favorite!=='boolean')return res.status(400).json({error:'Invalid details'})
 const [p]=await sql`UPDATE projects SET title=${title.trim()},description=${description},favorite=${favorite},updated_at=now() WHERE id=${req.params.id} AND account_id=${req.account.id} RETURNING id,title,description,favorite,updated_at`
 if(!p)return res.status(404).json({error:'Project not found'})
 res.json(p)
}))
app.post('/api/projects/:id/duplicate',auth,route(async(req,res)=>{
 if(!uuid.test(req.params.id))return res.status(400).json({error:'Invalid project'})
 const [p]=await sql`INSERT INTO projects(account_id,title,data,description) SELECT account_id,left(title,93)||' (copy)',data,description FROM projects WHERE id=${req.params.id} AND account_id=${req.account.id} AND (SELECT count(*) FROM projects WHERE account_id=${req.account.id})<${req.account.role==='owner'?500:100} RETURNING id,title`
 if(!p)return res.status(409).json({error:'Project unavailable or storage limit reached'})
 res.json(p)
}))
app.get('/api/studios',auth,route(async(req,res)=>{
 res.json(await sql`SELECT s.id,s.title,s.description,s.created_at,count(sp.project_id)::int AS project_count FROM studios s LEFT JOIN studio_projects sp ON sp.studio_id=s.id WHERE s.account_id=${req.account.id} GROUP BY s.id ORDER BY s.created_at DESC LIMIT ${req.account.role==='owner'?200:50}`)
}))
const validStudio=(t,d)=>typeof t==='string'&&t.trim().length>0&&t.length<=80&&typeof d==='string'&&d.length<=500
app.post('/api/studios',auth,route(async(req,res)=>{
 const {title,description=''}=req.body||{}
 if(!validStudio(title,description))return res.status(400).json({error:'Invalid studio details'})
 const [s]=await sql`INSERT INTO studios(account_id,title,description) SELECT ${req.account.id},${title.trim()},${description} WHERE (SELECT count(*) FROM studios WHERE account_id=${req.account.id})<${req.account.role==='owner'?200:50} RETURNING id,title,description`
 if(!s)return res.status(409).json({error:'Studio limit reached'})
 res.status(201).json(s)
}))
app.get('/api/studios/:id',auth,route(async(req,res)=>{
 if(!uuid.test(req.params.id))return res.status(400).json({error:'Invalid studio'})
 const [s]=await sql`SELECT id,title,description FROM studios WHERE id=${req.params.id} AND account_id=${req.account.id}`
 if(!s)return res.status(404).json({error:'Studio not found'})
 const projects=await sql`SELECT p.id,p.title,p.description,p.favorite,p.updated_at FROM studio_projects sp JOIN projects p ON p.id=sp.project_id AND p.account_id=sp.account_id WHERE sp.studio_id=${s.id} AND sp.account_id=${req.account.id} ORDER BY sp.added_at DESC`
 res.json({...s,projects})
}))
app.patch('/api/studios/:id',auth,route(async(req,res)=>{
 const {title,description}=req.body||{}
 if(!uuid.test(req.params.id)||!validStudio(title,description))return res.status(400).json({error:'Invalid studio details'})
 const [s]=await sql`UPDATE studios SET title=${title.trim()},description=${description} WHERE id=${req.params.id} AND account_id=${req.account.id} RETURNING id,title,description`
 if(!s)return res.status(404).json({error:'Studio not found'})
 res.json(s)
}))
app.post('/api/studios/:id/projects',auth,route(async(req,res)=>{
 const {projectId}=req.body||{}
 if(!uuid.test(req.params.id)||typeof projectId!=='string'||!uuid.test(projectId))return res.status(400).json({error:'Invalid IDs'})
 const [s]=await sql`SELECT id FROM studios WHERE id=${req.params.id} AND account_id=${req.account.id}`
 const [p]=await sql`SELECT id FROM projects WHERE id=${projectId} AND account_id=${req.account.id}`
 if(!s||!p)return res.status(404).json({error:'Studio or project not found'})
 await sql`INSERT INTO studio_projects(studio_id,project_id,account_id) VALUES (${s.id},${p.id},${req.account.id}) ON CONFLICT DO NOTHING`
 res.json({ok:true})
}))
app.delete('/api/studios/:id/projects/:projectId',auth,route(async(req,res)=>{
 if(!uuid.test(req.params.id)||!uuid.test(req.params.projectId))return res.status(400).json({error:'Invalid IDs'})
 await sql`DELETE FROM studio_projects WHERE studio_id=${req.params.id} AND project_id=${req.params.projectId} AND account_id=${req.account.id}`
 res.json({ok:true})
}))
app.delete('/api/studios/:id',auth,route(async(req,res)=>{
 if(!uuid.test(req.params.id))return res.status(400).json({error:'Invalid studio'})
 const [s]=await sql`DELETE FROM studios WHERE id=${req.params.id} AND account_id=${req.account.id} RETURNING id`
 if(!s)return res.status(404).json({error:'Studio not found'})
 res.json({ok:true})
}))


app.get('/editor',(req,res)=>res.sendFile(path.join(__dirname,'public','editor.html')))
app.get('/api/announcement',route(async(req,res)=>{const [a]=await sql`SELECT value FROM studio_config WHERE key='announcement'`;res.json({announcement:a?.value||''})}))
function owner(req,res,next){if(req.account.role!=='owner')return res.status(403).json({error:'Owner only'});next()}
app.get('/api/owner/stats',auth,owner,route(async(req,res)=>{
 const [stats]=await sql`SELECT (SELECT count(*)::int FROM accounts) AS accounts,(SELECT count(*)::int FROM projects) AS projects,(SELECT count(*)::int FROM studios) AS studios,(SELECT count(*)::int FROM sessions WHERE expires_at>now()) AS active_sessions`
 res.json({...stats,project_limit:500,studio_limit:200})
}))
app.patch('/api/owner/announcement',auth,owner,route(async(req,res)=>{
 const {announcement}=req.body||{}
 if(typeof announcement!=='string'||announcement.length>500)return res.status(400).json({error:'Maximum 500 characters'})
 await sql`INSERT INTO studio_config(key,value) VALUES ('announcement',${announcement.trim()}) ON CONFLICT(key) DO UPDATE SET value=excluded.value`
 res.json({announcement:announcement.trim()})
}))

app.use((err,req,res,next)=>{
 if(res.headersSent)return next(err)
 if(err.type==='entity.parse.failed')return res.status(400).json({error:'Invalid JSON'})
 if(err.status===413)return res.status(413).json({error:'Request is too large'})
 console.error(err.code||err.name)
 res.status(500).json({error:'Request failed'})
})
app.listen(process.env.PORT||3000,()=>console.log('Scrach Remake is running'))

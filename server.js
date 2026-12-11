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
  if(req.get('sec-fetch-site')==='cross-site'||(req.get('origin')&&new URL(req.get('origin')).host!==req.get('host')))return res.status(403).json({error:'Cross-origin write denied'})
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
 const [a]=await sql`SELECT a.id,a.username FROM accounts a JOIN sessions s ON s.account_id=a.id WHERE s.token_hash=${hash(token)} AND s.expires_at>now()`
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
 const [a]=await sql`SELECT id,username,password_hash FROM accounts WHERE lower(username)=lower(${username})`
 const ok=await verify(password,a?.password_hash||'00000000000000000000000000000000:'+ '00'.repeat(64))
 if(!a||!ok)return res.status(401).json({error:'Invalid credentials'})
 await sql`DELETE FROM auth_limits WHERE key=${hash(username.toLowerCase())}`
 await session(res,a.id);res.json({id:a.id,username:a.username})
}))
app.get('/api/me',auth,(req,res)=>res.json(req.account))
app.post('/api/logout',route(async(req,res)=>{const token=cookie(req);if(token)await sql`DELETE FROM sessions WHERE token_hash=${hash(token)}`;res.clearCookie('scratch_session',{httpOnly:true,secure:production,sameSite:'strict',path:'/'});res.json({ok:true})}))
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
app.get('/api/projects',auth,route(async(req,res)=>{res.json(await sql`SELECT id,title,updated_at FROM projects WHERE account_id=${req.account.id} ORDER BY updated_at DESC LIMIT 100`)}))
app.get('/api/projects/:id',auth,route(async(req,res)=>{
 if(!uuid.test(req.params.id))return res.sendStatus(400)
 const [p]=await sql`SELECT id,title,data FROM projects WHERE id=${req.params.id} AND account_id=${req.account.id}`
 if(!p)return res.status(404).json({error:'Project not found'});res.json(p)
}))
app.post('/api/projects',auth,route(async(req,res)=>{
 const {id,title,data}=req.body||{}
 if(typeof title!=='string'||!title.trim()||title.length>100||!data||typeof data!=='object'||Array.isArray(data)||(id!=null&&!uuid.test(id)))return res.status(400).json({error:'Invalid project'})
 const json=JSON.stringify(data)
 const [p]=id?await sql`UPDATE projects SET title=${title.trim()},data=${json}::jsonb,updated_at=now() WHERE id=${id} AND account_id=${req.account.id} RETURNING id,title`:await sql`INSERT INTO projects(account_id,title,data) SELECT ${req.account.id},${title.trim()},${json}::jsonb WHERE (SELECT count(*) FROM projects WHERE account_id=${req.account.id})<100 RETURNING id,title`
 if(!p)return res.status(id?404:409).json({error:id?'Project not found':'Project limit reached'});res.json(p)
}))
app.delete('/api/projects/:id',auth,route(async(req,res)=>{if(!uuid.test(req.params.id))return res.sendStatus(400);const [p]=await sql`DELETE FROM projects WHERE id=${req.params.id} AND account_id=${req.account.id} RETURNING id`;if(!p)return res.sendStatus(404);res.json({ok:true})}))
app.use((err,req,res,next)=>{console.error(err.code||err.name);res.status(err.status===413?413:500).json({error:'Request failed'})})
app.listen(process.env.PORT||3000,()=>console.log('Scrach Remake is running'))

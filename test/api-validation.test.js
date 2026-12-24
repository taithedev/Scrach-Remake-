const {test}=require('node:test')
const assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const net=require('node:net')
const {once}=require('node:events')
const path=require('node:path')

test('actual API rejects malformed origins and JSON with client errors', {timeout:15000}, async()=>{
 const listener=net.createServer()
 listener.listen(0,'127.0.0.1')
 await once(listener,'listening')
 const port=listener.address().port
 await new Promise(resolve=>listener.close(resolve))
 // No valid credentials or production URL: every request stops before any SQL.
 const child=spawn(process.execPath,['server.js'],{
  cwd:path.join(__dirname,'..'),
  env:{...process.env,NODE_ENV:'test',PORT:String(port),DATABASE_URL:'postgresql://test:test@localhost/test'},
  stdio:['ignore','pipe','pipe']
 })
 const exited=once(child,'exit')
 let output='';child.stderr.on('data',chunk=>output+=chunk)
 try{
  await Promise.race([
   new Promise(resolve=>{child.stdout.on('data',chunk=>{if(String(chunk).includes('Scrach Remake is running'))resolve()})}),
   exited.then(()=>{throw Error('Server exited: '+output)}),
   new Promise((_,reject)=>{const timeout=setTimeout(()=>reject(Error('Server did not start')),5000);timeout.unref()})
  ])
  const url=`http://127.0.0.1:${port}/api/login`
  const body='{}'
  const send=(headers,payload=body)=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:payload})
  for(const origin of ['null','not-a-url','https://wrong.example','ftp://127.0.0.1:'+port,`http://127.0.0.1:${port}/path`]){
   const r=await send({origin});assert.equal(r.status,403,origin);assert.deepEqual(await r.json(),{error:'Cross-origin write denied'})
  }
  const cross=await send({'sec-fetch-site':'cross-site'});assert.equal(cross.status,403)
  const correct=await send({origin:`http://127.0.0.1:${port}`});assert.equal(correct.status,400);assert.equal((await correct.json()).error,'Invalid credentials')
  const invalid=await send({},'{');assert.equal(invalid.status,400);assert.deepEqual(await invalid.json(),{error:'Invalid JSON'})
  const notJson=await send({'Content-Type':'text/plain'});assert.equal(notJson.status,415)
  const tooLarge=await send({},JSON.stringify({data:'a'.repeat(2*1024*1024)}));assert.equal(tooLarge.status,413)
 }finally{child.kill();await exited}
})

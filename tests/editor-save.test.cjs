const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const source=readFileSync(require('node:path').join(__dirname,'../public/editor.js'),'utf8');
function fixture(){
 const save={disabled:false}, events=[], calls=[];
 const sandbox={projectEpoch:0,cloudId:'old-id',user:{},$:id=>id==='save'?save:{value:'Project'},local(){},snapshot(){return {};},status:s=>events.push(s),api:(...args)=>new Promise(resolve=>calls.push({args,resolve}))};
 const switcher=source.match(/function switchCloudProject[^\n]+/u)?.[0]||'function switchCloudProject(id){cloudId=id;}';
 runInNewContext(switcher+'\n'+source.slice(source.indexOf("$('save').onclick"),source.indexOf("$('download').onclick")),sandbox);
 return {sandbox,save,events,calls};
}
test('a late save must not assign its project id to the newly opened project',async()=>{
 const {sandbox,save,events,calls}=fixture();
 const first=save.onclick();
 sandbox.switchCloudProject('other-id');
 calls[0].resolve({id:'old-id'});
 await first;
 assert.equal(sandbox.cloudId,'other-id');
 assert.equal(events.length,0);
 assert.equal(save.disabled,false);
});
test('repeated save clicks only submit once and the current save still completes',async()=>{
 const {sandbox,save,calls}=fixture();
 const first=save.onclick();
 const second=save.onclick();
 for(const c of calls)c.resolve({id:'saved-id'});
 await Promise.all([first,second]);
 assert.equal(calls.length,1);
 assert.equal(sandbox.cloudId,'saved-id');
});

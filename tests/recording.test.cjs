const {test}=require("node:test"), assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
function setup(){
 const els=new Map(),records=[],urls=[],revoked=[],blobs=[],callbacks={};let clock=0,stops=0,resolvePermission;
 const el=()=>({checked:false,disabled:false,value:"",src:"",dataset:{},handlers:{},classList:{toggle(){}},addEventListener(k,f){this.handlers[k]=f},append(){},replaceChildren(){},pause(){},load(){},removeAttribute(){this.src=""},play(){return Promise.resolve()},click(){}});
 function get(id){if(!els.has(id))els.set(id,el());return els.get(id)}
 const boxes=Array.from({length:5},()=>({...el(),checked:true}));
 const stream={getTracks:()=>[{stop(){stops++}}]};
 class Recorder{constructor(){this.state="inactive";this.mimeType="audio/webm";records.push(this)}start(){this.state="recording"}stop(){this.state="inactive";this.ondataavailable?.({data:{size:2}});this.onstop?.()}}
 const context={document:{getElementById:get,querySelectorAll:s=>s==="[data-consent]"?boxes:[],createElement:el,createTextNode:x=>x,addEventListener(k,f){callbacks[k]=f}},
 navigator:{mediaDevices:{getUserMedia:()=>new Promise(r=>{resolvePermission=r})}},
 window:{MediaRecorder:Recorder,addEventListener(k,f){callbacks[k]=f}},MediaRecorder:Recorder,performance:{now:()=>clock},
 URL:{createObjectURL(b){blobs.push(b);const u="blob:"+urls.length;urls.push(u);return u},revokeObjectURL(u){revoked.push(u)}},
 Blob:class {constructor(parts,opts){this.parts=parts;this.opts=opts}},setTimeout:()=>1,clearTimeout(){},console};
 vm.createContext(context);vm.runInContext(fs.readFileSync("app.js","utf8"),context);
 return {get,boxes,records,urls,revoked,blobs,callbacks,clock:n=>clock=n,stops:()=>stops,permission:()=>resolvePermission(stream),click:(id)=>get(id).handlers.click(),eval:s=>vm.runInContext(s,context)};
}
test("revocation while microphone permission is pending invalidates late stream",async()=>{const s=setup();const pending=s.click("recordBtn");s.click("revokeBtn");s.permission();await pending;assert.equal(s.records.length,0);assert.equal(s.stops(),1);assert.equal(s.get("playBtn").disabled,true)});
test("revocation during capture clears callbacks and stops microphone; stale callback cannot restore recording",async()=>{const s=setup();const p=s.click("recordBtn");s.permission();await p;const stop=s.records[0].onstop;s.click("revokeBtn");stop();assert.equal(s.get("playback").src,"");assert.equal(s.urls.length,0);assert(s.stops()>=1)});
test("short, oversized or language-changed recordings cannot export",async()=>{const s=setup();const p=s.click("recordBtn");s.permission();await p;s.clock(4999);s.click("stopBtn");assert.equal(s.urls.length,0);assert.equal(s.get("exportBtn").disabled,true);const p2=s.click("recordBtn");s.permission();await p2;s.records[1].ondataavailable({data:{size:4194305}});assert.equal(s.urls.length,0);assert.equal(s.get("exportBtn").disabled,true);const p3=s.click("recordBtn");s.permission();await p3;s.clock(15000);s.click("stopBtn");assert.equal(s.urls.length,1);s.eval('setLanguage("ur")');assert.equal(s.get("playback").src,"");assert.equal(s.revoked.length,1)});
test("valid sample exports metadata only; consent withdrawal deletes sample",async()=>{const s=setup();const p=s.click("recordBtn");s.permission();await p;s.clock(7000);s.click("stopBtn");s.click("selectAllBtn");assert.equal(s.get("exportBtn").disabled,false);s.click("exportBtn");const pack=JSON.parse(s.blobs[1].parts[0]);assert.equal(pack.source,"clone-voice-96");assert.equal(pack.count,6);assert(pack.items.every(x=>x.audioStatus==="awaiting-engine-audio"));assert.deepEqual(Object.keys(pack).sort(),["app","count","items","language","scope","source","version"]);s.boxes[0].checked=false;s.boxes[0].handlers.change();assert.equal(s.get("playback").src,"");assert.equal(s.get("exportBtn").disabled,true)});

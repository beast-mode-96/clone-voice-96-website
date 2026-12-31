"use strict";
/* Clone Voice 96 prototype. Consent, on-device recording, catalogue queue.
   No upload, no fake cloned audio. Engine connection is a later step. */

const PHRASES = {
  en: { dir: "ltr", text: "I am recording my own voice so my child can learn with it. This is my permission, and I can delete it any time." },
  ur: { dir: "rtl", text: "میں اپنی آواز ریکارڈ کر رہا ہوں تاکہ میرا بچہ اس سے سیکھ سکے۔ یہ میری اجازت ہے، اور میں اسے کسی بھی وقت حذف کر سکتا ہوں۔" },
  ar: { dir: "rtl", text: "أنا أسجل صوتي حتى يتعلم طفلي به. هذه موافقتي، ويمكنني حذفه في أي وقت." },
};
// Public learning-word subset. These are planning metadata, not generated clips.
const WORDS = Object.freeze([
 ["animals-lion","Lion","شیر"],["animals-cat","Cat","بلی"],["animals-dog","Dog","کتا"],
 ["animals-fish","Fish","مچھلی"],["fruits-apple","Apple","سیب"],["transport-car","Car","گاڑی"]
]);
const MIN_SECONDS=5, MAX_SECONDS=30, MAX_BYTES=4*1024*1024;
const $=id=>document.getElementById(id);
const boxes=[...document.querySelectorAll("[data-consent]")];
let language="en", session=null, epoch=0, pending=false, url=null, valid=false, revoked=false;
let wordBoxes=[];
const consent=()=>boxes.length===5&&boxes.every(b=>b.checked)&&!revoked;
const selected=()=>wordBoxes.filter(b=>b.checked).map(b=>WORDS.find(w=>w[0]===b.value)).filter(Boolean);
function stopTracks(stream){try{stream?.getTracks().forEach(t=>t.stop())}catch{}}
function clearRecording(){
 ++epoch; pending=false; const old=session; session=null; valid=false;
 if(old && old.stopAt < Date.now()){clearTimeout(old.timer); old.parts=[]; old.bytes=0; old.rec.ondataavailable=null; old.rec.onstop=null; old.rec.onerror=null; try{if(old.rec.state!=="inactive")old.rec.stop()}catch{} stopTracks(old.stream)}
 if(url){URL.revokeObjectURL(url);url=null}
 const audio=$("playback"); audio.pause(); audio.removeAttribute("src"); audio.load();
}
function refresh(){
 const allowed=consent();
 $("consentStatus").textContent=revoked?"Permission revoked. Page-held recording released. Reload to start fresh.":allowed?"Self-declared permission complete. Identity has not been independently verified.":"Permission incomplete.";
 $("recordBtn").disabled=!allowed||pending||!!session;
 $("stopBtn").disabled=!session||session.rec.state!=="recording";
 $("playBtn").disabled=!allowed||!valid||!url;
 $("deleteBtn").disabled=!url&&!session&&!pending;
 $("queueStatus").textContent=selected().length+" words selected.";
 $("exportBtn").disabled=!(allowed&&valid&&url&&!session&&!pending&&selected().length&&language!=="ar");
 $("generateBtn").disabled=true; $("revokeBtn").disabled=revoked;
}
function resetRecording(message){clearRecording();$("recordStatus").textContent=message;refresh()}
boxes.forEach(b=>b.addEventListener("change",()=>{if(!consent())resetRecording("Permission removed. Recording discarded.");else refresh()}));
function setLanguage(lang){
 if(!Object.hasOwn(PHRASES,lang))return;
 if(lang!==language)resetRecording("Language changed. Record the new consent phrase.");
 language=lang;
 document.querySelectorAll(".lang-btn").forEach(b=>b.classList.toggle("is-active",b.dataset.lang===lang));
 $("phraseText").textContent=PHRASES[lang].text; $("phraseText").dir=PHRASES[lang].dir;
 $("wordList").replaceChildren(); wordBoxes=[];
 if(lang!=="ar")for(const w of WORDS){
  const label=document.createElement("label");label.className="word";
  const b=document.createElement("input");b.type="checkbox";b.value=w[0];b.addEventListener("change",refresh);
  label.append(b,document.createTextNode(" "+w[lang==="en"?1:2]));$("wordList").append(label);wordBoxes.push(b);
 }
 $("generateStatus").textContent=lang==="ar"?"Arabic catalogue not approved yet.":"Voice synthesis is not available. Export a metadata-only learning plan for FirstStep96.";
 refresh();
}
document.querySelectorAll(".lang-btn").forEach(b=>b.addEventListener("click",()=>setLanguage(b.dataset.lang)));
$("selectAllBtn").addEventListener("click",()=>{wordBoxes.forEach(b=>b.checked=true);refresh()});
$("selectNoneBtn").addEventListener("click",()=>{wordBoxes.forEach(b=>b.checked=false);refresh()});
$("recordBtn").addEventListener("click",async()=>{
 if(!consent()||pending||session)return;
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){$("recordStatus").textContent="Recording is not supported in this browser.";return}
 clearRecording();const ticket=epoch;pending=true;refresh();
 let stream;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
  if(ticket!==epoch||!consent()){stopTracks(stream);return}
  const rec=new MediaRecorder(stream);
  const current={stream,rec,parts:[],bytes:0,start:performance.now(),timer:null};session=current;pending=false;
  rec.ondataavailable=e=>{
   if(session!==current||ticket!==epoch||!consent())return;
   if(!e.data||!Number.isFinite(e.data.size)||e.data.size<0||current.bytes+e.data.size>MAX_BYTES){resetRecording("Recording exceeded its memory limit.");return}
   if(e.data.size){current.parts.push(e.data);current.bytes+=e.data.size}
  };
  rec.onerror=()=>{if(session===current)resetRecording("Recording failed and was discarded.")};
  rec.onstop=()=>{
   clearTimeout(current.timer);stopTracks(stream);
   if(session!==current||ticket!==epoch||!consent())return;
   const seconds=((current.stopAt??performance.now())-current.start)/1000;
   session=null;
   if(seconds<MIN_SECONDS||seconds>MAX_SECONDS||!current.bytes){current.parts=[];resetRecording("Record the full consent phrase (5–30 seconds).");return}
   const blob=new Blob(current.parts,{type:rec.mimeType||"audio/webm"});current.parts=[];current.bytes=0;
   url=URL.createObjectURL(blob);$("playback").src=url;valid=true;
   $("recordStatus").textContent="Recording held in this page only. Play or delete it.";refresh();
  };
  rec.start(250);
  current.timer=setTimeout(()=>{if(session===current&&rec.state==="recording"){current.stopAt=performance.now();rec.stop()}},MAX_SECONDS*1000);
  $("recordStatus").textContent="Recording… read the phrase aloud.";refresh();
 }catch{
  stopTracks(stream);if(ticket===epoch)resetRecording("Recording was not available. Nothing retained.");
 }
});
$("stopBtn").addEventListener("click",()=>{if(session?.rec.state==="recording"){session.stopAt=performance.now();session.rec.stop()}});
$("playBtn").addEventListener("click",()=>{if(consent()&&valid&&url)$("playback").play().catch(()=>{})});
$("deleteBtn").addEventListener("click",()=>resetRecording("Page-held recording released."));
$("revokeBtn").addEventListener("click",()=>{
 revoked=true;boxes.forEach(b=>b.checked=false);wordBoxes.forEach(b=>b.checked=false);
 resetRecording("Permission revoked; microphone stopped and recording released.");
 $("revokeStatus").textContent="No voice profile or generated audio was uploaded or created. Downloaded word lists must be removed separately.";
});
$("exportBtn").addEventListener("click",()=>{
 if(!consent()||!valid||!url||pending||session||!selected().length||language==="ar"){
  $("queueStatus").textContent="Export blocked: valid local consent recording and selections required.";return
 }
 // This is non-sensitive catalogue metadata only: no consent proof, audio, voice ID or identity.
 const items=selected().map(w=>({catalogueId:w[0],text:w[language==="en"?1:2],language,aiLabel:true,watermark:"clone-voice-96:ai-generated-own-voice",audioStatus:"awaiting-engine-audio"}));
 const pack={version:1,app:"firststep96",source:"clone-voice-96",language,scope:"child-learning-catalogue-only",count:items.length,items};
 const download=URL.createObjectURL(new Blob([JSON.stringify(pack,null,2)],{type:"application/json"}));
 const a=document.createElement("a");a.href=download;a.download="firststep96-learning-plan.json";a.click();setTimeout(()=>URL.revokeObjectURL(download),1000);
});
window.addEventListener("pagehide",()=>resetRecording("Page closed; recording released."));
document.addEventListener("visibilitychange",()=>{if(document.hidden&&(session||pending))resetRecording("Recording discarded when page was hidden.")});
setLanguage("en");
let installPrompt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("installBtn").hidden=false});
$("installBtn").addEventListener("click",async()=>{if(installPrompt){const p=installPrompt;installPrompt=null;$("installBtn").hidden=true;await p.prompt()}});
if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(()=>{});

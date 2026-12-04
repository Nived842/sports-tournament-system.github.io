const $ = (s) => document.querySelector(s);
const apiReady = () => window.APP_CONFIG.API_URL.startsWith("https://script.google.com/");
let state = {players:[],teams:[],fixtures:[],certificates:[]};

function jsonp(action, params={}) {
  return new Promise((resolve,reject)=>{
    if(!apiReady()) return reject(new Error("Add your Apps Script URL in js/config.js"));
    const callback="cb_"+Date.now()+"_"+Math.floor(Math.random()*10000);
    const script=document.createElement("script");
    const timer=setTimeout(()=>{cleanup();reject(new Error("Request timed out"));},15000);
    function cleanup(){clearTimeout(timer);delete window[callback];script.remove();}
    window[callback]=(data)=>{cleanup();data.ok?resolve(data):reject(new Error(data.error||"Request failed"));};
    const url=new URL(window.APP_CONFIG.API_URL);
    url.searchParams.set("action",action);url.searchParams.set("callback",callback);
    Object.entries(params).forEach(([k,v])=>url.searchParams.set(k,v));
    script.src=url.toString();script.onerror=()=>{cleanup();reject(new Error("Could not contact Apps Script"));};
    document.body.appendChild(script);
  });
}
async function post(action,data={}) {
  if(!apiReady()) throw new Error("Add your Apps Script URL in js/config.js");
  // Apps Script ContentService redirects; no-cors text/plain avoids preflight.
  // The browser cannot read the response. Refresh data after submitting to confirm.
  await fetch(window.APP_CONFIG.API_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({action,...data})});
  return {submitted:true};
}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function id(prefix){return prefix+"-"+Date.now().toString(36).toUpperCase()+"-"+Math.random().toString(36).slice(2,6).toUpperCase();}
function setConnection(text,ok=false){$("#connection").textContent=text;$("#connection").style.color=ok?"#bef264":"#fca5a5";}
async function loadAll(){
  try{
    const data=await jsonp("getDashboard");
    state=data.data;render();setConnection("Connected",true);
  }catch(e){setConnection("Not connected");console.error(e);}
}
function render(){
  $("#playerCount").textContent=state.players.length;$("#teamCount").textContent=state.teams.length;
  $("#fixtureCount").textContent=state.fixtures.length;$("#certificateCount").textContent=state.certificates.length;
  $("#playersTable").innerHTML=state.players.map(p=>`<tr><td>${esc(p.id)}</td><td>${esc(p.name)}</td><td>${esc(p.event)}</td><td>${esc(p.team)}</td><td><button class="small-btn" data-delete-player="${esc(p.id)}">Delete</button></td></tr>`).join("")||'<tr><td colspan="5">No players registered yet.</td></tr>';
  $("#teamsList").innerHTML=state.teams.map(t=>`<div class="team-card"><b>${esc(t.name)}</b><br><small>${esc(t.sport)} · ${esc(t.coach)}</small></div>`).join("")||"No teams added yet.";
  $("#fixturesTable").innerHTML=state.fixtures.map(f=>`<tr><td>${esc(f.home)} vs ${esc(f.away)}</td><td>${esc(f.datetime)}</td><td>${esc(f.venue)}</td><td>${esc(f.score||"—")}</td><td><button class="small-btn" data-score="${esc(f.id)}">Update</button></td></tr>`).join("")||'<tr><td colspan="5">No fixtures scheduled.</td></tr>';
}
$("#playerForm").addEventListener("submit",async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));d.id=id("PLY");try{await post("addPlayer",d);alert("Registration submitted. Refresh shortly to confirm.");e.target.reset();setTimeout(loadAll,1800);}catch(x){alert(x.message);}});
$("#teamForm").addEventListener("submit",async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));d.id=id("TEAM");try{await post("addTeam",d);e.target.reset();alert("Team submission sent.");setTimeout(loadAll,1800);}catch(x){alert(x.message);}});
$("#fixtureForm").addEventListener("submit",async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));d.id=id("FIX");try{await post("addFixture",d);e.target.reset();alert("Fixture submission sent.");setTimeout(loadAll,1800);}catch(x){alert(x.message);}});
document.addEventListener("click",async e=>{
  if(e.target.dataset.deletePlayer){if(confirm("Delete this player?")){try{await post("deletePlayer",{id:e.target.dataset.deletePlayer});setTimeout(loadAll,1800);}catch(x){alert(x.message);}}}
  if(e.target.dataset.score){const score=prompt("Enter score (example: 2-1):");if(score!==null){try{await post("updateScore",{id:e.target.dataset.score,score});setTimeout(loadAll,1800);}catch(x){alert(x.message);}}}
});
$("#certificateForm").addEventListener("submit",async e=>{
  e.preventDefault();const d=Object.fromEntries(new FormData(e.target));d.id=id("CERT");d.date=new Date().toLocaleDateString();
  $("#certName").textContent=d.name;$("#certText").textContent=`For ${d.position} in ${d.achievement} — ${d.tournament}.`;
  $("#certId").textContent="Certificate ID: "+d.id;$("#certificatePreview").classList.remove("hidden");$("#qr").innerHTML="";
  new QRCode($("#qr"),{text:location.origin+location.pathname+"?verify="+encodeURIComponent(d.id),width:100,height:100});
  try{await post("addCertificate",d);alert("Certificate record submitted. Use Print / Save as PDF.");setTimeout(loadAll,1800);}catch(x){alert(x.message);}
});
$("#printCert").addEventListener("click",()=>window.print());
$("#verifyForm").addEventListener("submit",async e=>{
  e.preventDefault();const idValue=new FormData(e.target).get("id");
  try{const r=await jsonp("verifyCertificate",{id:idValue});$("#verifyResult").textContent=r.data.valid?`Verified: ${r.data.name} — ${r.data.achievement}`:"Certificate not found.";$("#verifyResult").className=r.data.valid?"success":"error";}
  catch(x){$("#verifyResult").textContent=x.message;$("#verifyResult").className="error";}
});
$("#refreshBtn").addEventListener("click",loadAll);
const queryId=new URLSearchParams(location.search).get("verify");if(queryId){$("#verify input").value=queryId;}
loadAll();

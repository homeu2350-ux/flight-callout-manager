(() => {
  "use strict";
  const STORAGE_KEY = "flightOpsManager.v2";
  const $ = (id) => document.getElementById(id);
  const nowISO = () => new Date().toISOString();
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const seedAirports = [
    {id:"yyz",code:"YYZ",name:"Toronto Pearson International Airport",city:"Toronto",country:"Canada",runways:"05/23, 06L/24R, 06R/24L, 15L/33R, 15R/33L",notes:""},
    {id:"yhz",code:"YHZ",name:"Halifax Stanfield International Airport",city:"Halifax",country:"Canada",runways:"05/23, 14/32",notes:""},
    {id:"yvr",code:"YVR",name:"Vancouver International Airport",city:"Vancouver",country:"Canada",runways:"08L/26R, 08R/26L, 13/31",notes:""},
    {id:"yul",code:"YUL",name:"Montréal–Trudeau International Airport",city:"Montreal",country:"Canada",runways:"06L/24R, 06R/24L, 10/28",notes:""},
    {id:"yow",code:"YOW",name:"Ottawa International Airport",city:"Ottawa",country:"Canada",runways:"07/25, 14/32",notes:""},
    {id:"yyc",code:"YYC",name:"Calgary International Airport",city:"Calgary",country:"Canada",runways:"08/26, 11/29, 17L/35R, 17R/35L",notes:""},
    {id:"yeg",code:"YEG",name:"Edmonton International Airport",city:"Edmonton",country:"Canada",runways:"02/20, 12/30",notes:""},
    {id:"jfk",code:"JFK",name:"John F. Kennedy International Airport",city:"New York",country:"United States",runways:"04L/22R, 04R/22L, 13L/31R, 13R/31L",notes:""},
    {id:"lhr",code:"LHR",name:"London Heathrow Airport",city:"London",country:"United Kingdom",runways:"09L/27R, 09R/27L",notes:""}
  ];
  const airlines = ["Air Canada (AC)","Air Canada Rouge (RV)","WestJet (WS)","Porter Airlines (PD)","Flair Airlines (F8)","Air Transat (TS)","United Airlines (UA)","American Airlines (AA)","Delta Air Lines (DL)","British Airways (BA)","Lufthansa (LH)","KLM (KL)","Air France (AF)","Emirates (EK)","Qatar Airways (QR)","Turkish Airlines (TK)","Southwest Airlines (WN)","JetBlue (B6)","Alaska Airlines (AS)","Sunwing Airlines (WG)","PAL Airlines (PB)","Canadian North (5T)","Jazz Aviation (QK)","Cargojet (W8)","FedEx Express (FX)","UPS Airlines (5X)"];
  const aircraft = ["Airbus A220-100","Airbus A220-300","Airbus A319","Airbus A320","Airbus A321","Airbus A321neo","Airbus A330-200","Airbus A330-300","Airbus A330-900neo","Airbus A350-900","Airbus A350-1000","Airbus A380-800","Boeing 737-700","Boeing 737-800","Boeing 737 MAX 8","Boeing 737 MAX 9","Boeing 747-400","Boeing 747-8","Boeing 757-200","Boeing 767-300","Boeing 777-200","Boeing 777-300ER","Boeing 787-8","Boeing 787-9","Boeing 787-10","Embraer E170","Embraer E175","Embraer E190","Embraer E195-E2","De Havilland Dash 8-400","ATR 72-600","Bombardier CRJ-900","Cessna 172","Pilatus PC-12","Beechcraft King Air 350","Boeing 767-300F","Boeing 777F"];
  const defaults = {arrivalLabel:"🛬 ARRIVAL",departureLabel:"🛫 DEPARTURE",separatorText:"━━━━━━━━━━━━━━━━━━",customFooter:"",dateFormat:"local"};
  let state = loadState();
  let currentMovement = "arrival";
  let generatedText = "";
  let editingCalloutId = null;

  function loadState(){
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        airports:Array.isArray(saved.airports)&&saved.airports.length?saved.airports:seedAirports.map(a=>({...a})),
        activeAirportId:saved.activeAirportId || "yyz",
        callouts:Array.isArray(saved.callouts)?saved.callouts:[],
        preferences:{...defaults,...(saved.preferences||{})}
      };
    } catch(e){ return {airports:seedAirports.map(a=>({...a})),activeAirportId:"yyz",callouts:[],preferences:{...defaults}}; }
  }
  function persist(){ localStorage.setItem(STORAGE_KEY,JSON.stringify(state)); updateDashboard(); }
  function activeAirport(){ return state.airports.find(a=>a.id===state.activeAirportId)||state.airports[0]; }
  function airportByCode(value){
    const v=(value||"").trim().toUpperCase();
    return state.airports.find(a=>a.code.toUpperCase()===v) || state.airports.find(a=>a.name.toLowerCase()===String(value).trim().toLowerCase());
  }
  function airportLabel(value){
    const a=airportByCode(value);
    return a ? `${a.name} (${a.code})` : (value||"").trim();
  }
  function showToast(message,error=false){
    const node=document.createElement("div");node.className="toast"+(error?" error":"");node.textContent=message;$("toastRegion").appendChild(node);setTimeout(()=>node.remove(),2800);
  }
  function go(page){
    document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${page}`));
    document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
    const labels={dashboard:"Overview",new:"New callout",history:"Callout history",airports:"Airports",settings:"Preferences"};
    $("breadcrumbTitle").textContent=labels[page]||"Overview";
    $("sidebar").classList.remove("open");
    if(page==="history")renderHistory();
    if(page==="airports")renderAirports();
    if(page==="dashboard")updateDashboard();
    window.scrollTo({top:0,behavior:"smooth"});
  }
  document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();go(b.dataset.page)}));
  document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
  $("mobileMenu").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
  $("topSettings").addEventListener("click",()=>go("settings"));

  function renderAirportSelects(){
    const active=activeAirport();
    const options=state.airports.map(a=>`<option value="${escapeAttr(a.id)}">${escapeHTML(a.code)} — ${escapeHTML(a.city||a.name)}</option>`).join("");
    $("activeAirportSelect").innerHTML=options;$("activeAirportSelect").value=active.id;
    $("flightAirport").innerHTML=options;$("flightAirport").value=active.id;
    $("historyAirport").innerHTML='<option value="all">All airports</option>'+state.airports.map(a=>`<option value="${escapeAttr(a.code)}">${escapeHTML(a.code)} — ${escapeHTML(a.city||a.name)}</option>`).join("");
    const dl=[...state.airports].map(a=>`<option value="${escapeAttr(a.code)}">${escapeHTML(a.name)} — ${escapeHTML(a.city||"")}</option>`).join("");
    $("airportOptions").innerHTML=dl;
    $("dashboardAirportName").textContent=active.name;$("dashboardAirportMeta").textContent=[active.code,active.city,active.country].filter(Boolean).join(" · ");$("dashboardAirportCode").textContent=active.code;
    $("statAirports").textContent=state.airports.length;
  }
  function setActiveAirport(id){
    if(!state.airports.some(a=>a.id===id))return;
    state.activeAirportId=id;persist();renderAirportSelects();
    $("flightAirport").value=id;applyOperatingAirport();showToast(`Active airport set to ${activeAirport().code}`);
  }
  $("activeAirportSelect").addEventListener("change",e=>setActiveAirport(e.target.value));
  $("flightAirport").addEventListener("change",e=>applyOperatingAirport());

  function applyOperatingAirport(){
    const airport=state.airports.find(a=>a.id===$("flightAirport").value)||activeAirport();
    const field=currentMovement==="arrival"?$("destination"):$("origin");
    const other=currentMovement==="arrival"?$("origin"):$("destination");
    const old=field.dataset.autoValue;
    if(!field.value || field.value===old || field.value===airport.code || field.value===airportLabel(airport.code)){
      field.value=airport.code;field.dataset.autoValue=airport.code;
    }
    if(airport.runways && !$("runway").value){$("runway").placeholder=`Available: ${airport.runways}`;}
  }
  document.querySelectorAll(".movement-option").forEach(b=>b.addEventListener("click",()=>{
    currentMovement=b.dataset.movement;
    document.querySelectorAll(".movement-option").forEach(x=>x.classList.toggle("selected",x===b));
    applyOperatingAirport();renderPreview();
  }));
  function fillSuggestions(){
    $("airlineOptions").innerHTML=airlines.map(x=>`<option value="${escapeAttr(x)}"></option>`).join("");
    $("aircraftOptions").innerHTML=aircraft.map(x=>`<option value="${escapeAttr(x)}"></option>`).join("");
  }
  function getForm(){
    return {movement:currentMovement,stationId:$("flightAirport").value,airline:$("airline").value.trim(),flightNumber:$("flightNumber").value.trim(),aircraft:$("aircraft").value.trim(),registration:$("registration").value.trim().toUpperCase(),origin:$("origin").value.trim(),destination:$("destination").value.trim(),runway:$("runway").value.trim(),time:$("flightTime").value,notes:$("notes").value.trim()};
  }
  function validateForm(f){
    const missing=[];if(!f.airline)missing.push("airline");if(!f.flightNumber)missing.push("flight number");if(!f.aircraft)missing.push("aircraft");if(!f.origin)missing.push("origin");if(!f.destination)missing.push("destination");
    if(missing.length){showToast(`Please enter: ${missing.join(", ")}.`,true);return false;}return true;
  }
  function headingFor(m){return m==="arrival"?state.preferences.arrivalLabel:state.preferences.departureLabel;}
  function makeOutput(f){
    const station=state.airports.find(a=>a.id===f.stationId)||activeAirport();
    const lines=[`${headingFor(f.movement)} | ${f.airline} ${f.flightNumber}`,state.preferences.separatorText,`✈️ Aircraft: ${f.aircraft}`];
    if(f.registration)lines.push(`🛩️ Registration: ${f.registration}`);
    lines.push(`📍 From: ${airportLabel(f.origin)}`,`➡️ To: ${airportLabel(f.destination)}`);
    if(f.runway)lines.push(`🛬 Runway: ${f.runway}`);
    if(f.time && state.preferences.dateFormat!=="hidden"){
      const [h,m]=f.time.split(":").map(Number);let time=f.time;
      if(state.preferences.dateFormat==="12h" || state.preferences.dateFormat==="local")time=new Date(2000,0,1,h,m).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"});
      lines.push(`🕒 Time: ${time}`);
    }
    if(f.notes)lines.push(`ℹ️ Info: ${f.notes}`);
    if(state.preferences.customFooter)lines.push("",state.preferences.customFooter);
    return lines.join("\n");
  }
  function renderPreview(){
    const f=getForm();const canPreview=f.airline&&f.flightNumber&&f.aircraft&&f.origin&&f.destination;
    if(!canPreview){$("outputPreview").innerHTML='<div class="empty-preview"><span>✈</span><b>Your callout will appear here</b><small>Complete the required flight details to generate a report.</small></div>';$("copyCallout").disabled=true;$("characterCount").textContent="0 characters";generatedText="";return;}
    generatedText=makeOutput(f);$("outputPreview").textContent=generatedText;$("copyCallout").disabled=false;$("characterCount").textContent=`${generatedText.length} characters`;
  }
  ["airline","flightNumber","aircraft","registration","origin","destination","runway","flightTime","notes"].forEach(id=>$(id).addEventListener("input",renderPreview));
  $("flightAirport").addEventListener("change",renderPreview);
  $("generateCallout").addEventListener("click",()=>{
    const f=getForm();if(!validateForm(f))return;
    const text=makeOutput(f);generatedText=text;$("outputPreview").textContent=text;$("copyCallout").disabled=false;$("characterCount").textContent=`${text.length} characters`;
    const record={id:editingCalloutId||uid(),...f,stationCode:(state.airports.find(a=>a.id===f.stationId)||activeAirport()).code,createdAt:nowISO(),output:text};
    if(editingCalloutId){const i=state.callouts.findIndex(c=>c.id===editingCalloutId);if(i>=0)state.callouts[i]=record;else state.callouts.unshift(record);editingCalloutId=null;}
    else state.callouts.unshift(record);
    state.callouts=state.callouts.slice(0,1000);persist();showToast("Callout saved to history");go("history");
  });
  $("copyCallout").addEventListener("click",async()=>{
    if(!generatedText)return;
    try{await navigator.clipboard.writeText(generatedText);showToast("Callout copied to clipboard");}
    catch(e){const t=document.createElement("textarea");t.value=generatedText;document.body.appendChild(t);t.select();document.execCommand("copy");t.remove();showToast("Callout copied to clipboard");}
  });
  function clearForm(){
    ["airline","flightNumber","aircraft","registration","origin","destination","runway","flightTime","notes"].forEach(id=>$(id).value="");
    editingCalloutId=null;$("formPageTitle").textContent="New callout";applyOperatingAirport();renderPreview();
  }
  $("clearForm").addEventListener("click",clearForm);

  function updateDashboard(){
    const all=state.callouts;$("statTotal").textContent=all.length;$("statArrivals").textContent=all.filter(c=>c.movement==="arrival").length;$("statDepartures").textContent=all.filter(c=>c.movement==="departure").length;$("navHistoryCount").textContent=all.length;
    renderAirportSelects();
    const recent=all.slice(0,5);
    $("dashboardRecent").innerHTML=recent.length?recent.map(c=>`<div class="recent-row"><span class="movement-badge ${c.movement}">${c.movement==="arrival"?"↓":"↑"}</span><div class="recent-main"><b>${escapeHTML(c.airline)} ${escapeHTML(c.flightNumber)}</b><small>${escapeHTML(c.aircraft)}</small></div><div class="recent-route"><b>${escapeHTML(c.origin)} → ${escapeHTML(c.destination)}</b><small>${escapeHTML(c.stationCode||"")}</small></div><span class="recent-time">${formatDate(c.createdAt)}</span></div>`).join(""):'<div class="empty-state"><b>No callouts yet</b>Your saved flight reports will appear here.</div>';
  }
  function renderHistory(){
    const q=$("historySearch").value.toLowerCase(),movement=$("historyMovement").value,airport=$("historyAirport").value;
    const records=state.callouts.filter(c=>{
      const hay=[c.airline,c.flightNumber,c.aircraft,c.origin,c.destination,c.stationCode,c.registration].join(" ").toLowerCase();
      return (!q||hay.includes(q))&&(movement==="all"||c.movement===movement)&&(airport==="all"||c.stationCode===airport);
    });
    $("historyRows").innerHTML=records.length?records.map(c=>`<tr><td><span class="movement-badge ${c.movement}">${c.movement==="arrival"?"↓":"↑"}</span></td><td><strong>${escapeHTML(c.airline)} ${escapeHTML(c.flightNumber)}</strong>${c.registration?`<small>${escapeHTML(c.registration)}</small>`:""}</td><td>${escapeHTML(c.origin)} → ${escapeHTML(c.destination)}</td><td>${escapeHTML(c.aircraft)}</td><td><strong>${escapeHTML(c.stationCode||"—")}</strong></td><td>${formatDate(c.createdAt)}</td><td><div class="table-actions"><button class="mini-action" data-restore="${escapeAttr(c.id)}">Restore</button><button class="mini-action" data-copy="${escapeAttr(c.id)}">Copy</button><button class="mini-action" data-delete="${escapeAttr(c.id)}">×</button></div></td></tr>`).join(""):'<tr><td colspan="7"><div class="empty-state"><b>No matching callouts</b>Try changing your search or filters.</div></td></tr>';
    $("historyResultCount").textContent=`${records.length} report${records.length===1?"":"s"}`;
    $("historyRows").querySelectorAll("[data-restore]").forEach(b=>b.addEventListener("click",()=>restoreCallout(b.dataset.restore)));
    $("historyRows").querySelectorAll("[data-copy]").forEach(b=>b.addEventListener("click",()=>copyRecord(b.dataset.copy)));
    $("historyRows").querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>confirmAction("Delete callout?","This report will be permanently removed from this browser.",()=>{state.callouts=state.callouts.filter(c=>c.id!==b.dataset.delete);persist();renderHistory();showToast("Callout deleted");})));
  }
  ["historySearch","historyMovement","historyAirport"].forEach(id=>$(id).addEventListener(id==="historySearch"?"input":"change",renderHistory));
  function restoreCallout(id){
    const c=state.callouts.find(x=>x.id===id);if(!c)return;
    currentMovement=c.movement;document.querySelectorAll(".movement-option").forEach(b=>b.classList.toggle("selected",b.dataset.movement===currentMovement));
    $("flightAirport").value=state.airports.some(a=>a.id===c.stationId)?c.stationId:(state.airports.find(a=>a.code===c.stationCode)||activeAirport()).id;
    ["airline","flightNumber","aircraft","registration","origin","destination","runway","flightTime","notes"].forEach(k=>$(k).value=c[k]||"");
    editingCalloutId=c.id;$("formPageTitle").textContent="Edit saved callout";renderPreview();go("new");
  }
  async function copyRecord(id){const c=state.callouts.find(x=>x.id===id);if(!c)return;try{await navigator.clipboard.writeText(c.output||makeOutput(c));showToast("Saved callout copied");}catch(e){showToast("Clipboard access unavailable",true);}}
  $("deleteHistory").addEventListener("click",()=>confirmAction("Clear all history?","This permanently deletes all saved callouts from this browser.",()=>{state.callouts=[];persist();renderHistory();showToast("History cleared");}));
  $("exportHistory").addEventListener("click",()=>{
    const headers=["Movement","Airline","Flight number","Aircraft","Registration","Origin","Destination","Station","Runway","Time","Notes","Created"];
    const rows=state.callouts.map(c=>[c.movement,c.airline,c.flightNumber,c.aircraft,c.registration,c.origin,c.destination,c.stationCode,c.runway,c.time,c.notes,c.createdAt]);
    downloadFile("flight-callout-history.csv",[headers,...rows].map(r=>r.map(csvCell).join(",")).join("\n"),"text/csv");
  });
  function renderAirports(){
    $("airportCount").textContent=`${state.airports.length} airport${state.airports.length===1?"":"s"}`;
    $("airportList").innerHTML=state.airports.map(a=>`<div class="airport-card ${a.id===state.activeAirportId?"active-airport":""}"><div class="airport-code">${escapeHTML(a.code)}</div><div class="airport-card-main"><b>${escapeHTML(a.name)}</b><small>${escapeHTML([a.city,a.country].filter(Boolean).join(", ")||"Location not specified")}${a.id===state.activeAirportId?" · Active station":""}</small></div><div class="airport-card-actions"><button class="mini-action" data-active="${escapeAttr(a.id)}">${a.id===state.activeAirportId?"Active":"Set active"}</button><button class="mini-action" data-edit-airport="${escapeAttr(a.id)}">Edit</button>${state.airports.length>1?`<button class="mini-action" data-remove-airport="${escapeAttr(a.id)}">×</button>`:""}</div></div>`).join("");
    $("airportList").querySelectorAll("[data-active]").forEach(b=>b.addEventListener("click",()=>{setActiveAirport(b.dataset.active);renderAirports();}));
    $("airportList").querySelectorAll("[data-edit-airport]").forEach(b=>b.addEventListener("click",()=>editAirport(b.dataset.editAirport)));
    $("airportList").querySelectorAll("[data-remove-airport]").forEach(b=>b.addEventListener("click",()=>removeAirport(b.dataset.removeAirport)));
  }
  function resetAirportForm(){
    $("airportForm").reset();$("airportId").value="";$("airportEditorTitle").textContent="Airport profile";
  }
  function editAirport(id){
    const a=state.airports.find(x=>x.id===id);if(!a)return;
    $("airportId").value=a.id;$("airportCode").value=a.code;$("airportName").value=a.name;$("airportCity").value=a.city||"";$("airportCountry").value=a.country||"";$("airportRunways").value=a.runways||"";$("airportNotes").value=a.notes||"";$("airportMakeActive").checked=a.id===state.activeAirportId;$("airportEditorTitle").textContent=`Edit ${a.code}`;
    $("airportCode").focus();
  }
  function removeAirport(id){
    const a=state.airports.find(x=>x.id===id);if(!a)return;
    confirmAction(`Remove ${a.code}?`,"Saved callouts will remain in history, but this airport profile will be removed.",()=>{
      state.airports=state.airports.filter(x=>x.id!==id);if(state.activeAirportId===id)state.activeAirportId=state.airports[0].id;persist();renderAirportSelects();renderAirports();showToast(`${a.code} removed`);
    });
  }
  $("addAirport").addEventListener("click",()=>{resetAirportForm();$("airportCode").focus();});
  $("cancelAirportEdit").addEventListener("click",resetAirportForm);
  $("airportForm").addEventListener("submit",e=>{
    e.preventDefault();const code=$("airportCode").value.trim().toUpperCase(),id=$("airportId").value||uid();
    if(!/^[A-Z0-9]{3,4}$/.test(code)){showToast("Enter a valid 3- or 4-character airport code.",true);return;}
    if(state.airports.some(a=>a.code===code&&a.id!==id)){showToast("That airport code already exists.",true);return;}
    const a={id,code,name:$("airportName").value.trim(),city:$("airportCity").value.trim(),country:$("airportCountry").value.trim(),runways:$("airportRunways").value.trim(),notes:$("airportNotes").value.trim()};
    if(!a.name){showToast("Enter the airport name.",true);return;}
    const index=state.airports.findIndex(x=>x.id===id);if(index>=0)state.airports[index]=a;else state.airports.push(a);
    if($("airportMakeActive").checked||state.airports.length===1)state.activeAirportId=id;
    persist();renderAirportSelects();renderAirports();resetAirportForm();showToast(`${code} saved`);
  });
  function loadSettings(){
    const p=state.preferences;$("arrivalLabel").value=p.arrivalLabel;$("departureLabel").value=p.departureLabel;$("separatorText").value=p.separatorText;$("customFooter").value=p.customFooter;$("dateFormat").value=p.dateFormat;
  }
  $("saveSettings").addEventListener("click",()=>{
    state.preferences={arrivalLabel:$("arrivalLabel").value.trim()||defaults.arrivalLabel,departureLabel:$("departureLabel").value.trim()||defaults.departureLabel,separatorText:$("separatorText").value.trim()||defaults.separatorText,customFooter:$("customFooter").value.trim(),dateFormat:$("dateFormat").value};
    persist();renderPreview();showToast("Preferences saved");
  });
  $("resetSettings").addEventListener("click",()=>{state.preferences={...defaults};loadSettings();persist();renderPreview();showToast("Default preferences restored");});
  $("backupData").addEventListener("click",()=>downloadFile(`flight-ops-backup-${new Date().toISOString().slice(0,10)}.json`,JSON.stringify(state,null,2),"application/json"));
  $("restoreData").addEventListener("change",async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      const imported=JSON.parse(await file.text());
      if(!Array.isArray(imported.airports)||!Array.isArray(imported.callouts)||!imported.preferences)throw new Error("Invalid backup");
      confirmAction("Restore workspace backup?","This replaces the airports, callout history and preferences currently saved in this browser.",()=>{
        state={airports:imported.airports,activeAirportId:imported.activeAirportId||imported.airports[0]?.id,callouts:imported.callouts,preferences:{...defaults,...imported.preferences}};
        persist();renderAirportSelects();renderAirports();loadSettings();renderHistory();showToast("Workspace backup restored");
      });
    }catch(err){showToast("That file is not a valid Flight Ops backup.",true);}
    e.target.value="";
  });
  function confirmAction(title,message,action){
    $("confirmTitle").textContent=title;$("confirmMessage").textContent=message;
    const dialog=$("confirmDialog");dialog.showModal();
    $("confirmCancel").onclick=()=>dialog.close();
    $("confirmAccept").onclick=()=>{dialog.close();action();};
  }
  function formatDate(value){if(!value)return"—";const d=new Date(value);return d.toLocaleDateString([],{month:"short",day:"numeric"})+" · "+d.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});}
  function escapeHTML(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function escapeAttr(s){return escapeHTML(s).replace(/`/g,"&#96;");}
  function csvCell(v){return `"${String(v??"").replace(/"/g,'""')}"`;}
  function downloadFile(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);showToast("Download started");}

  function init(){
    fillSuggestions();renderAirportSelects();loadSettings();updateDashboard();renderAirports();applyOperatingAirport();
    if("serviceWorker" in navigator && location.protocol!=="file:"){navigator.serviceWorker.register("./service-worker.js").catch(()=>{});}
    renderPreview();
  }
  init();
})();
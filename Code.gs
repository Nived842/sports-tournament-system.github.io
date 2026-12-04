/*
 * SPORTSHUB BACKEND
 * Google Sheets tabs are created automatically by setup().
 * Deploy as Web app: Execute as Me; access: Anyone.
 * IMPORTANT: This starter is a college-project prototype. Add real server-side
 * authentication, rate limiting and access controls before using real personal data.
 */
const SHEET_NAMES = ["Players","Teams","Fixtures","Certificates"];
const HEADERS = {
  Players:["id","name","age","gender","event","team","contact","createdAt"],
  Teams:["id","name","coach","sport","createdAt"],
  Fixtures:["id","home","away","datetime","venue","score","status","createdAt"],
  Certificates:["id","name","achievement","tournament","position","date","createdAt"]
};
function setup(){
  const ss=SpreadsheetApp.getActiveSpreadsheet();
  SHEET_NAMES.forEach(name=>{
    let sh=ss.getSheetByName(name);if(!sh)sh=ss.insertSheet(name);
    if(sh.getLastRow()===0)sh.appendRow(HEADERS[name]);
    sh.setFrozenRows(1);
  });
  return "Setup complete";
}
function doGet(e){
  const action=(e.parameter.action||"").trim();
  let result;
  try{
    if(action==="getDashboard") result={ok:true,data:getDashboard()};
    else if(action==="verifyCertificate") result={ok:true,data:verifyCertificate(e.parameter.id)};
    else result={ok:false,error:"Unknown GET action"};
  }catch(err){result={ok:false,error:String(err)};}
  const callback=e.parameter.callback;
  const output=callback ? callback+"("+JSON.stringify(result)+");" : JSON.stringify(result);
  return ContentService.createTextOutput(output).setMimeType(callback?ContentService.MimeType.JAVASCRIPT:ContentService.MimeType.JSON);
}
function doPost(e){
  let result={ok:false,error:"Invalid request"};
  try{
    const body=JSON.parse(e.postData.contents||"{}");
    const action=body.action;
    if(action==="addPlayer") result=addRecord("Players",body,["id","name","age","gender","event","team","contact"]);
    else if(action==="addTeam") result=addRecord("Teams",body,["id","name","coach","sport"]);
    else if(action==="addFixture") result=addRecord("Fixtures",body,["id","home","away","datetime","venue"]);
    else if(action==="addCertificate") result=addRecord("Certificates",body,["id","name","achievement","tournament","position","date"]);
    else if(action==="updateScore") result=updateScore(body.id,body.score);
    else if(action==="deletePlayer") result=deleteById("Players",body.id);
    else result={ok:false,error:"Unknown POST action"};
  }catch(err){result={ok:false,error:String(err)};}
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
function getSheet(name){const sh=SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);if(!sh)throw new Error("Missing sheet: "+name);return sh;}
function rows(name){
  const values=getSheet(name).getDataRange().getValues();if(values.length<2)return [];
  const headers=values[0].map(String);
  return values.slice(1).filter(r=>r.some(v=>v!=="")).map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i] instanceof Date?r[i].toISOString():r[i]])));
}
function getDashboard(){return {players:rows("Players"),teams:rows("Teams"),fixtures:rows("Fixtures"),certificates:rows("Certificates")};}
function addRecord(sheetName,body,fields){
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const sh=getSheet(sheetName);const record=fields.map(k=>body[k]===undefined?"":body[k]);
    record.push(new Date());sh.appendRow(record);return {ok:true,message:"Saved"};
  }finally{lock.releaseLock();}
}
function findRowById(sheetName,id){
  const sh=getSheet(sheetName);const values=sh.getDataRange().getValues();
  for(let i=1;i<values.length;i++)if(String(values[i][0])===String(id))return i+1;
  return -1;
}
function updateScore(id,score){
  if(!id||!score)throw new Error("Fixture ID and score are required");
  const sh=getSheet("Fixtures"),row=findRowById("Fixtures",id);if(row<0)throw new Error("Fixture not found");
  sh.getRange(row,6).setValue(score);sh.getRange(row,7).setValue("Completed");return {ok:true};
}
function deleteById(sheetName,id){
  const row=findRowById(sheetName,id);if(row<0)throw new Error("Record not found");
  getSheet(sheetName).deleteRow(row);return {ok:true};
}
function verifyCertificate(id){
  const cert=rows("Certificates").find(c=>String(c.id)===String(id));
  return cert?{valid:true,name:cert.name,achievement:cert.achievement,position:cert.position,date:cert.date}:{valid:false};
}

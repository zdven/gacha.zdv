const {randomInt}=require("node:crypto");
let cached=null;
function failure(code,message){return Object.assign(new Error(message),{code})}
function config(){
  if(!process.env.TEXTBEE_API_KEY||!process.env.TEXTBEE_NUMBERS)throw failure("CONFIG_REQUIRED","Tetapkan TEXTBEE_API_KEY dan TEXTBEE_NUMBERS pada server.");
  let entries;try{entries=JSON.parse(process.env.TEXTBEE_NUMBERS)}catch{throw failure("CONFIG_INVALID","Format TEXTBEE_NUMBERS mesti JSON.")}
  if(!Array.isArray(entries)||!entries.length||entries.some(x=>!x||!(/^[A-Z]{2}$/.test(x.country))||!(/^\+\d{7,15}$/.test(x.number))||typeof x.deviceId!=="string"||!x.deviceId||!Number.isInteger(x.simSlotIndex)||x.simSlotIndex<0))throw failure("CONFIG_INVALID","Daftar negara, nombor E.164, ID peranti dan slot SIM.");
  return entries;
}
async function devices(){
  if(cached&&Date.now()-cached.time<30000)return cached.data;
  const response=await fetch("https://api.textbee.dev/api/v1/gateway/devices",{headers:{"x-api-key":process.env.TEXTBEE_API_KEY,Accept:"application/json"},signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw failure("UPSTREAM_HTTP","Textbee HTTP "+response.status);
  const body=await response.json();
  if(!Array.isArray(body?.data))throw failure("UPSTREAM_SCHEMA","Respons Textbee tidak sah.");
  cached={time:Date.now(),data:body.data};return body.data;
}
module.exports=async(req,res)=>{
  const send=(status,data)=>{res.statusCode=status;res.setHeader("Content-Type","application/json; charset=utf-8");res.setHeader("Cache-Control","no-store");res.end(JSON.stringify(data))};
  const remote=req.socket?.remoteAddress;
  if(process.env.VERCEL||!["127.0.0.1","::1","::ffff:127.0.0.1"].includes(remote)||!(/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(req.headers?.host||""))||req.headers?.["sec-fetch-site"]==="cross-site")return send(403,{error:"Akses tempatan sahaja."});
  if(req.method!=="GET")return send(405,{error:"Method tidak dibenarkan."});
  const id=new URL(req.url,"http://localhost").searchParams.get("country");
  if(id!==null&&!/^[A-Z]{2}$/.test(id))return send(400,{error:"Kod negara tidak sah."});
  try{
    const entries=config(),list=await devices();
    const pool=entries.filter(entry=>list.some(d=>{const age=Date.now()-Date.parse(d.lastHeartbeat||"");return d._id===entry.deviceId&&d.enabled===true&&d.receiveSMSEnabled===true&&Number.isFinite(age)&&age>=0&&age<Math.max(120000,2*(Number(d.heartbeatIntervalMinutes)||30)*60000)&&Array.isArray(d.simInfo?.sims)&&d.simInfo.sims.some(s=>s.simSlotIndex===entry.simSlotIndex&&s.serviceState==="IN_SERVICE")}));
    if(id===null)return send(200,{countries:[...new Set(pool.map(x=>x.country))],provider:"textbee"});
    const eligible=pool.filter(x=>x.country===id);
    if(!eligible.length)return send(404,{error:"Tiada SIM berdaftar yang aktif untuk negara ini."});
    return send(200,{country:id,number:eligible[randomInt(eligible.length)].number,shared:false,provider:"textbee"});
  }catch(e){const code=e.code||e.cause?.code||e.name||"UNKNOWN";const msg=String(code).startsWith("CONFIG_")||String(code).startsWith("UPSTREAM_")?e.message:"Textbee tidak dapat dihubungi ("+code+").";console.error("[XZSYNC] Textbee:",code);return send(503,{error:msg,code})}
};

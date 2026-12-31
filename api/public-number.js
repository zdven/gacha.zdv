const {randomInt}=require("node:crypto");
const countries={"US":"USA","GB":"UK","AU":"Australia","AT":"Austria","AZ":"Azerbaijan","BE":"Belgium","BG":"Bulgaria","BR":"Brazil","BA":"BosniaAndHerzegovina","CA":"Canada","CN":"China","HR":"Croatia","CY":"Cyprus","CZ":"CzechRepublic","DK":"Denmark","EE":"Estonia","FI":"Finland","FR":"France","DE":"Germany","GE":"Georgia","GR":"Greece","HU":"Hungary","HK":"HongKong","IN":"India","ID":"Indonesia","IE":"Ireland","IL":"Israel","IT":"Italy","CI":"IvoryCoast","JP":"Japan","KZ":"Kazakhstan","KE":"Kenya","KR":"SouthKorea","LV":"Latvia","LY":"Libya","LT":"Lithuania","MO":"Macao","MY":"Malaysia","MU":"Mauritius","MX":"Mexico","MD":"Moldova","MA":"Morocco","MM":"Myanmar","NL":"Netherlands","NZ":"NewZealand","NG":"Nigeria","NO":"Norway","PH":"Philippines","PL":"Poland","PT":"Portugal","PR":"PuertoRico","RO":"Romania","RS":"Serbia","ZA":"SouthAfrica","ES":"Spain","SG":"Singapore","LK":"SriLanka","SE":"Sweden","SI":"Slovenia","SK":"Slovakia","CH":"Switzerland","TW":"Taiwan","TH":"Thailand","TL":"TimorLeste","PK":"Pakistan","UA":"Ukraine","UZ":"Uzbekistan","VN":"Vietnam","ZW":"Zimbabwe"};
const base=(process.env.SHELEX_API_BASE||"https://otp-api.shelex.dev/api").replace(/\/+$/,"");
async function upstream(path){
  const res=await fetch(base+path,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Object.assign(new Error("Upstream HTTP "+res.status),{code:"UPSTREAM_HTTP",status:res.status});
  try{return await res.json()}catch{throw Object.assign(new Error("Invalid JSON"),{code:"UPSTREAM_JSON"})}
}
module.exports=async(req,res)=>{
  const send=(status,data)=>{res.statusCode=status;res.setHeader("Content-Type","application/json; charset=utf-8");res.setHeader("Cache-Control","no-store");res.end(JSON.stringify(data))};
  if(req.method!=="GET")return send(405,{error:"Method tidak dibenarkan"});
  const id=new URL(req.url,"http://localhost").searchParams.get("country");
  try{
    if(id===null){
      const data=await upstream("/countries");
      if(!Array.isArray(data))throw Object.assign(new Error("Invalid countries"),{code:"UPSTREAM_SCHEMA"});
      const names=new Set(data.filter(c=>typeof c.country==="string"&&c.count>0).map(c=>c.country));
      return send(200,{countries:Object.keys(countries).filter(code=>names.has(countries[code]))});
    }
    if(!/^[A-Z]{2}$/.test(id)||!Object.hasOwn(countries,id))return send(404,{error:"Negara tidak disokong oleh penyedia"});
    const data=await upstream("/list/"+encodeURIComponent(countries[id]));
    if(!Array.isArray(data?.phones))throw Object.assign(new Error("Invalid phone list"),{code:"UPSTREAM_SCHEMA"});
    const numbers=[...new Set(data.phones.map(p=>String(p.value||"").replace(/[\s()+-]/g,"")).filter(v=>/^\d{7,15}$/.test(v)))];
    if(!numbers.length)return send(404,{error:"Tiada stok nombor awam untuk negara ini"});
    return send(200,{country:id,number:"+"+numbers[randomInt(numbers.length)],shared:true});
  }catch(err){
    const cause=err?.cause?.code||err?.code||err?.name;
    let code="UPSTREAM_UNAVAILABLE",detail="Sambungan penyedia gagal.";
    if(["ENOTFOUND","EAI_AGAIN"].includes(cause)){code="UPSTREAM_DNS";detail="DNS penyedia tidak dapat ditemui."}
    else if(["TimeoutError","AbortError","ETIMEDOUT","UND_ERR_CONNECT_TIMEOUT","UND_ERR_HEADERS_TIMEOUT","UND_ERR_BODY_TIMEOUT"].includes(cause)){code="UPSTREAM_TIMEOUT";detail="Sambungan penyedia melebihi had masa."}
    else if(cause==="UPSTREAM_HTTP"){code=cause;detail="Penyedia membalas HTTP "+err.status+"."}
    else if(cause==="UPSTREAM_JSON"||cause==="UPSTREAM_SCHEMA"){code=cause;detail="Format respons penyedia tidak sah."}
    else if(["ECONNREFUSED","ECONNRESET","ENETUNREACH","EHOSTUNREACH"].includes(cause)){code="UPSTREAM_NETWORK";detail="Sambungan rangkaian penyedia gagal."}
    console.error("[XZSYNC] provider:",code,"cause:",cause||"unknown");
    return send(503,{error:detail+" ("+code+")",code});
  }
};

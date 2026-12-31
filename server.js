const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const api=require("./api/public-number");
const files={"/":"index.html","/index.html":"index.html","/hero-art.svg":"hero-art.svg","/hero-mobile.webp":"hero-mobile.webp","/hero-desktop.webp":"hero-desktop.webp"};
const types={".html":"text/html; charset=utf-8",".svg":"image/svg+xml",".webp":"image/webp"};
http.createServer((req,res)=>{const p=new URL(req.url,"http://localhost").pathname;if(p==="/api/public-number")return api(req,res);const file=files[p];if(!file||!["GET","HEAD"].includes(req.method)){res.writeHead(404);return res.end("Not found")}fs.readFile(path.join(__dirname,file),(err,data)=>{if(err){res.writeHead(404);return res.end("Not found")}res.writeHead(200,{"Content-Type":types[path.extname(file)],"X-Content-Type-Options":"nosniff"});res.end(req.method==="HEAD"?undefined:data)})}).listen(Number(process.env.PORT||3000),"127.0.0.1",()=>console.log("XZSYNC: http://localhost:"+(process.env.PORT||3000)));

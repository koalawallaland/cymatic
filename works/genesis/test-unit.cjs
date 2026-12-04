const fs=require("node:fs"), vm=require("node:vm"), assert=require("node:assert/strict"), zlib=require("node:zlib"), path=require("node:path");
const root=__dirname;
class Elem {
 constructor(tag="div"){this.tagName=tag;this.children=[];this.style={};this.value="";this.files=[];this.textContent="";this.events={};this.selectedIndex=0;this.disabled=false}
 append(...elems){this.children.push(...elems)}
 replaceChildren(...elems){this.children=[...elems];this.textContent=""}
 addEventListener(e,fn){this.events[e]=fn}
 click(){if(this.onclick)this.onclick()}
 get innerText(){return this.textContent+" "+this.children.map(e=>e.innerText||"").join(" ")}
}
function dom(){const map=new Map();const get=id=>{if(!map.has(id))map.set(id,new Elem());return map.get(id)};return {get,document:{getElementById:get,createElement:t=>new Elem(t)}}}
(async()=>{
 const a=dom();const pilot=JSON.parse(fs.readFileSync(path.join(root,"pilot.json"),"utf8"));a.get("subset").value="all_cells";a.get("geneSelect").value="GJA1";
 const ctx=vm.createContext({document:a.document,fetch:async()=>({ok:true,json:async()=>pilot}),setTimeout,URL,Blob});
 vm.runInContext(fs.readFileSync(path.join(root,"app.js"),"utf8"),ctx);await new Promise(r=>setTimeout(r,10));
 assert.equal(a.get("results").children.length,8);assert.equal(a.get("chart").children.length,8);assert.equal(a.get("atlas").children.length,8);assert.match(a.get("geneDetail").innerText,/Connexin 43/);
 a.get("subset").value="depth_sensitivity";a.get("subset").events.change();assert.match(a.get("chartNote").textContent,/1053 cells/);
 a.get("geneSelect").value="GJB2";a.get("geneSelect").events.change();assert.match(a.get("geneDetail").innerText,/Connexin 26/);
 a.get("sample").onclick();a.get("score").onclick();assert.match(a.get("scoreOut").innerText,/SYNTHETIC DEMONSTRATION/);assert.match(a.get("scoreOut").innerText,/RMSE: 0.26/);
 a.get("pred").value="gene,observed,predicted,baseline\na,1,1,0\na,2,2,0";a.get("score").onclick();assert.match(a.get("scoreOut").textContent,/Duplicate gene/);
 const b=dom();const html=fs.readFileSync(path.join(root,"private-genome.html"),"utf8");assert.match(html,/connect-src 'none'/);
 const code=html.split("<script>")[1].split("</script>")[0];const context=vm.createContext({document:b.document,window:{DecompressionStream},DecompressionStream,TextDecoder,setTimeout,File,console,fetch:()=>{throw Error("Unexpected network request")}});vm.runInContext(code,context);
 const vcf="##fileformat=VCFv4.2\n#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\tFORMAT\tS\n7\t123\trs123\tA\tG\t100\tPASS\t.\tGT\t0/1\n";b.get("file").files=[new File([zlib.gzipSync(vcf)],"test.vcf.gz")];b.get("target").value="rs123";await b.get("run").onclick();assert.match(b.get("status").textContent,/Scan complete/);assert.match(b.get("output").textContent,/GT 0\/1/);
 b.get("clear").onclick();assert.equal(b.get("output").textContent,"No data loaded.");
 b.get("file").files=[new File(["# header\nrs456\t1\t1234\tAG\n"],"fixture.txt")];b.get("target").value="1:1234";await b.get("run").onclick();assert.match(b.get("output").textContent,/Genotype AG/);
 b.get("file").files=[new File([vcf.replace("\tS\n","\tS\tT\n").replace("0/1\n","0/1\t1/1\n")],"multi.vcf")];b.get("target").value="rs123";await b.get("run").onclick();assert.match(b.get("output").textContent,/VCF sample count from header: 2/);assert.doesNotMatch(b.get("output").textContent,/GT 0\/1/);
 console.log("PASS: DOM-mocked chart/table/subset/details, prediction scoring and invalid inputs; private gzip VCF, 23andMe, multi-sample genotype suppression and clear; no network API used. Not a browser rendering test.");
})().catch(e=>{console.error(e);process.exitCode=1});

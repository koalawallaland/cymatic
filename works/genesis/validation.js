"use strict";
(()=>{
const get=id=>document.getElementById(id);
const el=(tag,value,cls)=>{const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e};
const f=x=>Number(x).toFixed(3);
const signed=x=>(x>0?"+":"")+f(x);
let dataset;
function current(){return dataset.groups[get("vGroup").value]}
function detail(){
 const r=current().genes.find(r=>r.gene===get("vGene").value);
 if(!r)return;
 const out=get("vTrajectory");out.replaceChildren();
 const max=Math.max(0.1,...r.paired_delta_by_day.map(Math.abs));
 dataset.days.forEach((d,i)=>{
  const x=r.paired_delta_by_day[i],row=el("div","","vbar"),track=el("div","","track"),
        bar=el("div","","fill"+(x<0?" neg":""));
  const width=Math.abs(x)/max*50;
  bar.style.width=width+"%";bar.style.left=(x<0?50-width:50)+"%";
  track.append(bar);row.append(el("span",d===0?"Intact":"Day "+d),track,el("span",signed(x),"barval"));out.append(row);
 });
 get("vDetail").textContent="Day 1: "+r.positive_pairs+" ↑ / "+r.negative_pairs+" ↓; leave-one-pair-out Δ "+signed(r.leave_one_out_range[0])+" to "+signed(r.leave_one_out_range[1])+"; q = "+f(r.q)+". Summed UMIs (intact / 1 / 7 / 30): "+r.total_umis_by_day.join(" / ")+".";
 const context=dataset.groups.keratinocytes.baseline_expression_matched_context[r.gene],controls=get("vControls");
 controls.replaceChildren(el("p",r.gene+" · baseline "+f(context.baseline_log2cpm1)+"; keratinocytes only."));
 const list=el("ul","");for(const c of context.controls)list.append(el("li",c.gene+" · baseline "+f(c.baseline_log2cpm1)+" · day 1 Δ "+signed(c.day1_delta)));
 controls.append(list,el("p","Contextual comparison only; not matched for function or a formal control experiment.","muted"));
}
function render(){
 const g=current(),tbody=get("vRows");tbody.replaceChildren();
 for(const r of g.genes){
  const row=el("tr","");const concordance=r.sign_agreement===null?"Near zero":r.sign_agreement?"Concordant":"Reversed";
  [r.gene,signed(r.pilot_delta),signed(r.day1_delta),signed(r.paired_delta_by_day[2]),signed(r.paired_delta_by_day[3]),r.positive_pairs+"/"+g.paired_donors,f(r.p),f(r.q),concordance].forEach((v,i)=>row.append(el("td",v,i===8?(r.sign_agreement===true?"vup":r.sign_agreement===false?"vdown":""):"")));
  tbody.append(row);
 }
 get("vStatus").textContent=g.cells_by_day.reduce((a,b)=>a+b,0).toLocaleString("en-US")+" sampled cells across four timepoints · "+g.paired_donors+" paired donors · minimum "+g.minimum_cells_per_donor_timepoint+" cells per donor/timepoint.";
 detail();
}
get("vGroup").addEventListener("change",()=>dataset&&render());
get("vGene").addEventListener("change",()=>dataset&&detail());
get("vCsv").addEventListener("click",()=>{
 if(!dataset)return;
 const csv="gene,pilot_delta,day1_delta,day7_delta,day30_delta,positive_pairs,p,q,sign_agreement\n"+current().genes.map(r=>[r.gene,r.pilot_delta,r.day1_delta,r.paired_delta_by_day[2],r.paired_delta_by_day[3],r.positive_pairs,r.p,r.q,r.sign_agreement??""].join(",")).join("\n")+"\n";
 const a=document.createElement("a"),url=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.href=url;a.download="genesis-001b-"+get("vGroup").value+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
fetch("validation.json").then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()}).then(d=>{
 dataset=d;
 for(const gene of d.panel){const opt=el("option",gene);opt.value=gene;get("vGene").append(opt)}
 get("vGene").value="GJB2";render();
}).catch(e=>get("vStatus").textContent="Data load failed: "+e.message+". Download aggregate JSON above.");
})();

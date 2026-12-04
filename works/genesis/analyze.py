#!/usr/bin/env python3
"""GENESIS pilot 001. Public GEO read counts; donor-level exploratory analysis.
Run: python analyze.py --download --out pilot.json
Requires Python 3.11+ and numpy. No personal genomes or individual-level rows exported.
"""
import argparse, csv, gzip, hashlib, itertools, json, re, urllib.request
from collections import Counter, defaultdict
from pathlib import Path
import numpy as np

BASE = "https://ftp.ncbi.nlm.nih.gov/geo/series/GSE137nnn/GSE137897/"
FILES = {"counts.gz": BASE+"suppl/GSE137897_read.txt.gz",
         "matrix.gz": BASE+"matrix/GSE137897_series_matrix.txt.gz"}
PANEL = ["GJA1","GJB2","KCNJ2","SCN5A","ATP1A1","PIEZO1","YAP1","WNT3A"]
MARKERS = ["KRT5","KRT14","KRT1","KRT10"]
CONDITIONS = {"Skin":"intact", "Acute wound":"acute", "Acute":"acute", "Pressure ulcer":"chronic"}
def digest(p):
    with open(p,"rb") as f: return hashlib.file_digest(f,"sha256").hexdigest()
def bh(p):
    p=np.asarray(p); order=np.argsort(p); q=np.empty(len(p)); q[order]=np.minimum(1,np.minimum.accumulate((p[order]*len(p)/np.arange(1,len(p)+1))[::-1])[::-1]); return q
def signflip(d):
    observed=abs(np.mean(d))
    return float(np.mean([abs(np.mean(d*np.array(s))) >= observed-1e-12 for s in itertools.product([-1,1],repeat=len(d))]))
def rounded(x): return round(float(x),4)
def main():
    ap=argparse.ArgumentParser(); ap.add_argument("--data",type=Path,default=Path("data")); ap.add_argument("--download",action="store_true"); ap.add_argument("--out",type=Path,default=Path("pilot.json")); a=ap.parse_args()
    a.data.mkdir(exist_ok=True,parents=True)
    for name,url in FILES.items():
        p=a.data/name
        if a.download and not p.exists(): urllib.request.urlretrieve(url,p)
        if not p.exists(): raise SystemExit("Missing "+str(p)+"; use --download.")
    with gzip.open(a.data/"matrix.gz","rt") as f: meta=[r for r in csv.reader(f,delimiter="\t") if r]
    titles=next(r[1:] for r in meta if r[0]=="!Sample_title")
    raw=next(r[1:] for r in meta if r[0]=="!Sample_characteristics_ch1" and r[1].startswith("wound type:"))
    conditions=np.array([CONDITIONS[x.split(": ",1)[1]] for x in raw])
    # Prefix is inferred donor code; dataset reports nine individuals, and nine prefixes occur.
    donors=np.array([x.split("_")[0] for x in titles])
    assert all(re.fullmatch(r"(?:H|PU)\d+",x) for x in donors)
    assert len(set(donors))==9 and len(titles)==1170 and len(set(titles))==1170
    sums=np.zeros(len(titles),dtype=np.int64); selected={}; seen=set()
    with gzip.open(a.data/"counts.gz","rt") as f:
        r=csv.reader(f,delimiter="\t"); assert next(r)==titles
        for row in r:
            gene=row[0]; assert gene not in seen and len(row)==len(titles)+1
            seen.add(gene); vals=np.array(row[1:],dtype=np.int64); assert (vals>=0).all()
            sums+=vals
            if gene in PANEL+MARKERS: selected[gene]=vals
    assert set(PANEL+MARKERS)<=selected.keys() and (sums>0).all()
    def analyse(mask):
        groups={}; n_cells={}
        for donor in sorted(set(donors)):
            for condition in ["intact","acute","chronic"]:
                ix=(donors==donor)&(conditions==condition)&mask
                if ix.sum()<10: continue # fixed minimum group size
                n_cells[donor,condition]=int(ix.sum())
                groups[donor,condition]=np.log2(np.array([selected[g][ix].sum() for g in PANEL])*1e6/sums[ix].sum()+1)
        pairs=[d for d in sorted(set(donors)) if (d,"intact") in groups and (d,"acute") in groups]
        normal=[v for (d,c),v in groups.items() if c=="intact" and d.startswith("H")]
        acute=[v for (d,c),v in groups.items() if c=="acute" and d.startswith("H")]
        chronic=[v for (d,c),v in groups.items() if c=="chronic" and d.startswith("PU")]
        assert len(pairs)>=2 and normal and acute and chronic
        deltas=np.array([groups[d,"acute"]-groups[d,"intact"] for d in pairs])
        p=np.array([signflip(deltas[:,i]) for i in range(len(PANEL))]); q=bh(p)
        rows=[]
        for i,g in enumerate(PANEL):
            ds=deltas[:,i]; loo=[np.delete(ds,j).mean() for j in range(len(ds))]
            rows.append(dict(gene=g, normal=rounded(np.mean(normal,axis=0)[i]), acute=rounded(np.mean(acute,axis=0)[i]), chronic=rounded(np.mean(chronic,axis=0)[i]), paired_acute_delta=rounded(ds.mean()), positive_pairs=int((ds>0).sum()), negative_pairs=int((ds<0).sum()), p=rounded(p[i]), q=rounded(q[i]), leave_one_out_min=rounded(min(loo)),leave_one_out_max=rounded(max(loo)),chronic_minus_healthy=rounded(np.mean(chronic,axis=0)[i]-np.mean(normal,axis=0)[i])))
        return dict(cells=int(mask.sum()), paired_donors=len(pairs), healthy_groups=len(normal),acute_groups=len(acute),chronic_groups=len(chronic), eligible_cells_by_condition={c:sum(n for (d,k),n in n_cells.items() if k==c) for c in CONDITIONS.values()}, genes=rows)
    keratin_marker=(np.array([selected[g]>0 for g in MARKERS]).sum(axis=0)>=2)
    result=dict(version="0.1.0",source="GSE137897",source_url="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE137897",files={n:{"url":u,"sha256":digest(a.data/n)} for n,u in FILES.items()},cells=len(titles),gene_rows=len(seen),donor_prefixes=len(set(donors)),condition_counts=dict(Counter(conditions)),qc={"min_mapped_counts":int(sums.min()),"median_mapped_counts":float(np.median(sums)),"max_mapped_counts":int(sums.max()),"unnormalized_label_count":raw.count("wound type: Acute"),"missing_panel_genes":[]},method="Sum reads per donor-condition, normalize by full library totals to CPM, log2(CPM+1), average donor groups equally. Paired acute-intact: exact two-sided sign-flip p (exploratory), BH across eight genes. Chronic minus healthy intact is descriptive only. Sensitive to cell composition and donor identification assumptions.",all_cells=analyse(np.ones(len(titles),dtype=bool)),marker_sensitivity=analyse(keratin_marker), depth_sensitivity=analyse(sums>=np.quantile(sums,0.1)))
    a.out.write_text(json.dumps(result,indent=2,allow_nan=False)+"\n")
    print(json.dumps(result,indent=2))
if __name__=="__main__": main()

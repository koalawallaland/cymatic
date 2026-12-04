#!/usr/bin/env python3
"""Profile deposited cell metadata for independent wound-cohort feasibility; not expression validation."""
import argparse,csv,gzip,hashlib,json,urllib.request
from collections import Counter,defaultdict
from pathlib import Path
URL="https://ftp.ncbi.nlm.nih.gov/geo/series/GSE241nnn/GSE241132/suppl/GSE241132_cell_metadata.txt.gz"
ap=argparse.ArgumentParser();ap.add_argument("--input",type=Path,default=Path("data/validation_metadata.gz"));ap.add_argument("--out",type=Path,default=Path("validation-preflight.json"));ap.add_argument("--download",action="store_true");a=ap.parse_args()
if a.download and not a.input.exists():
 a.input.parent.mkdir(parents=True,exist_ok=True);urllib.request.urlretrieve(URL,a.input)
with gzip.open(a.input,"rt") as f:
 rows=csv.DictReader(f,delimiter="\t");counts=defaultdict(Counter);seen=set()
 for row in rows:
  assert row["Doublet"]=="Singlet"
  key=row["orig.ident"],row["barcode"];assert key not in seen;seen.add(key)
  counts[(row["Patient"],row["Condition"])][row["newMainCellTypes"]]+=1
conditions=["Skin","Wound1","Wound7","Wound30"]
donors=sorted({p for p,c in counts})
assert len(donors)==3 and set(counts)=={(d,c) for d in donors for c in conditions}
types=sorted({t for group in counts.values() for t in group})
summary=[]
for c in conditions:
 for t in types:
  vals=[counts[(d,c)][t]/sum(counts[(d,c)].values()) for d in donors]
  summary.append({"condition":c,"cell_type":t,"cells":sum(counts[(d,c)][t] for d in donors),"donor_mean_fraction":round(sum(vals)/len(vals),5),"donors_detected":sum(v>0 for v in vals)})
with open(a.input,"rb") as f: checksum=hashlib.file_digest(f,"sha256").hexdigest()
out={"source":"GSE241132","url":URL,"sha256":checksum,"cell_count":len(seen),"donors":len(donors),"timepoints":conditions,"paired_donors_all_timepoints":3,"keratinocytes":sum(x["cells"] for x in summary if x["cell_type"]=="Keratinocyte"),"cell_type_count":len(types),"rows":summary,"limits":"Author-provided cell labels and dataset sampling proportions, not tissue composition or gene expression validation. No individual age, sex, barcode or donor metadata exported."}
a.out.write_text(json.dumps(out,indent=2)+"\n")
print(json.dumps({k:v for k,v in out.items() if k!="rows"},indent=2));print([r for r in summary if r["cell_type"]=="Keratinocyte"])

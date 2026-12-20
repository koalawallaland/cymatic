#!/usr/bin/env python3
"""Study 001B: paired independent-cohort descriptive gene-expression validation.

Primary: annotated keratinocytes, acute day 1 minus intact, 8 frozen candidates.
Secondary: day 7/30 trajectory, all annotated singlets, Bas-I and Spi-I/Spi-II.
Five closest baseline-expression-matched nonpanel symbols per gene, without
replacement, are descriptive context, not assumed negatives or an empirical p.
No individual metadata, barcodes or counts are published.
"""
import argparse, csv, gzip, hashlib, itertools, json, urllib.request, zipfile
from collections import defaultdict
from pathlib import Path
import numpy as np
import scipy
from scipy.io import mmread

PANEL = ('GJA1','GJB2','KCNJ2','SCN5A','ATP1A1','PIEZO1','YAP1','WNT3A')
DAYS = (0,1,7,30)
CONDITIONS = dict(zip(DAYS,('Skin','Wound1','Wound7','Wound30')))
DONORS = ('PWH26','PWH27','PWH28')
SAMPLE_ROWS = [
 (7717079,26,0,51157062),(7717080,26,1,64868661),
 (7717081,26,7,66276766),(7717082,26,30,41861347),
 (7717083,27,0,42377414),(7717084,27,1,83361013),
 (7717085,27,7,92028725),(7717086,27,30,75711938),
 (7717087,28,0,49292125),(7717088,28,1,68331389),
 (7717089,28,7,75283055),(7717090,28,30,65341983)]
META_URL = 'https://ftp.ncbi.nlm.nih.gov/geo/series/GSE241nnn/GSE241132/suppl/GSE241132_cell_metadata.txt.gz'
GROUPS = ('keratinocytes','all_singlets','basal_I','spinous_I_II')
MIN_CELLS = 50
EPS = 0.05

def sha(path):
 with path.open('rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()

def fetch(url,path,size=None):
 if not path.exists():
  path.parent.mkdir(parents=True,exist_ok=True)
  tmp=path.with_suffix(path.suffix+'.part')
  urllib.request.urlretrieve(url,tmp)
  if size is not None and tmp.stat().st_size!=size: raise ValueError('Download size mismatch')
  tmp.replace(path)
 if size is not None and path.stat().st_size!=size: raise ValueError('Unexpected archive size')

def meta(path):
 result=defaultdict(dict)
 with gzip.open(path,'rt') as f:
  for r in csv.DictReader(f,delimiter='\t'):
   s=r['orig.ident']; barcode=r['barcode']
   assert barcode.startswith(s+'_') and r['Doublet']=='Singlet'
   assert s==r['Patient']+'D'+str(next(k for k,v in CONDITIONS.items() if v==r['Condition']))
   key=barcode.removeprefix(s+'_')
   assert key not in result[s]
   result[s][key]=(r['newMainCellTypes'],r['newCellTypes'],int(float(r['nCount_RNA'])))
 return result

def read_sample(path,s,metadata):
 with zipfile.ZipFile(path) as z:
  def gz(kind,ext): return gzip.GzipFile(fileobj=z.open(f'{s}/{s}_{kind}.{ext}.gz'))
  with gz('features','tsv') as f: features=[line.decode().rstrip('\n').split('\t') for line in f]
  with gz('barcodes','tsv') as f: barcodes=[line.decode().strip() for line in f]
  assert len(set(barcodes))==len(barcodes)
  assert all(len(f)==3 and f[2]=='Gene Expression' for f in features)
  assert len({f[0] for f in features})==len(features)
  assert set(metadata)<=set(barcodes), 'Unmatched author barcodes'
  with gz('matrix','mtx') as f: mat=mmread(f).tocsr()
 assert mat.shape==(len(features),len(barcodes))
 assert np.issubdtype(mat.dtype,np.integer) and mat.data.min()>=0
 labels=[metadata.get(b) for b in barcodes]
 selection=np.array([
  [r is not None and r[0]=='Keratinocyte',
   r is not None,
   r is not None and r[0]=='Keratinocyte' and r[1]=='Bas-I',
   r is not None and r[0]=='Keratinocyte' and r[1] in ('Spi-I','Spi-II')]
  for r in labels],dtype=np.int64)
 totals=np.asarray(mat.sum(axis=0)).ravel()
 annotated=np.array([r[2] for r in labels if r is not None])
 raw=totals[selection[:,1].astype(bool)]
 exact=int((annotated==raw).sum())
 assert np.all(raw>0) and np.all(annotated>0)
 ratio=annotated/raw
 counts=mat @ selection
 assert np.array_equal(counts.sum(axis=0), totals@selection)
 # combine duplicate symbols while preserving the all-feature UMI denominator
 symbols,index=np.unique([f[1] for f in features],return_inverse=True)
 condensed=np.zeros((len(symbols),len(GROUPS)),dtype=np.int64)
 np.add.at(condensed,index,counts)
 assert np.array_equal(condensed.sum(axis=0),counts.sum(axis=0))
 nc=selection.sum(axis=0)
 assert nc[1]==len(metadata)
 report={'matrix_cells':len(barcodes),'features':len(features),'unique_symbols':len(symbols),
         'matched_singlets':int(nc[1]),'metadata_umi_exact_matches':int(exact),
         'metadata_raw_umi_pearson':round(float(np.corrcoef(annotated,raw)[0,1]),6),
         'metadata_raw_umi_ratio_median':round(float(np.median(ratio)),6),
         'metadata_umi_le_raw_count':int((annotated<=raw).sum()),
         'group_cells':dict(zip(GROUPS,map(int,nc)))}
 del mat
 return symbols,condensed,nc,report

def pflip(x):
 obs=abs(x.mean())
 return sum(abs(np.mean(x*np.array(s)))>=obs-1e-12 for s in itertools.product((-1,1),repeat=len(x)))/2**len(x)

def adjust_bh(p):
 p=np.asarray(p); order=np.argsort(p); q=np.empty(len(p))
 q[order]=np.minimum(1,np.minimum.accumulate((p[order]*len(p)/np.arange(1,len(p)+1))[::-1])[::-1])
 return q

def direction(x): return 'near zero' if abs(x)<EPS else ('up' if x>0 else 'down')
def roundf(x): return round(float(x),6)

def main():
 ap=argparse.ArgumentParser()
 ap.add_argument('--metadata',type=Path,default=Path('data/validation_metadata.gz'))
 ap.add_argument('--data',type=Path,default=Path('data/validation'))
 ap.add_argument('--pilot',type=Path,default=Path('pilot.json'))
 ap.add_argument('--out',type=Path,default=Path('validation.json'))
 ap.add_argument('--download',action='store_true')
 a=ap.parse_args()
 if a.download: fetch(META_URL,a.metadata)
 metadata=meta(a.metadata)
 assert set(metadata)=={d+'D'+str(t) for d in DONORS for t in DAYS}
 pilot={x['gene']:x['paired_acute_delta'] for x in json.loads(a.pilot.read_text())['all_cells']['genes']}
 assert set(pilot)==set(PANEL)
 files={}; samples={}; symbols=None; qc={}
 for gsm,d,t,size in SAMPLE_ROWS:
  s=f'PWH{d}D{t}'; name=f'GSM{gsm}_{s}.zip'
  url=f'https://ftp.ncbi.nlm.nih.gov/geo/samples/GSM7717nnn/GSM{gsm}/suppl/{name}'
  path=a.data/name
  if a.download: fetch(url,path,size)
  assert path.stat().st_size==size
  syms,counts,nc,report=read_sample(path,s,metadata[s])
  if symbols is None: symbols=syms
  assert np.array_equal(symbols,syms), 'Feature symbols differ between archives'
  files[name]={'url':url,'sha256':sha(path),'bytes':size}
  qc[name]=report
  samples[(f'PWH{d}',t)]=(counts,nc)
  print(name,report['matched_singlets'],report['group_cells']['keratinocytes'],report['metadata_umi_exact_matches'],flush=True)
 assert set(PANEL)<=set(symbols)
 idx={g:i for i,g in enumerate(symbols)}
 result={}
 for j,group in enumerate(GROUPS):
  # retain absolute UMI counts for aggregate effect interpretation and abundance.
  c=np.array([[samples[d,t][0][:,j] for t in DAYS] for d in DONORS])
  n=np.array([[samples[d,t][1][j] for t in DAYS] for d in DONORS])
  assert np.min(n)>=MIN_CELLS, f'Insufficient cells in {group}: {n.min()}'
  lib=c.sum(axis=2)
  x=np.log2(c/lib[:,:,None]*1e6+1)
  delta=x[:,1,:]-x[:,0,:]
  mean=delta.mean(axis=0)
  rows=[]
  for g in PANEL:
   i=idx[g]; z=delta[:,i]; loo=[np.delete(z,k).mean() for k in range(len(z))]
   rows.append({'gene':g,'pilot_delta':roundf(pilot[g]),'day1_delta':roundf(mean[i]),
    'direction':direction(mean[i]),'pilot_direction':direction(pilot[g]),
    'sign_agreement':direction(mean[i])==direction(pilot[g]) if direction(pilot[g])!='near zero' and direction(mean[i])!='near zero' else None,
    'positive_pairs':int((z>0).sum()),'negative_pairs':int((z<0).sum()),
    'leave_one_out_range':[roundf(min(loo)),roundf(max(loo))],
    'p':pflip(z),'means_log2cpm1':list(map(roundf,x[:,:,i].mean(axis=0))),
    'paired_delta_by_day':list(map(roundf,(x[:,:,i]-x[:,0:1,i]).mean(axis=0))),
    'total_umis_by_day':list(map(int,c[:,:,i].sum(axis=0))),
    'donors_detected_by_day':list(map(int,(c[:,:,i]>0).sum(axis=0)))})
  for row,q in zip(rows,adjust_bh([r['p'] for r in rows])): row['q']=roundf(q)
  result[group]={'cells_by_day':list(map(int,n.sum(axis=0))),'minimum_cells_per_donor_timepoint':int(n.min()),
   'paired_donors':len(DONORS),'genes':rows}
  if group=='keratinocytes':
   baseline=x[:,0,:].mean(axis=0)
   eligible=(c[:,0,:]>0).any(axis=0) & ~np.isin(symbols,PANEL)
   matched={}
   for g in PANEL:
    i=idx[g]
    choices=np.flatnonzero(eligible)
    ix=choices[np.argsort(np.abs(baseline[choices]-baseline[i]),kind='stable')[:5]]
    eligible[ix]=False
    matched[g]={'baseline_log2cpm1':roundf(baseline[i]),'controls':[{
      'gene':str(symbols[k]),'baseline_log2cpm1':roundf(baseline[k]),'day1_delta':roundf(mean[k])
     } for k in ix]}
   result[group]['baseline_expression_matched_context']=matched
 out={'study':'001B','source':'GSE241132','source_url':'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE241132',
 'design':'Three true paired donor groups, four timepoints; primary keratinocyte day 1 versus intact; others descriptive sensitivities.',
 'measurement':'Equal donor mean of paired differences in log2(CPM+1) of summed 10x UMI counts, using all feature counts as denominator.',
 'direction_tolerance':EPS,'minimum_cells_per_group_sample':MIN_CELLS,'days':list(DAYS),'panel':list(PANEL),
 'metadata':{'url':META_URL,'sha256':sha(a.metadata)},'pilot_sha256':sha(a.pilot),
 'archive_files':files,'archive_qc':qc,'matrix_cells':sum(v['matrix_cells'] for v in qc.values()),
 'matched_singlets':sum(v['matched_singlets'] for v in qc.values()),
 'metadata_umi_exact_matches':sum(v['metadata_umi_exact_matches'] for v in qc.values()),
 'keratinocytes':sum(result['keratinocytes']['cells_by_day']),'groups':result,
 'software':{'numpy':np.__version__,'scipy':scipy.__version__},
 'limits':'No independent statistical replication: only 3 paired donors, exact p >= 0.25; each group BH across 8 genes. Directions near zero excluded from comparison; timepoint and subtype analyses are descriptive. Platform/contrast differences and cell substate mixture limit cross-cohort comparisons. RNA is not bioelectric function.'}
 a.out.write_text(json.dumps(out,indent=2,allow_nan=False)+'\n')
 print('Primary results:')
 for r in result['keratinocytes']['genes']:
  print(r['gene'],r['pilot_delta'],r['day1_delta'],r['positive_pairs'],r['negative_pairs'],r['q'],r['total_umis_by_day'])
if __name__=='__main__': main()

"""Reproduce Interface Atlas public-reference comparison with NumPy.
Inputs (download separately, no uploads): 6B94.pdb, 3W58.pdb from files.rcsb.org;
alphafill-P09382.cif from https://alphafill.eu/v1/aff/P09382;
alphafill-P09382.json from the same endpoint + /json.
Run: python tools/interface_atlas_compare.py DATA_DIR OUTPUT_JSON.
The AlphaFill file is the unoptimized archive; its metadata identifies source AFDB v4.
Discard every transplanted atom (HETATM), retain only polymer chain A.
PDB DBREF maps author numbers 1–134 to UniProt P09382 2–135.
No trimming of C-alpha matches. All thresholds describe distance, not affinity.
"""
import hashlib
import json
import pathlib
import sys
from collections import defaultdict
import numpy as np

DATA=pathlib.Path(sys.argv[1]); OUT=pathlib.Path(sys.argv[2])
SEQ="MACGLVASNLNLKPGECLRVRGEVAPDAKSFVLNLGKDSNNLCLHFNPRFNAHGDANTIVCNSKDGGAWGTEQREAVFPFQPGSVAEVCITFDQANLTVKLPDGYEFKFPNRLNLEAINYMAADGDFKIKCVAFD"
AA=dict(zip("ALA CYS ASP GLU PHE GLY HIS ILE LYS LEU MET ASN PRO GLN ARG SER THR VAL TRP TYR".split(),"ACDEFGHIKLMNPQRSTVWY"))
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def xyz(l): return np.array([float(l[30:38]),float(l[38:46]),float(l[46:54])])
def pdb_atoms(path,chain,lig_chain=None):
    residues=defaultdict(dict); lig=[]
    lines=path.read_text().splitlines()
    assert any(l.startswith('DBREF') and l[12]==chain and 'P09382' in l and '1   134' in l and '2    135' in l for l in lines), (path,chain)
    for l in lines:
        if l[16] not in (' ','A') or l[76:78].strip()=='H': continue
        if l.startswith('ATOM ') and l[21]==chain:
            i=int(l[22:26])+1
            assert AA[l[17:20]]==SEQ[i-1], (path,chain,i)
            name=l[12:16].strip()
            # Prefer ordinary atom or conformer A. Do not pool alternate conformers.
            if name not in residues[i]: residues[i][name]=xyz(l)
        elif l.startswith('HETATM') and l[21]==lig_chain and l[17:20] in ('FRU','GAL'):
            lig.append(xyz(l))
    assert 120<=len(residues)<=134, (path,chain,len(residues))
    assert all('CA' in r for r in residues.values())
    return dict(residues),np.array(lig)
def af_atoms(path,meta):
    assert 'AF-P09382-F1-model_v4.cif.gz'==meta['file'].rsplit('/',1)[-1]
    residues=defaultdict(dict); conf={}
    # Exact _atom_site positions from this archive's mmCIF loop: assert column tags before parsing.
    lines=path.read_text().splitlines(); keys=[l.strip() for l in lines if l.startswith('_atom_site.')]
    wanted=['group_PDB','id','type_symbol','label_atom_id','label_alt_id','label_comp_id','label_asym_id','label_entity_id','label_seq_id','pdbx_PDB_ins_code','Cartn_x','Cartn_y','Cartn_z','occupancy','B_iso_or_equiv','pdbx_formal_charge','auth_seq_id','auth_comp_id','auth_asym_id','auth_atom_id','pdbx_PDB_model_num']
    assert keys[:len(wanted)]==['_atom_site.'+x for x in wanted], keys
    for l in lines:
        if not l.startswith('ATOM '): continue
        t=l.split()
        if t[6]!='A' or t[2]=='H' or t[4] not in ('.','?','A'): continue
        i=int(t[8]); assert AA[t[5]]==SEQ[i-1] and int(t[16])==i
        residues[i][t[3]]=np.array([float(x) for x in t[10:13]])
        if t[3]=='CA': conf[i]=float(t[14])
    assert sorted(residues)==list(range(1,136)) and sorted(conf)==list(range(1,136))
    assert all(0<=p<=100 for p in conf.values())
    return dict(residues),conf
def rigid(x,y):
    """Row vectors, proper rotation; minimizes sum squared distance."""
    xc=x.mean(0); yc=y.mean(0)
    U,s,Vt=np.linalg.svd((x-xc).T@(y-yc))
    D=np.eye(3);D[-1,-1]=np.sign(np.linalg.det(U@Vt))
    R=U@D@Vt
    assert np.isclose(np.linalg.det(R),1)
    return R,yc-xc@R
def rmsd(x): return float(np.sqrt(np.mean(np.square(x))))
def mindist(atoms,lig):
    return float(np.min(np.linalg.norm(np.array(list(atoms.values()))[:,None,:]-lig[None,:,:],axis=2)))
def rd(x,n=3): return round(float(x),n)
ref,lig=pdb_atoms(DATA/'6B94.pdb','A','C')
assert len(lig)==23
ids=sorted(ref); center=np.array([ref[i]['CA'] for i in ids]).mean(0)
ref_d={i:mindist(ref[i],lig) for i in ids}; pocket=[i for i in ids if ref_d[i]<=4.0]
assert pocket==[45,47,49,53,62,69,72,74]
meta=json.loads((DATA/'alphafill-P09382.json').read_text())
af,conf=af_atoms(DATA/'alphafill-P09382.cif',meta)
def compare(name,kind,atoms,conf=None,real_lig=None):
    common=sorted(set(ids)&set(atoms));assert set(pocket)<=set(common)
    x=np.array([atoms[i]['CA'] for i in common]);y=np.array([ref[i]['CA'] for i in common])
    R,t=rigid(x,y)
    fit=x@R+t; resid=np.linalg.norm(fit-y,axis=1)
    d={i:mindist({a:p@R+t for a,p in atoms[i].items()},lig) for i in common}
    close=[i for i in common if d[i]<=4.0];pc=np.array([resid[common.index(i)] for i in pocket])
    out={'id':name,'kind':kind,'matched':len(common),'missingReference':sorted(set(ids)-set(common)),'rmsd':rd(rmsd(resid)),'medianDeviation':rd(np.median(resid)),'maxDeviation':rd(np.max(resid)),'maxResidue':common[int(np.argmax(resid))],
         'pocketRmsd':rd(rmsd(pc)),'within4':close,'sharedContacts':sorted(set(close)&set(pocket)),
         'rows':[[i,*[rd(a) for a in (p-center)],rd(err),rd(d[i]),conf.get(i) if conf else None] for i,p,err in zip(common,fit,resid)]}
    if conf:
        high=[j for j,i in enumerate(common) if conf[i]>90]
        RR,tt=rigid(x[high],y[high]); all_err=np.linalg.norm(x@RR+tt-y,axis=1)
        out['highConfidenceFit']={'matched':len(high),'fitRmsd':rd(rmsd(all_err[high])),'allRmsd':rd(rmsd(all_err))}
        out['meanPlddt']=rd(np.mean(list(conf.values())),2)
        out['confidenceCounts']={'veryHigh':sum(p>90 for p in conf.values()),'confident':sum(70<p<=90 for p in conf.values()),'low':sum(50<p<=70 for p in conf.values()),'veryLow':sum(p<=50 for p in conf.values())}
        out['unmatched']=[i for i in sorted(conf) if i not in common]
        out['unmatchedConfidence']={str(i):conf[i] for i in out['unmatched']}
    if real_lig is not None:
        out['measuredContacts']=[i for i in common if mindist(atoms[i],real_lig)<=4]
    return out
models=[compare('AF v4','prediction',af,conf)]
b,bl=pdb_atoms(DATA/'6B94.pdb','B','D')
assert len(bl)==23
models.append(compare('6B94 B','bound crystal control',b,real_lig=bl))
for chain in 'ABCD':
    a,_=pdb_atoms(DATA/'3W58.pdb',chain)
    models.append(compare('3W58 '+chain,'lactose-unbound crystal control',a))
result={'schema':1,'reference':'6B94 A / lactulose chain C','referenceAccession':'P09382','numbering':'UniProt 2–135 (PDB author +1)','thresholdA':4,'referenceContacts':pocket,'models':models,
        'sources':{'6B94':{'url':'https://files.rcsb.org/download/6B94.pdb','sha256':digest(DATA/'6B94.pdb')},'3W58':{'url':'https://files.rcsb.org/download/3W58.pdb','sha256':digest(DATA/'3W58.pdb')},'alphaFill':{'url':'https://alphafill.eu/v1/aff/P09382','metadata':'https://alphafill.eu/v1/aff/P09382/json','version':meta['alphafill_version'],'date':meta['date'],'afdbVersion':4,'sha256':digest(DATA/'alphafill-P09382.cif'),'metadataSha256':digest(DATA/'alphafill-P09382.json')}}}
OUT.write_text(json.dumps(result,separators=(',',':'))+'\n')
print(json.dumps([{k:v for k,v in m.items() if k!='rows'} for m in models],indent=2))

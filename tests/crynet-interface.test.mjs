import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {alignLocal,shuffled,portStates,contactsAt} from '../crynet/interface-atlas/atlas.mjs';
const d=JSON.parse(readFileSync(new URL('../crynet/interface-atlas/reference.json',import.meta.url)));
test('interface atlas synthetic port states',()=>{assert.deepEqual(portStates(),{8000:'open',8001:'closed',8443:'closed'});assert.equal(portStates(true)[8443],'filtered');});
test('local alignment has self and negative controls',()=>{assert.deepEqual(alignLocal('AAA','AAA'),{score:6,x:'AAA',y:'AAA',matches:3,identity:1,coverage:1,startA:1,endA:3,startB:1,endB:3});assert.equal(alignLocal('AAA','CCC').score,0);assert.equal(alignLocal('AACG','CGTT').score,4);const s=shuffled(d.sequenceMouse);assert.equal([...s].sort().join(''),[...d.sequenceMouse].sort().join(''));assert.equal(s,shuffled(d.sequenceMouse));assert.ok(alignLocal(d.sequenceHuman,d.sequenceMouse).score>alignLocal(d.sequenceHuman,s).score);});
test('public data and measured contact thresholds',()=>{assert.equal(d.sequenceHuman.length,135);assert.equal(d.sequenceMouse.length,135);assert.equal(d.residues.length,134);assert.equal(d.ligand.length,23);assert.equal(d.residues[0][0],2);assert.equal(d.residues.at(-1)[0],135);assert.equal(contactsAt(d,4).length,8);assert.equal(contactsAt(d,4)[0][0],72);assert.ok(contactsAt(d,6).length>8);assert.ok(contactsAt(d,2.5).length<8);});

const {loopCounts,rmsd,spline,rotate}=await import('../crynet/interface-atlas/prediction.mjs');
const pr=JSON.parse(readFileSync(new URL('../crynet/interface-atlas/prediction.json',import.meta.url))),page=readFileSync(new URL('../crynet/interface-atlas/index.html',import.meta.url),'utf8');
test('overlay shares the contact map’s frame and keeps the measured distances',()=>{
 for(const [i,p] of pr.closed.ca.entries())for(let k=1;k<4;k++)assert.ok(Math.abs(p[k]-d.residues[i][k+1])<.02);
 const core=p=>p[0]>=4&&p[0]<=134;assert.ok(Math.abs(rmsd(pr.af.ca.filter(core),pr.closed.ca.filter(core))-pr.stats.af6B94)<.03);
 assert.ok(Math.abs(rmsd(pr.af.ca,pr.closed.ca)-pr.stats.all6B94)<.03);});
test('only empty pockets have the loop swung open, and the page says so',()=>{
 assert.deepEqual(loopCounts(pr.copies),{bound:61,empty:19,boundFar:0,emptyFar:4});assert.equal(pr.copies.length,80);assert.equal(new Set(pr.copies.map(c=>c[0])).size,37);
 assert.ok(page.includes('0 of 61')&&page.includes('4 of 19'));assert.ok(Math.min(...pr.plddt.slice(50,55))>=95);
 const at=m=>m.ca.find(p=>p[0]===53).slice(1),far=Math.hypot(...at(pr.open).map((v,i)=>v-at(pr.closed)[i]));assert.ok(far>14.5&&far<16);});
test('headline numbers on the page match the data',()=>{for(const v of [pr.stats.afMedian,pr.stats.crystalMedian])assert.ok(page.includes('<strong>'+v.toFixed(2)+' Å</strong>'));
 assert.equal(pr.family.length,17);assert.ok(pr.family.every(m=>m.pocket[5][0]==='W'&&m.tm>=.79));assert.ok(pr.family.filter(m=>!m.name.startsWith('Galectin-1,')&&m.name!=='Galectin-1').every(m=>m.pocket[3]==='-'));
 assert.ok(pr.stats.controls.slice(0,2).every(c=>c[2]<.5));});
test('curve keeps chain breaks and passes through every atom',()=>{const c=spline([[1,0,0,0],[2,1,0,0],[4,5,0,0],[5,6,0,0]],2);assert.equal(c.length,2);assert.deepEqual(c[0].at(-1),[2,1,0,0]);assert.ok(Math.abs(Math.hypot(...rotate([1,2,3],.4,.7))-Math.sqrt(14))<1e-9);});

const {spearman,windowRank}=await import('../crynet/interface-atlas/enm.mjs');
const en=JSON.parse(readFileSync(new URL('../crynet/interface-atlas/enm.json',import.meta.url)));
test('the stored profiles reproduce the correlations the page quotes',()=>{
 assert.ok(Math.abs(spearman(en.model,en.crystal)-en.stats.rho)<.01);
 assert.ok(Math.abs(spearman(en.plddt.map(v=>-v),en.crystal)-en.stats.rhoPlddt)<.01);
 assert.equal(spearman([1,2,3],[3,2,1]),-1);
 assert.equal(en.model.length,en.stats.scored);assert.equal(en.crystal.length,en.stats.scored);});
test('His53 is the most mobile scored residue, and the page says so',()=>{
 assert.equal(en.model[en.residues.indexOf(53)],Math.max(...en.model));assert.equal(en.stats.his53Rank,1);
 assert.ok(en.stats.his53Plddt>=95);
 assert.equal(windowRank(en.model,en.residues.indexOf(51)+1).atLeast,en.stats.windows);
 assert.ok(page.includes('most mobile')&&page.includes('>'+en.stats.rhoPlddt.toFixed(2)+'<'));});
test('the page does not claim more than the nulls support',()=>{
 const byLoop=en.nulls.find(n=>/this loop/i.test(n[0]));assert.ok(byLoop,'the structured null must be published');
 assert.ok(byLoop[2]>.05,'not significant, so the page must not say the direction is');
 assert.ok(/does not tell you which way/i.test(page));
 assert.ok(!/the direction test is the strong part/i.test(page));
 assert.ok(page.includes('one protein'));
 const nb=en.baselines.find(b=>/neighbour/i.test(b[0]));assert.ok(nb&&nb[1]>=en.stats.rho-0.001,'a simpler rule matches it');
 for(const [n] of en.baselines)assert.ok(page.includes(n),'the data file and the page must use the same rule labels: '+n);
 assert.ok(/barely varies/i.test(page));
 assert.ok(!/never saw these crystals/i.test(page),'false: these crystals predate the training cutoff');
 assert.equal(page.split('THE COUNTERCHECK').length-1,1,'the heading must appear once');
 assert.ok(/only suggestive/.test(page)&&page.includes(String(en.stats.rhoNoLoop.toFixed(2))),'the single-residue claim must carry its caveat in the body');
 assert.ok(/counted down/.test(page),'rules counted downwards must be labelled');});

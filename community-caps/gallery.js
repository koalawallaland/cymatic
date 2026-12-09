import {feed,action,privateCasts,keepCopy,validCast,textureURL,castLabel,sampleCast,hasSession} from './api.js?v=tray1';
import {mountCounter} from './counter.js?v=tray1';
import {designName} from './designs.js?v=tray1';
const $=id=>document.getElementById(id),text=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;return e};
const say=msg=>{$('notice').textContent=msg},button=(label,click)=>{const b=text('button',label);b.type='button';b.onclick=click;return b};
let cursor=null,busy=false,currentTexture=null,selectedVersion=0;
function image(src,label){const img=document.createElement('img');img.src=src;img.alt=label;img.decoding='async';return img}
function localCards(){const casts=privateCasts();$('local-list').replaceChildren();$('local-empty').hidden=casts.length>0;for(const c of casts){const b=button('Choose',async()=>{if(busy)return;const version=++selectedVersion;currentTexture=null;$('publish').disabled=true;$('consent').checked=false;$('preview').hidden=false;$('exact').src=c.img;$('sample').removeAttribute('src');$('chosen').textContent=String(c.name||'Your resin cast').slice(0,32);$('preview-status').textContent='Preparing preview…';try{const texture=await sampleCast(c.img);if(version!==selectedVersion)return;currentTexture=texture;$('sample').src=textureURL(currentTexture);$('preview-status').textContent='Only this sampled color texture is shared.';}catch{if(version===selectedVersion)$('preview-status').textContent='Could not sample this cast.'}updatePublish()});b.className='local-card';b.replaceChildren(image(c.img,'Private resin cast'),text('span',String(c.name||'Your cast').slice(0,32)));$('local-list').append(b)}}
function updatePublish(){$('publish').disabled=busy||!currentTexture||!$('consent').checked}
$('consent').onchange=updatePublish;
$('publish').onclick=async()=>{if(!currentTexture||!$('consent').checked||busy)return;busy=true;updatePublish();say('Publishing your color texture…');try{const r=await action({action:'submit',texture:currentTexture});say(r.existing?'This cast is already in the community tray.':'Added. Your cast is in the community tray.');window.dispatchEvent(new CustomEvent('kwl-tray-saved'));$('consent').checked=false;await Promise.all([load(false),mine()]);}catch(e){say(e.message+' Your private cast is still saved.')}finally{busy=false;updatePublish()}};
function card(c,mineOnly=false){const a=document.createElement('article');a.className='cast-card';a.append(image(textureURL(c.texture),castLabel(c)),text('h3',castLabel(c)));
 if(mineOnly){a.append(text('small',c.status==='public'?'Public':c.status==='review'?'Under review':'Withdrawn'));if(c.status!=='withdrawn'){a.append(button('Withdraw',async()=>{if(!confirm('Remove this cast from the public collection? Copies already borrowed by others may remain on their devices.'))return;try{await action({action:'withdraw',id:c.id});say('Cast removed from the public collection.');await Promise.all([load(false),mine()])}catch(e){say(e.message)}}))}return a}
 const see=button('View in 3D',()=>view3d(c));see.className='see';a.append(see);
 a.append(button('Try on my desk',()=>{if(!keepCopy(c)){say('Local collection is full or browser storage is unavailable.');return}say('Added a copy to your silver tray. Open the desk to try it.')}));
 const report=button('Report',async()=>{if(!confirm('Report this cast for inappropriate content or misuse?'))return;try{await action({action:'report',id:c.id});say('Report received. Thank you.');await load(false)}catch(e){say(e.message)}});report.className='quiet';a.append(report);return a;
}
async function load(older=false){$('refresh').disabled=true;$('more').disabled=true;try{const data=await feed(older?cursor:null);cursor=data.next;if(!older)$('gallery').replaceChildren();for(const c of data.caps)$('gallery').append(card(c));$('feed-status').textContent=$('gallery').childElementCount?(data.total!=null?data.total+(data.total===1?' cast':' casts')+' saved by visitors, newest first.':'Casts saved by visitors, newest first.'):'The tray is empty. The next cast demolded in the lab lands here.';$('more').hidden=!cursor;}catch{$('feed-status').textContent='Community collection temporarily unavailable. Your local casts are safe.'}finally{$('refresh').disabled=false;$('more').disabled=false}}
async function mine(){if(!hasSession())return;try{const d=await action({action:'mine'},false);$('mine').replaceChildren(...(d.caps||[]).filter(validCast).map(c=>card(c,true)));$('mine-section').hidden=!(d.caps||[]).length}catch{}}
const dlg=$('viewer');let viewer=null;
async function view3d(c){$('viewer-title').textContent=castLabel(c)+' · '+designName(c.design);$('viewer-note').textContent='Loading the 3D view…';if(!dlg.open)dlg.showModal();
 try{viewer=viewer||await import('./viewer3d.js?v=stems1');viewer.show($('viewer-canvas'),c,stemKind());$('viewer-stem').textContent='Stem: '+viewer.STEMS[stemKind()];$('viewer-tools').hidden=false;$('viewer-note').textContent='Drag to turn it. Arrow keys work too.';$('viewer-canvas').focus({preventScroll:true})}
 catch{$('viewer-note').textContent='This device could not open the 3D view. The flat picture in the tray is the same cast.'}}
const stemKind=()=>{try{return localStorage.getItem('kwl-stem')==='mx'?'mx':'topre'}catch{return 'topre'}};
$('viewer-flip').onclick=()=>viewer?.flip();
$('viewer-stem').onclick=()=>{if(!viewer)return;const k=stemKind()==='mx'?'topre':'mx';try{localStorage.setItem('kwl-stem',k)}catch{}viewer.setStem(k);$('viewer-stem').textContent='Stem: '+viewer.STEMS[k]};
dlg.addEventListener('close',()=>viewer?.close());$('viewer-close').onclick=()=>dlg.close();dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
mountCounter({href:'#gallery',parent:$('head-right')});
$('refresh').onclick=()=>load(false);$('more').onclick=()=>load(true);
localCards();load(false);mine();

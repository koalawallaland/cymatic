const page = new URL('./', import.meta.url);
const panel = document.createElement('dialog');
panel.id = 'crynet-broadcast-modal';
panel.setAttribute('aria-labelledby','crynet-broadcast-heading');
panel.innerHTML = '<header><strong id="crynet-broadcast-heading">CRYNET / LOCAL BROADCAST</strong><button type="button" autofocus>Close broadcast</button></header><div></div>';
const styles = document.createElement('style');
styles.textContent = '#crynet-broadcast-modal{border:1px solid #b28cb8;border-radius:14px;padding:0;width:min(780px,96vw);height:min(88dvh,860px);max-width:none;max-height:none;background:#120e1a;color:#ffdef2;overflow:hidden;box-shadow:0 0 45px #100b1fc0}#crynet-broadcast-modal[open]{display:flex;flex-direction:column}#crynet-broadcast-modal::backdrop{background:#0b0919bd}#crynet-broadcast-modal header{display:flex;gap:8px;justify-content:space-between;align-items:center;padding:6px 10px;flex:none;font:700 11px/1.2 ui-monospace,monospace;border-bottom:1px solid #5e476d}#crynet-broadcast-modal button{min-height:44px;color:inherit;background:#39243e;border:1px solid #966d91}#crynet-broadcast-modal>div{flex:1;min-height:0}#crynet-broadcast-modal iframe{display:block;border:0;width:100%;height:100%}#intro .crynet-broadcast-trigger{display:block;margin:.65rem 0 0;color:#ffd9f1;background:#302337;border:1px solid #a078a5;min-height:44px}';
document.head.append(styles);
document.body.append(panel);
const holder = panel.querySelector('div');
panel.querySelector('button').onclick=()=>panel.close();
let trigger=null;
panel.addEventListener('close',()=>{holder.replaceChildren(); if(trigger?.isConnected&&!trigger.closest('[hidden]'))trigger.focus(); trigger=null;});
document.addEventListener('click', (evt) => {
 const opener=evt.target.closest?.('[data-crynet-broadcast]');
 if(!opener||panel.open)return;
 if(!panel.showModal)return; // The stand-alone broadcast link is still available from the intro.
 evt.preventDefault();trigger=opener;
 const frame=document.createElement('iframe');
 frame.title='Eyes Above broadcast and shelter radio';frame.src=page.href;
 holder.replaceChildren(frame);panel.showModal();
});

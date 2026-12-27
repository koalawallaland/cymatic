// The browser keeps one run. Portable backups include the concealed schedule,
// so only the password-protected form is available before the final reveal.
const key = 'kwl.night-glass.v1';
const encoder = new TextEncoder();
export const read = () => JSON.parse(localStorage.getItem(key));
export const changed = event => event.key === key || event.key === null;

export function current(previous) {
  const prior = read();
  return prior?.id===previous?.id && prior?.version===previous?.version;
}

const draftKey=key+'.draft';
export function getDraft(run) {
  const draft=JSON.parse(localStorage.getItem(draftKey));
  return draft?.id===run.id && draft.version===run.version ? draft.fields : {};
}

// Drafts are valid only on the same step of the same run. Never restore
// locked text into a later form or a helper's view.
export function putDraft(run,fields) {
  if(!current(run)) throw Error('Different revision');
  localStorage.setItem(draftKey,JSON.stringify({id:run.id,version:run.version,fields}));
}

export function save(previous, next) {
  if (!current(previous))
    throw new Error('This study changed in another tab. Reload before continuing.');
  if (next) localStorage.setItem(key, JSON.stringify(next));
  else localStorage.removeItem(key);
  localStorage.removeItem(draftKey);
}

async function derive(pass, salt) {
  const material = await crypto.subtle.importKey('raw',encoder.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey(
    {name:'PBKDF2', salt, iterations:600000, hash:'SHA-256'}, material,
    {name:'AES-GCM',length:256},false,['encrypt','decrypt']
  );
}

export async function pack(data, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await derive(pass, salt);
  const encrypted = await crypto.subtle.encrypt({name:'AES-GCM',iv},k,encoder.encode(JSON.stringify(data)));
  return new Blob(['NG01', salt, iv, encrypted],{type:'application/octet-stream'});
}

export async function unpack(file, pass) {
  if (!file || file.size > 6e6) throw Error();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const decoder = new TextDecoder();
  if (decoder.decode(bytes.slice(0,4)) !== 'NG01') throw Error();
  const k = await derive(pass,bytes.slice(4,20));
  const raw = await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(20,32)},k,bytes.slice(32));
  return JSON.parse(decoder.decode(raw));
}

export function download(name, data) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(data);
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}

export function scoresCSV(study) {
  // Only coded or numerical fields. Private writing stays in the JSON journal.
  const columns = ['block','arm','cup','target','chance','score','guess','leak','rested','recall','tone','started','bed','locked'];
  const quote = x => {
    let text=String(x ?? '');
    if (/^\s*[=+@-]/.test(text)) text="'"+text;
    return '"'+text.replaceAll('"','""')+'"';
  };
  return ['night,'+columns.join(','),...study.trials.map((t,i)=>[i+1,...columns.map(k=>quote(t[k]))].join(','))].join('\r\n');
}

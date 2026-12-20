import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../desk-news.js', import.meta.url),'utf8');
const node=()=>({textContent:'',children:[],append(...parts){this.children.push(...parts)},replaceChildren(...parts){this.children=parts}});
function text(n){return typeof n==='string'?n:[n.textContent,...n.children.map(text)].join(' ')}
async function boot(mode){
  const banner=node(),ticker=node(),status=node(),list=node();
  const panel={hidden:true,querySelector:s=>s.includes('status')?status:list};
  const clock={now:()=>now};
  const now=Date.parse('2026-12-04T12:00:00Z');
  function FakeDate(...args){return new Date(...args)}
  FakeDate.now=clock.now; FakeDate.parse=Date.parse;
  const rows=[
    {title:'FAA nationwide ground stop',date:'2026-12-04T10:00:00Z',url:'https://abcnews.com/recent'},
    {title:'Cyberattack old story',date:'2026-11-16T10:00:00Z',url:'https://abcnews.com/old'},
    {title:'Cyberattack future story',date:'2026-12-05T10:00:00Z',url:'https://abcnews.com/future'},
  ];
  const ctx={
    document:{hidden:false,querySelector:s=>s==='#desk-news'?panel:s==='.desk-news-banner'?ticker:banner,createElement:node,addEventListener(){}},
    matchMedia:()=>({matches:true,addEventListener(){}}),setInterval:()=>0,clearInterval(){},
    Date:FakeDate,AbortSignal,
    fetch:async()=>{if(mode==='offline')throw Error('offline');return {ok:true,text:async()=>''}},
    DOMParser:class{parseFromString(){return {querySelector:()=>true,querySelectorAll:()=>rows.map(r=>({querySelector:k=>({textContent:k==='title'?r.title:k==='link'?r.url:r.date})}))}}}
  };
  vm.runInNewContext(source,ctx);
  await new Promise(resolve=>setImmediate(resolve));
  return {banner,ticker,panel,status,list};
}
test('desk news hides itself when the feeds cannot be read',async()=>{
  const {banner,ticker,panel,list}=await boot('offline');
  assert.equal(panel.hidden,true); assert.equal(ticker.hidden,true);
  assert.equal(banner.textContent,''); assert.equal(list.children.length,0);
});
test('desk news shows only fresh headlines, with no archived stories',async()=>{
  const {banner,ticker,panel,status,list}=await boot('online');
  assert.equal(panel.hidden,false); assert.equal(ticker.hidden,false);
  assert.match(banner.textContent,/NEWS · FAA/);
  assert.match(status.textContent,/feeds checked/);
  assert.equal(list.children.length,1);
  assert.match(text(list),/nationwide ground stop/);
  assert.doesNotMatch(text(list),/Archive|old story|future story/);
});

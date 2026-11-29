#!/usr/bin/env python3
"""Public coastal data collector; no account credentials unless approved Reddit access is configured."""
import concurrent.futures, datetime as dt, html, json, os, pathlib, re, urllib.request, urllib.parse
UTC=dt.timezone.utc
NOW=dt.datetime.now(UTC)
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'observatory'/'coastal-data.json'
REGION=re.compile(r"sycamore knoll|point dume|santa monica(?: bay| basin)?|manhattan beach|malibu|redondo beach|hermosa beach|el segundo|palos verdes|catalina island|channel islands",re.I)
EVENT=re.compile(r"quake|aftershock|seismic|tsunami|uap|ufo|uso\b|unidentified|underwater|ocean|sonar|hydrophone|buoy|magnetic|radiation|anomal|earthquake|lights|offshore",re.I)
UA='CymaticCoastalObservatory/1.0 (public scientific data; hourly contextual research)'
def get(url,headers=None,body=None):
    req=urllib.request.Request(url,headers={'User-Agent':UA,**(headers or {})},data=body)
    with urllib.request.urlopen(req,timeout=20) as r:
        return r.read(8_000_000).decode('utf-8','replace')
def js(url,headers=None,body=None): return json.loads(get(url,headers,body))
def endpoint(url,**params): return url+'?'+urllib.parse.urlencode(params)
def iso(t): return t.isoformat().replace('+00:00','Z')
def clean(s): return re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]*>',' ',s or ''))).strip()
def safe_url(s):
    return s if isinstance(s,str) and urllib.parse.urlparse(s).scheme=='https' else ''
def buoy(st):
    url=f'https://www.ndbc.noaa.gov/data/realtime2/{st}.txt'
    lines=get(url).splitlines(); fields=lines[0].lstrip('#').split(); units=lines[1].lstrip('#').split()
    if len(fields)<6 or not lines[2:]: raise ValueError('No observations')
    row=lines[2].split(); stamp=dt.datetime(*map(int,row[:5]),tzinfo=UTC)
    values={}
    for key,unit,val in zip(fields[5:],units[5:],row[5:]):
        try:
            if val != 'MM': values[key]={'value':float(val),'unit':unit}
        except ValueError: pass
    return {'observed':iso(stamp),'values':values,'url':url}
def chan(board):
    url=f'https://a.4cdn.org/{board}/catalog.json'
    posts=[]
    for page in js(url):
        for t in page.get('threads',[]):
            excerpt=clean(str(t.get('sub',''))+' '+str(t.get('com','')))
            regions=sorted(set(x.group(0).lower() for x in REGION.finditer(excerpt)))
            if regions and EVENT.search(excerpt):
                # Metadata only: avoid republishing anonymous text, identifiers or images.
                posts.append({'time':iso(dt.datetime.fromtimestamp(t['time'],UTC)),'activity':iso(dt.datetime.fromtimestamp(t.get('last_modified',t['time']),UTC)),'terms':regions,'replies':t.get('replies',0),'url':f'https://boards.4chan.org/{board}/thread/{int(t["no"])}'})
    return {'posts':sorted(posts,key=lambda p:p['activity'],reverse=True)[:30],'url':f'https://boards.4chan.org/{board}/catalog'}
def gdelt_time(t):
    try: return iso(dt.datetime.strptime(t,"%Y%m%dT%H%M%SZ").replace(tzinfo=UTC))
    except (TypeError,ValueError): return None
def gdelt():
    url=endpoint('https://api.gdeltproject.org/api/v2/doc/doc',query='("Santa Monica" OR "Manhattan Beach" OR Malibu OR "Point Dume" OR "Sycamore Knoll") (earthquake OR tsunami OR offshore OR ocean OR UAP OR UFO)',mode='artlist',format='json',maxrecords=30,timespan='24h',sort='datedesc')
    return {'posts':[{'title':clean(a.get('title'))[:250],'time':gdelt_time(a.get('seendate')),'url':safe_url(a.get('url')),'domain':a.get('domain')} for a in js(url).get('articles',[]) if safe_url(a.get('url'))]}
def bsky():
    out=[]
    for q in ['"Sycamore Knoll"','"Santa Monica" earthquake','"Manhattan Beach" earthquake','Malibu UAP']:
        data=js(endpoint('https://public.api.bsky.app/xrpc/app.bsky.feed.searchPosts',q=q,sort='latest',limit=15))
        for p in data.get('posts',[]):
            uri=p.get('uri',''); parts=uri.removeprefix('at://').split('/')
            if len(parts)==3 and parts[1]=='app.bsky.feed.post':
                out.append({'time':p.get('record',{}).get('createdAt'),'title':clean(p.get('record',{}).get('text'))[:180],'url':'https://bsky.app/profile/'+urllib.parse.quote(parts[0],safe=':')+'/post/'+urllib.parse.quote(parts[2],safe='')})
    return {'posts':list({p['url']:p for p in out}.values())[:30]}
def reddit():
    # Never scrape or bypass denied access. Only use an approved OAuth client, if supplied.
    cid=os.getenv('REDDIT_CLIENT_ID'); secret=os.getenv('REDDIT_CLIENT_SECRET')
    if not (cid and secret): return {'status':'authorization required','posts':[],'url':'https://developers.reddit.com/'}
    import base64
    auth=base64.b64encode((cid+':'+secret).encode()).decode()
    token=js('https://www.reddit.com/api/v1/access_token',{'Authorization':'Basic '+auth,'Content-Type':'application/x-www-form-urlencoded'},b'grant_type=client_credentials')['access_token']
    data=js(endpoint('https://oauth.reddit.com/r/LosAngeles+Malibu+SantaMonica+earthquakes+UFOs+HighStrangeness/search',q='("Santa Monica" OR "Manhattan Beach" OR Malibu OR "Sycamore Knoll")',sort='new',restrict_sr='true',limit=50,t='week'),{'Authorization':'Bearer '+token})
    posts=[]
    for child in data.get('data',{}).get('children',[]):
        p=child.get('data',{}); path=p.get('permalink','')
        if not path.startswith('/r/') or p.get('over_18'): continue
        posts.append({'title':clean(p.get('title'))[:220],'time':iso(dt.datetime.fromtimestamp(p['created_utc'],UTC)),'url':'https://www.reddit.com'+path})
    return {'posts':posts}
def run(name,fn):
    try:
        item=fn(); return name,{'status':'ok','checked':iso(NOW),**item}
    except Exception as e:
        # Do not leak headers, credentials or arbitrary server body.
        return name,{'status':'unavailable','checked':iso(NOW),'error':type(e).__name__}
def main():
    jobs={'ndbc46025':lambda:buoy('46025'),'ndbc46221':lambda:buoy('46221'),'4chan-x':lambda:chan('x'),'4chan-sci':lambda:chan('sci'),'news':gdelt,'bluesky':bsky,'reddit':reddit}
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        results=dict(pool.map(lambda pair:run(*pair),jobs.items()))
    old={}
    try: old=json.loads(OUT.read_text())
    except (OSError,ValueError): pass
    history=[r for r in old.get('history',[]) if isinstance(r.get('time'),str) and r['time']>=iso(NOW-dt.timedelta(days=7))]
    history.append({'time':iso(NOW),'buoys':{k:{'observed':v.get('observed'),'values':v.get('values',{})} for k,v in results.items() if k.startswith('ndbc') and v['status']=='ok'}})
    OUT.write_text(json.dumps({'generated':iso(NOW),'feeds':results,'history':history[-400:]},separators=(',',':'))+'\n')
if __name__=='__main__': main()

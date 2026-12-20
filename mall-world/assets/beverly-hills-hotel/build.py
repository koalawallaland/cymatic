"""Blender 4.x: blender -b -t 8 -P build.py -- /path/to/output [--render]."""
import bpy, json, math, pathlib, random, sys
from mathutils import Vector
random.seed(9641)
src=pathlib.Path(__file__).resolve().parent
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [str(src)]
out=pathlib.Path(args[0]);out.mkdir(parents=True,exist_ok=True)
dat=json.loads((src/'site-data.json').read_text())
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene['Attribution']='© OpenStreetMap contributors (ODbL); original Mall World concept architecture and staging.'
scene['Scene status']='Exterior and threshold blockout; lobby interior and exact facade are not represented.'
def mat(name,color,rough=.65,e=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*color,1);b.inputs['Roughness'].default_value=rough
 if e: b.inputs['Emission Color'].default_value=(*color,1);b.inputs['Emission Strength'].default_value=e
 return m
pink=mat('Rose stucco',(.62,.32,.31));cream=mat('Champagne trim',(.77,.65,.48));fern=mat('Forest canvas',(.025,.19,.10));roof=mat('Warm clay',(.33,.115,.082))
road=mat('Slate asphalt',(.044,.05,.061),.8);drive=mat('Valet charcoal',(.09,.105,.107),.56);earth=mat('Night garden',(.035,.08,.054))
carpet=mat('Carmine runner',(.44,.024,.049));leaf=mat('Palm green',(.047,.20,.099));bright=mat('Sage',(.075,.29,.134))
wood=mat('Palm bark',(.15,.088,.041));brass=mat('Warm brass',(.48,.28,.115),.27);light=mat('Apricot glow',(.96,.51,.20),.27,3)
glass=mat('Rose tinted threshold',(.14,.19,.15),.22);warm=mat('Window glow',(.57,.30,.15),.31,.28);ink=mat('Cool shadow',(.057,.105,.086))
meshes=[]
def mesh(name,v,f,m):
 data=bpy.data.meshes.new(name);data.from_pydata(v,[],f);data.materials.append(m);data.update()
 o=bpy.data.objects.new(name,data);scene.collection.objects.link(o);meshes.append(o);return o
def cube(n,x,y,z,w,d,h,m,rot=0):
 # World-space vertices keep the export lean and interoperable.
 co,si=math.cos(rot),math.sin(rot)
 v=[(x+u*co-v*si,y+u*si+v*co,z+k) for k in (-h/2,h/2) for u,v in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]
 return mesh(n,v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
def ribbon(name,path,width,z,ma):
 v=[]
 for i,p in enumerate(path):
  p=Vector(p);d=(Vector(path[min(i+1,len(path)-1)])-Vector(path[max(0,i-1)])).normalized();n=Vector((-d.y,d.x))*width/2
  for q in (p-n,p+n):v.append((q.x,q.y,z))
 return mesh(name,v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(len(path)-1)],ma)
def polygon(name,pts,z0,z1,m):
 pts=pts[:-1] if pts[0]==pts[-1] else pts
 if sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(pts,pts[1:]+pts[:1]))<0:pts=list(reversed(pts))
 n=len(pts);v=[(x,y,z) for z in (z0,z1) for x,y in pts]
 return mesh(name,v,[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m)
def disc(name,x,y,z,rx,ry,depth,m,n=24):
 return polygon(name,[(x+rx*math.cos(i*math.tau/n),y+ry*math.sin(i*math.tau/n)) for i in range(n)],z,z+depth,m)
def polyline_points(points, intervals, at):
 target=at*sum(intervals);i=0
 while i<len(intervals)-1 and target>intervals[i]:target-=intervals[i];i+=1
 a=Vector(points[i]);b=Vector(points[i+1]);d=b-a
 return a+d*(target/max(intervals[i],.001)),d.normalized()
def lamp(n,xyz,power,color,radius):
 data=bpy.data.lights.new(n,'POINT');data.energy=power;data.color=color;data.shadow_soft_size=radius
 o=bpy.data.objects.new(n,data);scene.collection.objects.link(o);o.location=xyz
cube('Landscape base',-81,14,-.25,245,164,.40,earth)
for key in ('sunset-westbound','sunset-eastbound'):
 path=dat['ways'][key]['points'];ribbon(key,path,8,.012,road)
 p=path[1:-1];ribbon(key+' center marker',p,.09,.015,cream)
path=dat['ways']['arrival-drive']['points'];ribbon('Valet approach centerline · OSM',path,6.9,.03,drive)
ribbon('Valet outbound segment · OSM',dat['ways']['arrival-exit']['points'],5.2,.027,drive)
poly=dat['ways']['hotel-shell']['points'];polygon('Pink Palace main footprint · OSM volume, invented heights',poly,-.08,7.1,pink)
polygon('Main paracap',poly,7.1,7.36,cream)
# Art-directed public front elevation. Door placement and interior depth are not survey data.
gate=Vector(dat['staging']['threshold']);front=Vector((.48,-.877268)).normalized();side=Vector((-front.y,front.x));rot=math.atan2(side.y,side.x)
def loc(s,f): return gate+side*s+front*f
def detail(n,s,f,z,w,d,h,m):
 q=loc(s,f);return cube(n,q.x,q.y,z,w,d,h,m,rot)
detail('Frontage base',0,-.28,.22,27,.85,.44,cream)
detail('Lobby-side built mass',0,-1.9,3.4,27,3.55,6.8,pink)
detail('Ornamental upper frontage, inset wings',0,-1.9,8.35,27,3.5,3.2,pink)
for z in (3.6,7.2,9.95):
 detail('Long stucco cornice',0,-.067,z,27,.44,.19,cream)
for sy in (-1,1):
 for k in range(7):
  x=sy*(3.4+1.35*k)
  for z in (1.95,5.25,8.75):
   detail('Stucco inset trim',x,.105,z,.91,.15,1.61,cream)
   detail('Warm inset window',x,.20,z,.67,.12,1.34,warm)
   detail('Thin rail',x,.29,z-.05,.028,.022,1.34,brass)
for sy in (-1,1):
 detail('Doorside pillar',sy*2.03,.53,1.95,.39,.81,3.9,cream)
 for off in (-.80,.80):
  detail('Brass glazing seam',off,.50,1.62,.04,.07,2.6,brass)
 detail('Double lobby doors',sy*.73,.39,1.65,1.43,.12,2.68,glass)
 detail('Door pull',sy*.24,.52,1.47,.068,.07,.38,light)
detail('Lobby threshold landing',0,1.2,.18,5.44,2.6,.36,cream)
for i in range(4):
 detail('Carpet step',0,2.35+i*.41,.158-i*.032,4.75,.52,.30-i*.062,carpet)
detail('Carmine valet carpet',0,7.2,.022,3.26,9.35,.041,carpet)
for s in (-2.71,2.71):
 for f in (2.3,5.84,9.38,12.2):
  detail('Entry canopy pier',s,f,1.65,.19,.19,3.2,cream)
  detail('Pier shoe',s,f,.10,.40,.40,.21,brass)
def wave_surface(name,s0,s1,m):
 v=[]
 for f in (1.0,12.65):
  for s in (s0,s1):
   q=loc(s,f);v.append((q.x,q.y,3.36+.59*(1-(s/2.89)**2)))
 return mesh(name,v,[(0,1,3,2),(2,3,1,0)],m)
for i in range(26):
 s=-2.89+i*5.78/26;wave_surface('Striped arrival awning',s,s+5.78/26,cream if i%2 else fern)
detail('Canopy fascia',0,12.60,3.35,5.83,.17,.23,fern)
for f in (3.0,6.0,9.0,11.7):
 detail('Canopy wall washer',0,f,3.36,.38,.38,.07,light);q=loc(0,f);lamp('Soft amber under canopy',(q.x,q.y,3.1),46,(1,.62,.33),.58)
def letters(name,body,s,f,z,size,m):
 cu=bpy.data.curves.new(name,'FONT');cu.body=body;cu.align_x='CENTER';cu.align_y='CENTER';cu.size=size;cu.extrude=.006;cu.materials.append(m)
 ob=bpy.data.objects.new(name,cu);scene.collection.objects.link(ob);p=loc(s,f);ob.location=(*p,z)
 ob.rotation_euler=(math.pi/2,0,rot)
 bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.ops.object.convert(target='MESH');meshes.append(bpy.context.object)
letters('Venue name original typesetting','THE BEVERLY HILLS HOTEL',0,12.705,3.35,.188,cream)
letters('Threshold typography','LOBBY',0,.521,3.22,.31,cream)
detail('Roadside style monument',-4.4,14.0,.73,2.8,.40,1.46,pink)
detail('Monument trim',-4.4,14.0,1.49,2.95,.50,.10,cream)
letters('Street number','9641',-4.4,14.231,1.12,.31,cream)
letters('Sunset location marker','SUNSET BOULEVARD',-4.4,14.231,.67,.147,cream)
# Original plant meshes, no photo texture or stock foliage.
def palm(p,h,phase):
 x,y=p;disc('Trunk shoe',x,y,0,.22,.22,h,wood,n=8)
 for i in range(8):
  a=phase+i*math.tau/8;d=Vector((math.cos(a),math.sin(a)));n=Vector((-d.y,d.x));r=1.55+random.random()
  pts=[(0,0,h-.04),(.38,0,h+.28),(.80,0,h+.25),(1.0,0,h-.32)]
  vv=[]
  for t,_,z in pts:
   q=Vector((x,y))+d*r*t;w=.15*math.sin(math.pi*t)
   for qq,zz in ((q-n*w,z-.04),(q,z),(q+n*w,z-.04)):vv.append((*qq,zz))
  mesh('Palm frond',vv,[(3*j+k,3*(j+1)+k,3*(j+1)+k+1,3*j+k+1) for j in range(3) for k in range(2)],leaf if i%2 else bright)
for s in (-1,1):
 for f in (2.7,7.5,12.2,17.0):
  q=loc(s*(4.35+.28*(int(f)%3)),f);disc('Planting bed',q.x,q.y,.022,.99,.83,.105,fern)
  palm(q,4.8+random.random()*2,random.random()*6)
  for i in range(7):
   x=q.x+random.uniform(-.75,.75);y=q.y+random.uniform(-.68,.68)
   disc('Low planting',x,y,.13,.24,.24,random.uniform(.22,.52),leaf,n=8)
segments=[math.dist(a,b) for a,b in zip(path,path[1:])]
for j in range(13):
 p,d=polyline_points(path,segments,j/15);n=Vector((-d.y,d.x));q=p-n*4.7
 palm(q,5+random.random()*4,random.random()*6)
 cube('Valet curb marker',q.x,q.y,.10,.27,.27,.17,cream)
 o=p-n*3.75;cube('Drive lamp base',o.x,o.y,.35,.10,.10,.7,brass);cube('Drive lamp lens',o.x,o.y,.70,.13,.13,.12,light)
# Posed camera travel follows the street/drive leg and then an art-directed carpet leg.
fd=[16.3,10.2,5.1,1.25]
walk=[Vector(p) for p in path[:11]]+[loc(0,f) for f in fd]
camdata=bpy.data.cameras.new('Mall World arrivals lens');cam=bpy.data.objects.new('CAM | Sunset to lobby',camdata);scene.collection.objects.link(cam)
camdata.lens=33;camdata.clip_end=550
scene.camera=cam;scene.render.fps=24
for j,p in enumerate(walk):
 d=(walk[min(j+1,len(walk)-1)]-p) if j<len(walk)-1 else -front
 cam.location=(p.x,p.y,1.73+(.24*max(0,j-len(walk)+4)/3))
 cam.rotation_mode='QUATERNION';cam.rotation_quaternion=Vector((d.x,d.y,-max(.1,d.length*.022))).to_track_quat('-Z','Y')
 f=1 if j==0 else 1+round(sum((walk[k+1]-walk[k]).length for k in range(j))*5)
 cam.keyframe_insert(data_path='location',frame=f);cam.keyframe_insert(data_path='rotation_quaternion',frame=f)
scene.frame_end=f
for name,i in [('Sunset Boulevard',0),('Valet drive',5),('Canopy reveal',len(walk)-4),('Lobby threshold',len(walk)-1)]:
 fr=1+round(sum((walk[k+1]-walk[k]).length for k in range(i))*5);scene.timeline_markers.new(name,frame=fr)
# Secondary fixed entrance review camera; the animated arrival remains active in saved project.
cam2data=bpy.data.cameras.new('Entrance review lens');cam2=bpy.data.objects.new('CAM | entrance review',cam2data);scene.collection.objects.link(cam2)
p=loc(1.42,21.7);cam2.location=(p.x,p.y,2.9);target=loc(0,4.4);cam2.rotation_euler=(Vector((*target,2.35))-cam2.location).to_track_quat('-Z','Y').to_euler();cam2data.lens=30
sun_data=bpy.data.lights.new('Late sun','SUN');sun_data.energy=1.85;sun_data.angle=.14;sun_data.color=(1,.71,.56)
sun=bpy.data.objects.new('Late sun',sun_data);scene.collection.objects.link(sun);sun.rotation_euler=(.8,-.7,-1.25)
scene.world.color=(.29,.24,.25)
scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.24,.31,.47,1);bg.inputs[1].default_value=.49
scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False;scene.render.resolution_x=1120;scene.render.resolution_y=720;scene.render.resolution_percentage=100
future=bpy.data.collections.new('Next pass · planning pins, not measured locations');scene.collection.children.link(future)
for i,(title,comment) in enumerate([
 ('Lobby','Continue from modeled doors. Confirm guest circulation and room dimensions before modeling.'),
 ('Polo Lounge','Public floor plan verifies adjoining lobby circulation; no room geometry borrowed.'),
 ('Polo Garden','Plan documents garden beside the Polo spaces; verify elevation and separate public guest paths.'),
 ('Pool terrace','Venue documents the pool; exact access and grades still to verify.'),
 ('Bungalow garden path','Venue names a continuation between lobby and grounds; not a map of individual units.')
]):
 pin=bpy.data.objects.new('PLANNING | '+title,None);future.objects.link(pin)
 pin.location=(*loc(-10+i*5,-14.8),.8);pin.empty_display_type='PLAIN_AXES';pin.empty_display_size=.55
 pin['Status']=comment
scene.frame_set(1)
bpy.context.preferences.filepaths.save_version=0
name='Mall-World-Beverly-Hills-Hotel-Arrival'
bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')))
bpy.ops.object.select_all(action='DESELECT')
groups={}
for o in meshes:groups.setdefault(o.data.materials[0].name,[]).append(o)
for name_key, group in groups.items():
 bpy.ops.object.select_all(action='DESELECT')
 for o in group:o.select_set(True)
 bpy.context.view_layer.objects.active=group[0]
 if len(group)>1:bpy.ops.object.join()
 group[0].name='Arrival · '+name_key
bpy.ops.object.select_all(action='SELECT')
for o in bpy.context.selected_objects:
 if o.type!='MESH':o.select_set(False)
bpy.ops.export_scene.gltf(filepath=str(out/'beverly-hills-hotel-arrival.glb'),use_selection=True,export_cameras=False,export_lights=False,export_animations=False)
if '--render' in args:
 scene.camera=cam2
 scene.render.image_settings.file_format='PNG';scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)

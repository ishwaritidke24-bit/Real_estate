import bpy, math, random, os, json, numpy as np
from mathutils import Vector
random.seed(24)
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'public','models')
os.makedirs(OUT,exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
M={}
def mat(name,color,rough=.5,metal=0,emission=0,alpha=1):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,alpha);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,alpha);p.inputs['Alpha'].default_value=alpha;p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emission:p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=emission
 if alpha<1:m.surface_render_method='DITHERED'
 M[name]=m;return m
mat('limestone',(.55,.53,.46),.72);mat('ivory',(.79,.74,.63),.6);mat('cream',(.85,.80,.69),.9);mat('taupe',(.38,.31,.25),.92);mat('espresso',(.065,.048,.033),.5);mat('bronze',(.42,.27,.11),.27,.75);mat('black',(.025,.03,.029),.4);mat('glass',(.12,.21,.25),.17,.35,0,.38);mat('window',(.12,.19,.24),.22,.45);mat('litwindow',(.71,.46,.21),.45,0,.55);mat('warm', (1,.66,.28),.4,0,3);mat('leaf',(.085,.14,.056),.85);mat('grass',(.07,.10,.055),1);mat('bark',(.14,.085,.04),1);mat('stone',(.58,.55,.48),.6);mat('rug',(.36,.32,.27),1);mat('art',(.26,.22,.16),.85);mat('sky',(.10,.16,.22),.8)
# Exportable woven fabric/wood textures, not unsupported procedural shader nodes.
rng=np.random.default_rng(19)
for name in ['cream','taupe','rug','espresso','stone']:
 m=M[name];n=256;yy,xx=np.mgrid[0:n,0:n];noise=rng.random((n,n))
 if name=='espresso':v=.84+.1*np.sin(yy*.4+np.sin(xx*.025)*3)+noise*.06
 elif name=='stone':v=.91+.04*np.sin(xx*.03+yy*.07)+noise*.04
 else:v=.87+noise*.10+.03*np.sin(xx*math.pi/2)*np.sin(yy*math.pi/2)
 base=np.array(m.diffuse_color[:3]);pixels=np.ones((n,n,4),dtype=np.float32);pixels[:,:,:3]=v[:,:,None]*base[None,None,:]
 img=bpy.data.images.new(name+'_surface',width=n,height=n);img.pixels.foreach_set(pixels.ravel());img.pack()
 node=m.node_tree.nodes.new('ShaderNodeTexImage');node.image=img;m.node_tree.links.new(node.outputs['Color'],m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
def cube(n,loc,dim,m,bevel=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=n;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(M[m])
 if bevel:
  mod=o.modifiers.new('Soft tailored edges','BEVEL');mod.width=bevel;mod.segments=3
  bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=mod.name)
  for p in o.data.polygons:p.use_smooth=True
 return o
def cyl(n,loc,r,depth,m,vertices=16):
 bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=depth,location=loc);o=bpy.context.object;o.name=n;o.data.materials.append(M[m]);return o
def sphere(n,loc,scale,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=1,location=loc);o=bpy.context.object;o.name=n;o.scale=scale;o.data.materials.append(M[m]);
 for p in o.data.polygons:p.use_smooth=True
 return o
def ring(n,loc,r,m):
 bpy.ops.mesh.primitive_torus_add(major_segments=32,minor_segments=6,location=loc,major_radius=r,minor_radius=.025);o=bpy.context.object;o.name=n;o.data.materials.append(M[m])
def plant(x,y,z,s=1):
 cyl('Bronze planter',(x,y,z+.22*s),.22*s,.44*s,'bronze')
 cyl('Plant stem',(x,y,z+.75*s),.025*s,1.0*s,'bark',8)
 for i in range(9):
  a=i*2.4;sphere('Sculpted foliage',(x+math.cos(a)*.27*s,y+math.sin(a)*.27*s,z+(.65+i*.065)*s),(.22*s,.13*s,.10*s),'leaf')
def export(name):
 if name.startswith('apartment'):
  colliders=[]
  for o in bpy.context.scene.objects:
   if o.type!='MESH':continue
   corners=[o.matrix_world@Vector(v) for v in o.bound_box]
   mn=[min(v[i] for v in corners) for i in range(3)];mx=[max(v[i] for v in corners) for i in range(3)]
   if mx[2]>.9 and mn[2]<2.0:colliders.append({'name':o.name,'min':[mn[0],mn[2],-mx[1]],'max':[mx[0],mx[2],-mn[1]]})
  with open(os.path.join(ROOT,'references','camera-colliders.json'),'w') as f:json.dump(colliders,f)
 # Merge by material: few draw calls, while preserving named architectural level roots.
 meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
 groups={}
 for o in meshes:groups.setdefault(o.data.materials[0].name,[]).append(o)
 for material,objs in groups.items():
  bpy.ops.object.select_all(action='DESELECT')
  for o in objs:o.select_set(True)
  bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();objs[0].name=name+'_'+material
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'blender',name+'.blend'))
 bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,name+'.glb'),export_format='GLB',export_yup=True,export_cameras=False,export_lights=False)
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def facade_level():
 cube('Floor slab',(0,0,0),(18.8,14.7,.28),'limestone',.035)
 # Back wall and solid service core; facade is split into framed glazed bays.
 for side in [-1,1]:
  for y in [-5.1,-1.7,1.7,5.1]:
   cube('Side pier',(side*9,y,1.55),(.40,.38,3.1),'limestone')
   cube('Side glazing',(side*8.94,y+1.55,1.5),(.08,2.7,2.65),'window')
  for x in [-6.3,-2.1,2.1,6.3]:
   lit=random.random()>.45
   cube('Recessed apartment glazing',(x,side*5.9,1.5),(3.65,.10,2.6),'litwindow' if lit else 'window')
   # Visible inset curtains and balcony seating break repetitive flat glazing.
   for dx in [-1.55,1.55]:cube('Window curtain',(x+dx,side*5.98,1.5),(.3,.06,2.5),'taupe' if lit else 'espresso')
   cube('Balcony lounge chair',(x+.9,side*6.5,.47),(.55,.6,.65),'taupe',.08)
   cyl('Balcony occasional table',(x-.4,side*6.5,.45),.26,.06,'bronze',12)
   for dx in [-1.8,0,1.8]:cube('Window mullion',(x+dx,side*5.82,1.5),(.045,.12,2.7),'black')
   cube('Balcony parapet',(x,side*7.15,.6),(3.9,.045,1.05),'glass')
   cube('Bronze railing cap',(x,side*7.15,1.14),(3.9,.055,.045),'black')
   cube('Framing pier',(x-2.0,side*6.5,1.6),(.3,1.7,3.2),'limestone')
   cube('Warm balcony soffit',(x,side*6.2,3.05),(2.7,.07,.025),'warm')
  for x in [-8.7,0,8.7]:
   cube('Charcoal vertical spine',(x,side*6.8,1.6),(.48,.8,3.25),'espresso')
   for d in [-.15,0,.15]:cube('Facade fin',(x+d,side*7.25,1.6),(.04,.15,3.25),'black')
 for x,y in [(-6,6.5),(6,-6.5)]:plant(x,y,.15,.65)
 cube('Soffit',(0,0,3.15),(18.4,14.4,.18),'limestone')
facade_level();export('level')
# Podium, landscaped approach, portico, stepped amphitheatre.
cube('Podium',(0,0,-.65),(20,16,1),'espresso',.08)
cube('Entry canopy',(0,9.6,2.85),(8,5.5,.35),'limestone',.05)
for x in [-3.5,3.5]:cube('Portico pier',(x,10.8,1.35),(.45,.65,2.9),'limestone')
for x in [-3,3]:cube('Entrance screen',(x,7.6,1.4),(1,.1,2.6),'window')
cube('Entrance glazing',(0,7.8,1.4),(4,.12,2.6),'window')
for x in [-2,0,2]:cube('Entrance bronze stile',(x,7.65,1.4),(.055,.07,2.7),'bronze')
cube('Arrival path',(0,15,-.17),(7,10,.15),'stone')
for side in [-1,1]:
 cube('Raised planting bed',(side*8,10,.1),(5,5,.4),'espresso',.1)
 for i in range(12):plant(side*(6+random.random()*4),8+random.random()*4,.3,1+random.random())
for i in range(4):cube('Amphitheatre terrace',(-15-i*.6,-3,-.1+i*.22),(3,11-i,.4),'stone')
for x in [-13,13]:
 for y in [-10,0,12]:
  cyl('Tree trunk',(x,y,2),.17,4,'bark')
  for j in range(140):
   a=random.random()*math.tau;r=random.random()**.5*1.9;z=random.uniform(3.6,5.4)
   sphere('Tree foliage',(x+math.cos(a)*r,y+math.sin(a)*r,z),(.28,.32,.18),'leaf')
for x in [-4.6,4.6]:
 for y in [13,17,21]:cube('Bollard',(x,y,.35),(.12,.12,.9),'black');cube('Bollard lamp',(x,y,.75),(.14,.14,.12),'warm')
export('landscape')

def panel_wall(x,y,w):
 cube('Panel wall',(x,y,1.55),(w,.16,3.1),'ivory')
 for z in [.18,2.65]:cube('Wall moulding',(x,y-.1,z),(w,.035,.04),'cream')
 for px in [x-w*.40,x+w*.40]:cube('Panel stile',(px,y-.1,1.5),(.035,.035,2.3),'cream')
def lamp(x,y,z):
 cyl('Lamp base',(x,y,z),.17,.045,'bronze');cyl('Lamp stem',(x,y,z+.18),.035,.35,'bronze');cyl('Linen lampshade',(x,y,z+.45),.23,.32,'cream',24);sphere('Lamp light',(x,y,z+.4),(.10,.10,.1),'warm')
def chandelier(x,y,r=.65):
 for z,rr in [(2.65,r),(2.38,r*.75)]:
  ring('Chandelier bronze ring',(x,y,z),rr,'bronze')
  for i in range(28):
   a=i*math.tau/28;cyl('Crystal pendant',(x+rr*math.cos(a),y+rr*math.sin(a),z-.13),.026,.26,'cream',6)
 cyl('Chandelier drop',(x,y,2.9),.015,.4,'bronze',8)
def chair(x,y,rot=0):
 parts=[]
 parts.append(cube('Upholstered dining seat',(x,y,.48),(.57,.6,.15),'taupe',.06))
 parts.append(cube('Curved chair back',(x,y+.25,.78),(.59,.12,.53),'taupe',.06))
 for dx in [-.22,.22]:
  for dy in [-.22,.22]:parts.append(cube('Chair bronze legs',(x+dx,y+dy,.23),(.035,.035,.46),'bronze'))
 for o in parts:
  ox,oy=o.location.x-x,o.location.y-y;o.location.x=x+ox*math.cos(rot)-oy*math.sin(rot);o.location.y=y+ox*math.sin(rot)+oy*math.cos(rot);o.rotation_euler.z=rot
def bedroom(x,y,variant=0):
 cube('Bedroom rug',(x,y,.03),(3.4,3.6,.035),'rug',.05)
 cube('Upholstered bed base',(x,y,.28),(2.2,2.25,.48),'taupe',.12)
 cube('Mattress',(x,y,.58),(2.12,2.2,.28),'cream',.13)
 cube('Folded duvet',(x,y-.35,.76),(2.16,1.4,.16),'taupe' if variant else 'ivory',.08)
 cube('Tall padded headboard',(x,y+1.15,1.05),(2.45,.18,1.8),'taupe' if variant else 'cream',.07)
 for dx in [-.55,.55]:cube('Bed pillow',(x+dx,y+.72,.83),(.85,.48,.18),'cream',.09)
 for dx in [-1.5,1.5]:
  cube('Bedside cabinet',(x+dx,y+.85,.35),(.55,.55,.7),'espresso',.025);cube('Cabinet bronze trim',(x+dx,y+.56,.45),(.42,.02,.025),'bronze');lamp(x+dx,y+.85,.73)
 for k in range(5):
  cube('Wardrobe panel',(x+2.15,y-1+k*.5,1.5),(.52,.48,2.9),'espresso');cube('Wardrobe bronze rail',(x+1.87,y-1+k*.5,1.5),(.025,.025,2.85),'bronze')
 chandelier(x,y,.5)
 for i in range(20):cyl('Curtain pleat',(8.75,y-1.5+i*.15,1.55),.06,2.95,'cream',8)
def apartment(bhk):
 cube('Apartment foundation',(0,0,-.13),(18,14,.25),'limestone')
 cube('Pale quiet flooring',(0,0,.005),(17.8,13.8,.045),'ivory')
 # Main entrance is centered on positive Y (negative Three.js Z).
 for x in [-5,5]:panel_wall(x,7,8)
 for x in [-9,9]:cube('Side wall',(x,0,1.55),(.15,14,3.1),'ivory')
 # Hall is x -1.2..1.2. Openings at y=4,0,-4 allow smooth circulation.
 for side in [-1,1]:
  for y,h in [(6.1,1.8),(2,1.8),(-2,1.8),(-6,1.8)]:cube('Corridor partition',(side*1.4,y,1.55),(.14,h,3.1),'ivory')
  for y in [4,0,-4]:cube('Door lintel',(side*1.4,y,2.85),(.16,2.2,.5),'ivory')
 # Bedrooms occupy the right, separated by real partition walls.
 for y in [2,-2]:panel_wall(5.2,y,7.4)
 for y,v in [(4.2,0),(.2,1),(-3.8,2)]:bedroom(5,y,v)
 # Living/dining salon on left. Main camera lane stays x=-2.5.
 cube('Living rug',(-5,3,.045),(5.8,4.7,.04),'rug',.06)
 cube('Sofa plinth',(-6.5,3.5,.22),(1.1,3.4,.25),'espresso',.08)
 cube('Sofa back',(-7.05,3.5,.78),(.27,3.55,.95),'cream',.12)
 for y in [2.3,3.5,4.7]:
  cube('Sofa seat',(-6.4,y,.5),(1.12,1.12,.30),'cream',.12)
  o=cube('Sofa scatter cushion',(-6.85,y,.93),(.26,.66,.59),'taupe',.10);o.rotation_euler.y=-.18
 for y in [1.7,5.3]:cube('Sofa arm',(-6.45,y,.68),(1.4,.25,.65),'cream',.09)
 cyl('Coffee table bronze pedestal',(-4.8,3.5,.22),.43,.4,'bronze',32);cyl('Round stone coffee table',(-4.8,3.5,.46),.85,.09,'stone',40)
 cyl('Coffee table vase',(-4.8,3.5,.62),.12,.28,'espresso',16)
 cube('Art book',(-4.5,3.5,.53),(.4,.3,.05),'cream')
 cube('TV feature wall',(-1.55,5.8,1.5),(.14,1.9,2.9),'stone')
 cube('TV screen',(-1.66,5.8,1.65),(.055,1.45,.9),'black',.025)
 cube('Low media cabinet',(-2,5.8,.25),(.65,1.9,.4),'espresso',.04)
 for y in [1.4,5.5]:lamp(-7.1,y,.8)
 plant(-7.8,6,.06,1.3)
 for i in range(28):cyl('Salon curtain pleat',(-8.8,1.7+i*.16,1.55),.065,2.95,'cream',8)
 for y in [2.8,4.6]:
  cube('Living bronze artwork frame',(-8.87,y,1.7),(.04,1.15,1.5),'bronze')
  cube('Living art canvas',(-8.83,y,1.7),(.025,1.07,1.42),'art')
 chandelier(-5,3.5)
 # Dining lives behind living; walking path along hall remains open.
 cube('Dining table',(-5,-.5,.8),(2.7,1.05,.12),'stone',.07)
 for x in [-5.9,-4.1]:cube('Dining table pedestal',(x,-.5,.38),(.14,.65,.76),'bronze')
 for x in [-5.9,-5,-4.1]:chair(x,.42,0);chair(x,-1.42,math.pi)
 for x in [-5.7,-5,-4.3]:cyl('Pendant drop',(x,-.5,2.55),.015,.9,'bronze');sphere('Opal globe pendant',(x,-.5,2.08),(.17,.17,.17),'warm')
 # Kitchen back left, countertop extends along exterior wall.
 for i in range(7):
  y=-5.9+i*.58;cube('Grey kitchen base',(-8.35,y,.45),(1.05,.55,.9),'taupe',.02);cube('Upper cabinet',(-8.5,y,2.18),(.75,.55,.95),'cream',.02);cube('Cabinet handle',(-7.80,y,.70),(.025,.22,.025),'bronze')
 cube('Kitchen countertop',(-8.3,-4.15,.94),(1.15,4.1,.08),'stone',.02)
 cube('Counter lighting',(-8.09,-4.15,1.67),(.04,4,.03),'warm')
 cube('Refrigerator',(-7,-6.3,1.18),(1,.9,2.36),'black',.04)
 cube('Breakfast island',(-5.2,-4.1,.46),(1.2,2.3,.92),'taupe',.035);cube('Island stone top',(-5.2,-4.1,.98),(1.4,2.5,.12),'stone',.025)
 for y in [-4.6,-3.6]:chair(-3.9,y,math.pi/2)
 for y in [-4.7,-3.7]:cyl('Hob burner',(-8.25,y,1),.17,.025,'black',20)
 # Balcony at rear with a wide open accessible doorway from hall.
 cube('Balcony deck',(0,-8,.0),(18,2,.2),'taupe')
 for x in [-5.2,5.2]:cube('Rear glass wall',(x,-7,1.5),(7.4,.07,2.9),'glass')
 cube('Balcony glass railing',(0,-9,.57),(18,.06,1.1),'glass');cube('Railing cap',(0,-9,1.15),(18,.06,.04),'bronze')
 for x in [-8,-4,4,8]:cube('Balcony baluster',(x,-9,.6),(.035,.06,1.2),'black')
 for x in [-7,7]:plant(x,-8,.1,1.4)
 chair(3,-8,math.pi);chair(5,-8,math.pi);cyl('Balcony table',(4,-8,.55),.38,.07,'stone')
 # Foyer console, fluted detailing, framed artwork.
 cube('Foyer console',(-.85,5.8,.48),(.35,1.5,.8),'espresso',.025)
 for i in range(15):cube('Foyer fluting',(-1.28,5.3+i*.09,1.6),(.025,.025,2.5),'bronze')
 cube('Framed foyer art',(-1.19,5.9,1.8),(.04,.65,.9),'bronze');cube('Foyer artwork',(-1.16,5.9,1.8),(.025,.58,.82),'art')
 if bhk==4:
  # Alternate reference suite changes actual furniture/material geometry.
  panel_wall(-5.2,-2.05,7.4)
  bedroom(-5,-4.4,2)
 # Ceiling edge beams and continuous warm cove, leaving cutaway roof open.
 for x in [-8.8,8.8]:cube('Cove beam',(x,0,2.96),(.26,13.8,.23),'cream');cube('Cove strip',(x,0,2.82),(.04,13.6,.025),'warm')
 for y in [-6.8,6.8]:cube('Ceiling edge',(0,y,2.96),(17.7,.2,.23),'cream')
 export('apartment'+str(bhk))
apartment(3)
# 4 BHK styling is documented in references; only one estimated 3-room layout is exposed.
with open(os.path.join(OUT,'metadata.json'),'w') as f:json.dump({'status':'provisional','levelCount':9,'levelHeight':3.3,'sources':'16 property reference images; no verified drawings','apartment':'3 BHK reference study; room adjacency estimated'},f,indent=2)
print('ASSET_BUILD_COMPLETE')

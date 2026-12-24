"""Original District Design furniture collection. Run: blender -b -t 2 -P tools/build_models.py.
Coordinates in metres; Blender -Y is the furniture front, Z up.
Compact lossless gzip wraps glTF binaries, reducing static-host download size.
"""
import bpy, math, random, pathlib, gzip, sys
from mathutils import Vector
from math import sin, cos, pi
OUT=pathlib.Path(__file__).resolve().parents[1]/'public'/'models'
OUT.mkdir(parents=True,exist_ok=True)
random.seed(29)
M={}
def material(name,color,rough=.65,metal=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    M[name]=m;return m
def materials():
    M.clear()
    material('tint_fabric',(.73,.68,.58),.91)
    material('tint_leather',(.36,.16,.07),.54)
    material('tint_wood',(.22,.095,.04),.44)
    material('frame_walnut',(.19,.078,.029),.48)
    material('tint_rug',(.68,.59,.44),.98)
    material('cream_knit',(.66,.53,.37),.92)
    material('sage_fabric',(.19,.24,.095),.9)
    material('oat_fabric',(.73,.63,.47),.92)
    material('dark_metal',(.065,.061,.045),.37,.68)
    material('tint_metal',(.32,.22,.095),.34,.68)
    material('sand_stone',(.59,.49,.35),.84)
    material('soil',(.07,.042,.022),.96)
    material('bark',(.21,.12,.055),.91)
    material('tint_leaf',(.17,.23,.055),.73)
    material('leaf_light',(.28,.34,.095),.78)
    material('paper',(.79,.72,.56),.95)
def reset():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes,bpy.data.curves,bpy.data.materials):
        for d in list(datablocks):
            if d.users==0:datablocks.remove(d)
    materials()
def mesh(name,vs,fs,mat,uv=None):
    d=bpy.data.meshes.new(name);d.from_pydata(vs,[],fs);d.update()
    o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);d.materials.append(M[mat])
    for p in d.polygons:p.use_smooth=True
    if uv is not None:
        layer=d.uv_layers.new()
        for face in d.polygons:
            for li in face.loop_indices:layer.data[li].uv=uv[d.loops[li].vertex_index]
    return o
def assign(o,name,mat):
    o.name=name;o.data.materials.append(M[mat]);return o
def bevel(o,width,segments=3):
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    mod=o.modifiers.new('Soft edge','BEVEL');mod.width=width;mod.segments=segments
    mod=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');mod.keep_sharp=True
    return o
def block(name,pos,dim,mat,r=.035,rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.dimensions=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.rotation_euler.x=rot
    assign(o,name,mat);bevel(o,min(r,min(dim)*.45),4)
    return o
def cyl(name,pos,r1,r2,h,mat,n=48):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r1,radius2=r2,depth=h,location=pos)
    o=assign(bpy.context.object,name,mat);bevel(o,min(.012,h*.15,r1*.16),3)
    for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
    return o
def rod(name,a,b,r1,r2,mat,n=16):
    a,b=Vector(a),Vector(b);o=cyl(name,(a+b)/2,r1,r2,(a-b).length,mat,n)
    o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();return o
def cord(name,pts,r,mat,closed=False,res=2):
    d=bpy.data.curves.new(name,'CURVE');d.dimensions='3D';d.bevel_depth=r;d.bevel_resolution=res
    s=d.splines.new('POLY');s.points.add(len(pts)-1)
    for p,co in zip(s.points,pts):p.co=(*co,1)
    s.use_cyclic_u=closed;o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);d.materials.append(M[mat]);return o
def rounded_loop(w,d,r,z,count=12):
    points=[]
    for cx,cy,a in [(w/2-r,d/2-r,0),(-w/2+r,d/2-r,pi/2),(-w/2+r,-d/2+r,pi),(w/2-r,-d/2+r,3*pi/2)]:
        for j in range(count): 
            t=a+j*pi/2/(count-1);points.append((cx+r*cos(t),cy+r*sin(t),z))
    return points
def cushion(name,pos,dim,mat,rounding=.095,tilt=0,wrinkle=.008,piping=False,n=18):
    # Round-box panel geometry with irregular upholstery tension on the broad faces.
    # Grid vertices are welded across opposing panels so shading stays continuous.
    half=Vector(dim)/2;radius=min(rounding,*half)*.94
    inner=Vector([h-radius for h in half]);vs=[];fs=[];uv=[];lookup={}
    def vertex(p):
        key=tuple(round(x,6) for x in p)
        if key in lookup:return lookup[key]
        base=Vector([max(-inner[k],min(inner[k],p[k])) for k in range(3)])
        direction=(Vector(p)-base).normalized();q=base+direction*radius
        x,y,z=[p[k]/half[k] for k in range(3)]
        # A little material gathering, not a mathematically perfect box.
        grain=sin(x*9+y*3)*sin(z*7-y*4)+.42*cos(x*18+z*12)*sin(y*9)
        edge=(max(abs(x),abs(y),abs(z))-.65)
        q+=direction*(wrinkle*.23*grain*(.45+max(0,edge)))
        i=len(vs);vs.append(tuple(q));uv.append(((x+1)/2+.30*(z+1)/2,(y+1)/2+.35*(z+1)/2));lookup[key]=i
        return i
    for axis in range(3):
        u=(axis+1)%3;v=(axis+2)%3
        for side in [-1,1]:
            grid=[]
            for j in range(n+1):
                for i in range(n+1):
                    p=[0,0,0];p[axis]=half[axis]*side;p[u]=half[u]*(2*i/n-1);p[v]=half[v]*(2*j/n-1);grid.append(vertex(p))
            for j in range(n):
                for i in range(n):
                    a=j*(n+1)+i;f=(grid[a],grid[a+1],grid[a+n+2],grid[a+n+1]);fs.append(f if side==1 else f[::-1])
    o=mesh(name,vs,fs,mat,uv);o.location=pos;o.rotation_euler.x=tilt
    if piping:
        pts=rounded_loop(dim[0]-.002,dim[1]-.002,min(rounding,dim[0]*.24,dim[1]*.24),0,9)
        pipe=cord(name+' welt seam',pts,.0038,mat,True,1);pipe.location=pos;pipe.rotation_euler.x=tilt
    return o
def throw_blanket(cx):
    # Folded knitted throw hangs across the front of the chaise, with relaxed asymmetrical folds.
    profile=[(.39,.51),(.17,.53),(-.11,.54),(-.36,.55),(-.62,.53),(-.73,.48),(-.77,.34),(-.79,.20),(-.81,.09),(-.81,.028)]
    v=[];uv=[];f=[];nx=30
    for j,(y,z) in enumerate(profile):
        for i in range(nx+1):
            u=i/nx;t=j/(len(profile)-1);wave=sin(u*39+t*3)+.35*sin(u*73-t*4)
            v.append((cx+(u-.5)*.54+.04*sin(t*5), y+.014*wave*t,z+.017*wave*(1-.40*t)))
            uv.append((u*2,t*4))
    for j in range(len(profile)-1):
        for i in range(nx):
            k=j*(nx+1)+i;f.append((k,k+1,k+nx+2,k+nx+1))
    mesh('Knitted draped throw',v,f,'cream_knit',uv)
def sofa(sectional=True,w=3.25,d=1.65,h=.86):
    sw=(w-.49)/3;front=-d/2; back=d/2 if not sectional else .64
    body_y=.07 if not sectional else .27
    base_depth=d if not sectional else 1.05
    cushion('Upholstered platform',(0,body_y,.205),(w-.05,base_depth-.04,.35),'tint_fabric',.13,n=14)
    for x in [-w/2+.23,w/2-.23]:
        cushion('Rolled soft arm',(x,body_y,.36),(.40,base_depth-.07,.58),'tint_fabric',.14,wrinkle=.009,n=17)
    cushion('Deep back support',(0,body_y+base_depth/2-.16,.55),(w-.40,.28,.59),'tint_fabric',.11,tilt=-.08,n=15)
    for i in range(3):
        x=(i-1)*sw;long=sectional and i==0;dep=d-.20 if long else base_depth-.24;y=.03 if long else body_y-.09
        if long:cushion('Chaise base',(x,y,.205),(sw+.018,dep,.35),'tint_fabric',.11,n=15)
        cushion('Feather seat cushion',(x,y,.43),(sw-.018,dep,.21),'tint_fabric',.105,wrinkle=.012,piping=True,n=22)
        cushion('Loose down back cushion',(x,body_y+base_depth/2-.25,.67),(sw-.018,.27,.40),'tint_fabric',.125,tilt=-.15,wrinkle=.012,n=20)
    for i,(x,z,mat) in enumerate([(-w/2+.47,.64,'oat_fabric'),(-w/2+.86,.63,'sage_fabric'),(w/2-.49,.63,'oat_fabric'),(w/2-.86,.63,'sage_fabric')]):
        o=cushion('Throw pillow',(x,body_y+base_depth/2-.48,z),(.39,.19,.40),mat,.087,tilt=-.23,wrinkle=.013,n=17);o.rotation_euler.y=(-1 if i%2 else 1)*.20
    if sectional:throw_blanket(-sw+.04)
def armchair(mat='tint_leather',metal=False):
    frame='dark_metal' if metal else 'frame_walnut'
    for x in [-.405,.405]:
        rod('Tapered front leg',(x,-.37,.025),(x,-.27,.65),.027,.046,frame)
        rod('Raked rear leg',(x,.37,.024),(x,.28,.73),.030,.039,frame)
        rod('Seat side rail',(x,-.31,.34),(x,.30,.31),.035,.035,frame)
        block('Solid sculpted armrest',(x,-.006,.665),(.081,.70,.052),frame,.025,rot=.04)
    rod('Front cross rail',(-.40,-.30,.34),(.40,-.30,.34),.031,.031,frame)
    rod('Rear cross rail',(-.40,.29,.33),(.40,.29,.33),.031,.031,frame)
    rod('Upper back brace',(-.405,.302,.687),(.405,.302,.687),.025,.025,frame)
    for side in (-1,1):
        rod('Back stile',(side*.348,.31,.318),(side*.348,.365,.822),.02,.02,frame)
    cushion('Deep seat upholstery',(0,-.025,.43),(.76,.69,.19),mat,.087,tilt=-.06,wrinkle=.013,piping=True,n=22)
    cushion('Inclined back cushion',(0,.246,.722),(.74,.232,.48),mat,.102,tilt=-.21,wrinkle=.013,n=21)
    o=cushion('Accent lumbar pillow',(.115,.028,.639),(.34,.16,.28),'sage_fabric',.072,tilt=-.22,wrinkle=.013,n=17);o.rotation_euler.y=-.13
def barrel(w=1.02,d=.94,h=.96):
    # Sweep a padded U with elliptical end domes; no intersecting arm caps.
    vs=[];fs=[];uv=[];n=104;m=36
    for i in range(n+1):
        u=min(1,max(0,(i-10)/(n-20)))
        t=-.196*pi+u*1.392*pi
        lift=(sin(t)+.58)/1.58
        top=.674+.264*lift
        phi=max(0,10-i,i-(n-10))*.049*pi
        reach=.127*sin(phi)*(-1 if i<10 else 1)
        for j in range(m):
            b=j*2*pi/m
            side=math.copysign(abs(cos(b))**.67,cos(b))
            high=math.copysign(abs(sin(b))**.67,sin(b))
            r=.107*side*cos(phi)
            z=(top+.145)/2+(top-.145)/2*high*cos(phi)
            vs.append(((.408+r)*cos(t)-reach*sin(t),(.36+r)*sin(t)+reach*cos(t)+.002,z))
            uv.append((i/n*2.5,j/m))
    for i in range(n):
        for j in range(m):
            k=i*m+j;l=i*m+(j+1)%m
            fs.append((k,k+m,l+m,l))
    fs.extend([tuple(range(m)),tuple(n*m+j for j in reversed(range(m)))])
    mesh('Sculpted continuous shell',vs,fs,'tint_fabric',uv)
    cyl('Recessed swivel base',(0,0,.081),.35,.36,.162,'frame_walnut')
    cushion('Soft upholstered deck',(0,-.037,.229),(.79,.77,.19),'tint_fabric',.093,n=22)
    cushion('Sculpted seat',(0,-.094,.391),(.678,.674,.184),'tint_fabric',.091,n=30,piping=True)
    cushion('Loose back pillow',(0,.166,.654),(.577,.178,.384),'tint_fabric',.088,tilt=-.16,wrinkle=.014,n=26)
def table():
    # Single turned profile: undercut reveal and shaped base have no floating
    # rods, coincident caps or impossible seams. Planar UV on lid, edge grain on sides.
    profile=[(.446,0),(.456,.006),(.456,.017),(.472,.021),(.476,.027),(.476,.262),(.474,.27),(.459,.275),(.459,.291),(.663,.291),(.671,.294),(.675,.302),(.675,.411),(.672,.418),(.664,.42)]
    n=160;vs=[];fs=[];uv=[]
    for r,z in profile:
        for k in range(n+1):
            t=k*2*pi/n
            vs.append((r*cos(t),r*sin(t),z));uv.append((k/n*2.3,z*.86))
    for j in range(len(profile)-1):
        for k in range(n):
            i=j*(n+1)+k;fs.append((i,i+1,i+n+2,i+n+1))
    for r,z in [profile[0],profile[-1]]:
        start=len(vs)
        for k in range(n):
            t=k*2*pi/n;x=r*cos(t);y=r*sin(t);vs.append((x,y,z));uv.append((.5+.39*x,.5+.39*y))
        face=tuple(range(start,start+n));fs.append(face if z else face[::-1])
    mesh('Turned walnut with eased edge',vs,fs,'tint_wood',uv)
def sideboard():
    block('Cabinet case',(0,0,.42),(1.87,.46,.62),'tint_wood',.025)
    block('Shadow plinth',(0,0,.065),(1.73,.38,.13),'frame_walnut',.018)
    for j in range(3):
        x=(j-1)*.62;block('Inset door',(x,-.239,.424),(.607,.042,.56),'tint_wood',.008)
        for k in range(16):
            xp=x+(k-7.5)*.035;block('Solid oak fluting',(xp,-.265,.424),(.022,.027,.54),'tint_wood',.011)
        block('Recessed brass pull',(x,-.282,.613),(.12,.015,.026),'tint_metal',.009)
    block('Solid polished top',(0,0,.758),(1.90,.49,.064),'tint_wood',.018)
def rug():
    cushion('Woven wool body',(0,0,.012),(2.95,2.14,.024),'tint_rug',.010,wrinkle=.0008,n=24)
    for y in [-1.063,1.063]:
        cord('Hem binding',[(-1.46,y,.016),(1.46,y,.016)],.009,'tint_rug')
    for x in [-1.47,1.47]:
        cord('Hand sewn side binding',[(x,-1.05,.016),(x,1.05,.016)],.009,'tint_rug')
def tree():
    cyl('Textured stoneware planter',(0,0,.235),.19,.245,.47,'sand_stone',64)
    cyl('Potting soil',(0,0,.466),.218,.218,.018,'soil',48)
    random.seed(983);r=random.random
    trunk=[(0,0,.46),(.035,-.02,.82),(-.036,.018,1.2),(.035,.025,1.65),(.015,.05,1.96)]
    for i in range(len(trunk)-1):rod('Olive trunk',trunk[i],trunk[i+1],.034-i*.006,.027-i*.006,'bark',11)
    vs=[];fs=[];uv=[]
    def twig(a,b,base,tip):
        vs,fs,uv=woodvs,woodfs,wooduv
        d=(b-a).normalized();u=d.orthogonal().normalized();v=d.cross(u)
        idx=len(vs)
        for point,radius in [(a,base),(b,tip)]:
            for k in range(6):
                f=pi*k/3;vs.append(tuple(point+radius*(u*cos(f)+v*sin(f))));uv.append((k/6,0 if point==a else 1))
        for k in range(6):
            q=idx+k;l=idx+(k+1)%6;fs.append((q,l,l+6,q+6))
    woodvs=[];woodfs=[];wooduv=[]
    for i in range(46):
        t=i*2.39996;z=.89+i/46*1.01;rad=(.20+.25*sin(i/46*pi))*(.78+.43*r())
        lo,hi=next((a,b) for a,b in zip(trunk,trunk[1:]) if a[2]<=z-.19<=b[2])
        a=Vector(lo).lerp(Vector(hi),(z-.19-lo[2])/(hi[2]-lo[2]));b=Vector((rad*cos(t),rad*sin(t),z+.06+r()*.16))
        twig(a,b,.010,.004)
        for j in range(3):
            angle=t+(r()-.5)*1.65;start=a.lerp(b,.44+j*.21);end=b+Vector((.17*cos(angle),.17*sin(angle),.11+r()*.095))
            twig(start,end,.0035,.0016)
            for k in range(12):
                p=start.lerp(end,.12+k*.079);ang=angle+(-1 if k%2 else 1)*(.62+r()*.45)
                direction=Vector((cos(ang),sin(ang),.24+r()*.70)).normalized();across=Vector((-direction.y,direction.x,0)).normalized()
                length=.104+r()*.072;width=.021+r()*.017
                v0=len(vs);vs.extend([tuple(p),tuple(p+direction*length*.47+across*width),tuple(p+direction*length+Vector((0,0,.009))),tuple(p+direction*length*.47-across*width),tuple(p+direction*length*.47+Vector((0,0,.009)))])
                uv.extend([(0,.5),(.5,1),(1,.5),(.5,0),(.5,.5)]);fs.extend([(v0,v0+1,v0+4),(v0+1,v0+2,v0+4),(v0+2,v0+3,v0+4),(v0+3,v0,v0+4)])
    mesh('Connected woody shoots',woodvs,woodfs,'bark',wooduv)
    o=mesh('Olive leaves with central creases',vs,fs,'tint_leaf',uv);o.data.materials.append(M['leaf_light'])
    for p in o.data.polygons:p.material_index=1 if (p.index//4)%5==0 else 0
def export(name,fn):
    reset();fn()
    # Join geometry by material to reduce draw calls, preserving authored material roles.
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active=bpy.context.selected_objects[0]
    bpy.ops.object.convert(target='MESH')
    objects=list(bpy.context.selected_objects);groups={}
    for o in objects:
        if o.type=='MESH':
            key=tuple(m.name for m in o.data.materials);groups.setdefault(key,[]).append(o)
    for key,objs in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:o.select_set(True)
        bpy.context.view_layer.objects.active=objs[0]
        if len(objs)>1:bpy.ops.object.join()
        bpy.context.object.name='_'.join(key)
    bpy.ops.object.select_all(action='SELECT')
    path=OUT/(name+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_apply=True,export_yup=True,export_texcoords=True,export_normals=True,export_materials='EXPORT')
    data=path.read_bytes();(OUT/(name+'.glb.gz')).write_bytes(gzip.compress(data,compresslevel=9,mtime=0));path.unlink()
    print('MODEL',name,len(data),(OUT/(name+'.glb.gz')).stat().st_size,flush=True)
catalog={'sonoma':lambda:sofa(),'aline':lambda:sofa(False,2.7,1.04,.93),'linden':lambda:armchair(),'rivermere':lambda:armchair('tint_fabric'),'orwell':lambda:armchair('tint_fabric',True),'vale':barrel,'archer':table,'bento':sideboard,'wool':rug,'olive':tree}
requested=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for name,fn in catalog.items():
    if not requested or name in requested:export(name,fn)

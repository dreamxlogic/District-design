"""District Design 0.5: originally authored high-resolution upholstery.
Build compact glTF meshes, metric UVs, sewn/piped details, and local vertex
occlusion derived from geometric hemisphere rays. No paid software or assets.
Run: blender -b -t 4 -P tools/build_soft_furnishings.py
"""
import sys, pathlib, math, gzip, json, random, time
from math import sin,cos,pi,exp,sqrt
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
import bpy
sys.path.insert(0,str(pathlib.Path(__file__).parent))
# Import the existing helper functions without triggering its batch.
targets=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
sys.argv=sys.argv[:sys.argv.index("--")] if "--" in sys.argv else sys.argv
sys.argv.extend(['--','__helpers_only__'])
import build_models as bm
OUT=bm.OUT
ROOT=OUT.parent.parent
M=bm.M

def tex_uv(o,tile=.28):
    # UVs are world-metric; each independently cut upholstery panel has
    # a stable weave direction and approximately correct textile density.
    me=o.data
    uv=me.uv_layers.active or me.uv_layers.new(name='Metric weave')
    for f in me.polygons:
        n=f.normal;axis=max(range(3),key=lambda k:abs(n[k]));u=(axis+1)%3;v=(axis+2)%3
        for loop in f.loop_indices:
            q=me.vertices[me.loops[loop].vertex_index].co
            uv.data[loop].uv=(q[u]/tile,q[v]/tile)
    return o

def softbox(name,pos,dim,mat,rounding=.09,n=30,seat=False,seed=0,wrinkle=.008):
    half=Vector(dim)/2;rad=min(rounding,*half)*.985
    inner=Vector([h-rad for h in half]);vs=[];fs=[];lookup={}
    def vertex(p):
        key=tuple(round(v,7) for v in p)
        if key in lookup:return lookup[key]
        base=Vector([max(-inner[k],min(inner[k],p[k])) for k in range(3)])
        direction=(Vector(p)-base).normalized();q=base+direction*rad
        x,y,z=[p[k]/half[k] for k in range(3)]
        # Broad fabric tension is calm in the center and puckers at the panel edges.
        edge=max(abs(x),abs(y));g=sin(x*17+y*6+seed)*sin(y*15+z*2+seed*.6)
        gathered=(exp(-((abs(x)-.84)*10)**2)+exp(-((abs(y)-.84)*10)**2))*.5
        q+=direction*(wrinkle*(.22*g+.64*gathered*sin(x*33+y*23+seed)))
        if seat and direction.z>.3:
            # Compressed cushion rear where a back cushion and throw pillow rest.
            dent=.022*exp(-((x+.63)*2.7)**2-((y-.62)*3.4)**2)+.018*exp(-((x-.64)*3.2)**2-((y-.57)*3.1)**2)
            q.z-=direction.z*dent
            q.z+=.011*direction.z*(1-x*x)*(1-y*y)+.006*direction.z*sin(x*4+seed)*cos(y*4)
        j=len(vs);lookup[key]=j;vs.append(tuple(q));return j
    for axis in range(3):
        u=(axis+1)%3;v=(axis+2)%3
        for side in (-1,1):
            grid=[]
            for j in range(n+1):
                for i in range(n+1):
                    p=[0]*3;p[axis]=side*half[axis];p[u]=half[u]*(2*i/n-1);p[v]=half[v]*(2*j/n-1);grid.append(vertex(p))
            for j in range(n):
                for i in range(n):
                    a=j*(n+1)+i;f=(grid[a],grid[a+1],grid[a+n+2],grid[a+n+1]);fs.append(f if side>0 else f[::-1])
    o=bm.mesh(name,vs,fs,mat);o.location=pos;tex_uv(o)
    return o

def sewn_seat(name,pos,dim,seed):
    o=softbox(name,pos,dim,'tint_fabric',.10,34,True,seed,.008)
    points=bm.rounded_loop(dim[0]-.001,dim[1]-.001,.097,.002,18)
    p=bm.cord(name+' double welt',points,.0032,'fabric_welt',True,2);p.location=pos
    return o
    return o

def pillow(name,w,h,depth,mat,base=0,center=(0,0),lean=-.20,roll=0,seed=1,standalone=False):
    # Two individually tensioned fabric panels meet at a narrow sewn edge.
    n=52;vs=[];faces=[];uv=[];idx={};seam=[]
    def point(u,v,side):
        edge=max(abs(u),abs(v));puff=(max(0,1-u*u)*max(0,1-v*v))**.42
        elongated=w/h>1.6
        corner_round=1-.045*abs(u*v)**6
        x=u*w/2*corner_round*(1-(.015*abs(v)**7 if elongated else .055*(1-v*v)))+.014*w*sin(v*3+seed)*max(0,1-u*u)
        z=v*h/2*corner_round*(1-(.035*abs(u)**8 if elongated else (.055 if v>0 else -.018)*(1-u*u)))+(.023 if elongated else .038)*h*sin(u*2.9+seed*.7)*max(0,1-v*v)
        # Fold lines originate at seam and compressed bottom corners; center stays plump.
        bottom=exp(-4.8*(v+1));corners=exp(-7*(1-edge))
        ripple=(.012*sin(u*24+v*6+seed)+.004*sin(u*43-v*4))*bottom*(1-u*u)
        ripple+=.007*corners*sin(u*29+v*25+seed)*min(1,3*(1-edge))
        crease=-.018*exp(-((u+.50+.22*v)*9)**2)*exp(-((v+.63)*3.8)**2)
        # Narrow diagonal folds at two different tension points and upper seam.
        crease+=-.009*exp(-((u-.53+.20*v)*11)**2)*exp(-((v+.52)*4.7)**2)
        ripple+=.003*exp(-((v-.83)*7)**2)*sin(u*26+seed+sin(u*8))*max(0,1-u*u)
        y=side*max(.0005,.007+(depth/2-.007)*puff+(ripple+crease)*(.58 if elongated else 1))
        if v<-.72:y*=1+.09*exp(-((v+.85)*7)**2)
        # Tapered creases run diagonally from the two compressed side seams.
        for sign in (-1,1):
            run=1-u*sign
            fold=v-.25*sin(seed*sign)-sign*run*.62
            y-=side*.011*exp(-3.7*run)*(exp(-(fold/.056)**2)-.42*exp(-((fold+.082)/.074)**2))
        z+=.004*(1-u*u)*bottom # compressed base with seam held at the seat
        return Vector((x,y,z))
    for side in (-1,1):
        for j in range(n+1):
            v=2*j/n-1
            for i in range(n+1):
                u=2*i/n-1
                key=(i,j) if i in (0,n) or j in (0,n) else (i,j,side)
                if key not in idx:
                    idx[key]=len(vs);q=point(u,v,side)
                    if len(key)==2:q.y=0
                    vs.append(q);uv.append(((u+1)*w/.56,(v+1)*h/.56))
        def ix(i,j):return idx[(i,j)] if i in (0,n) or j in (0,n) else idx[(i,j,side)]
        for j in range(n):
            for i in range(n):
                f=(ix(i,j),ix(i+1,j),ix(i+1,j+1),ix(i,j+1))
                # x,z panel normal is -Y.
                faces.append(f if side<0 else f[::-1])
    for i in range(n):seam.append(vs[idx[(i,0)]])
    for j in range(n):seam.append(vs[idx[(n,j)]])
    for i in range(n,0,-1):seam.append(vs[idx[(i,n)]])
    for j in range(n,0,-1):seam.append(vs[idx[(0,j)]])
    rotation=Matrix.Rotation(lean,4,'X')@Matrix.Rotation(roll,4,'Y')
    vs=[rotation@p for p in vs];seam=[rotation@p for p in seam]
    minz=min(p.z for p in vs)
    offset=Vector((center[0],center[1],base-minz+.002))
    def settle(p):
        q=p+offset
        if not standalone:
            # Soft fill flattens into a contact patch instead of balancing on a single corner.
            q.z=max(.490,q.z-.022*exp(-max(0,q.z-.48)*11))
        return q
    vs=[settle(p) for p in vs];seam=[settle(p) for p in seam]
    ob=bm.mesh(name,[tuple(p) for p in vs],faces,mat,uv)
    # Fine double-sewn piping follows the exact curved panel intersection.
    bm.cord(name+' tailored seam',[tuple(p) for p in seam],.0025,mat,True,2)
    return ob

def throw(cx,seat,top=.49):
    # Sample the upholstered surface itself, including compression and crown.
    bpy.context.view_layer.update()
    geo=seat.data
    bvh=BVHTree.FromPolygons([seat.matrix_world@v.co for v in geo.vertices],[tuple(f.vertices) for f in geo.polygons])
    # Continuous cloth follows the chaise contour, with genuine folded geometry
    # and the hem contacting the floor rather than suspended in space.
    profile=[(.16,top+.008),(-.06,top+.01),(-.29,top+.014),(-.54,top+.014),(-.671,top+.011),(-.73,top-.018),(-.759,top-.075),(-.77,.34),(-.778,.21),(-.79,.095),(-.809,.041),(-.845,.016),(-.886,.027),(-.928,.008)]
    N=96;L=104;vs=[];fs=[];uv=[]
    def drape(u,t,offset=0):
        seg=min(len(profile)-2,int(t*(len(profile)-1)));f=t*(len(profile)-1)-seg
        y=profile[seg][0]*(1-f)+profile[seg+1][0]*f;z=profile[seg][1]*(1-f)+profile[seg+1][1]*f
        turn=min(1,max(0,(t-.30)*8))*min(1,max(0,(.93-t)*9))
        pool=max(0,(t-.69)/.31)
        phase=u+.062*sin(t*5.1+u*3)+.019*sin(u*8-t*4)+.034*pool*sin(12*u)
        wave=.52+.30*sin(phase*8*pi)+.18*sin(phase*13*pi+t*5)+.09*cos(phase*23*pi-t*4)
        rise=offset+.003+(.017+.042*turn)*max(0,wave)+.003*sin(phase*36*pi)
        x=cx+(u-.5)*(.49+.105*pool+.068*cos(t*5))+.088*sin(t*4.6)
        y-=turn*rise+pool*(.022*sin(u*11)+.018*cos(u*24))
        z+=rise*(1-turn)*(1-.88*pool)+pool*.011*sin(u*27+t*33)
        if t<.42:
            pt=bvh.ray_cast(Vector((x,y,.68)),Vector((0,0,-1)),.38)[0]
            if pt:
                tension=max(0,min(1,(t-.29)/.12))
                rest=pt.z+.003+offset+.028*max(0,wave-.22)**2
                z=max(pt.z+.002+offset,rest*(1-tension)+z*tension)
        return (x,y,max(.006,z))
    for j in range(L+1):
        for i in range(N+1):
            u=i/N;t=j/L
            vs.append(drape(u,t));uv.append((u*.95,t*2.5))
    # Paired cables follow the underlying curved surface through each fold.
    for k in range(8):
        for side in [-1,1]:
            pts=[]
            for j in range(209):
                t=j/208;angle=t*37*pi+k*.62
                u=(k+.5)/8+side*.018*sin(angle)
                pts.append(drape(u,t,.006+.003*side*cos(angle)))
            bm.cord('Twisted cotton yarn',pts,.0047,'cream_knit',False,1)
    for j in range(L):
        for i in range(N):
            k=j*(N+1)+i;fs.append((k,k+1,k+N+2,k+N+1))
    ob=bm.mesh('Knitted throw, hem and gathered folds',vs,fs,'cream_knit',uv)
    # A thin actual textile shell rather than an infinitely thin paper plane.
    mod=ob.modifiers.new('Woven thickness','SOLIDIFY');mod.thickness=.004;mod.offset=0
    for i in (0,N):bm.cord('Bound throw edge',[vs[j*(N+1)+i] for j in range(L+1)],.0028,'cream_knit',False,1)
    bm.cord('Bottom bound hem',vs[-N-1:],.0039,'cream_knit',False,2)
    for i in range(24):
        q=Vector(vs[-N-1+round(i*N/23)]);end=q+Vector((.004*sin(i*2.2),-.022-.007*sin(i),-.002))
        bm.rod('Individual cotton fringe',q,end,.0016,.0011,'cream_knit',5)

def sofa(sectional=True,w=3.25,d=1.65,h=.86):
    sw=(w-.60)/3;body=.27 if sectional else 0;dep=1.1 if sectional else d
    # Recessed plinth grounds the sofa. Wood is only visible at the floor.
    softbox('Hidden recessed plinth',(0,body,.063),(w-.18,dep-.15,.115),'dark_metal',.022,10,False,0,.001)
    softbox('Upholstered foundation',(0,body,.20),(w,dep,.34),'tint_fabric',.13,28,False,1,.003)
    softbox('Continuous upholstered rear rail',(0,body+dep/2-.095,.54),(w-.09,.19,.63),'tint_fabric',.085,26,False,2,.004)
    for side in (-1,1):
        softbox('Padded rolled arm',(side*(w/2-.15),body-.022,.414),(.307,dep-.055,.60),'tint_fabric',.165,36,False,side+7,.006)
    for j in range(3):
        x=(j-1)*sw;chaise=sectional and j==0
        paddepth=d-.17 if chaise else dep-.255;cy=.01 if chaise else body-.087
        if chaise:softbox('Chaise foundation',(x,cy,.20),(sw+.02,paddepth+.04,.34),'tint_fabric',.13,27,False,3,.004)
        seat=sewn_seat('Segmented seat cushion '+str(j),(x,cy,.413),(sw-.007,paddepth,.195),j+2)
        if chaise:chaiseSeat=seat
        # Loose feather back cushions meet seat and rear rail, softly leaning.
        pillow('Loose back cushion '+str(j),sw-.008,.39,.215,'tint_fabric',base=.486,center=(x,body+dep/2-.316),lean=-.16,roll=.012*(j-1),seed=j+11)
    # The loose pillows rest on the seat exactly; their back faces approach
    # the padded back. Each is uniquely deformed, not a uniform rounded box.
    pillow('Oat linen scatter cushion',.43,.385,.185,'oat_fabric',base=.475,center=(-w/2+.51,body+dep/2-.515),lean=-.30,roll=-.14,seed=17)
    pillow('Olive velvet scatter cushion',.44,.40,.182,'sage_fabric',base=.478,center=(-w/2+.955,body+dep/2-.555),lean=-.39,roll=.13,seed=23)
    pillow('Asymmetric oat cushion',.45,.375,.17,'oat_fabric',base=.475,center=(w/2-.94,body+dep/2-.575),lean=-.35,roll=.12,seed=31)
    pillow('Olive accent cushion',.40,.365,.18,'sage_fabric',base=.478,center=(w/2-.52,body+dep/2-.50),lean=-.21,roll=-.085,seed=34)
    if sectional:throw(-sw+.03,chaiseSeat,top=.513)

def standalone():
    pillow('Detached hand-tailored linen cushion',.47,.43,.20,'tint_fabric',base=0,center=(0,0),lean=-.22,roll=-.10,seed=39,standalone=True)

def bake_ao(objects):
    # BVH is constructed from all visible geometry in world space. Short
    # hemisphere rays estimate sewn creases and real inter-object contacts.
    vertices=[];polys=[];offset=0
    for ob in objects:
        me=ob.data;me.calc_loop_triangles();vertices.extend([ob.matrix_world@v.co for v in me.vertices]);polys.extend(tuple(offset+i for i in tri.vertices) for tri in me.loop_triangles);offset+=len(me.vertices)
    tree=BVHTree.FromPolygons(vertices,polys,all_triangles=True)
    n=10;rng=random.Random(129);total=0
    dirs=[(sqrt((i+.5)/n)*cos(i*2.39996),sqrt((i+.5)/n)*sin(i*2.39996),sqrt(1-(i+.5)/n)) for i in range(n)]
    for ob in objects:
        me=ob.data;normmat=ob.matrix_world.to_3x3().inverted().transposed();values=[]
        for v in me.vertices:
            p=ob.matrix_world@v.co;normal=(normmat@v.normal).normalized()
            tangent=normal.cross(Vector((0,0,1)) if abs(normal.z)<.92 else Vector((1,0,0))).normalized();bitangent=normal.cross(tangent)
            origin=p+normal*.0015;occ=0
            for x,y,z in dirs:
                direction=tangent*x+bitangent*y+normal*z
                co,no,index,distance=tree.ray_cast(origin,direction,.27)
                if distance is not None:occ+=(1-distance/.27)**.72
            # Local shadowing only: still reacts to moving external geometry.
            factor=max(.28,1-.82*occ/n)
            values.extend((factor,factor,factor,1))
        attr=me.color_attributes.new(name='ContactAO',type='FLOAT_COLOR',domain='POINT')
        attr.data.foreach_set('color',values);me.color_attributes.active_color=attr
        total+=len(me.vertices)
    print('AO rays',total*n,'vertices',total,flush=True)

def export(name,fn):
    bm.reset();bm.material('fabric_welt',(.59,.53,.43),.93);fn()
    bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=bpy.context.selected_objects[0];bpy.ops.object.convert(target='MESH')
    objects=[o for o in bpy.context.selected_objects if o.type=='MESH']
    bpy.context.view_layer.update();bake_ao(objects)
    groups={}
    for ob in objects:groups.setdefault(tuple(m.name for m in ob.data.materials),[]).append(ob)
    for key,objs in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for ob in objs:ob.select_set(True)
        bpy.context.view_layer.objects.active=objs[0]
        if len(objs)>1:bpy.ops.object.join()
        bpy.context.object.name='_'.join(key)
    bpy.ops.object.select_all(action='SELECT')
    path=OUT/(name+'_detail.glb')
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_apply=True,export_yup=True,export_texcoords=True,export_normals=True,export_materials='EXPORT',export_vertex_color='ACTIVE')
    payload=gzip.compress(path.read_bytes(),compresslevel=8,mtime=0);path.unlink()
    parts=[]
    for i in range(0,len(payload),720000):
        f=name+'_detail.glb.gz.part'+str(i//720000);(OUT/f).write_bytes(payload[i:i+720000]);parts.append(f)
    print('DETAILED MODEL',name,len(payload),len(parts),'parts',flush=True);return parts

requested=list(sys.argv[sys.argv.index('--')+1:]) if '--' in sys.argv else []
# flags injected to import helpers only; all primary models are built in one pass.
manifest=json.loads((ROOT/'src/softModelParts.js').read_text().split('PARTS=')[1].strip().rstrip(';')) if targets else {}
for name,fn in [('sonoma',lambda:sofa()),('aline',lambda:sofa(False,2.70,1.04,.93)),('scatter',standalone)]:
    if targets and name not in targets:continue
    manifest[name]=export(name,fn)
(ROOT/'src'/'softModelParts.js').write_text('// Generated by build_soft_furnishings.py\nexport const SOFT_MODEL_PARTS='+json.dumps(manifest,indent=2)+';\n')

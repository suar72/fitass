"""The grip pictures: python3 tools/hand/render.py SIZE SAMPLES [name ...]   needs bpy (Blender as a Python module). Writes public/moves/hand-NAME.webp
Hands closed around the instrument that each exercise really uses: both hands (two-...), or one up close for the thumb. Centimetres; the bar runs along x with the thumb at -x, fingers point to +y, the palm faces -z."""
import bpy,numpy as np,sys,math
from mathutils import Matrix,Vector
from pathlib import Path
from PIL import Image
HERE=Path(__file__).resolve().parent;OUT=HERE.parent.parent/'public/moves'
d=np.load(HERE/'posed.npz');jobs=sys.argv[1:] ;RES=int(jobs.pop(0));SPP=int(jobs.pop(0))
C,D=d['C'],d['D']
RR=np.stack([D,[-D[1],D[0],0],[0,0,1.]])   # bar along x, palm at -z, fingers +y
def mat(name,col,rough,metal=0,sss=0,coat=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];I=b.inputs
    I['Base Color'].default_value=(*col,1);I['Roughness'].default_value=rough;I['Metallic'].default_value=metal
    if sss:I['Subsurface Weight'].default_value=sss;I['Subsurface Radius'].default_value=(.25,.6,.55);I['Subsurface Scale'].default_value=.5
    if coat:I['Coat Weight'].default_value=coat;I['Coat Roughness'].default_value=.35
    return m
def scene(pose,bar,tint,two=None):
    """two=(axis, g, tilt): the hand sits at +g on that axis, turned by tilt degrees, and its mirror image on the other side"""
    t_only=tint!='none'   # the thumb pictures show one hand's half only
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
    V=(d[pose]-C)@RR.T
    me=bpy.data.meshes.new('h');me.from_pydata(V.tolist(),[],d['Q'].tolist());me.update();ob=bpy.data.objects.new('h',me);S.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob;ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.tris_convert_to_quads(face_threshold=1.0,shape_threshold=1.0);bpy.ops.object.mode_set(mode='OBJECT')
    g=ob.vertex_groups.new(name='web')
    for i,w in enumerate(d['web']):
        if w>.02:g.add([i],float(w),'REPLACE')
    s=ob.modifiers.new('s','SMOOTH');s.factor=.5;s.iterations=6;s.vertex_group='web'
    s=ob.modifiers.new('s2','SMOOTH');s.factor=.12;s.iterations=1
    s=ob.modifiers.new('d','SUBSURF');s.levels=s.render_levels=3
    for p in me.polygons:p.use_smooth=True
    m=mat('skin',(.055,.20,.22),.44,0,.25,.2);ob.data.materials.append(m)
    at=me.color_attributes.new(name='th',type='FLOAT_COLOR',domain='POINT')
    t=np.clip((d['th']-.35)/.5,0,1)
    for i,w in enumerate(t):at.data[i].color=(w,w,w,1)
    if tint!='none':
        nt=m.node_tree;ca=nt.nodes.new('ShaderNodeVertexColor');ca.layer_name='th';mx=nt.nodes.new('ShaderNodeMix');mx.data_type='RGBA'
        mx.inputs[6].default_value=(.055,.20,.22,1);mx.inputs[7].default_value=(.13,.68,.52,1) if tint=='mint' else (.80,.24,.11,1)
        nt.links.new(ca.outputs[0],mx.inputs[0]);nt.links.new(mx.outputs[2],nt.nodes['Principled BSDF'].inputs['Base Color'])
        b=nt.nodes['Principled BSDF'].inputs;e=nt.nodes.new('ShaderNodeMath');e.operation='MULTIPLY';e.inputs[1].default_value=.16;nt.links.new(ca.outputs[0],e.inputs[0]);nt.links.new(e.outputs[0],b['Emission Strength']);b['Emission Color'].default_value=(.2,1,.75,1) if tint=='mint' else (1,.35,.15,1)
    # fine skin relief
    nt=m.node_tree;n=nt.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2.6;n.inputs['Detail'].default_value=6;bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.10;bp.inputs['Distance'].default_value=.25
    tc=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(tc.outputs['Object'],n.inputs['Vector']);nt.links.new(n.outputs['Fac'] if 'Fac' in n.outputs else n.outputs[0],bp.inputs['Height']);nt.links.new(bp.outputs['Normal'],nt.nodes['Principled BSDF'].inputs['Normal'])
    def cylr(r,x0,x1,mt,sm=True):
        bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=x1-x0,vertices=96,location=((x0+x1)/2,0,0),rotation=(0,math.pi/2,0));o=bpy.context.object
        for p in o.data.polygons:p.use_smooth=abs(p.normal.z)<.5
        o.data.materials.append(mt);return o
    hand=ob;T=Matrix()
    if two:
        ax,g_,tilt=two;T=Matrix.Translation((g_,abs(math.sin(math.radians(tilt))*g_)*(1 if bar=='ez2' else -1) if tilt else 0,0) if ax=='x' else (0,0,g_))@Matrix.Rotation(math.radians(tilt),4,'Z')
    if bar=='hold':
        o=cylr(1.4,-60,60,mat('b',(1,1,1),.5));o.is_holdout=True
    else:
        k=mat('knurl',(.42,.50,.53),.36,.9);nt=k.node_tree;tc=nt.nodes.new('ShaderNodeTexCoord');sx=nt.nodes.new('ShaderNodeSeparateXYZ');nt.links.new(tc.outputs['Object'],sx.inputs[0])
        def math_(op,a,b=None):
            q=nt.nodes.new('ShaderNodeMath');q.operation=op
            for i,v in enumerate((a,b)):
                if v is None:continue
                if isinstance(v,(int,float)):q.inputs[i].default_value=v
                else:nt.links.new(v,q.inputs[i])
            return q.outputs[0]
        an=math_('MULTIPLY',math_('ARCTAN2',sx.outputs[1],sx.outputs[0]),1.4);z=sx.outputs[2]
        a=math_('ABSOLUTE',math_('SINE',math_('MULTIPLY',math_('ADD',an,z),14)));b=math_('ABSOLUTE',math_('SINE',math_('MULTIPLY',math_('SUBTRACT',z,an),14)))
        h=math_('MULTIPLY',a,b);bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.8;bp.inputs['Distance'].default_value=.07;nt.links.new(h,bp.inputs['Height']);nt.links.new(bp.outputs['Normal'],nt.nodes['Principled BSDF'].inputs['Normal'])
        sh=mat('shiny',(.80,.88,.90),.24,1)
        rub=mat('rubber',(.035,.045,.05),.62);iron=mat('iron',(.05,.09,.105),.5);paint=mat('paint',(.13,.20,.23),.42,.3)
        def tube(pts,r,mt,res=10):
            c=bpy.data.curves.new('c','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=10;c.use_fill_caps=True;q=c.splines.new('BEZIER');q.bezier_points.add(len(pts)-1);c.resolution_u=res
            for p,v in zip(q.bezier_points,pts):p.co=v;p.handle_left_type=p.handle_right_type='AUTO'
            o=bpy.data.objects.new('t',c);S.collection.objects.link(o);c.materials.append(mt);return o
        def bent(pts,r,mt,cut=2.2):
            """a tube with rounded corners"""
            q=[Vector(p) for p in pts];out=[q[0]]
            for i in range(1,len(q)-1):
                u=(q[i-1]-q[i]);v=(q[i+1]-q[i]);k=min(cut,u.length*.45,v.length*.45);A=q[i]+u.normalized()*k;B=q[i]+v.normalized()*k
                out+=[A*(1-t)**2+q[i]*2*t*(1-t)+B*t*t for t in np.linspace(0,1,9)]
            out.append(q[-1]);c=bpy.data.curves.new('c','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=12;c.use_fill_caps=True;p=c.splines.new('POLY');p.points.add(len(out)-1)
            for a_,v in zip(p.points,out):a_.co=(*v,1)
            p.use_smooth=True;o=bpy.data.objects.new('t',c);S.collection.objects.link(o);c.materials.append(mt);return o
        def disc(x,r,d,mt,bev=.35,at=(0,0)):
            bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d,vertices=96,location=(x,*at),rotation=(0,math.pi/2,0));o=bpy.context.object
            for p in o.data.polygons:p.use_smooth=len(p.vertices)<9
            v=o.modifiers.new('b','BEVEL');v.width=bev;v.segments=5;v.limit_method='ANGLE';o.data.materials.append(mt);return o
        def ball(c,r,mt,sc=(1,1,1)):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=96,ring_count=48,location=c,scale=sc);o=bpy.context.object;bpy.ops.object.shade_smooth();o.data.materials.append(mt);return o
        def sleeve(z=0):
            """the rubber grip of a machine handle, with a collar at both ends"""
            cylr(1.5,-6.6,6.6,rub).location[2]=z
            for x in (-6.9,6.9):disc(x,2.05,.7,rub,.25,(0,z))
        if bar=='bar2':cylr(1.38,-60,60,sh);cylr(1.42,5,24,k);cylr(1.42,-24,-5,k)
        elif bar=='ez2':
            a_=math.radians(17);f_=lambda x:(x,(abs(x))*math.sin(a_),0) ;w0=abs(two[1])
            bent([(-60,1.2,0),(-w0-15,1.2,0),f_(-w0-8),f_(-3),f_(3),f_(w0+8),(w0+15,1.2,0),(60,1.2,0)],1.36,sh)
        elif bar=='lat2':
            a_=math.radians(abs(two[2]));w0=abs(two[1]);f_=lambda x:(x,-abs(x)*math.sin(a_),0);bent([f_(-w0-15),f_(-4),f_(4),f_(w0+15)],1.32,paint,5)
            bpy.ops.mesh.primitive_torus_add(major_radius=1.9,minor_radius=.5,major_segments=64,location=(0,2.6,0),rotation=(0,0,0));bpy.ops.object.shade_smooth();bpy.context.object.data.materials.append(sh)
        elif bar=='db':
            cylr(1.4,-7.2,7.2,k)
            for a in (-1,1):
                disc(a*7.4,2.3,.8,sh,.2);disc(a*10.4,5.6,5.2,iron,.7);disc(a*13.05,3.9,.3,mat('ring',(.10,.17,.19),.35,.6),.1)
        elif bar=='ez':
            bent([(-26,1.5,0),(-18.5,7.2,0),(-7.2,0,0),(7.2,0,0),(17,6.2,0),(44,6.2,0)],1.36,sh);cylr(1.42,-6.2,6.2,k)
        elif bar=='lat':
            bent([(-46,-11,0),(-11.5,0,0),(13,0,0)],1.32,paint,5);cylr(1.5,-8.5,12.4,rub);disc(12.8,1.9,.8,rub,.25)
        elif bar=='plain':cylr(1.5,-60,60,paint)
        elif bar=='dip':
            cylr(1.5,-12,60,paint);disc(-12.2,1.75,.8,rub,.3)
        elif bar=='mh':
            sleeve();bent([(-6.5,0,0),(-12,0,0),(-12,14,-3),(-12,60,-12)],1.15,sh,4);disc(7.5,1.7,.6,sh,.25)
        elif bar=='v':
            zc=0 if two else -5.5
            for z in ((0,) if t_only else (zc+5.5,zc-5.5)):
                sleeve(z);bent([(-6.5,0,z),(-9.6,0,z),(-4.5,15,zc)],1.0,sh,3);bent([(6.5,0,z),(9.6,0,z),(4.5,15,zc)],1.0,sh,3)
            bent([(-5,15,zc),(5,15,zc)],1.15,sh);bpy.ops.mesh.primitive_torus_add(major_radius=1.9,minor_radius=.5,major_segments=64,location=(0,17.6,zc),rotation=(math.pi/2,math.pi/2,0));bpy.ops.object.shade_smooth();bpy.context.object.data.materials.append(sh)
        elif bar=='tb':   # the bar hangs under the grips, on the side of the fingers
            for o in (cylr(1.38,-60,60,sh),cylr(2.1,-22,-17,sh),cylr(2.5,-60,-22,sh)):o.location.y=6
            disc(-25,15,3.4,iron,.6,(6,0))
            for z in (7,-7):sleeve(z)
            for x in (-8.6,8.6):bent([(x*.8,0,7),(x,0,7),(x,7.4,1.2),(x,7.4,-1.2),(x,0,-7),(x*.8,0,-7)],1.0,sh,2)
        elif bar=='kb':
            bent([(-5.6,13,0),(-7.4,3,0),(-5.2,0,0),(5.2,0,0),(7.4,3,0),(5.6,13,0)],1.5,iron,3);ball((0,19.5,0),9.6,iron,(1,.96,1))
        elif bar=='rope':
            br=mat('braid',(.10,.13,.14),.8);nt=br.node_tree;b=nt.nodes['Principled BSDF']
            def strand(pts,n=260):
                """three cords laid round each other"""
                q=[Vector(p) for p in pts];d_=np.r_[0,np.cumsum([(q[i+1]-q[i]).length for i in range(len(q)-1)])];at=lambda s_:next(q[i].lerp(q[i+1],(s_-d_[i])/(d_[i+1]-d_[i])) for i in range(len(q)-1) if s_<=d_[i+1]+1e-6)
                P_=[at(s_) for s_ in np.linspace(0,d_[-1],n)]
                for h_ in range(3):
                    c=bpy.data.curves.new('r','CURVE');c.dimensions='3D';c.bevel_depth=.78;c.bevel_resolution=6;c.use_fill_caps=True;p=c.splines.new('POLY');p.points.add(n-1);p.use_smooth=True
                    for i in range(n):
                        t_=(P_[min(i+1,n-1)]-P_[max(i-1,0)]).normalized();e1=t_.cross(Vector((0,.3,1))).normalized();e2=t_.cross(e1);w_=d_[-1]*i/(n-1)*1.05+h_*2*math.pi/3;p.points[i].co=(*(P_[i]+e1*.66*math.cos(w_)+e2*.66*math.sin(w_)),1)
                    o=bpy.data.objects.new('r',c);S.collection.objects.link(o);c.materials.append(br)
            if two:
                for a_ in (1,-1):
                    strand([(9,0,7.5*a_),(-7,0,7.5*a_)]+[(-7-15*math.sin(t),3*(1-math.cos(t)),7.5*a_*math.cos(t)) for t in np.linspace(0,math.pi/2,9)][1:]);ball((9.6,0,7.5*a_),2.7,rub,(.85,1,1));disc(7.2,1.75,1.4,rub,.4,(0,7.5*a_))
                bpy.ops.mesh.primitive_torus_add(major_radius=1.7,minor_radius=.45,major_segments=64,location=(-23.4,3,0),rotation=(math.pi/2,0,0));bpy.ops.object.shade_smooth();bpy.context.object.data.materials.append(sh);bent([(-25,3,0),(-60,4,0)],.4,sh)
            else:
                arc=[(-7-13*math.sin(t),3.5*(1-math.cos(t))*1.2,-4.5+4.5*math.cos(t)) for t in np.linspace(0,math.pi/2,8)]
                strand([(9,0,0),(-7,0,0)]+arc[1:]);far=[(x,y,-9-z) for x,y,z in arc]
                if not t_only:strand([(9,3,-17),(-6,0,-9.6)]+far[1:])
                for y,z in ((0,0),(3,-17))[:1 if t_only else 2]:ball((9.6,y,z),2.7,rub,(.85,1,1));disc(7.2,1.75,1.4,rub,.4,(y,z))
                bpy.ops.mesh.primitive_torus_add(major_radius=1.7,minor_radius=.45,major_segments=64,location=(-21.6,4.4,-4.5),rotation=(math.pi/2,0,0));bpy.ops.object.shade_smooth();bpy.context.object.data.materials.append(sh);bent([(-23,4.6,-4.5),(-60,8,-4.5)],.4,sh)
        else:
            cylr(1.4,-5.6,40,k);cylr(1.36,-40,-5.6,sh)
    if two:
        bpy.context.view_layer.update();F=Matrix.Scale(-1,4,(1,0,0) if two[0]=='x' else (0,0,1));one=bar in('bar2','ez2','lat2','plain','v','tb','rope')
        for o in list(S.collection.objects):
            if o is hand or not one:o.matrix_world=T@o.matrix_world;c=o.copy();S.collection.objects.link(c);c.matrix_world=F@o.matrix_world
    return S
def light(loc,e,size,col):
    l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=size;l.color=col;o=bpy.data.objects.new('l',l);o.location=loc;bpy.context.scene.collection.objects.link(o);o.rotation_euler=(Vector((0,0,0))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def shoot(S,frm,up,scale,res,fn,at=(0,0,0),tint='mint'):
    f=Vector(frm).normalized();u=Vector(up);r=u.cross(f).normalized();u=f.cross(r)
    L=lambda a,b,c:tuple(r*a+u*b+f*c)
    light(L(-26,30,24),26000,10,(.93,1,1));light(L(30,6,-16),34000,14,(.30,1,.80));light(L(-30,-8,-12),12000,16,(.35,.85,1));light(L(0,-30,26),2200,26,(.6,.9,1))
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.17,.19,1);w.node_tree.nodes['Background'].inputs[1].default_value=.6
    c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=scale;o=bpy.data.objects.new('c',c);S.collection.objects.link(o);S.camera=o
    M=Matrix((r,u,f)).transposed().to_4x4();M.translation=Vector(at)+f*70;o.matrix_world=M
    S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=SPP;S.cycles.use_denoising=True;S.render.film_transparent=True;S.cycles.max_bounces=4
    S.render.resolution_x,S.render.resolution_y=res;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA';S.view_settings.view_transform='AgX' if 0 else 'Standard'
    S.render.filepath=fn;bpy.ops.render.render(write_still=True)
R=(RES,RES);Y,YD,XU=(0,1,0),(0,-1,0),(-1,0,0)
V6=(-1,.55,-.75);VD=(-.42,.5,-1)
# name: pose, instrument, thumb colour, seen from, up, width of the picture, centre
J={
**{'closed'+x:('closed',b,'mint',VD if x in('-db','-v') else V6,(0,.8,.6),w,c) for x,b,w,c in [('','bar',14.5,(-1,-1,0)),('-db','db',24,(-1,-.5,0)),('-mh','mh',17,(-1,0,0)),('-ez','ez',19,(-1,0,0)),('-lat','lat',16,(-1,-1,0)),('-plain','plain',14.5,(-1,-1,0)),('-v','v',21,(0,2.5,-1)),('-kb','kb',21,(-1,3,0)),('-dip','dip',15,(-1.5,-1,0)),('-rope','rope',18,(-1.5,0,0))]},
**{'open'+x:('open',b,'coral',VD if x in('-db','-mh') else V6,(0,.8,.6),w,c) for x,b,w,c in [('','bar',14.5,(-1,-1,0)),('-db','db',24,(-1,-.5,0)),('-mh','mh',17,(-1,0,0)),('-ez','ez',19,(-1,0,0))]},
'on-pron':('closed','hold','none',(0,.0,1),Y,18,(0,-3.5,0)),'on-sup':('closed','hold','none',(0,.0,-1),Y,18,(0,-3.5,0)),
}
# both hands: pose, instrument, (axis, distance, tilt), seen from, up, width, centre. 4 : 3
J2={
'pron':('closed','bar2',('x',11,0),(0,.3,1),Y,44,(0,-3,0)),'sup':('closed','bar2',('x',-11,0),(0,.25,-1),Y,44,(0,-3,0)),
'pron-db':('closed','db',('x',16,0),(0,.3,1),Y,62,(0,-3,0)),'sup-db':('closed','db',('x',-16,0),(0,.25,-1),Y,62,(0,-3,0)),'neu':('closed','db',('z',11,0),(-.8,.3,.62),Y,46,(0,-2,0)),
'pron-mh':('closed','mh',('x',17,0),(0,.3,1),Y,56,(0,2,0)),'sup-mh':('closed','mh',('x',-11,0),(0,.25,-1),Y,50,(0,2,0)),'neu-mh':('closed','mh',('z',10,0),(-1,.45,.3),Y,46,(0,0,0)),
'pron-ez':('closed','ez2',('x',13,17),(0,.3,1),Y,52,(0,1,0)),'sup-ez':('closed','ez2',('x',-13,-17),(0,.25,-1),Y,52,(0,1,0)),
'pron-lat':('closed','lat2',('x',16,-14),(0,.3,1),Y,58,(0,-7,0)),'pron-plain':('closed','plain',('x',13,0),(0,.3,1),Y,48,(0,-3,0)),
'neu-v':('closed','v',('z',5.5,0),(-1,.5,.35),Y,38,(0,3,0)),'neu-tb':('closed','tb',('z',7,0),(1,-.28,.22),YD,44,(0,0,0)),'neu-kb':('closed','kb',('z',11,0),(-1,.1,.4),YD,56,(0,8,0)),'neu-dip':('closed','dip',('z',11,0),(-1,-.25,.3),YD,44,(0,-2,0)),'neu-rope':('closed','rope',('z',7.5,0),(-.25,1,.1),XU,50,(-4,0,0)),
}
def finish(fn,name,size=(420,420)):
    a=np.asarray(Image.open(fn).convert('RGBA')).astype(float);h,w=a.shape[:2];e=lambda t,f:(lambda g:g*g*(3-2*g))(np.clip(np.minimum(t,1-t)/f,0,1));a[...,3]*=e(np.linspace(0,1,h),.13)[:,None]*e(np.linspace(0,1,w),.13)[None]
    Image.fromarray(a.round().astype('u1')).resize(size,Image.LANCZOS).save(OUT/f'hand-{name}.webp' if RES>=600 else f'/tmp/hand-{name}.webp',quality=86,method=6)
for j in (jobs or [n for n in J if not n.startswith('on-')]+['two-'+n for n in J2]):
    if j.startswith('two-'):p,b,T2,f,u,s,a=J2[j[4:]];S=scene(p,b,'none',T2);shoot(S,f,u,s,(RES,RES*3//4),f'/tmp/hand_{j}.png',a);finish(f'/tmp/hand_{j}.png',j,(560,420));continue
    p,b,t,f,u,s,a=J[j];S=scene(p,b,t);shoot(S,f,u,s,R,f'/tmp/hand_{j}.png',a,'mint');finish(f'/tmp/hand_{j}.png',j)

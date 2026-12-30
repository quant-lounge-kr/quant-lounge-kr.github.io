# 생필품 페이지 연출 이미지 (블렌더 bpy 5.3.1)
# 사용: python render.py <출력폴더> [크기=900] [샘플=96] [번호 ...]
import bpy, sys, math, os
from math import pi, sin, cos, radians
from mathutils import Vector
OUT=sys.argv[1]; SIZE=int(sys.argv[2]) if len(sys.argv)>2 else 900; SPP=int(sys.argv[3]) if len(sys.argv)>3 else 96
ONLY=sys.argv[4:]; os.makedirs(OUT,exist_ok=True)

def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in c)+(1,)
def mat(col,rough=.45,metal=0,trans=0,coat=0,bump=0,scale=60):
    m=bpy.data.materials.new('m'); m.use_nodes=True; n=m.node_tree.nodes; b=n['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(col); b.inputs['Roughness'].default_value=rough
    b.inputs['Metallic'].default_value=metal; b.inputs['Transmission Weight'].default_value=trans
    b.inputs['Coat Weight'].default_value=coat
    if bump:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=6
        co=n.new('ShaderNodeTexCoord'); k=n.new('ShaderNodeBump'); k.inputs['Strength'].default_value=bump; k.inputs['Distance'].default_value=.02
        l=m.node_tree.links; l.new(co.outputs['Object'],t.inputs['Vector']); l.new(t.outputs['Fac'],k.inputs['Height']); l.new(k.outputs['Normal'],b.inputs['Normal'])
    return m
def fin(o,m,bev=0,smooth=True):
    o.data.materials.clear(); o.data.materials.append(m)
    if bev:
        q=o.modifiers.new('b','BEVEL'); q.width=bev; q.segments=5; q.limit_method='ANGLE'; q.angle_limit=radians(40)
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
        w=o.modifiers.new('w','WEIGHTED_NORMAL'); w.keep_sharp=True
    return o
def box(x,y,z,sx,sy,sz,m,bev=.03,rot=(0,0,0)):
    """z = 바닥 높이"""
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z+sz/2)); o=bpy.context.object; o.scale=(sx,sy,sz)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.rotation_euler=[radians(a) for a in rot]
    return fin(o,m,bev)
def cyl(x,y,z,r,h,m,bev=.02,rot=(0,0,0),v=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,vertices=v,location=(x,y,z+h/2)); o=bpy.context.object
    o.rotation_euler=[radians(a) for a in rot]; return fin(o,m,bev)
def mesh(vs,fs,m,sub=0,loc=(0,0,0),rot=(0,0,0),solid=0):
    d=bpy.data.meshes.new('x'); d.from_pydata(vs,[],fs); d.update(); o=bpy.data.objects.new('x',d); bpy.context.collection.objects.link(o)
    o.location=loc; o.rotation_euler=[radians(a) for a in rot]; d.materials.append(m)
    for p in d.polygons: p.use_smooth=True
    bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    if solid: q=o.modifiers.new('s','SOLIDIFY'); q.thickness=solid
    if sub: q=o.modifiers.new('u','SUBSURF'); q.levels=q.render_levels=sub
    return o
def rings(rs,m,n=64,sub=0,close=True,**k):
    """rs: (z, 반지름x, 반지름y, 모서리지수) 단면을 쌓아 만든 형태"""
    vs=[];fs=[]
    for r in rs:
        z,rx,ry=r[:3]; e=r[3] if len(r)>3 else 2
        for i in range(n):
            a=2*pi*i/n; c,s=cos(a),sin(a)
            vs.append((rx*math.copysign(abs(c)**(2/e),c),ry*math.copysign(abs(s)**(2/e),s),z))
    for j in range(len(rs)-1):
        for i in range(n):
            a=j*n+i; b=j*n+(i+1)%n; fs.append((a,b,b+n,a+n))
    if close: fs+= [tuple(range(n))[::-1], tuple(range((len(rs)-1)*n,len(rs)*n))]
    return mesh(vs,fs,m,sub,**k)
def tube(pts,r,m,cyc=False,poly=False):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; c.use_fill_caps=True
    s=c.splines.new('POLY' if poly else 'NURBS'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*q,1)
    if not poly: s.use_endpoint_u=True; s.order_u=3
    s.use_cyclic_u=cyc; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
def group(before,loc=(0,0,0),rot=(0,0,0)):
    e=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(e)
    for o in list(bpy.context.scene.objects):
        if o not in before and o!=e and o.parent is None: o.parent=e
    e.location=loc; e.rotation_euler=[radians(a) for a in rot]; return e
objs=lambda:set(bpy.context.scene.objects)

def towel(x,y,z,w,d,h,m,rot=0):
    """접은 수건: U자로 접힌 천 두 겹"""
    b=objs(); t=h/4*.92
    for i in range(2):
        zz=i*h/2+t/2; pts=[]; R=h/4*.5
        prof=[(w/2,zz),(-w/2+R,zz)]+[(-w/2+R-R*sin(a*pi/8),zz+R*1.0-R*cos(a*pi/8)) for a in range(1,8)]+[(-w/2+R,zz+2*R),(w/2,zz+2*R)]
        vs=[];fs=[]; n=len(prof)
        for yy in (-d/2,d/2): vs+=[(p,yy,q) for p,q in prof]
        fs=[(k,k+1,n+k+1,n+k) for k in range(n-1)]
        o=mesh(vs,fs,m,solid=t); o.modifiers['s'].offset=0
        q=o.modifiers.new('b','BEVEL'); q.width=t*.4; q.segments=4; q.angle_limit=radians(50)
    return group(b,(x,y,z),(0,0,rot))

WHITE='#F2F1EC'; INK='#2B302D'; GREEN='#33473B'; WOOD='#B98F63'
def terry(c): return mat(c,.95,bump=.9,scale=90)
def steel(): return mat('#C9CBC9',.22,1)

def p01(): # 스프레이
    body=mat('#8E4A2E',.3,coat=.4); w=mat(WHITE,.4); lab=mat('#EFE8DD',.7)
    rings([(0,.5,.5),(.03,.56,.56),(.08,.58,.58),(1.35,.58,.58),(1.52,.55,.55),(1.66,.42,.42),(1.76,.25,.25),(1.92,.23,.23)],body)
    rings([(.35,.585,.585),(1.15,.585,.585)],lab,close=False)
    rings([(.52,.588,.588),(.535,.588,.588)],mat(INK,.6),close=False)
    cyl(0,0,1.86,.28,.24,w,.03)
    box(-.06,0,2.08,.62,.27,.34,w,.09); box(-.42,0,2.17,.2,.2,.2,w,.04); cyl(-.55,0,2.18,.08,.14,mat(INK,.4),.02,(0,90,0))
    mesh([(.2,-.13,2.42),(.2,.13,2.42),(.5,.1,2.34),(.5,-.1,2.34),(.2,-.13,2.1),(.2,.13,2.1),(.46,.1,2.16),(.46,-.1,2.16)],[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],w,2)
    tube([(-.22,0,2.12),(-.36,0,1.95),(-.34,0,1.72),(-.44,0,1.55)],.065,w)
    towel(1.0,-.1,0,.95,.8,.3,terry('#E9DFD0'),12); return 2.45,.2
def p02(): # 가림막 + 팬
    m=mat('#C9CBC9',.3,.9); b=mat(INK,.35)
    H=1.45
    box(0,.75,0,1.9,.03,H,m,.012)
    for s in (-1,1):
        L=1.25; a=radians(68); cx=s*(.95+L/2*cos(a)); cy=.75-L/2*sin(a)
        box(cx,cy,0,L,.03,H,m,.012,(0,0,-s*68)); cyl(s*.95,.75,0,.03,H,b,.005)
    rings([(0,.52,.52),(.02,.58,.58),(.2,.72,.72),(.24,.73,.73),(.24,.69,.69),(.06,.55,.55),(.05,.0,.0)],mat('#2F3230',.38),loc=(0,-.05,.08),close=False)
    cyl(0,-.05,0,.62,.07,b,.02)
    tube([(.5,-.5,.27),(.75,-.76,.36),(1.15,-1.17,.40)],.065,mat(WOOD,.5))
    return 1.5,0
def p03(): # 튜브 젤 + 타일
    w=mat(WHITE,.32,coat=.3); c=mat('#5E7F8C',.4)
    rings([(0,.33,.33),(.03,.35,.35),(.38,.35,.35),(.42,.33,.33)],c)
    rings([(.42,.36,.36),(.48,.42,.42),(.8,.44,.40),(1.3,.47,.29),(1.8,.5,.14),(2.05,.51,.045,3),(2.28,.51,.03,4)],w)
    rings([(.8,.446,.406),(.86,.4495,.395)],c,close=False)
    t=mat('#DCE5E7',.15,coat=.6); g=mat('#B9C3C5',.8)
    b=objs(); box(0,0,0,1.56,.1,1.56,g,.01)
    for i in range(3):
        for j in range(3): box(-.51+i*.51,-.06,.03+j*.51,.47,.08,.47,t,.03)
    group(b,(.75,.75,0),(-9,0,-14)); return 2.2,.25
def p04(): # 스퀴지
    b=objs(); m=mat(WHITE,.35); r=mat('#4B6670',.55); s=steel()
    box(0,0,1.75,1.5,.12,.17,m,.05); box(0,-.0,1.9,1.44,.035,.2,r,.01)
    tube([(0,0,1.8),(0,0,1.45),(0,0,1.2)],.055,s); cyl(0,0,.0,.1,1.3,m,.06); tube([(0,0,.02),(0,0,-.02)],.05,r)
    group(b,(-.1,.3,0),(-11,14,0))
    t=mat('#DCE5E7',.12,coat=.7); g=mat('#B9C3C5',.8); box(0,1.0,0,2.7,.1,2.4,g,.01)
    for i in range(5):
        for j in range(4): box(-1.06+i*.53,.94,.03+j*.59,.49,.08,.55,t,.03)
    return 2.35,0
def p05(): # 구연산 병 + 레몬
    glass=mat('#FFFFFF',.03,trans=1); pw=mat('#F7F7F4',.95,bump=1,scale=70); wd=mat(WOOD,.55,bump=.2,scale=12)
    rings([(0,.6,.6),(.03,.66,.66),(1.35,.66,.66),(1.42,.62,.62),(1.42,.57,.57),(1.33,.61,.61),(.07,.61,.61),(.05,.5,.5),(.05,.001,.001)],glass,close=False)
    rings([(.06,.6,.6),(.065,.625,.625),(1.0,.625,.625),(1.0,.62,.62),(1.06,.4,.4),(1.09,.1,.1)],pw)
    cyl(0,0,1.42,.68,.17,wd,.04); cyl(0,0,1.59,.11,.1,wd,.04)
    y=mat('#E3B93B',.45,bump=.35,scale=45)
    prof=[(-.5,.01),(-.47,.06),(-.4,.13),(-.3,.25),(-.12,.345),(.05,.355),(.2,.31),(.33,.2),(.41,.11),(.47,.06),(.5,.01)]
    rings([(z,r,r) for z,r in prof],y,sub=1,loc=(1.12,-.1,.35),rot=(90,0,62))
    cyl(-1.02,-.35,0,.3,.05,wd,.02); rings([(.05,.24,.24),(.12,.18,.18),(.2,.08,.08),(.23,.01,.01)],pw,loc=(-1.02,-.35,0)); return 1.7,.05
def p06(): # 과탄산소다 통 + 수건
    w=mat(WHITE,.4); g=mat('#7D7794',.45); pw=mat('#FBFBFA',.95,bump=1,scale=70)
    rings([(0,.6,.6,3.2),(.03,.65,.65,3.2),(1.3,.7,.7,3.2),(1.34,.7,.7,3.2),(1.34,.65,.65,3.2),(1.12,.64,.64,3.2),(1.16,.3,.3),(1.2,.02,.02)],w,close=False)
    rings([(.3,.678,.678,3.2),(.95,.695,.695,3.2)],g,close=False)
    rings([(1.13,.62,.62,3.2),(1.2,.4,.4),(1.26,.05,.05)],pw)
    b=objs(); rings([(0,.18,.18),(.22,.21,.21),(.22,.19,.19),(.02,.16,.16),(.02,.001,.001)],g,close=False); tube([(.18,0,.18),(.45,0,.2),(.72,0,.26)],.04,g)
    group(b,(.1,-.1,1.16),(-10,-14,-15))
    rings([(0,.71,.71,3.2),(.02,.74,.74,3.2),(.14,.74,.74,3.2),(.17,.7,.7,3.2)],w,loc=(-1.02,.42,.72),rot=(68,0,-22))
    for i,c in enumerate(['#D9D4E2','#F1EEE8','#B7B0C6']): towel(1.3,.25,i*.33,1.05,.85,.31,terry(c),4-i*3)
    return 1.55,.2
def p07(): # 세탁기 + 클리너 봉투
    w=mat('#F1F1EE',.3,coat=.3); d=mat(INK,.25,coat=.5)
    box(0,.3,.05,1.75,1.45,1.95,w,.09); 
    for x in(-.7,.7): cyl(x,-.25,0,.08,.08,d)
    bpy.ops.mesh.primitive_torus_add(major_radius=.58,minor_radius=.075,major_segments=96,minor_segments=24,location=(0,-.45,.95),rotation=(pi/2,0,0)); fin(bpy.context.object,steel())
    cyl(0,-.415,.925,.55,.05,d,.02,(90,0,0))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.5,segments=64,ring_count=32,location=(0,-.42,.95)); o=bpy.context.object; o.scale=(1,.25,1); fin(o,mat('#59615E',.06,coat=1))
    box(0,-.43,1.68,1.5,.02,.17,mat('#DEDEDA',.4),.008); cyl(.52,-.47,1.7,.075,.08,steel(),.015,(90,0,0)); box(-.4,-.445,1.72,.5,.01,.08,d,.004)
    def pouch(x,y,c,r):
        k=mat(c,.45)
        rings([(0,.34,.13,3),(.05,.36,.15,3),(.35,.36,.13,3),(.72,.36,.05,4),(.8,.36,.018,6),(.93,.36,.014,6)],k,loc=(x,y,0),rot=(0,0,r))
        rings([(.12,.366,.151,3),(.34,.366,.137,3)],mat(WHITE,.6),loc=(x,y,0),rot=(0,0,r),close=False)
    pouch(1.05,-.95,'#7D7794',-14); pouch(.42,-1.2,'#B7B0C6',8); return 2.0,.25
def p08(): # 액체세제 + 계량컵
    c=mat('#EAE8F0',.3,coat=.3); g=mat('#6A6485',.35)
    rings([(0,.62,.36,3),(.04,.68,.42,3),(1.2,.68,.42,3),(1.5,.6,.38,2.6),(1.72,.36,.3,2),(1.84,.27,.27,2),(1.92,.27,.27)],c)
    rings([(.3,.683,.423,3),(1.05,.683,.423,3)],mat('#FBFAF7',.7),close=False); rings([(.42,.686,.426,3),(.5,.686,.426,3)],g,close=False)
    rings([(1.86,.31,.31),(1.88,.33,.33),(2.2,.3,.3),(2.24,.27,.27)],g)
    rings([(0,.24,.24),(.36,.3,.3),(.36,.28,.28),(.03,.22,.22),(.03,.001,.001)],mat('#FBFAF7',.35),loc=(-1.0,-.35,0),close=False)
    rings([(.04,.21,.21),(.2,.24,.24)],mat('#8C86B0',.15),loc=(-1.0,-.35,0))
    for i,k in enumerate(['#B7B0C6','#F1EEE8']): towel(1.3,.1,i*.33,1.0,.85,.31,terry(k),-6+i*4)
    return 2.2,.2
def p09(): # 틈새 트롤리
    b=objs(); w=mat('#F0F0EA',.4); d=mat(INK,.5)
    W,D=.62,1.35
    for x in(-W/2,W/2):
        for y in(-D/2,D/2): cyl(x,y,.14,.035,2.5,w,.01); cyl(x,y,.0,.085,.07,d,.02,(0,90,0))
    for z in(.22,.92,1.62,2.32):
        box(0,0,z,W,D,.03,w,.01)
        for x in(-W/2,W/2): box(x,0,z,.025,D,.2,w,.01)
        for y in(-D/2,D/2): box(0,y,z,W,.025,.2,w,.01)
    cols=['#8B9A83','#C4B79C','#51634F','#E2DDCF']
    def btl(x,y,z,c,h): rings([(0,.13,.13),(h*.7,.14,.14),(h*.82,.06,.06),(h,.06,.06)],mat(c,.35),loc=(x,y,z+.03),n=40)
    for z,row in((.22,[(0,-.4,2,.5),(0,-.05,0,.46),(0,.35,3,.5)]),(.92,[(0,-.42,3,.46),(0,.35,1,.52)]),(1.62,[(-.0,-.38,0,.52),(0,0,3,.42),(0,.38,2,.46)])):
        for x,y,c,h in row: btl(x,y,z,cols[c],h)
    cyl(0,-.05,.95,.2,.3,mat(cols[0],.5)); towel(0,-.2,2.35,.5,.75,.24,terry('#E2DDCF'),0); cyl(0,.4,2.35,.17,.3,mat(cols[2],.5))
    group(b,(0,0,0),(0,0,-38)); 
    return 2.7,0
def p10(): # 폴딩박스
    def crate(x,y,z,c,rot,lid=True):
        b=objs(); m=mat(c,.5); W,D,H=1.5,1.05,.78
        box(0,0,0,W,D,.05,m,.02)
        for s in(-1,1):
            box(0,s*(D/2-.025),0,W,.05,H,m,.02); box(s*(W/2-.025),0,0,.05,D,H,m,.02)
            box(0,s*D/2,H-.12,W+.06,.07,.12,m,.02); box(s*W/2,0,H-.12,.07,D+.06,.12,m,.02)
            for i in range(9): box(-.6+i*.15,s*D/2,.1,.05,.05,.48,m,.012)
            for i in range(6): box(s*W/2,-.375+i*.15,.1,.05,.05,.3,m,.012)
        if lid:
            wd=mat(WOOD,.55,bump=.15,scale=10); box(0,0,H,W+.04,D+.04,.07,wd,.025)
        group(b,(x,y,z),(0,0,rot))
    crate(0,.1,0,'#51634F',-22); crate(-.02,.12,.87,'#DAD8C8',-17,False)
    b=objs()
    towel(-.3,0,0,.6,.8,.3,terry('#8B9A83')); towel(.33,0,0,.6,.8,.3,terry('#EDE8DA')); group(b,(-.02,.12,1.42),(0,0,-17))
    # 접힌 상태
    m=mat('#8B9A83',.5); box(1.45,-.75,0,1.25,.85,.16,m,.04,(0,0,-22)); box(1.45,-.75,.16,1.2,.8,.05,m,.02,(0,0,-22)); return 1.75,.3
def p11(): # 돌돌이
    p=mat('#F6F4EE',.55); core=mat('#B99B78',.8); h=mat('#3F4A3F',.4); s=steel()
    b=objs()
    cyl(0,0,1.45,.33,.0001+1.0,p,.012,(0,90,0)); cyl(0,0,1.435,.17,1.03,core,.01,(0,90,0)); 
    group(b)
    tube([(-.45,0,1.95),(-.66,0,1.95),(-.7,0,1.9),(-.7,0,1.52),(-.62,0,1.42),(0,0,1.34),(0,0,1.2)],.035,s,poly=False)
    rings([(0,.07,.07),(.03,.11,.11),(.5,.1,.1),(1.0,.12,.12),(1.2,.075,.075),(1.23,.04,.04)],h)
    # 세운 도구 전체를 살짝 눕히기
    e=group(set(o for o in bpy.context.scene.objects if o.name.startswith(('Floor','Key','Fill','Rim','Cam'))),(-.35,.1,.06),(-8,-7,-14))
    for x,y in((1.0,.15),(.62,-.72)):
        rings([(0,.33,.33),(1.0,.33,.33),(1.0,.17,.17),(0,.17,.17)],p,loc=(x,y,0),close=False); rings([(-.0,.172,.172),(1.005,.172,.172),(1.005,.15,.15),(0,.15,.15)],core,loc=(x,y,0),close=False)
    return 2.25,.15
def p12(): # 규조토 매트 + 물 발자국
    m=mat('#CFC9BC',.95,bump=.5,scale=80); wet=mat('#9D968A',.8)
    rings([(0,1.3,.86,7),(.015,1.33,.89,7),(.1,1.33,.89,7),(.115,1.31,.87,7)],m,n=160,rot=(0,0,-12))
    def foot(cx,cy,s):
        b=objs(); z=.117
        def bl(x,y,rx,ry):rings([(0,rx,ry),(.0015,rx,ry)],wet,loc=(x,y,z),n=40)
        # 앞꿈치·뒤꿈치·바깥 발등
        n=60; vs=[]
        prof=[(-.40,.02),(-.38,.09),(-.31,.13),(-.2,.13),(-.08,.115),(.05,.13),(.16,.17),(.26,.175),(.33,.14),(.36,.05)]
        off=[0,0,0,.0,.04,.045,.02,0,-.01,-.02]
        L=[(o*s-w,y,0) for (y,w),o in zip(prof,off)]; R=[(o*s+w,y,0) for (y,w),o in zip(prof,off)]
        mesh(L+R[::-1],[tuple(range(len(L)*2))],wet,loc=(0,0,z+.001))
        for i,(x,y,r) in enumerate([(-.13,.45,.062),(-.02,.48,.043),(.065,.46,.038),(.13,.42,.034),(.18,.36,.03)]): bl(s*x,y,r,r*1.15)
        group(b,(cx,cy,0),(0,0,-12+s*-6))
    foot(-.33,.05,-1); foot(.3,-.08,1)
    w=terry('#F1EDE4')
    # 말아 둔 수건
    pts=[]; 
    for i in range(140): a=i*.16; r=.03+.0125*a; pts.append((r*cos(a),r*sin(a)))
    vs=[(x,-.42,y) for x,y in pts]+[(x,.42,y) for x,y in pts]; n=len(pts)
    o=mesh(vs,[(i,i+1,n+i+1,n+i) for i in range(n-1)],w,solid=.055,loc=(1.12,1.0,.32),rot=(0,0,62))
    return .7,.0

TONE={'주방':'#E3CDBD','욕실':'#C9D6DA','빨래':'#D3CFDC','수납':'#CBD2C2','자취':'#DDD3BE'}
S={'01':(p01,'주방'),'02':(p02,'주방'),'03':(p03,'욕실'),'04':(p04,'욕실'),'05':(p05,'욕실'),'06':(p06,'빨래'),'07':(p07,'빨래'),'08':(p08,'빨래'),'09':(p09,'수납'),'10':(p10,'수납'),'11':(p11,'자취'),'12':(p12,'자취')}
def light(name,loc,size,e,to=(0,0,.8)):
    d=bpy.data.lights.new(name,'AREA'); d.size=size; d.energy=e; o=bpy.data.objects.new(name,d); bpy.context.collection.objects.link(o)
    o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
for num,(fn,t) in S.items():
    if ONLY and num not in ONLY: continue
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
    # 배경지
    pr=[(-14,0),(3.2,0)]+[(3.2+2.5*sin(a*pi/24),2.5-2.5*cos(a*pi/24)) for a in range(1,13)]+[(5.7,14)]
    n=len(pr); o=mesh([(-20,y,z) for y,z in pr]+[(20,y,z) for y,z in pr],[(i,i+1,n+i+1,n+i) for i in range(n-1)],mat(TONE[t],.9)); o.name='Floor'
    light('Key',(-4.5,-3.2,5.5),2.6,430); light('Fill',(5,-4,3),5,90); light('Rim',(2.5,3,5.5),2,110)
    wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(1,.98,.95,1); wd.node_tree.nodes['Background'].inputs[1].default_value=.42
    cam=bpy.data.cameras.new('Cam'); cam.lens=85; co=bpy.data.objects.new('Cam',cam); bpy.context.collection.objects.link(co); sc.camera=co
    h,cx=fn()
    wide={'02':3.4,'04':3.0,'05':3.1,'06':3.9,'07':3.3,'08':3.7,'10':3.9,'12':3.5,'01':3.1,'03':3.1,'09':3.5,'11':3.4}[num]
    aim=Vector((cx,0,h*.47)); el=radians({'12':42,'02':24,'10':24,'06':24}.get(num,15)); dist=wide*85/36*1.03
    co.location=aim+Vector((0,-cos(el)*dist,sin(el)*dist)); co.rotation_euler=(aim-co.location).to_track_quat('-Z','Y').to_euler()
    sc.render.engine='CYCLES'; sc.cycles.samples=SPP; sc.cycles.use_denoising=True; sc.cycles.max_bounces=8
    sc.render.resolution_x=sc.render.resolution_y=SIZE; sc.view_settings.view_transform='Standard'; sc.view_settings.exposure=-.12
    sc.render.filepath=f'{OUT}/{num}.png'; sc.render.image_settings.file_format='PNG'; bpy.ops.render.render(write_still=True); print('OK',num,flush=True)

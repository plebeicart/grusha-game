"""Render both boat views from one locally authored geometric model."""
from pathlib import Path
from math import sin, cos, pi, sqrt
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
faces = []
NAVY = '#293f68'
BLUE = '#49638c'
LIGHT = '#e2d9d4'
EDGE = '#707d88'
FLOOR = '#454954'
SKIN = '#e5a678'

def rgb(c):
    return tuple(int(c[i:i+2],16) for i in (1,3,5))

def face(points, color, shade=1):
    faces.append((points, tuple(max(0,min(255,round(v*shade))) for v in rgb(color))))

def box(x,y,z, a,b,c, color):
    p=[(x+u*a,y+v*b,z+w*c) for w in (0,1) for v in (0,1) for u in (0,1)]
    for ids,s in [((0,1,3,2),.73),((4,5,7,6),1.08),((0,1,5,4),.84),
                  ((2,3,7,6),.95),((0,2,6,4),.82),((1,3,7,5),.92)]:
        face([p[i] for i in ids],color,s)

def sphere(x,y,z,a,b,c,color):
    def pt(i,j):
        t=pi*i/8; u=2*pi*j/12
        return (x+a*sin(t)*cos(u),y+b*sin(t)*sin(u),z+c*cos(t))
    for i in range(8):
        for j in range(12):
            face([pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)],color,
                 .82+.21*cos(pi*(i+.5)/8)+.12*cos(2*pi*(j+.5)/12))

def tube(a,b,r,color):
    d=[b[i]-a[i] for i in range(3)]; n=sqrt(sum(v*v for v in d))
    d=[v/n for v in d]
    ref=(0,0,1) if abs(d[2])<.9 else (1,0,0)
    u=[d[1]*ref[2]-d[2]*ref[1],d[2]*ref[0]-d[0]*ref[2],d[0]*ref[1]-d[1]*ref[0]]
    n=sqrt(sum(v*v for v in u)); u=[v/n for v in u]
    v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]]
    def pt(p,j):
        t=2*pi*j/10
        return tuple(p[i]+r*(u[i]*cos(t)+v[i]*sin(t)) for i in range(3))
    for j in range(10):
        face([pt(a,j),pt(b,j),pt(b,j+1),pt(a,j+1)],color,.92+.12*cos(2*pi*j/10))

def cushion(x,y,z,a,b,c,color, upright=False):
    # Rounded rectangular upholstery, extruded along its thin axis.
    def point(u,v,w):
        return (x+u,y+w,z+v) if upright else (x+u,y+v,z+w)
    radius=min(a,b)*.16
    ring=[]
    for cx,cy,start in [(a-radius,radius,-pi/2),(a-radius,b-radius,0),
                        (radius,b-radius,pi/2),(radius,radius,pi)]:
        for i in range(4):
            t=start+pi/2*i/3
            ring.append((cx+radius*cos(t),cy+radius*sin(t)))
    face([point(u,v,c) for u,v in ring],color,1.08)
    face([point(u,v,0) for u,v in ring],color,.8)
    for (u,v),(nu,nv) in zip(ring,ring[1:]+ring[:1]):
        face([point(u,v,0),point(nu,nv,0),point(nu,nv,c),point(u,v,c)],color,.87)

def build(driver):
    faces.clear()
    # Stern is y=0, bow y=6. Positive x is starboard.
    stations=[(0,1.08),(.45,1.12),(1.6,1.12),(3.2,1.10),(4.1,1.02),
              (4.8,.82),(5.4,.51),(5.85,.19),(6.05,.025)]
    for side in (-1,1):
        for (y,w),(ny,nw) in zip(stations,stations[1:]):
            for lo,hi,col in [((.43,-.48),(.91,.03),'#aab0b9'),
                              ((.91,.03),(1,.33),LIGHT),((1,.33),(.92,.48),NAVY)]:
                face([(side*w*lo[0],y,lo[1]),(side*nw*lo[0],ny,lo[1]),
                      (side*nw*hi[0],ny,hi[1]),(side*w*hi[0],y,hi[1])],col)
            face([(-w,y,.32),(w,y,.32),(nw,ny,.32),(-nw,ny,.32)],
                 LIGHT if y>=3.2 else FLOOR)
            tube((side*w,y,.36),(side*nw,ny,.36),.16,NAVY)
            tube((side*w,y,.49),(side*nw,ny,.49),.022,'#b3afad')
    box(-1.04,0,.03,2.08,.12,.43,LIGHT)
    # Transverse bench directly ahead of motor. Backrest is at the stern.
    cushion(-.91,.22,.38,1.82,.76,.19,BLUE)
    cushion(-.94,.18,.52,1.88,.57,.15,NAVY,True)
    for x in (-.6,-.3,0,.3,.6):
        tube((x,.177,.57),(x,.177,1.02),.009,BLUE)
        tube((x,.36,.574),(x,.91,.574),.008,'#617da3')
    # Individual chairs share one longitudinal position.
    for x in (-.49,.49):
        cushion(x-.32,1.65,.39,.64,.72,.19,BLUE)
        cushion(x-.33,1.59,.53,.66,.57,.14,NAVY,True)
    box(-1.0,2.72,.34,2.0,.38,.54,LIGHT)
    tube((-1.02,3.04,.89),(1.02,3.04,.89),.035,EDGE)
    # windshield panel, slim rails and instrument wheel
    def glass(u,v):
        return (u*(1-.11*v),3.05+.29*v,.87+.53*v)
    for j in range(8):
        for i in range(16):
            u=-1+i/8; v=j/8
            col=('#a6c4cd' if 5<=i-j//2<=6 else '#799eaf' if j<3 else '#91b3c1')
            face([glass(u,v),glass(u+.125,v),glass(u+.125,v+.125),glass(u,v+.125)],col)
    tube((-.89,3.34,1.40),(.89,3.34,1.40),.032,EDGE)
    for side in (-1,1):
        tube((side,3.05,.87),(side*.89,3.34,1.40),.034,EDGE)
    tube((-1,3.05,.87),(1,3.05,.87),.026,EDGE)
    for x in (-.92,.92):
        tube((x,3.8,.53),(x*.68,5.1,.85),.028,EDGE)
        tube((x*.68,5.1,.85),(0,5.85,.75),.028,EDGE)
    box(-.28,4.14,.33,.56,.52,.035,EDGE)
    box(-.24,4.18,.365,.48,.44,.02,'#8e8990')
    for side in (-1,1):
        for y in (.55,1.45,2.4,3.35):
            x=side*1.14
            sphere(x,y,.37,.045,.055,.055,EDGE)
            if y<3.3:
                for j in range(6):
                    u=j/6; v=(j+1)/6
                    tube((side*1.255,y+.8*u,.37-.10*sin(pi*u)),
                         (side*1.255,y+.8*v,.37-.10*sin(pi*v)),.026,'#c4b397')
    # Motor is behind the bench, outside the transom.
    box(-.19,-.30,-.31,.38,.26,.56,EDGE)
    sphere(0,-.28,.37,.31,.29,.46,'#555467')
    tube((-.25,-.40,.41),(.25,-.40,.41),.025,'#858699')
    tube((0,-.48,-.22),(0,-.72,-.22),.055,EDGE)
    for j in range(3):
        a=2*pi*j/3
        tube((0,-.70,-.22),(.19*cos(a),-.70,-.22+.19*sin(a)),.038,'#a5a8b1')
    tube((0,-.42,-.22),(0,-.62,-.22),.09,EDGE)
    # Each figure faces +y. Rear passengers have separate forward-facing knees.
    def person(x,y,shirt,hair,shorts,cap=False,glasses=False,steer=False):
        sphere(x,y,.88,.25,.19,.33,shirt)
        sphere(x,y+.04,1.30,.225,.21,.25,SKIN)
        sphere(x,y-.025,1.42,.235,.22,.17,hair)
        if not cap:
            for side in (-1,1):
                sphere(x+side*.16,y-.075,1.39,.075,.14,.12,hair)
        # Side-lit cheeks and ears make the profile readable at game scale.
        for side in (-1,1):
            sphere(x+side*.21,y,1.29,.045,.06,.073,SKIN)
            sphere(x+side*.13,y+.17,1.34,.042,.035,.047,'#efe0c8')
            sphere(x+side*.151,y+.19,1.34,.024,.021,.036,'#30313b')
        sphere(x,y+.22,1.28,.045,.05,.043,SKIN)
        if not cap:
            for j in range(7):
                a=pi*(.1+j*.13)
                tube((x+.18*cos(a),y-.02+.16*sin(a),1.48),
                     (x+.13*cos(a),y-.02+.12*sin(a),1.55),.012,'#76513b')
        if cap:
            sphere(x,y-.01,1.48,.24,.23,.13,NAVY)
            sphere(x,y+.20,1.46,.21,.16,.028,BLUE)
        if glasses:
            tube((x-.19,y+.21,1.32),(x+.19,y+.21,1.32),.025,'#34303a')
        for side in (-1,1):
            xx=x+side*.12
            tube((xx,y,.65),(xx,y+.33,.62),.105,shorts)
            tube((xx,y+.33,.62),(xx,y+.35,.39),.074,SKIN)
            sphere(xx,y+.41,.39,.09,.16,.065,'#424859')
            end=(x+side*.17,y+.52,1.00) if steer else (x+side*.16,y+.23,.76)
            sphere(x+side*.21,y,1.03,.095,.105,.13,shirt)
            tube((x+side*.22,y,1.05),end,.075,SKIN)
            sphere(*end,.075,.075,.075,SKIN)
    # Normal story puts the children aft; the wave course swaps the crew.
    if driver=='father':
        person(-.47,.65,'#b9859e','#70472e','#5076a5')
        person(.47,.65,'#586072','#4d362b','#5b6272')
        person(-.49,2.01,'#f4f2ee','#58321f','#386ba6',glasses=True)
        person(.49,2.01,'#42658b','#45342b','#72737a',cap=True,steer=True)
    else:
        person(-.47,.65,'#f4f2ee','#58321f','#386ba6',glasses=True)
        person(.47,.65,'#42658b','#45342b','#72737a',cap=True)
        person(-.49,2.01,'#b9859e','#68412c','#557ba5')
        person(.49,2.01,'#586072','#4a3228','#595e6a',steer=True)
    # Wheel in front of the starboard chair.
    for j in range(16):
        def wp(k):
            a=2*pi*k/16
            return (.49+.22*cos(a),2.56,.99+.22*sin(a))
        tube(wp(j),wp(j+1),.027,'#343c49')

def render(view, path):
    if view=='top':
        project=lambda p:(p[0],-p[1])
        depth=lambda p:p[2]
        size=(240,530); scale=78
    else:
        project=lambda p:(p[1]-.40*p[0],-.25*p[1]+.52*p[0]-.8*p[2])
        depth=lambda p:p[0]+.40*p[1]+.525*p[2]
        size=(600,310); scale=75
    coords=[project(p) for pts,_ in faces for p in pts]
    minx=min(p[0] for p in coords);maxx=max(p[0] for p in coords)
    miny=min(p[1] for p in coords);maxy=max(p[1] for p in coords)
    scale=min((size[0]-12)/(maxx-minx),(size[1]-12)/(maxy-miny))
    ox=(size[0]-(maxx-minx)*scale)/2-minx*scale
    oy=(size[1]-(maxy-miny)*scale)/2-miny*scale
    im=Image.new('RGBA',size)
    pixels=im.load()
    zbuf=[[-float('inf')]*size[0] for _ in range(size[1])]
    # Rasterize triangles with depth interpolation so seats and limbs occlude
    # correctly in both views.
    for pts,col in faces:
        projected=[(ox+project(p)[0]*scale,oy+project(p)[1]*scale,depth(p)) for p in pts]
        for i in range(1,len(projected)-1):
            a,b,c=projected[0],projected[i],projected[i+1]
            den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
            if abs(den)<1e-8: continue
            for y in range(max(0,int(min(a[1],b[1],c[1]))),min(size[1],int(max(a[1],b[1],c[1]))+1)):
                for x in range(max(0,int(min(a[0],b[0],c[0]))),min(size[0],int(max(a[0],b[0],c[0]))+1)):
                    u=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/den
                    v=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/den
                    w=1-u-v
                    if min(u,v,w)<-1e-6: continue
                    z=u*a[2]+v*b[2]+w*c[2]
                    if z>=zbuf[y][x]:
                        zbuf[y][x]=z
                        # Small deterministic colour clusters soften flat materials.
                        grain=(((x//3)*17+(y//3)*31)%7-3)*.65
                        light=1+0.035*sin(x*.047+y*.09)
                        pixels[x,y]=tuple(max(0,min(255,round(v*light+grain))) for v in col)+(255,)
    # A one-pixel dark edge defines silhouettes and steep surface changes.
    original=im.copy()
    for y in range(1,size[1]-1):
        for x in range(1,size[0]-1):
            r,g,b,a=original.getpixel((x,y))
            if not a: continue
            if any(zbuf[y][x]-zbuf[yy][xx]>.065 for xx,yy in ((x-1,y),(x+1,y),(x,y-1),(x,y+1))):
                pixels[x,y]=(int(r*.72),int(g*.72),int(b*.76),a)
    im=im.crop(im.getbbox())
    im.save(path)

if __name__=='__main__':
    import sys
    view=sys.argv[1]
    out=ROOT/'demo/art'
    if view == 'top':
        review=ROOT/'qa/boat-layout'
        review.mkdir(parents=True,exist_ok=True)
        for driver in ('father','grisha'):
            build(driver)
            render(view,review/('top-'+driver+'.png'))
        build('grisha')
        render(view,out/'boat-top0.png')
    else:
        build('father')
        render(view,out/'voyage-crew.png')

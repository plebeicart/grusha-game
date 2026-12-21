"""Original 2x pixel artwork for the Neva campaign. Pillow, deterministic."""
from PIL import Image,ImageDraw,ImageFont
import random,json,math
from pathlib import Path
random.seed(43)
R=random.randint
pick=random.choice
out=Path(__file__).resolve().parents[1]/'demo/art'
out.mkdir(exist_ok=True)
ink='#20354a'
ivory='#fff4d2'
gold='#ffbb46'
red='#db5443'
sea='#2888a2'
def canvas(w,h,b=None):
 global im,d
 im=Image.new('RGBA',(w,h),b)
 d=ImageDraw.Draw(im)
def rect(x,y,w,h,c):
 if w*h>0:d.rectangle((x,y,x+w-1,y+h-1),c)
def oval(x,y,w,h,c):d.ellipse((x,y,x+w-1,y+h-1),c)
def poly(p,c):d.polygon(p,c)
def line(p,c,w=1):d.line(p,c,w)
def save(a,name,s=2):
 a.resize((a.width*s,a.height*s),Image.Resampling.NEAREST).save(out/(name+'.png'),optimize=True)
def shade(c,f=.72):
 return tuple(min(255,int(int(c[i:i+2],16)*f)) for i in [1,3,5])
def label(x,y,t,col=ivory,size=9):
 d.text((x,y),t,font=ImageFont.truetype('DejaVuSans-Bold.ttf',size),fill=col,anchor='mm')
people=[
('grisha','#673c2e','#168991','stripe'),('masha','#8f4432','#e85246','long'),
('mother','#583338','#7966b0','bun'),('father','#573f36','#3472bc','beard'),
('sailor','#303547','#faf5db','cap'),('tourist','#ca7036','#ee9734','camera'),
('artist','#413348','#bf4562','beret'),('local','#bb8450','#27715f','glasses'),
('friend','#433738','#ef8246','hat'),('guest','#915332','#4b95b6','long'),
('guide','#dd9b47','#a03d55','bun'),('student','#2b3240','#4f65af','pack'),
('barista','#994933','#c67445','beard'),('poet','#74737c','#5a5181','cap')]
for name,hair,shirt,kind in people:
 sheet=Image.new('RGBA',(216,96))
 for direction in range(4):
  for frame in range(9):
   canvas(24,24)
   step=[-1,0,1,0,0,0,0,0,0][frame]
   y=1+int(step!=0)+(2 if frame==8 else 0)
   side=[0,-1,1,0][direction]
   skin='#ffca94'
   oval(4,20,16,4,(28,40,65,84))
   for i in [-1,1]:
    x=10+i*2+step*i*(2 if side else 0)
    rect(x,16,4,6,ink);rect(x,17,3,4,'#40537a')
    rect(x-1+side,21+step*i,5,2,ivory)
   rect(6,y+9,12,9,ink);rect(7,y+10,10,7,shirt)
   rect(7,y+16,10,1,shade(shirt))
   if kind in ('stripe','cap'):
    for k in (12,14,16):rect(8,y+k,8,1,ivory if kind=='stripe' else ink)
   if kind=='long':poly([(8,y+12),(5,y+18),(18,y+18),(15,y+12)],shirt);rect(7,y+14,10,1,ivory)
   for i in [-1,1]:
    x=10+i*6
    rect(x,y+11,4,5,ink);rect(x+1,y+11,2,3,shirt);rect(x+1,y+14+step*i,2,3,skin)
   if kind=='camera':rect(9,y+13,6,4,ink);oval(11,y+14,2,2,ivory)
   if kind=='pack':rect(8,y+10,8,7,gold)
   if kind in ('long','bun'):oval(4,y+2,16,14,hair)
   oval(4,y,16,12,ink);rect(5,y+4,14,6,ink)
   oval(5,y+1,14,10,hair)
   if direction!=3:
    x=6+side
    rect(x,y+4,12,6,skin);rect(x+2,y+10,8,1,skin)
    rect(x,y+4,12,1,'#e79570')
    for i in [-1,1]:
     ex=x+5+3*i+side
     rect(ex,y+6,2,1 if frame==5 else 3,ink)
     if frame!=5:rect(ex,y+6,1,1,'white')
     rect(ex,y+9,2,1,'#f19579')
    rect(x+5,y+9,2,1,'#ac584d')
    if kind=='glasses':rect(x+1,y+6,10,2,ink)
    if kind=='beard':rect(x+1,y+9,10,2,hair);rect(x+5,y+9,2,1,skin)
    poly([(5,y+5),(7,y+2),(17,y+2),(18,y+6),(13,y+3),(9,y+6),(10,y+4)],hair)
   rect(8,y+1,7,1,shade(hair,1.45));rect(7,y+2,3,1,shade(hair,1.55))
   if kind=='bun':oval(14,0,6,5,hair)
   if kind=='long':rect(5,y+3,2,8,hair);rect(17,y+3,2,8,hair);rect(6,y+3,3,2,gold)
   if kind in ('cap','hat','beret'):
    oval(4,y-1,16,5,red if kind=='beret' else ivory if kind=='cap' else gold)
    rect(4+side*2,y+3,16,1,ink);rect(11,y+1,2,2,gold)
   if frame==6:rect(6,y+8,4,6,ink);rect(7,y+9,2,4,sea)
   if frame==7:rect(17,y+7,2,6,skin)
   sheet.paste(im,(frame*24,direction*24))
 save(sheet,name)
 save(sheet.crop((96,0,120,24)),name+'-face',4)
def sky(w,h):
 for j in range(h):
  rect(0,j,w,1,(100+120*j//h,193+48*j//h,232+5*j//h))
 oval(296,16,32,32,'#fff6be')
 for i in range(w//42):
  x=R(0,w);y=R(8,h*2//3)
  for a in range(6):oval(x+R(-20,18),y-R(0,5),R(10,26),R(3,10),'#effaff')
def dome(x,y):
 for dx in [-31,31]:
  rect(x+dx-5,y-20,11,22,'#daa763');oval(x+dx-5,y-26,11,11,gold);rect(x+dx,y-32,1,8,ink)
 rect(x-22,y-33,45,34,'#ab7756')
 for dx in range(-20,21,5):
  rect(x+dx,y-31,3,33,ivory);rect(x+dx,y-29,1,29,'#c8af80')
 oval(x-22,y-61,45,49,'#b86f25')
 oval(x-19,y-61,35,46,gold);oval(x-15,y-59,12,38,'#ffec88')
 for dx in [-17,-10,5,14]:
  line([(x,y-61),(x+dx*2//3,y-53),(x+dx,y-41),(x+dx,y-34)],'#eb992b')
 rect(x-25,y-36,51,5,ink);rect(x-25,y-36,51,2,ivory)
 rect(x-4,y-70,9,11,'#aa6531');rect(x-2,y-69,4,9,ivory);oval(x-5,y-76,11,9,gold)
 rect(x,y-84,1,11,ink);rect(x-3,y-81,7,1,ink)
def house(x,y,w,h,c,style=0):
 roof=pick(['#386375','#456584','#457b75'])
 rect(x,y,w,h,c);rect(x+w-4,y,4,h,shade(c))
 poly([(x,y),(x+10,y-13),(x+w-11,y-13),(x+w-1,y)],roof)
 for a in range(x+12,x+w-10,7):line([(a,y-12),(a-3,y)],shade(roof))
 rect(x+18,y-19,6,11,shade(c));rect(x+17,y-20,8,2,ivory)
 for i in range(0,h,24):
  rect(x,y+i,w,3,shade(c,.82));rect(x,y+i,w,2,ivory)
  for j in range(1,5):rect(x,y+i+j*4,5,3,ivory)
  for a in range(x+9,x+w-14,16):
   b=y+i+6
   rect(a-1,b,12,15,shade(c));rect(a,b,10,14,ivory)
   rect(a+1,b+1,8,12,ink);rect(a+2,b+2,7,9,pick(['#41748a','#5097aa','#806462']))
   rect(a+2,b+2,2,8,'#94c6c6');rect(a+5,b+1,1,12,ivory);rect(a,b+5,9,1,ivory)
   rect(a-1,b+14,12,2,ivory)
   if style%2==0:poly([(a-2,b),(a+5,b-4),(a+11,b)],ivory)
   if style%3==1 and i==24:
    rect(a-2,b+9,14,1,ink)
    for k in range(0,14,3):rect(a-2+k,b+9,1,6,ink)
   if R(0,5)==1:
    rect(a,b+12,9,3,'#417653')
    for k in range(4):rect(a+R(0,8),b+R(11,13),2,1,red)
 rect(x,y+h-3,w,4,'#82675e')
 if style==2:
  a=x+w//2
  oval(a-15,y+h-42,31,34,ivory);rect(a-15,y+h-26,31,26,ivory)
  oval(a-12,y+h-39,25,30,ink);rect(a-12,y+h-24,25,24,ink)
  poly([(a-12,y+h),(a+12,y+h),(a+6,y+h-9),(a-6,y+h-9)],'#967d74')
 if style==3:
  for a in range(x+3,x+w-7,6):
   col=ivory if (a-x)//6%2 else red
   rect(a,y+h-24,6,9,col);oval(a,y+h-18,6,5,col)
  rect(x+18,y+h-37,w-36,12,ink);label(x+w//2,y+h-31,'КАФЕ')
def granite(w,y,h):
 for j in range(y,y+h,6):
  for i in range(-12 if j%12 else 0,w,24):
   rect(i,j,24,6,'#ac8c81');rect(i,j,23,5,pick(['#dfbda5','#e7cdb5','#edcfb3','#e6c6ad']))
   rect(i+1,j,R(4,17),1,'#ffe0bd')
def water(w,y,h):
 rect(0,y,w,h,sea)
 for j in range(h):
  for k in range(w//12):
   x=R(0,w)
   rect(x,y+j,R(1,13),1,pick(['#25768e','#49abb3','#3699ac','#77cacc' if j%3 else '#ffe9b6']))
def rail(w,y):
 rect(0,y,w,2,ink);rect(0,y+9,w,3,ink)
 for x in range(0,w,6):
  d.arc((x,y+1,x+6,y+9),0,360,ink)
  rect(x,y,1,10,ink)
  if x%24==0:rect(x-1,y-2,3,13,ink);rect(x-1,y-2,3,1,gold)
def lamp(x,y):
 oval(x-6,y-2,12,4,'#8e796c');rect(x-3,y-6,7,6,ink)
 rect(x-1,y-33,3,30,ink);rect(x-2,y-25,5,2,gold)
 poly([(x-6,y-39),(x,y-45),(x+6,y-39),(x+3,y-30),(x-3,y-30)],ink)
 rect(x-3,y-38,7,6,ivory);rect(x,y-38,1,6,gold)
def tree(x,y):
 oval(x-17,y-5,34,8,'#ac9380');rect(x-3,y-25,7,26,'#664945')
 for k in range(42):
  a=x+R(-13,13);b=y-29+R(-11,11)
  oval(a-7,b-6,14,14,'#235653' if b>y-26 else '#428253')
 for k in range(65):
  a=x+R(-16,16);b=y-38+R(-9,9)
  oval(a,b,6,5,pick(['#74a741','#97bc44','#aae064','#659a49']))
def bridge(x,y):
 for i in range(2):
  a=x+i*64
  for j in range(64):
   h=int(25*math.sqrt(max(0,1-((j-32)/32)**2)))
   rect(a+j,y,1,32-h,ink);rect(a+j,y,1,29-h,red)
  rect(a,y-1,64,3,ivory);rect(a,y-8,64,1,ink)
  for j in range(0,64,4):rect(a+j,y-7,1,6,ink)
  lamp(a,y)
palette=['#dc936c','#89c7b1','#f4be69','#d58270','#90bfd0','#fab975','#a5b88a','#ed9c73','#93bcd6']
# Scrollable skyline, reflected row-by-row in the river.
canvas(864,288)
sky(864,150)
dome(186,134);dome(643,154)
for i,c in enumerate(palette):
 h=pick([48,72,72,96]) if i!=1 else 48
 house(i*96,184-h,96,h,c,i%5)
granite(864,184,18);rail(864,178);water(864,202,86)
for j in range(75):
 a=im.crop((0,199-j,864,200-j));a.putalpha(120-j)
 im.paste(a,(R(-5,5),202+j),a)
bridge(382,177);bridge(732,176)
save(im,'panorama')
cover=im.crop((0,0,384,288));save(cover,'summer')
# Boat variants, transparent with brass rail, canopy and life ring
for n,c in enumerate([red,sea,'#4e5593',gold]):
 canvas(82,39)
 oval(1,32,79,6,(19,59,84,150))
 poly([(0,20),(81,20),(68,33),(10,33)],ink)
 poly([(3,22),(77,22),(67,31),(11,31)],ivory)
 rect(10,26,60,3,c);rect(2,20,77,2,'#ac6542')
 for a in [11,37,57]:
  rect(a,6,2,14,ink);rect(a+1,6,1,14,ivory)
 poly([(53,19),(53,8),(63,9),(70,19)],ink)
 poly([(55,18),(55,10),(62,11),(67,18)],'#9fe3ed')
 rect(7,4,53,4,c);rect(8,4,51,1,ivory)
 for a in range(8,59,8):rect(a,5,3,3,ivory)
 oval(36,21,10,10,red);oval(38,23,6,6,ivory);oval(40,25,2,2,ink)
 rect(4,8,1,13,ink);poly([(4,8),(4,14),(0,11)],red)
 save(im,'boat'+str(n))
# Three walkable maps, each cut into RPGAtlas tiles.
canvas(864,432);granite(864,0,432)
for i,c in enumerate(palette):
 house(i*96,24,96,120,c,[1,3,2,0,1,2,3,0,2][i])
for x in [36,180,444,708,804]:tree(x,161)
for x in [84,228,396,612,756]:lamp(x,227)
rail(864,228);water(864,240,96)
for j in range(74):
 a=im.crop((0,143-j,864,144-j));a.putalpha(95-j)
 im.paste(a,(R(-4,4),240+j),a)
rect(0,332,864,6,ink);rail(864,329)
for x in [288,672]:
 granite(96,0,0)
 rect(x,221,96,124,'#963e38');rect(x+4,221,88,124,'#d78460')
 for j in range(224,344,6):rect(x+5,j,86,1,'#ebac7a')
 for a in [x,x+93]:
  rect(a,220,3,127,ink)
  for j in range(220,346,10):rect(a,j,3,3,gold)
  lamp(a,223);lamp(a,347)
for x in [36,156,396,540,756,828]:tree(x,420)
for x in [108,252,468,636,780]:lamp(x,378)
for x in [130,490]:
 oval(x-18,177,36,13,'#af8870');rect(x-2,151,4,32,ink)
 for i in range(8):
  poly([(x,141),(x-24+i*6,156),(x-18+i*6,156)],ivory if i%2 else red)
 label(x,166,'☕',ink,12)
maps=[im]
canvas(384,288);granite(384,0,144);water(384,144,144);rail(384,132)
for x in [36,348]:tree(x,52)
for x in [108,276]:lamp(x,109)
for j in range(13):
 x=144-j*2;y=94+j*7
 rect(x,y,384-x*2,7,'#836c68');rect(x,y,384-x*2,4,'#e9cbb4');rect(x,y,384-x*2,1,ivory)
for a in [1,-1]:
 line([(192+a*48,94),(192+a*74,184)],ink,4)
for x in [166,190,214]:
 for j in range(7):
  rect(x,j*8+180,24,8,'#8f5a46');rect(x,j*8+180,23,6,'#ca8961');rect(x+2,j*8+181,17,1,'#eeb780')
maps.append(im)
canvas(384,288);water(384,0,288)
poly([(5,173),(379,173),(333,283),(51,283)],ink)
poly([(10,176),(374,176),(330,279),(54,279)],ivory)
for j in range(12):
 a=22+j*4
 rect(a,181+8*j,384-2*a,8,'#965547');rect(a,181+8*j,384-2*a,7,'#d8925e')
 for x in range(a+7,376-a,43):rect(x,183+j*8,23,1,'#f6b972');rect(x-2,181+j*8,1,7,'#894c40')
rail(384,165)
for x in [60,322]:
 oval(x-13,159,26,26,red);oval(x-8,164,16,16,ivory);oval(x-5,167,10,10,sea)
maps.append(im)
atlas=Image.new('RGBA',(32*24,33*24))
for m,offset in zip(maps,[0,648,840]):
 for y in range(m.height//24):
  for x in range(m.width//24):
   i=offset+y*(m.width//24)+x
   atlas.paste(m.crop((24*x,24*y,24*x+24,24*y+24)),(i%32*24,i//32*24))
save(atlas,'atlas')

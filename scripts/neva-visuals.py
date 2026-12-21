"""Assemble reviewed image assets without changing maps, quests or collision arrays."""
from PIL import Image,ImageOps,ImageFilter,ImageEnhance
from pathlib import Path
import json
root=Path(__file__).resolve().parents[1];src=root/'assets/visual-source';out=root/'demo/art'
N=Image.Resampling.NEAREST

def pixel(im,size):
 return im.resize(size,N)
def save(im,name):im.save(out/(name+'.png'),optimize=True)
def mask(im):
 im=im.convert('RGBA');im.putalpha(im.getchannel('A').point(lambda a:255 if a>200 else 0).filter(ImageFilter.MinFilter(3)));return im.crop(im.getbbox())

town=pixel(Image.open(src/'town.png').convert('RGBA'),(1728,864));save(town,'town-map')
pier=pixel(Image.open(src/'pier.png').convert('RGBA'),(768,576));save(pier,'pier-map')
cabin=pixel(Image.open(src/'cabin.png').convert('RGBA'),(768,576));save(cabin,'cabin-map')
pan=pixel(Image.open(src/'petersburg.png').convert('RGBA'),(1728,576));save(pan,'panorama');save(pan.crop((420,0,1188,576)),'summer')
# A bounded strip supports animated broad reflections without random-noise dots.
save(pan.crop((0,428,1728,576)).resize((720,360),N),'water')
# Preserve every tile index. Only the pixel rectangles change.
a=Image.new('RGBA',(1536,1584))
for m,offset in [(town,0),(pier,648),(cabin,840)]:
 for y in range(m.height//48):
  for x in range(m.width//48):
   i=offset+y*(m.width//48)+x;a.paste(m.crop((x*48,y*48,x*48+48,y*48+48)),(i%32*48,i//32*48))
save(a,'atlas')
boats=Image.open(src/'boats.png').convert('RGBA');w,h=boats.size
for i,rect in enumerate([(0,0,w//2,h//3+40),(w//2,0,w,h//3+40)]):
 im=mask(boats.crop(rect));c=Image.new('RGBA',(328,164));im.thumbnail((316,148),N);c.alpha_composite(im,((328-im.width)//2,(164-im.height)//2));save(c,'boat'+str(i))
 # Matched topside sprites for arcade and close-up illustrations.
 rect=(0 if i==0 else w//2,h//3+40,w//2 if i==0 else w,h)
 im=mask(boats.crop(rect));im.thumbnail((220,480),N);save(im,'boat-top'+str(i))
# Extra boats retain authored scene identifiers but use the same material vocabulary.
for i in [2,3]:save(Image.open(out/('boat'+str(i%2)+'.png')),'boat'+str(i))
# NPCs use extracted front/profile/back views and phase-shifted raster legs.
npc=Image.open(src/'npc.png').convert('RGBA');cw=npc.width//6;ch=npc.height//6
names=[['mother','father','friend','guest','sailor','tourist'],['artist','local','guide','student','barista','poet']]
def fit(im,h=86):
 im=im.resize((round(im.width*h/im.height),h),N);c=Image.new('RGBA',(96,96));c.alpha_composite(im,((96-im.width)//2,92-h));return c
for group,keys in enumerate(names):
 for col,key in enumerate(keys):
  views=[]
  for row in range(3):
   rect=(col*cw,(group*3+row)*ch,(col+1)*cw,(group*3+row+1)*ch)
   views.append(fit(mask(npc.crop(rect))))
  views=[views[0],ImageOps.mirror(views[1]),views[1],views[2]]
  sheet=Image.new('RGBA',(864,384))
  for row,im in enumerate(views):
   frames=[]
   for phase in [0,-2,0,2]:
    frame=im.copy()
    if phase:
     frame.paste((0,0,0,0),(0,72,96,96))
     frame.alpha_composite(im.crop((0,72,48,96)),(phase,72))
     frame.alpha_composite(im.crop((48,72,96,96)),(48-phase,72))
    frames.append(frame)
   idle=im.copy();blink=im.copy();phone=im.copy();talk=im.copy()
   # Seated silhouette from the authored upper torso, anchored to the cushion.
   sit=Image.new('RGBA',(96,96));sit.alpha_composite(im.crop((0,0,96,68)),(0,24))
   frames.extend([idle,blink,phone,talk,sit])
   for c,f in enumerate(frames):sheet.alpha_composite(f,(c*96,row*96))
  save(sheet,key)
  head=mask(npc.crop((col*cw,group*3*ch,(col+1)*cw,(group*3+1)*ch)))
  head=head.crop((0,0,head.width,int(head.height*.53)));head.thumbnail((124,124),N)
  portrait=Image.new('RGBA',(128,128));portrait.alpha_composite(head,((128-head.width)//2,128-head.height));save(portrait,key+'-face')

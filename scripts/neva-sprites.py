"""Extract the supplied character art. Retain pixel colours; remove low-alpha backdrop.
Coordinates refer to the unmodified 1536x1024 reference. Output anchors (48,92).
"""
from PIL import Image,ImageOps
from pathlib import Path
from collections import deque
import json
root=Path(__file__).resolve().parents[1]
source=Image.open(root/'assets/references/characters.png').convert('RGBA')
out=root/'demo/art'

def clean(rect):
 im=source.crop(rect)
 im.putalpha(im.getchannel('A').point(lambda a:255 if a>=240 else 0))
 # Keep the main connected silhouette, removing reference decoration and speckles.
 a=im.getchannel('A');pix=a.load();seen=set();groups=[]
 for y in range(im.height):
  for x in range(im.width):
   if not pix[x,y] or (x,y) in seen:continue
   q=deque([(x,y)]);seen.add((x,y));g=[]
   while q:
    u,v=q.popleft();g.append((u,v))
    for dx,dy in [(1,0),(-1,0),(0,1),(0,-1),(-1,-1),(1,1),(-1,1),(1,-1)]:
     p=(u+dx,v+dy)
     if 0<=p[0]<im.width and 0<=p[1]<im.height and p not in seen and pix[p[0],p[1]]:seen.add(p);q.append(p)
   groups.append(g)
 mask=Image.new('L',im.size);mp=mask.load()
 for g in groups:
  if len(g)>=max(40,len(max(groups,key=len))*.025):
   for xy in g:mp[xy]=255
 im.putalpha(mask)
 return im.crop(im.getbbox())

def fit(im,h=86):
 im=im.resize((round(im.width*h/im.height),h),Image.Resampling.NEAREST)
 c=Image.new('RGBA',(96,96));c.alpha_composite(im,((96-im.width)//2,92-im.height));return c

rows=[(360,480),(482,590),(592,704),(706,829)]
cols={'masha':[(212,326),(350,465),(486,605)],'grisha':[(948,1066),(1076,1197),(1205,1322)]}
poses={'masha':[(70,840,180,1015),(180,840,285,1015),(285,850,390,1015),(390,840,495,1015),(495,840,595,1015),(598,870,718,1018)],'grisha':[(818,840,915,1015),(923,840,1026,1015),(1028,850,1133,1015),(1138,840,1244,1015),(1245,850,1354,1015),(1360,878,1485,1018)]}
for key in cols:
 walk=[]
 for y1,y2 in rows:
  walk.append([fit(clean((x1,y1,x2,y2))) for x1,x2 in cols[key]])
 # Both labeled side rows face right. Derive a correct left-facing row.
 walk[1]=[ImageOps.mirror(im) for im in walk[2]]
 p=[fit(clean(r),58 if i==5 else 86) for i,r in enumerate(poses[key])]
 sheet=Image.new('RGBA',(864,384))
 for row in range(4):
  frames=[walk[row][0],walk[row][1],walk[row][0],walk[row][2],walk[row][0],walk[row][0],p[2],p[3],p[5]]
  if row==1:
   for i in [6,7,8]:frames[i]=ImageOps.mirror(frames[i])
  if row==0:frames[5]=p[4]
  for col,im in enumerate(frames):sheet.alpha_composite(im,(col*96,row*96))
 sheet.save(out/(key+'.png'),optimize=True)
 # Extract authored expressions with no synthetic replacement of the face.
 starts=[(322,20),(430,20),(540,20),(650,20),(322,164),(430,164),(540,164),(650,164)] if key=='masha' else [(1065,20),(1172,20),(1280,20),(1390,20),(1065,164),(1172,164),(1280,164),(1390,164)]
 for emotion,(x,y) in zip(['neutral','happy','surprised','annoyed','worried','blush','calm','angry'],starts):
  im=clean((x,y,x+108,min(y+142,308)));h=118
  im=im.resize((round(im.width*h/im.height),h),Image.Resampling.NEAREST)
  c=Image.new('RGBA',(128,128));c.alpha_composite(im,((128-im.width)//2,128-h));c.save(out/(key+'-'+emotion+'.png'),optimize=True)
 Image.open(out/(key+'-neutral.png')).save(out/(key+'-face.png'))

p=json.loads((out.parent/'project.json').read_text());a=json.loads((out.parent/'assets.json').read_text())
for key in cols:
 for emo in ['neutral','happy','surprised','annoyed','worried','blush','calm','angry']:
  entry=dict(type='facesets',name=key+'-'+emo,src=f'demo/art/{key}-{emo}.png')
  if not any(e['name']==entry['name'] and e['type']=='facesets' for e in a):a.append(entry)

def expression(text):
 t=text.lower()
 if any(w in t for w in ['страш','ой','намок','приплыли','кажется']):return 'worried'
 if any(w in t for w in ['спасибо','крас','освеж','супер','гениаль','ооо','профессионал','капитан']):return 'happy'
 if any(w in t for w in ['конфиденц','примерно','проверка']):return 'blush'
 if '?' in t:return 'surprised'
 if any(w in t for w in ['опять','придир','географ','стирал','клумба']):return 'annoyed'
 return 'neutral'
def update(v):
 if isinstance(v,dict):
  if v.get('t')=='text' and v.get('name') in ['Гриша','Маша']:
   key='grisha' if v['name']=='Гриша' else 'masha';v['face']='asset:facesets/'+key+'-'+expression(v['text'])
  for child in v.values():update(child)
 elif isinstance(v,list):
  for child in v:update(child)
update(p)
for path,value in [(out.parent/'assets.json',a),(out.parent/'project.json',p)]:path.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
# A review sheet over contrasting opaque ground makes halos and anchors visible.
c=Image.new('RGBA',(864,768),'#66818a')
c.alpha_composite(Image.open(out/'grisha.png'),(0,0));c.alpha_composite(Image.open(out/'masha.png'),(0,384));c.save(root/'assets/visual-source/hero-review.png')

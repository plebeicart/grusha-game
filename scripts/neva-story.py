"""Rebuild just the Neva story, retaining the RPGAtlas system and plugin defaults."""
from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]/'demo'
def write(name,obj):
 (root/(name+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
p=json.loads((root/'project.json').read_text())
p['system'].update(title='Гриша и Маша: приключение на Неве',startMapId=1,startX=7,startY=8,startDir=2,startGold=0,switches=['У кафе','У моста','Звонок'],variables=['Награды','Попытки GPS','Столкновения','Волны','Прогулка'],music={'title':'none','battle':'none'},currency='₽')
p['classes'][0]['name']='Путешественник'
names=dict(grisha='Гриша',masha='Маша',mother='Мама',father='Папа',sailor='Моряк',tourist='Турист',artist='Художница',local='Петербуржец',friend='Дядя Лёша',guest='Тётя Ира',guide='Экскурсовод',student='Студент',barista='Бариста',poet='Поэт')
assets=[]
for key in names:
 assets.extend([dict(type='characters',name=key,src=f'demo/art/{key}.png',meta=dict(columns=9,animation=dict(walkFrames=4,idle=4,blink=5,phone=6,interact=7,sit=8))),dict(type='facesets',name=key,src=f'demo/art/{key}-face.png')])
for actor,key in zip(p['actors'],names):
 actor.update(name=names[key],charset='asset:characters/'+key)
badges=['Географ года','Встроенный GPS','Ожидание флота','Морской таможенный контроль','Капитан Гриша','Адмирал Невы','Бесплатный аквапарк','Приплыли','Повелитель водорослей','Плавучая клумба','Уточка — член экипажа']
p['items']=[dict(id=i,name=b,keyItem=True,icon=27,price=0,desc='Памятный значок • Нева') for i,b in enumerate(badges,1)]
p['maps']=[];p['assets']['tiles']={}
def addmap(name,w,h,opening):
 m=dict(id=len(p['maps'])+1,name=name,width=w,height=h,tilesetId=1,music='none',encounters=dict(troops=[],rate=0),layers=dict(ground=[],decor=[0]*(w*h),decor2=[0]*(w*h),over=[0]*(w*h)),events=[],passOv=[],shadows=[0]*(w*h),regions=[0]*(w*h),heights=[0]*(w*h),hd2d=dict(enabled=False))
 p['maps'].append(m)
 for y in range(h):
  for x in range(w):
   i=len(p['assets']['tiles'])
   ok=opening(x,y)
   key='spb-'+str(i)+('.terrain' if ok else '')
   p['assets']['tiles']['asset:tilesets/'+key]=100+i
   m['layers']['ground'].append(100+i);m['passOv'].append(1 if ok else 2)
   assets.append(dict(type='tilesets',name=key,src='demo/art/atlas.png',meta=dict(rect=[i%32*48,i//32*48,48,48])))
 return m
def street(x,y):
 if 10<=y<=13:return x in (12,13,14,15,28,29,30,31)
 return y>=6 and not ((y==6 and x in [1,7,18,29,33]) or (y==9 and x in [3,9,16,25,31]) or (y==7 and x in [5,20]) or (y==15 and x in [4,10,19,26,32]) or (y==17 and x in [1,6,16,22,31,34]))
town=addmap('Набережная Мойки',36,18,street)
pier=addmap('Гранитный спуск',16,12,lambda x,y:(y<5 and (x,y) not in [(1,2),(14,2),(4,4),(11,4)]) or (5<=y<=6 and 6<=x<=9) or (7<=y<=9 and x in [7,8,9]))
deck=addmap('На Неве',16,12,lambda x,y:8<=y<=10 and 3<=x<=12)
quests=[
 ('1 · Где мы вообще находимся?','Прогуляйтесь по Мойке вместе с Машей',1,None),
 ('2 · Ожидание флота','Перейдите Красный мост и найдите экскурсовода у воды',1,5),
 ('2 · Ожидание флота','Пройдите к спуску справа от места встречи',1,6),
 ('3 · Морской таможенный контроль','Спуститесь по ступеням и поговорите с моряком',2,1),
 ('4 · Капитан Гриша','Подойдите к папе на палубе',3,1),
 ('5 · Приплыли','Узнайте у мамы, почему мы остановились',3,2),
 ('По рекам и каналам','Лодка снова на ходу. Прогуляйтесь по палубе',3,None)]
p['quests']=[];guide=[]
for i,(ch,t,m,e) in enumerate(quests,1):
 p['quests'].append(dict(id=i,name=t,shortDesc=t,desc=t,category='main',visible=True,objectives=[dict(kind='event',label=t,count=1)],startReqs=[],failConditions=[],rewards=[],failEffects=[],nextQuestIds=[i+1] if i<len(quests) else [],autoStartNext=True,canAbandon=False))
 guide.append(dict(id=i,chapter=ch,mapId=m,eventId=e,kind='offer' if e!=6 else 'task'))
def say(k,s):return dict(t='text',name=names[k],text=s,face='asset:facesets/'+k)
def talk(lines):return [say(*l.split(':',1)) for l in lines.split('|')]
def cmd(s):return dict(t='script',code='return window.Neva.'+s+';')
def badge(i):return cmd('badge(%d)'%i)
def done(i):return [dict(t='questAdvanceObj',questId=i,objIndex=0,amount=1),dict(t='questComplete',questId=i)]
save=cmd('save()')
def page(commands,key='',q=0,trigger='action',**cond):
 return dict(name='',cond=dict(questId=q,questStatus='active',**cond),charset='asset:characters/'+key if key else '',dir=0,moveType='fixed',trigger=trigger,priority='same' if key else 'below',through=not key,commands=commands)
def ev(m,i,x,y,name,*pages):
 m['events'].append(dict(id=i,x=x,y=y,name=name,pages=list(pages)))
def auto(i,commands,**cond):
 ev(town,i,i,0,'Сцена '+str(i),page(commands+[dict(t='selfsw',key='A',val=True),save],trigger='auto',**cond),page([],selfSw='A'))
auto(1,[cmd('phone()'),dict(t='questStart',questId=1)])
auto(2,talk('masha:Смотри, двор за аркой! А за ним ещё один.|grisha:Петербург — это когда идёшь за кофе и находишь другой Петербург.'),switchId=1)
auto(3,talk('grisha:Запоминаем приметы. Красный мост, Мойка, кафе с полосатым навесом.|masha:Особенно кафе. На обратном пути проверим пирожные.'),switchId=2)
auto(4,[cmd('ring()'),*talk('mother:Гриша, вы где находитесь?|grisha:В центре.|mother:Гриша, центр Петербурга большой.|grisha:Ну, тут вода и красивый дом.|mother:Очень информативно. Скинь точку на карте.|masha:Географ года.|grisha:Я вообще-то ориентируюсь по атмосфере.'),cmd('gps()'),say('mother','Вижу! Перейдите на другой берег. Ждите нас у экскурсовода с красным шарфом.'),*done(1)],switchId=3)
ev(town,5,23,14,'Встреча',page([say('guide','Катера подходят со стороны Невского.')],'guide'),page([*talk('guide:Вы за флотом? Лучшее место в первом ряду!|masha:Они скоро?|grisha:Сказали, что уже подходят.|masha:Подплывают.|grisha:Не придирайся к техническим деталям.'),cmd('fleet()'),badge(3),say('mother','Мы здесь! Спуск чуть правее, у фонаря.'),*done(2),save],'guide',2))
def transfer(id,x,y):return dict(t='transfer',mapId=id,x=x,y=y,dir=0)
ev(town,6,27,14,'Лестница',page([*done(3),transfer(2,7,2)],q=3),page([transfer(2,7,2)],q=4))
ev(pier,2,7,0,'Наверх',page([transfer(1,27,15)],q=4))
ev(pier,1,8,9,'Моряк',page([*talk('sailor:Добро пожаловать на борт!|grisha:Спасибо, капитан.|sailor:Я вообще-то просто тут припарковался.|masha:Гриша, только не начинай изображать моряка.|grisha:Я уже мысленно пересёк Атлантику.|sailor:Для начала пересеките мою лодку.'),cmd('board()'),badge(4),*done(4),transfer(3,7,10)],'sailor',4))
ev(deck,1,5,8,'Папа',page([say('father','Хочешь ещё раз прокатиться на волнах?'),cmd('waves()'),save],'father',7),page([say('father','Смотри, как чайки держат курс!')],'father'),page([cmd('cruise()'),*talk('father:Ну что, капитан, готов к приключениям?|grisha:Я профессионал.'),dict(t='if',cond=dict(kind='var',id=2,cmp='==',val=1),then=[say('masha','Карту он сегодня с первого раза угадал!')],**{'else':[say('masha','Карту он сегодня с четвёртого раза угадал. Или я уже сбилась?')]}),say('grisha','Это конфиденциальная информация.'),cmd('waves()'),badge(5),cmd('stop()'),*done(5),save],'father',5))
p['maps'][2]['events'][0]['pages'][:2]=p['maps'][2]['events'][0]['pages'][1::-1]
ev(deck,2,11,8,'Мама',page([say('mother','Смотри, как солнце играет на воде!')],'mother'),page([*talk('father:Кажется, приехали.|masha:Приплыли.|grisha:Это была запланированная остановка.|mother:Конечно. Экскурсия по местным водорослям.|father:Мы на мели. У нас винт весь в траве.|grisha:Зато экологично.|masha:Поздравляю, теперь у нас плавучая клумба.'),badge(8),badge(10),say('mother','Мы со взрослыми займёмся лодкой. А у вас на телефоне как раз подходящая игра!'),cmd('weeds()'),badge(9),*talk('father:Всё в порядке. Взрослые разобрались, продолжаем прогулку!|masha:Уточка, держись! Впереди Нева.'),cmd('resume()'),*done(6),save],'mother',6))
ambient=[]
def npc(m,i,x,y,k,text,walk=False):
 ev(m,i,x,y,names[k],page([say(k,text)],k))
 if walk:ambient.append(dict(mapId=m['id'],eventId=i,waypoints=[[x,y],[x+1,y],[x+2,y],[x+1,y]]))
for i,(x,y,k,s,w) in enumerate([(2,8,'tourist','Скажите, а в какую сторону белые ночи?',1),(10,6,'artist','У воды даже тени цветные.',1),(19,8,'student','Я тут на пары через три моста бегаю.',1),(6,7,'barista','Лимонад с мятой? Лёд у нас в форме якоря.',0),(24,7,'poet','Рифма к слову «Мойка»? Кажется, «тройка»!',1),(8,16,'local','С гранита виднее всего, как меняется вода.',1),(32,16,'guest','Вон там чайка забрала мой круассан.',1),(17,14,'friend','Ветер с залива. Панаму держи!',1),(33,8,'guide','Дворы у нас умеют прятаться за арками.',0)],10):npc(town,i,x,y,k,s,w)
npc(deck,3,3,9,'friend','Наш катер идёт рядом. Обменялись экипажами на минутку!')
npc(deck,4,12,10,'guest','Фотографирую отражения. Получается перевёрнутый город.')
for m,eid in [(town,6),(pier,2)]:
 for g in next(e for e in m['events'] if e['id']==eid)['pages']:g.update(priority='same',through=False)
write('assets',assets);write('project',p);write('ambient',ambient);write('objectives',guide)

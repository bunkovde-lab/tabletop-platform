from pathlib import Path
import json
r=Path(__file__).resolve().parents[2]/'dist/assets/animations'
def pose(px=0,py=0,lean=0,rx=120,ry=-495,lx=84,ly=-490,wa=.45,head=0):return {'pelvisX':px,'pelvisY':py,'lean':lean,'rightX':rx,'rightY':ry,'leftX':lx,'leftY':ly,'weaponAngle':wa,'headTilt':head}
base=pose();motions={}
def add(id,name,seconds,keys,loop=False,attack=False):
 motions[id]={'id':id,'name':name,'duration':seconds,'loop':loop,'blend':.10 if attack else .14,'attack':attack,'phases':{'windup':[0,.36],'active':[.36,.60],'recovery':[.60,1]} if attack else {},'contact':.48 if attack else None,'keys':[{'t':t,**p} for t,p in keys]}
add('idle','Стойка и дыхание',3.2,[(0,base),(.25,pose(py=-1.5,lean=-.008,ry=-496)),(.5,pose(py=-2.5,lean=0,ry=-498,ly=-492)),(.75,pose(py=-1)),(1,base)],True)
add('walk_forward','Шаг вперёд',.88,[(0,base),(.18,pose(py=3,lean=.025,rx=111,ry=-490)),(.5,pose(py=-2,lean=.02,rx=126,ry=-499)),(.68,pose(py=3,lean=.025,rx=123,ry=-491)),(1,base)],True)
add('walk_back','Шаг назад',1.0,[(0,base),(.2,pose(py=2,lean=-.035,rx=112)),(.5,pose(py=-1,lean=-.02,rx=119)),(.7,pose(py=3,lean=-.035)),(1,base)],True)
add('lunge','Выпад и сближение',1.0,[(0,base),(.18,pose(px=-9,py=7,lean=-.05,rx=88,wa=.85)),(.34,pose(px=-13,py=10,lean=-.07,rx=68,ry=-495,wa=1.5)),(.48,pose(px=28,py=11,lean=.14,rx=310,ry=-528,wa=1.55)),(.57,pose(px=29,py=13,lean=.16,rx=298,ry=-520,wa=1.55)),(.78,pose(px=10,py=7,lean=.05,rx=190,ry=-493,wa=.9)),(1,base)],attack=True)
add('horizontal','Горизонтальный удар',1.05,[(0,base),(.18,pose(px=-6,py=4,lean=-.06,rx=78,ry=-530,wa=-.2)),(.34,pose(px=-12,py=8,lean=-.13,rx=-12,ry=-545,lx=78,ly=-515,wa=-.8)),(.43,pose(px=5,py=9,lean=.03,rx=197,ry=-540,wa=.4)),(.48,pose(px=22,py=10,lean=.12,rx=298,ry=-500,wa=1.4)),(.59,pose(px=25,py=14,lean=.16,rx=298,ry=-420,wa=2.2)),(.78,pose(px=8,py=8,lean=.04,rx=165,ry=-458,wa=1.1)),(1,base)],attack=True)
add('vertical','Вертикальный удар',1.1,[(0,base),(.16,pose(px=-4,py=5,lean=-.03,rx=96,ry=-560,wa=.1)),(.33,pose(px=-8,py=11,lean=-.09,rx=65,ry=-810,lx=62,ly=-525,wa=-.45)),(.43,pose(px=4,py=10,lean=.04,rx=215,ry=-700,wa=.6)),(.48,pose(px=21,py=15,lean=.16,rx=300,ry=-480,wa=1.95)),(.59,pose(px=25,py=20,lean=.2,rx=292,ry=-385,wa=2.5)),(.8,pose(px=8,py=9,lean=.04,rx=165,ry=-445,wa=1.15)),(1,base)],attack=True)
add('thrust','Колющий удар',.95,[(0,base),(.17,pose(px=-7,lean=-.03,rx=91,ry=-510,wa=1.3)),(.35,pose(px=-15,py=6,lean=-.07,rx=64,ry=-515,lx=75,ly=-514,wa=1.55)),(.48,pose(px=20,py=9,lean=.1,rx=305,ry=-538,wa=1.55)),(.56,pose(px=22,py=10,lean=.11,rx=301,ry=-537,wa=1.55)),(.72,pose(px=10,py=6,lean=.03,rx=197,ry=-514,wa=1.25)),(1,base)],attack=True)
add('heavy','Тяжёлый удар',1.4,[(0,base),(.12,pose(px=-3,py=6,lean=-.03,rx=110,ry=-540,wa=.05)),(.28,pose(px=-14,py=17,lean=-.13,rx=28,ry=-786,lx=50,ly=-541,wa=-.75)),(.38,pose(px=-10,py=20,lean=-.12,rx=55,ry=-811,wa=-.6)),(.44,pose(px=7,py=11,lean=.03,rx=203,ry=-680,wa=.65)),(.48,pose(px=26,py=18,lean=.18,rx=310,ry=-468,wa=2.0)),(.60,pose(px=30,py=28,lean=.24,rx=307,ry=-372,wa=2.65)),(.78,pose(px=14,py=16,lean=.1,rx=189,ry=-429,wa=1.35)),(1,base)],attack=True)
fist=pose(rx=140,ry=-553,lx=110,ly=-553,wa=0)
add('unarmed','Безоружная атака',.78,[(0,fist),(.17,pose(px=-5,py=4,lean=-.04,rx=92,ry=-548,lx=111,ly=-564,wa=0)),(.34,pose(px=-10,py=6,lean=-.07,rx=73,ry=-553,lx=108,ly=-562,wa=0)),(.48,pose(px=18,py=7,lean=.10,rx=305,ry=-555,lx=100,ly=-560,wa=0)),(.57,pose(px=19,py=9,lean=.1,rx=290,ry=-550,lx=105,ly=-565,wa=0)),(.75,pose(px=6,py=3,rx=188,ry=-550,lx=108,ly=-559,wa=0)),(1,fist)],attack=True)
add('weapon_block','Блок оружием',.65,[(0,base),(.20,pose(px=-4,py=5,lean=-.04,rx=154,ry=-595,wa=.1)),(.43,pose(px=-12,py=12,lean=-.12,rx=135,ry=-579,wa=.18)),(.65,pose(px=-8,py=9,lean=-.07,rx=140,ry=-570,wa=.25)),(1,base)])
add('shield_block','Блок щитом',.65,[(0,base),(.18,pose(px=-3,py=6,lean=-.03,lx=167,ly=-532)),(.42,pose(px=-13,py=14,lean=-.1,lx=145,ly=-517)),(.67,pose(px=-8,py=10,lean=-.05,lx=147,ly=-524)),(1,base)])
add('parry','Парирование',.6,[(0,base),(.18,pose(py=4,rx=148,ry=-595,wa=-.05)),(.4,pose(px=7,py=7,lean=-.04,rx=244,ry=-571,wa=.8)),(.6,pose(px=9,py=5,lean=.04,rx=243,ry=-507,wa=1.5)),(1,base)])
add('dodge','Уклонение',.72,[(0,base),(.16,pose(px=-5,py=9,lean=-.07)),(.4,pose(px=-22,py=38,lean=-.26,rx=88,ry=-480,lx=90,ly=-478,head=.04)),(.58,pose(px=-20,py=31,lean=-.23,rx=89,ry=-485,head=.03)),(.8,pose(px=-8,py=13,lean=-.1)),(1,base)])
add('hurt','Реакция на попадание',.6,[(0,base),(.12,pose(px=-13,py=9,lean=-.19,rx=94,ry=-480,lx=79,ly=-483,head=.06)),(.25,pose(px=-18,py=15,lean=-.23,rx=86,ry=-473,lx=77,ly=-479,head=.07)),(.55,pose(px=-10,py=10,lean=-.1)),(.8,pose(px=-3,py=3,lean=-.02)),(1,base)])
add('stagger','Потеря равновесия',1.15,[(0,base),(.16,pose(px=-14,py=13,lean=-.12,rx=74,ry=-460,lx=55,ly=-470)),(.36,pose(px=-28,py=35,lean=-.3,rx=41,ry=-444,lx=45,ly=-450,head=.1)),(.6,pose(px=-18,py=26,lean=-.17,rx=82,ry=-466)),(.82,pose(px=-6,py=10,lean=-.06)),(1,base)])
add('fall','Падение и поражение',1.45,[(0,base),(.17,pose(px=-13,py=14,lean=-.1,rx=83,ry=-467)),(.36,pose(px=-22,py=35,lean=-.24,rx=50,ry=-438,lx=41,ly=-446)),(.62,pose(px=-12,py=26,lean=-.2,rx=46,ry=-411,lx=35,ly=-425)),(1,pose(px=-6,py=8,lean=-.15,rx=30,ry=-380,lx=15,ly=-390))])
add('shield_bash','Удар щитом',.8,[(0,base),(.25,pose(px=-14,py=9,lx=36,ly=-460)),(.48,pose(px=30,py=12,lean=.12,rx=96,lx=240,ly=-487)),(.65,pose(px=18,py=10,lx=187)),(1,base)],attack=True)
add('mace_crush','Дробящий удар',1.25,[(0,base),(.30,pose(px=-16,py=12,lean=-.14,rx=35,ry=-650,wa=-.8)),(.48,pose(px=27,py=13,lean=.16,rx=270,ry=-468,wa=1.28)),(.65,pose(py=22,rx=180,ry=-427,wa=1.9)),(1,base)],attack=True)
add('spear_drive','Толчок копьём',1.06,[(0,base),(.25,pose(px=-17,py=10,rx=64,wa=1.2)),(.48,pose(px=37,py=20,lean=.16,rx=302,ry=-485,wa=1.55)),(.62,pose(px=24,py=24,rx=246,ry=-473,wa=1.52)),(1,base)],attack=True)
add('stun_buckle','Оглушение и восстановление',.8,[(0,base),(.18,pose(px=-18,lean=-.21,head=-.23,rx=80)),(.43,pose(px=-27,py=33,lean=-.24,head=.16,rx=61,ry=-443,lx=44,ly=-450)),(.75,pose(py=18,head=.1)),(1,base)])
add('push_recoil','Отталкивание',.55,[(0,base),(.24,pose(px=-21,py=15,lean=-.23,rx=90,lx=57)),(.56,pose(px=-28,py=24,lean=-.12,rx=81,lx=54)),(1,base)])
add('trip_recover','Падение и подъём',1.15,[(0,base),(.25,pose(px=-15,py=22,lean=-.26,rx=65,lx=44)),(.5,pose(px=-5,py=35,lean=-.25,ry=-421,ly=-428)),(.8,pose(py=34,lean=.12,rx=95)),(1,base)])

profiles={
 'sword':{'name':'Одноручный меч','mainHand':'r','twoHanded':False,'motions':['horizontal','vertical','thrust'],'inertia':18,'amplitude':1,'windup':1,'recovery':1,'grip':[0,0],'secondaryGrip':[0,52],'contact':[0,-240]},
 'dagger':{'name':'Кинжал','mainHand':'r','twoHanded':False,'motions':['thrust','horizontal'],'inertia':28,'amplitude':.75,'windup':.8,'recovery':.8,'grip':[0,0],'secondaryGrip':[0,30],'contact':[0,-130]},
 'axe':{'name':'Одноручный топор','mainHand':'r','twoHanded':False,'motions':['horizontal','heavy'],'inertia':12,'amplitude':1.1,'windup':1.2,'recovery':1.2,'grip':[0,0],'secondaryGrip':[0,55],'contact':[0,-220]},
 'mace':{'name':'Булава','mainHand':'r','twoHanded':False,'motions':['vertical','heavy'],'inertia':10,'amplitude':1,'windup':1.2,'recovery':1.3,'grip':[0,0],'secondaryGrip':[0,50],'contact':[0,-190]},
 'two_handed':{'name':'Двуручное оружие','mainHand':'r','twoHanded':True,'motions':['heavy','vertical','thrust'],'inertia':9,'amplitude':1,'windup':1.3,'recovery':1.4,'grip':[0,0],'secondaryGrip':[0,48],'contact':[0,-340]},
 'spear':{'name':'Копьё','mainHand':'r','twoHanded':True,'motions':['thrust','lunge'],'inertia':13,'amplitude':1,'windup':1.1,'recovery':1.1,'grip':[0,0],'secondaryGrip':[0,-65],'contact':[0,-420]},
 'shield':{'name':'Оружие со щитом','mainHand':'r','twoHanded':False,'motions':['horizontal','thrust'],'inertia':16,'amplitude':.9,'windup':1,'recovery':1,'grip':[0,0],'secondaryGrip':[0,50],'contact':[0,-240]},
 'unarmed':{'name':'Безоружный бой','mainHand':'r','twoHanded':False,'motions':['unarmed'],'inertia':30,'amplitude':1,'windup':.8,'recovery':.9,'grip':[0,0],'secondaryGrip':[0,0],'contact':[0,-40]}}
for motion in motions.values():
 for key in motion['keys']:
  key['rightY']-=36;key['leftY']-=36
 if motion['attack']:
  for key in motion['keys']:
   if key['t']==.48:key['rightX']+={'horizontal':12,'vertical':12,'heavy':12,'thrust':5,'lunge':8,'unarmed':3}.get(motion['id'],0)
(r/'humanoid_motions_v1.json').write_text(json.dumps({'version':1,'standard':'FOLMER_HUMANOID_V1','motions':motions},indent=2));(r/'weapon_profiles_v1.json').write_text(json.dumps({'version':1,'profiles':profiles},indent=2))

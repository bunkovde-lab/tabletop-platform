// A deterministic simulation independent of Phaser and the presentation layer.
export class Random {
  constructor(seed=7341){this.s=seed>>>0;}
  next(){this.s=(Math.imul(1664525,this.s)+1013904223)>>>0;return this.s/4294967296;}
  between(a,b){return a+(b-a)*this.next();}
}
export class Duel {
  constructor(seed=7341,profiles=null){this.seed=seed;this.profiles=profiles;this.reset();}
  reset(){
    this.rng=new Random(this.seed);this.phase='ready';this.paused=false;this.speed=1;this.time=0;this.orders=2;this.favor=24;this.mode='';this.modeLeft=0;this.events=[];this.winner=null;
    this.fighters=[this.makeFighter('cassius',520,true,this.profiles?.[0]),this.makeFighter('nereus',1080,false,this.profiles?.[1])];
  }
  makeFighter(id,x,heavy,profile=null){heavy=profile?.heavy??heavy;return {id:profile?.id||id,name:profile?.name||id,x,maxHp:profile?.maxHp||100,hp:profile?.hp??100,stamina:profile?.stamina??100,heavy,profile:profile||{},damageScale:profile?.damageScale??1,tempo:profile?.tempo??1,blockBonus:profile?.blockBonus??0,netBonus:profile?.netBonus??0,favorBonus:profile?.favorBonus??0,regenBonus:profile?.regenBonus??0,boss:profile?.boss||null,enraged:false,attack:0,duration:heavy?1.0:1.08,attackIndex:0,hit:false,cooldown:heavy?.5:1.1,hurt:0,block:0,net:0,moving:0,hits:0,blocks:0,damage:0,down:false,victory:false,action:'idle'};}
  snapshot(){return JSON.parse(JSON.stringify({seed:this.seed,profiles:this.profiles,rng:this.rng.s,phase:this.phase,paused:this.paused,speed:this.speed,time:this.time,orders:this.orders,favor:this.favor,mode:this.mode,modeLeft:this.modeLeft,winner:this.winner,reason:this.reason,fighters:this.fighters}));}
  static restore(data){
    if(!data||!['fighting','ready','finished'].includes(data.phase)||!Array.isArray(data.fighters)||data.fighters.length!==2||!Number.isFinite(data.time)||data.time<0||data.time>101||!Number.isInteger(data.orders)||data.orders<0||data.orders>2||!Number.isFinite(data.rng))throw new Error('Повреждено сохранение боя.');
    if(![1,2].includes(data.speed)||!Number.isFinite(data.favor)||data.favor<0||data.favor>100||!Number.isFinite(data.modeLeft)||data.modeLeft<0||data.modeLeft>8||!['','attack','guard','show'].includes(data.mode))throw new Error('Повреждена тактика боя.');
    for(const f of data.fighters){if(!['duration','attack','cooldown','hurt','block','net','damageScale','tempo','blockBonus','netBonus','hits','blocks','damage','attackIndex','moving'].every(k=>Number.isFinite(f[k])))throw new Error('Повреждена анимация бойца.');if(!Number.isFinite(f.hp)||f.hp<0||!Number.isFinite(f.maxHp)||f.maxHp<=0||f.hp>f.maxHp||!Number.isFinite(f.x)||!Number.isFinite(f.stamina)||f.stamina<0||f.stamina>100)throw new Error('Повреждены данные бойца.');}
    const d=new Duel(data.seed,data.profiles);for(const key of ['phase','paused','speed','time','orders','favor','mode','modeLeft','winner','reason','fighters'])if(data[key]!==undefined)d[key]=JSON.parse(JSON.stringify(data[key]));d.rng.s=data.rng>>>0;d.events=[];return d;
  }
  emit(type,data={}){this.events.push({type,...data});}
  start(){if(this.phase!=='ready')return false;this.phase='fighting';this.emit('start');return true;}
  order(mode){if(!['attack','guard','show'].includes(mode)||this.phase!=='fighting'||this.orders<=0||this.modeLeft>0)return false;this.orders--;this.mode=mode;this.modeLeft=8;this.emit('order',{mode});return true;}
  togglePause(){if(this.phase!=='fighting')return false;this.paused=!this.paused;this.emit('pause',{paused:this.paused});return true;}
  toggleSpeed(){this.speed=this.speed===1?2:1;return this.speed;}
  surrender(){if(this.phase!=='fighting')return false;this.finish(1,'surrender');return true;}
  drain(){return this.events.splice(0);}
  step(realDelta){
    if(this.phase!=='fighting'||this.paused)return;
    let remaining=Math.min(realDelta,.25)*this.speed;
    while(remaining>0&&this.phase==='fighting'){const dt=Math.min(remaining,1/60);remaining-=dt;this.tick(dt);}
  }
  beginAttack(f){f.attack=f.duration;}
  attackReach(f){return (f.heavy?205:290)+35;}
  tick(dt){
    this.time+=dt;this.modeLeft=Math.max(0,this.modeLeft-dt);if(!this.modeLeft)this.mode='';
    const order=this.rng.next()<.5?[0,1]:[1,0];
    for(const i of order){
      const f=this.fighters[i],e=this.fighters[1-i];
      if(f.hp<=0||e.hp<=0)continue;
      if(f.stun>0){f.moving=0;continue;}
      f.hurt=Math.max(0,f.hurt-dt*3.5);f.block=Math.max(0,f.block-dt*3);f.net=Math.max(0,f.net-dt);f.cooldown-=dt;
      const guarding=i===0&&this.mode==='guard';
      f.stamina=Math.min(100,f.stamina+dt*((guarding?8:5)+(f.regenBonus||0)));f.moving=0;
      const dist=Math.abs(e.x-f.x),sign=Math.sign(e.x-f.x),reach=f.heavy?205:290;
      if(f.attack>0){
        f.attack=Math.max(0,f.attack-dt);
        const p=1-f.attack/f.duration;
        if(p>=.48&&!f.hit){f.hit=true;this.resolve(i,dist<this.attackReach(f));}
        f.action='attack';
      }else{
        if(dist>reach-5){f.moving=sign;f.x+=sign*dt*(f.heavy?93:65)/f.tempo*(f.net>0?.3:1);}
        else if(!f.heavy&&dist<220&&Math.sin(this.time*.5)>0){f.moving=-sign;f.x-=sign*dt*43;}
        f.x=Math.max(270,Math.min(1330,f.x));
        f.action=guarding?'guard':f.moving?'walk':'idle';
        if(f.cooldown<=0&&dist<reach+8&&f.stamina>16){
          this.beginAttack(f,dist);f.hit=false;f.attackIndex++;
          f.stamina=Math.max(0,f.stamina-(i===0&&this.mode==='attack'?21:17));
          f.cooldown=this.rng.between(f.heavy?2.2:2.0,f.heavy?3.0:2.8)*(i===0&&this.mode==='attack'?.68:1)*f.tempo;
          this.emit('swing',{i});
          if(!f.heavy&&f.attackIndex%4===0&&this.time>8){e.net=1.8+f.netBonus;this.emit('net',{i,target:1-i});}
        }
      }
    }
    if(this.fighters.some(f=>f.hp<=0)){this.finish(this.fighters[0].hp>0?0:1,'submission');}
    else if(this.time>=100){this.finish(this.fighters[0].hp/this.fighters[0].maxHp>=this.fighters[1].hp/this.fighters[1].maxHp?0:1,'judges');}
  }
  resolve(i,inRange){
    const f=this.fighters[i],e=this.fighters[1-i];if(!inRange){this.emit('miss',{i,target:1-i});return;}
    const guard=(1-i)===0&&this.mode==='guard';
    const chance=Math.max(.04,Math.min(.72,(e.heavy?(e.shieldIntegrity===0?.13:.30):.20)+e.blockBonus+(guard?.29:0)-(e.stamina<20?.12:0)));
    if(this.rng.next()<chance){e.blocks++;e.block=1;e.stamina=Math.max(0,e.stamina-5);this.favor=Math.min(100,this.favor+1.8);this.emit('block',{i,target:1-i});return;}
    let damage=this.rng.between(f.heavy?5.8:6.2,f.heavy?8.9:9.6);
    damage*=f.damageScale*(1+(f.hp<=f.maxHp*.5?(f.profile.clutchAttack||0):0))*(1-(e.profile.damageReduction||0));
    const critical=this.rng.next()<Math.max(.01,.12-(e.profile.critResist||0));
    if(critical)damage*=1.4;if(guard)damage*=.7;if(i===0&&this.mode==='attack')damage*=1.18;if(f.stamina<20)damage*=.82;
    damage=Math.min(e.hp,damage);e.hp=Math.max(0,e.hp-damage);e.hurt=1;f.damage+=damage;f.hits++;
    this.favor=Math.min(100,this.favor+(critical?4:2.2)*(i===0&&this.mode==='show'?2:1)+(f.favorBonus||0));
    this.emit('hit',{i,target:1-i,damage,critical});
    if(e.profile.secondWind&&!e.secondWindUsed&&e.hp>0&&e.hp<=e.maxHp*.5){e.secondWindUsed=true;e.stamina=Math.min(100,e.stamina+30);this.emit('perkTrigger',{i:1-i,perk:'secondwind'});}
    if(e.boss==='lion'&&!e.enraged&&e.hp>0&&e.hp<=e.maxHp*.5){e.enraged=true;e.damageScale*=1.18;e.stamina=Math.min(100,e.stamina+25);this.emit('bossPhase',{i:1-i});}
  }
  finish(winner,reason){if(this.phase!=='fighting')return;this.phase='finished';this.paused=false;this.winner=winner;this.reason=reason;this.mode='';this.modeLeft=0;
    this.fighters.forEach((f,i)=>{f.attack=0;f.moving=0;f.down=i!==winner;f.victory=i===winner;f.action=i===winner?'victory':'down';});this.emit('finish',{winner,reason});}
}

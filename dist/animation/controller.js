import {clamp,smooth,damp,rotate,solveTwoBone,worldPose,toLocal,softReach} from './math.js?v=1.1.1-r2';
export function profilePhase(p,profile){if(p<=.48)return .48*Math.pow(p/.48,profile.windup||1);return .48+.52*Math.pow((p-.48)/.52,1/(profile.recovery||1));}
// Shape-preserving Hermite curves: continuous velocity through keys without overshooting grips.
export function sampleMotion(motion,phase,out={}){
 const p=clamp(phase,0,1),keys=motion.keys;let i=0;while(i<keys.length-2&&p>keys[i+1].t)i++;
 const a=keys[i],b=keys[i+1],h=Math.max(.00001,b.t-a.t),t=clamp((p-a.t)/h,0,1),t2=t*t,t3=t2*t;
 const tangent=(k,key)=>{if(k===0||k===keys.length-1)return 0;const prev=keys[k-1],cur=keys[k],next=keys[k+1],d0=((cur[key]??0)-(prev[key]??0))/(cur.t-prev.t),d1=((next[key]??0)-(cur[key]??0))/(next.t-cur.t);return d0*d1>0?2*d0*d1/(d0+d1):0;};
 for(const key in a)if(key!=='t'){const av=a[key],bv=b[key]??av,m0=tangent(i,key)*h,m1=tangent(i+1,key)*h;out[key]=(2*t3-3*t2+1)*av+(t3-2*t2+t)*m0+(-2*t3+3*t2)*bv+(t3-t2)*m1;}
 return out;
}
// Ground proxies in rig units. The sole uses the heel and toe; the body
// uses padded joints so a fallen fighter rests on their side.
const floorSupports = [
 ['pelvis', 0, 12, 60], ['torso', 0, -75, 82], ['head', 5, -60, 62],
 ['leg_l_lower', 0, 0, 38], ['leg_r_lower', 0, 0, 38],
 ...['l','r'].flatMap(side => [[`foot_${side}`, -25, null, 0], [`foot_${side}`, 66, null, 0]])
];
const floorChannels = {rootRoll:0, rearX:0, rearLift:0, frontX:0, frontLift:0};

export class AnimationController{
 constructor(rig,motions,profiles,profile='shield'){
  this.rig=rig;this.motions=motions;this.profiles=profiles;this.profile=profiles[profile]||profiles.shield;this.profileId=profile;this.clock=0;this.travel=0;this.lastWorldX=null;this.mode='idle';this.phase=0;this.event=null;this.fallTime=0;this.damage={};this.overrides={};this.local={};this.world={};this.lengths={};this.bindings={};this.ik={};this.feet={l:{x:-56,anchor:null},r:{x:62,anchor:null}};this.current={};this.target={};this.weaponAngle=1.1;this.weaponVelocity=0;this.cloakAngle=0;this.cloakVelocity=0;this.impulse=0;this.lastMode='';this.transition=0;this.from={};this.contactPhase=.48;this.roll=0;this.dropY=0;this.groundX=0;
  for(const b of rig.bones){this.local[b.id]={x:b.position[0],y:b.position[1],angle:0};this.world[b.id]={x:0,y:0,angle:0};this.lengths[b.id]=b.length;this.bindings[b.id]=b;}
  sampleMotion(motions.idle,0,this.current);this.apply(this.current,0,{moving:0});
 }
 setProfile(id){if(!this.profiles[id])throw Error('Unknown weapon profile '+id);this.profileId=id;this.profile=this.profiles[id];}
 setDamage(id,severity){if(!this.bindings[id])throw Error('Unknown bone '+id);this.damage[id]=clamp(Number(severity)||0,0,1);}
 setShoulderLift(lift = 0) {
  for (const id of ['arm_l_upper', 'arm_r_upper']) this.local[id].y = this.bindings[id].position[1] - lift;
 }
 setGeometry(overrides={}){this.overrides=overrides;for(const b of this.rig.bones){const o=overrides[b.id];this.lengths[b.id]=o?.length??b.length;if(o?.length!==undefined&&(!Number.isFinite(o.length)||o.length<=0||o.length>500))throw Error('Invalid mutated bone length');}for(const b of this.rig.bones)if(b.parent&&this.lengths[b.parent])this.local[b.id].y=this.lengths[b.parent];for(const f of Object.values(this.feet))f.anchor=null;}
 eventSignal(type){const names={hit:'hurt',block:this.profileId==='shield'?'shield_block':'weapon_block',parry:'parry',miss:'dodge',injury:'stagger',disarm:'stagger',mutation:'unarmed'};const id=names[type];if(id){this.event={id,time:0,duration:this.motions[id].duration};if(type==='hit')this.impulse=-.18;}}
 update(state,dt,worldX=0,facing=1){dt=clamp(Number(dt)||0,0,.1);this.clock+=dt;if(this.lastWorldX!==null)this.travel+=(worldX-this.lastWorldX)*facing;this.lastWorldX=worldX;if(this.event)this.event.time+=dt;
  let id='idle',phase=(this.clock/this.motions.idle.duration)%1;
  if(state.animOverride){id=state.animOverride;phase=state.animPhase??(this.clock/this.motions[id].duration)%1;}
  else if(state.down){this.fallTime+=dt;id='fall';phase=clamp(this.fallTime/this.motions.fall.duration,0,1);}
  else if(state.trip>0){id='trip_recover';phase=clamp(1-state.trip/this.motions[id].duration,0,1);}
  else if(state.stun>0&&(Math.abs(state.pushVelocity||0)>16||this.lastMode==='push_recoil')){
   id='push_recoil';phase=clamp(1-state.stun/this.motions[id].duration,0,1);
  }
  else if(state.stun>0){id=this.motions.stun_buckle?'stun_buckle':'stagger';phase=clamp(1-state.stun/.8,0,1);}
  else if(state.attack>0&&this.motions[state.technique]?.attack){id=state.technique;phase=clamp(1-state.attack/state.duration,0,1);}
  else if(this.event&&this.event.time<this.event.duration){id=this.event.id;phase=this.event.time/this.event.duration;}
  else if(state.attack>0){id=this.profile.motions[(state.attackIndex||0)%this.profile.motions.length];phase=clamp(1-state.attack/Math.max(.001,state.duration),0,1);}
  else if(state.moving){id=state.moving*facing>0?'walk_forward':'walk_back';phase=(this.clock/this.motions[id].duration)%1;}
  this.mode=id;this.phase=phase;this.fallTime=state.down?this.fallTime:0;
  const motion=this.motions[id],target=sampleMotion(motion,motion.attack?profilePhase(phase,this.profile):phase,Object.assign(this.target,floorChannels));
  if(this.profileId==='unarmed'&&id!=='unarmed'){target.rightY-=44;target.leftY-=64;target.rightX+=20;target.leftX+=30;target.weaponAngle=0;}
  if(motion.attack){const base=this.motions.idle.keys[0];for(const k of ['pelvisX','pelvisY','lean','rightX','rightY','leftX','leftY'])target[k]=base[k]+(target[k]-base[k])*(k.includes('X')||k.includes('Y')?clamp(this.profile.amplitude,.98,1.02):this.profile.amplitude);}
  if(id!==this.lastMode){Object.assign(this.from,this.current);this.transition=0;}this.transition+=dt;const blend=this.lastMode?smooth(this.transition/(motion.blend||.12)):1;
  for(const key in target)this.current[key]=(this.from[key]??target[key])+(target[key]-(this.from[key]??target[key]))*blend;
  this.impulse=damp(this.impulse,0,12,dt);this.current.lean+=this.impulse*dt;
  // Limited second-order secondary movement, independent of combat and driven only by animation time.
  const mass=clamp(state.equipmentMass||1,.5,3),desired=this.current.weaponAngle,stiffness=this.profile.inertia*14/mass;
  this.weaponVelocity+=(desired-this.weaponAngle)*stiffness*dt;this.weaponVelocity*=Math.exp(-12*dt);this.weaponVelocity=clamp(this.weaponVelocity,-12,12);this.weaponAngle+=this.weaponVelocity*dt;
  this.cloakVelocity+=(-this.current.lean*.6-this.cloakAngle)*40*dt;this.cloakVelocity*=Math.exp(-7*dt);this.cloakAngle+=this.cloakVelocity*dt;
  this.apply(this.current,dt,state);
  this.lastMode=id;
  this.placeOnGround();
  return this;
 }
 placeOnGround(){
  this.roll=this.current.rootRoll;
  this.groundX=0;
  this.dropY=0;
  if(!this.roll)return;
  const pelvis=this.world.pelvis;
  this.groundX=pelvis.x-rotate(pelvis.x,pelvis.y,this.roll).x;
  let lowest=-Infinity;
  for(const [bone,x,y,radius] of floorSupports){
   const joint=this.world[bone];
   const point=rotate(x,y??-this.rig.ankleY,joint.angle);
   const height=rotate(joint.x+point.x,joint.y+point.y,this.roll).y;
   lowest=Math.max(lowest,height+radius);
  }
  this.dropY=this.rig.ground-lowest;
 }
 evaluate(){return worldPose(this.rig.bones,this.local,this.world)}
 solveChain(upper,lower,target,bend,tip=0){this.evaluate();const u=this.bindings[upper],parent=this.world[u.parent],pt=toLocal(target,parent),l=this.local[upper],lo=this.local[lower],injury=Math.max(this.damage[upper]||0,this.damage[lower]||0),upperLimits=this.overrides[upper]?.limits||u.limits,baseLower=this.overrides[lower]?.limits||this.bindings[lower].limits,lowerLimits=baseLower[0]>=0?[baseLower[0],Math.max(baseLower[0]+.1,baseLower[1]*(1-injury*.4))]:[Math.min(-.1,baseLower[0]*(1-injury*.4)),baseLower[1]],eased=tip&&!this.profile.twoHanded?softReach(pt.x-l.x,pt.y-l.y,this.lengths[upper]+this.lengths[lower]+tip,4):{x:pt.x-l.x,y:pt.y-l.y},result=solveTwoBone(eased.x,eased.y,this.lengths[upper],this.lengths[lower]+tip,bend,{upper:upperLimits,lower:lowerLimits},this.ik[upper]||{});this.ik[upper]=result;l.angle=result.upper;lo.angle=result.lower;this.evaluate();return result;}
 apply(p,dt,state){const l=this.local;l.pelvis.x=p.pelvisX;l.pelvis.y=this.rig.bones.find(b=>b.id==='pelvis').position[1]+p.pelvisY;l.pelvis.angle=0;l.torso.angle=clamp(p.lean,...this.bindings.torso.limits);l.head.angle=clamp((p.headTilt||0)-p.lean*.22,-.18,.18);
  const walking=this.mode==='walk_forward'||this.mode==='walk_back',dir=this.mode==='walk_back'?-1:1,period=this.motions[this.mode]?.duration||.9;
  for(const side of ['r','l']){
   const foot=this.feet[side],phase=(this.clock/period+(side==='l'?.5:0))%1;let x=foot.x,y=this.rig.ankleY;
   if(walking){const stance=phase<.62;if(stance){if(foot.anchor===null)foot.anchor=this.travel+foot.x+dir*45;x=foot.anchor-this.travel;}else{const t=(phase-.62)/.38;if(foot.stance!==false)foot.liftX=(foot.anchor??this.travel+foot.x)-this.travel;foot.anchor=null;x=(foot.liftX??foot.x-dir*45)+(foot.x+dir*45-(foot.liftX??foot.x-dir*45))*smooth(t);y-=Math.sin(t*Math.PI)*42;}foot.stance=stance;}
   else{if(this.lastWalking){foot.anchor=this.travel+(foot.target?.x??foot.x);foot.landingY=foot.target?.y??y;}if(foot.anchor===null)foot.anchor=this.travel+foot.x;x=foot.anchor-this.travel;foot.landingY=damp(foot.landingY??y,this.rig.ankleY,24,dt);y=foot.landingY;foot.stance=true;}
   if(this.mode==='push_recoil'){
    if(this.lastMode!==this.mode)foot.reactionAnchor=foot.anchor;
    const start=side==='l'?.09:.51;
    const step=smooth(clamp((this.phase-start)/.40,0,1));
    const plantedX=foot.reactionAnchor-this.travel;
    x=plantedX+(foot.x-plantedX)*step;
    y-=Math.sin(Math.PI*step)*(side==='l'?30:23);
    foot.anchor=this.travel+x;
    foot.stance=step===0||step===1;
   }
   const rear=side==='l';
   x+=p[rear?'rearX':'frontX']||0;
   y-=p[rear?'rearLift':'frontLift']||0;
   foot.target={x,y};this.solveChain('leg_'+side+'_upper','leg_'+side+'_lower',foot.target,1);l['foot_'+side].angle=-this.world['leg_'+side+'_lower'].angle;
  }
  this.lastWalking=walking;
  // Palms are the effectors. A neutral wrist extends the forearm by the grip socket distance.
  // Driving the wrist toward the sword angle used to fold the hand by up to 69 degrees.
  const main=this.profile.mainHand||'r',other=main==='r'?'l':'r',tip=this.rig.gripOffset||18;
  for(const side of ['r','l'])l['hand_'+side].angle=0;
  const primary={x:p.rightX,y:p.rightY+(this.damage['arm_'+main+'_lower']||0)*35};
  this.solveChain('arm_'+main+'_upper','arm_'+main+'_lower',primary,-1,tip);this.evaluate();
  const grip=rotate(...this.profile.secondaryGrip,this.weaponAngle);
  let error=0;
  // Project the whole rigid grip into the reach of BOTH arms. A spear's front hand cannot
  // be placed 65 px beyond an already fully extended rear hand.
  for(let pass=0;pass<(this.profile.twoHanded?12:1);pass++){
   const palm=this.grip(main),aux=this.profile.twoHanded?{x:palm.x+grip.x,y:palm.y+grip.y}:{x:p.leftX,y:p.leftY};
   this.solveChain('arm_'+other+'_upper','arm_'+other+'_lower',aux,-1,tip);this.evaluate();
   const actual=this.grip(other);error=Math.hypot(actual.x-aux.x,actual.y-aux.y);
   if(!this.profile.twoHanded||error<.01)break;
   if(pass<11){primary.x=palm.x+actual.x-aux.x;primary.y=palm.y+actual.y-aux.y;this.solveChain('arm_'+main+'_upper','arm_'+main+'_lower',primary,-1,tip);this.evaluate();}
  }
  this.gripError=this.profile.twoHanded?error:0;
 }
 grip(side,out={}){const w=this.world['hand_'+side],p=rotate(0,this.rig.gripOffset||18,w.angle);out.x=w.x+p.x;out.y=w.y+p.y;return out;}

 socket(name,out={}){const def=this.rig.sockets[name];if(!def)throw Error('Unknown socket '+name);const w=this.world[def.bone],v=rotate(...def.position,w.angle);out.x=w.x+v.x;out.y=w.y+v.y;out.angle=w.angle;return out;}
}

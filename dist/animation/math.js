// Original implementation, from the law of cosines. No third-party code copied.
export const TAU=Math.PI*2;
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const smooth=t=>(t=clamp(t,0,1))*t*(3-2*t);
export function angleDelta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a));}
export function damp(a,b,rate,dt){return a+(b-a)*(1-Math.exp(-rate*Math.max(0,dt)));}
export function dampAngle(a,b,rate,dt){return a+angleDelta(a,b)*(1-Math.exp(-rate*Math.max(0,dt)));}
export function rotate(x,y,a,out={}){const c=Math.cos(a),s=Math.sin(a);out.x=x*c-y*s;out.y=x*s+y*c;return out;}
export function solveTwoBone(x,y,l1,l2,bend=1,limits=null,out={}){
 if(![x,y,l1,l2].every(Number.isFinite)||l1<=0||l2<=0)throw Error('IK: invalid target or bone length');
 const d=Math.hypot(x,y),min=Math.abs(l1-l2)+1e-6,max=l1+l2-1e-6,r=clamp(d,min,max),a=Math.atan2(y,x);
 let b=Math.acos(clamp((r*r-l1*l1-l2*l2)/(2*l1*l2),-1,1))*(bend<0?-1:1);
 if(limits?.lower)b=clamp(b,...limits.lower);
 let upper=a-Math.atan2(l2*Math.sin(b),l1+l2*Math.cos(b));
 // Our visual bones point down at rotation zero, unlike the usual +X formula.
 upper-=Math.PI/2;
 if(limits?.upper){upper=Math.atan2(Math.sin(upper),Math.cos(upper));upper=clamp(upper,...limits.upper);}
 out.upper=upper;out.lower=b;out.x=-Math.sin(upper)*l1-Math.sin(upper+b)*l2;out.y=Math.cos(upper)*l1+Math.cos(upper+b)*l2;out.error=Math.hypot(out.x-x,out.y-y);out.reachable=d>=min&&d<=max&&out.error<.01;return out;
}
export function worldPose(bones,locals,out){for(const b of bones){const p=b.parent?out[b.parent]:null,l=locals[b.id],r=out[b.id];if(p){const c=Math.cos(p.angle),s=Math.sin(p.angle);r.x=p.x+l.x*c-l.y*s;r.y=p.y+l.x*s+l.y*c;r.angle=p.angle+l.angle}else{r.x=l.x;r.y=l.y;r.angle=l.angle}}return out;}
export function toLocal(point,parent,out={}){const x=point.x-parent.x,y=point.y-parent.y,c=Math.cos(parent.angle),s=Math.sin(parent.angle);out.x=x*c+y*s;out.y=-x*s+y*c;return out;}

// Asymptotic reach easing avoids an elbow snap at the fully straight singularity.
export function softReach(x,y,maxReach,softness=4,out={}){const d=Math.hypot(x,y),start=maxReach-softness;let r=d;if(softness>0&&d>start)r=start+softness*(1-Math.exp(-(d-start)/softness));const scale=d>0?r/d:1;out.x=x*scale;out.y=y*scale;return out;}

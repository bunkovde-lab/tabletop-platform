// Bounded pools: allocate at scene creation, recycle during combat. No physics affects Duel.
export class EffectPool{
 constructor(scene){this.scene=scene;this.free={image:[],text:[],graphics:[]};for(let i=0;i<96;i++)this.free.image.push(scene.add.image(0,0,'mote').setVisible(false));for(let i=0;i<12;i++)this.free.text.push(scene.add.text(0,0,'',{fontFamily:'Marcellus,Georgia',fontSize:24,stroke:'#211d14',strokeThickness:3}).setOrigin(.5).setVisible(false));for(let i=0;i<12;i++)this.free.graphics.push(scene.add.graphics().setVisible(false));}
 acquire(type){const obj=this.free[type].pop();if(!obj)return null;obj.poolType=type;obj.setPosition(0,0).setAlpha(1).setVisible(true);if(type==='graphics')obj.clear();return obj;}
 release(obj){obj.setVisible(false);if(obj.poolType==='graphics')obj.clear();this.free[obj.poolType].push(obj);}
}

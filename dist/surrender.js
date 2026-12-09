// Dialog lifecycle independent of DOM: cancellation restores the prior pause state.
export class SurrenderConfirmation {
 constructor(duel){this.duel=duel;this.opened=false;this.closed=false;this.wasPaused=false;}
 open(){if(this.opened||this.closed||this.duel.phase!=='fighting')return false;this.wasPaused=this.duel.paused;this.opened=true;if(!this.duel.paused)this.duel.togglePause();return true;}
 cancel(){if(!this.opened||this.closed)return false;this.closed=true;if(this.duel.phase==='fighting'&&this.duel.paused!==this.wasPaused)this.duel.togglePause();return true;}
 confirm(){if(!this.opened||this.closed)return false;this.closed=true;return this.duel.surrender();}
}

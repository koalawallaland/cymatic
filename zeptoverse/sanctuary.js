// Shared sanctuary rules. The archive contains local story signatures, not a
// copy of the player inventory. Actual item ownership stays with the game.
export const SANCTUARY_STATIONS = [
  {id:'vault',title:'Material vault',subtitle:'110 Hz · keep your finds',glyph:'◇',x:-4.8,z:-1.7},
  {id:'echo',title:'Echo library',subtitle:'220 Hz · preserve memories',glyph:'✧',x:4.8,z:-1.7},
  {id:'guide',title:'White Koala',subtitle:'Ask for guidance',glyph:'✿',x:0,z:-5.6},
  {id:'rest',title:'Rest alcove',subtitle:'Take a moment',glyph:'☁',x:4.5,z:3.6},
  {id:'future',title:'Sealed chamber',subtitle:'330 Hz · read only',glyph:'☾',x:-4.5,z:-5.9},
  {id:'prism',title:'Prism organ',subtitle:'Play light · learn harmony',glyph:'♬',x:-4.2,z:3.6},
  {id:'return',title:'Return doorway',subtitle:'Back to the same place',glyph:'↩',x:0,z:6.6}
];

export function refugeAvailable({preview=false,phase,alertOpen=false,driving=false,depth='',movingLift=false}={}) {
  return !preview && phase==='limbo' && !alertOpen && !driving && !depth && !movingLift;
}

// Items are reconciled against actual acquisition, not against imported data.
// The source owns the item and its location in one save; no duplicated count.
export function normalizeStowed(owned,stored) {
  return [...new Set(Array.isArray(stored)?stored:[])].filter(id=>owned.includes(id));
}
export function moveOwned(owned,stored,id,destination) {
  const from=normalizeStowed(owned,stored);
  if(!owned.includes(id)||!['01','satchel'].includes(destination))return null;
  const next=new Set(from);if(destination==='01')next.add(id);else next.delete(id);
  return [...next];
}

export function guideReply(question,p={}) {
  const {connected=false,phase='day',step='contact',healed=0,lower=false,exits=0,ended=false,droneCount=0,storedDrone=0,quietPath=true,workshopCard=false,workshopBuilt=false,workshopDoor=false,toothHeard=false,toothKey=false,door019=false}=p;
  if(question==='prism')return 'Go to the Prism organ. Play a fifth and watch its neighboring colors; then try a tritone. It is not about avoiding dissonance. It is about learning how to resolve it.';
  if(question==='rest')return 'You do not have to earn a pause. Sit beside the light. The door will still lead back to where you came from.';
  if(question==='vault')return 'Leave spare parts and crystals in the Material vault. Retrieve them before using them. I will not take the pieces you need to power your home. In the Echo library, write down what you do not want to forget.';
  if(question==='future')return 'There is an address on the other side of the sealed door. It has not finished arriving. Keep looking, but do not force it open.';
  if(question==='drone'){
    if(!connected)return 'On your morning walk, look for three salvage trays. Bring the modules here if you want to keep them safe.';
    if(droneCount===10)return storedDrone?'All ten module types are accounted for. '+storedDrone+' are safe in the vault. Retrieve them when your assembly bench is ready.':'All ten module types are accounted for. Keep them safe for Eyes Above; the assembly mission is still ahead.';
    if(phase==='day')return 'Boba’s morning walk has three salvage trays. Take your time and check along the sidewalk.';
    return 'You recovered '+droneCount+' of ten module types. Keep what you have; the power restoration comes first. Missing components are not a reason to abandon the morning.';
  }
  if(!connected)return 'Start at KT’s place. Take Boba out, make coffee, and inhabit the morning. When the world stops making sense, the threshold will be there.';
  if(phase==='day')return 'Finish the ordinary morning. Boba first, coffee second. Everything else can wait.';
  if(phase==='event')return 'Stay inside and wait for the alert. Do not follow a signal before you know what happened.';
  if(step==='contact')return 'Return to the radio on your desk. Listen to the three notes and find the tone underneath them.';
  if(quietPath){
    if(ended)return 'You have reached the end of this chapter. Put a memory in the library, and keep the things you found.';
    if(!healed)return 'Use the pocket instrument at a poisoned patch of ground. Play it back; hold the ground steady.';
    if(!lower)return 'There is another elevator. Let it be quiet. You do not have to press a button.';
    if(!exits)return 'Follow the lower floor to the escalator. Notice where the exit takes you.';
    return 'The exit returned you to the same floor. Look for the phone and listen, rather than forcing another route.';
  }
  if(step==='parts')return 'Find the three power parts in the capsule machines. Use the resonance map to tune to their places.';
  if(step==='wire')return 'Return to the car outside your building. Use the recovered parts to restore power to your place.';
  if(!workshopCard)return 'Read the card on your Pomera. The instructions are on it.';
  if(!workshopBuilt)return 'Collect the Spiritoscope parts listed on the card. The bench is waiting.';
  if(!healed)return 'Use the instrument to hold one poisoned patch of ground steady.';
  if(!toothHeard||!toothKey)return 'Listen to what the tooth has kept. Fit a receiver to its signature.';
  if(!door019)return 'Look for the door that is not on your atlas.';
  return 'Read what the chamber holds. You can return here whenever you need to think.';
}

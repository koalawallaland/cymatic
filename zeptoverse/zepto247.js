// Grundmann et al., Science 370 (2020), doi:10.1126/science.abb9318.
// Geometrical photon-phase contribution; not a simulation of measured data.
export const C=299792458, PLANCK_EV_S=4.135667696e-15, XRAY_EV=800;
export function lightDelay(angle,bond=.74){
 const radians=angle*Math.PI/180;
 const delay=bond*1e-10*Math.cos(radians)/C;
 const zs=Math.abs(delay)<1e-30?0:delay*1e21;
 return {zs,phase:2*Math.PI*XRAY_EV*(zs*1e-21)/PLANCK_EV_S};
}
export const LANDMARKS=[0,90,180];
export const DISCOVERY_ID='seed-zepto247';
export const DISCOVERY_NAME='247 · The interval between';
export const DISCOVERY_TEXT='Echo Library: two centers, one photon. At 0.74 Å the projected delay is +247, 0, or −247 zeptoseconds as the molecule turns. The light never stops; our perspective changes. A fictional refuge memory, based on real physics.';
export function captureAngle(captured,angle){
 return LANDMARKS.includes(angle)?[...new Set([...captured,angle])]:[...captured];
}
export function completeStudy(captured){return LANDMARKS.every(a=>captured.includes(a));}

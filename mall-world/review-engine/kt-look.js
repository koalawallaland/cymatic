// kt-look.js — KT looks the same everywhere. Her model, anime shading and face shapes are the ones on Talk to KT
// (studio/rig-lab/kt-model.js); this puts them on her in the game and decides what her face is doing there
// (KT, 23 Dec: "her face should look like the KT that's in the Talk to KT").
import * as T from 'three';
import { makeFace, celRamp } from '../../studio/rig-lab/kt-model.js?v=game1';

// tone: Talk to KT has its own bright studio lights. The mall is dimmer and pinker, so she takes a little more of it, warmer.
// Talk to KT's ink line is left off here: it is about a millimetre, thinner than a pixel at game distances, and it broke
// up into black specks along her curls and skirt.
export function dressKT(model, { tone = [.765, .735, .70] } = {}) {
  model.traverse(o => {
    if (!o.isMesh || !o.material || o.material.isMeshToonMaterial) return;
    const m = o.material, parts = m.name === 'M_KT_FaceParts'; if (m.map) m.map.anisotropy = 4;
    o.material = new T.MeshToonMaterial({ name: m.name, map: m.map, gradientMap: celRamp(), side: T.FrontSide, alphaTest: parts ? .5 : 0, color: new T.Color(...tone) }); m.dispose?.();
  });
  return makeFace(model, null);   // no comic marks: the story is played straight
}

// Faces for the story, as amounts of the same shapes her expression sheet uses. Quieter than the ones for chat.
export const STORY_FACES = {
  calm: { browL: .02, browR: .02 },
  brave: { browL: -.32, browR: -.32 },
  wary: { browL: .3, browR: .3 },
  shock: { browL: 1, browR: 1, jaw: .24, pucker: .1 },
};

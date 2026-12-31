// the shipped sand simulation without any drawing, same surface as stubField
import { createSim } from '../../../oyun/src/field/sim.js';
export function realField(seed = 1) {
  const s = createSim(seed); s.rebuild(0, 1);
  return { setLayer: (i, r = 1) => s.rebuild(i, r), dig: s.dig, suck: s.suck, blast: s.blast, takeAnywhere: s.takeAnywhere, heightAt: s.heightAt, topPoint: s.topPoint, randomPoint: s.randomPoint, edgePoint: s.edgePoint, get remaining() { return s.remaining; }, pickColor: () => '#ffffff', update: dt => s.update(dt, 50), setQuality() {}, createLoad: () => ({ set() {}, jiggle() {} }), volume: s.sum };
}

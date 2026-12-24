// Emberfall Vale logic checks: terrain, biomes, errand chain, collectibles.
// Loads the game's own world-data.js in a sandbox (no DOM, no Three.js).
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(readFileSync(new URL('./game/world-data.js', import.meta.url), 'utf8'), sandbox);
const EV = sandbox.window.EV;

let passed = 0, failed = 0;
const check = (name, ok) => {
  console.log((ok ? 'ok - ' : 'FAIL - ') + name);
  ok ? passed++ : failed++;
};

check('12 named places incl. town/lake/peaks/desert landmarks',
  EV.PLACES.length === 12 && ['town', 'lighthouse', 'observatory', 'ruins', 'windmill']
    .every(id => EV.place(id)));
check('5 roads join the regions', EV.ROADS.length === 5 && EV.ROADS.every(r => r.length >= 3));
check('town shelf is flat and above water', Math.abs(EV.heightAt(0, 300) - 7.5) < 1.5);
check('lake basin is below water level', EV.heightAt(400, -60) < EV.WATER_Y);
check('north peaks rise high', EV.heightAt(60, -580) > 55);
check('desert is sandy biome', EV.biomeAt(480, 470, EV.heightAt(480, 470)) === 'desert');
check('forest biome west', EV.biomeAt(-470, -190, EV.heightAt(-470, -190)) === 'forest');
check('snow biome on the peaks', EV.biomeAt(60, -600, EV.heightAt(60, -600)) === 'snow');
check('terrain is deterministic', EV.heightAt(123, -456) === EV.heightAt(123, -456));
check('5 errands chain across every region',
  EV.QUESTS.length === 5 && EV.QUESTS.map(q => q.kind).join() === 'deliver,gather,deliver,rings,deliver');
check('errand rewards total 365 coins',
  EV.QUESTS.reduce((s, q) => s + q.reward, 0) === 365);
check('ring race has 4 rings', EV.QUESTS[3].rings.length === 4);
check('20 crystals placed inside the world',
  EV.CRYSTALS.length === 20 && EV.CRYSTALS.every(([x, z]) => Math.abs(x) < 700 && Math.abs(z) < 700));
check('every errand endpoint is on land or shore',
  EV.QUESTS.every(q => EV.heightAt(q.to[0], q.to[1]) > EV.WATER_Y - 2));
check('rng is seeded and repeatable', (() => {
  const a = EV.makeRng(5), b = EV.makeRng(5);
  return a() === b() && a() === b();
})());

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

import { golem } from './golem.js';
import { king } from './king.js';
import { giant } from './giant.js';
import { queen } from './queen.js';
import { titan } from './titan.js';
import { kraken } from './kraken.js';
import { warden } from './warden.js';
import { dragon } from './dragon.js';
import { eater } from './eater.js';
import { soul } from './soul.js';
// same order as BOSSES in atlas.js. Each one: make(sculpt, colours), pose(bones, channels, lights), live(…) for its own smoke and sparks,
// h height, ry turn toward the camera, heart height of the heart, rim edge light, glow, talk = what it does between attacks
export const BODIES = [golem, king, giant, queen, titan, kraken, warden, dragon, eater, soul];

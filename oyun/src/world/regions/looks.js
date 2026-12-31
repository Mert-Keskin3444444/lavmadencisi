import { COSMOS, AURORA, CITY, FOREST, DESERT, OCEAN, CRYSTAL, WAR, TEMPLE, STORM, CORE, CAVERN } from './sky.js';
import { LAVA, GOLD, FLOES, SLIME, WATER, GALAXY, PRISM, VEINS, SOLAR, HEX, WHIRL, RAINY } from '../lava.js';
import { DOT, STREAK, FLAKE, PETAL, BUBBLE, GLINT, ASH, EMBER } from './weather.js';

// One entry per place: 0..9 the first ten layers, 10..18 the regions below them.
// open: ellipse [x, z, rx, rz] outside of which the cave is gone | rocks: share of columns, boulders, shore stones that stay | cry: size of the three crystal groups
// surf: [moving light on the ground, ripples, glitter, ore seams] | falls: which of the three lava falls run | ice: they are frozen | bank: mist, ray: light from above
const ISLE = [0, 2, 18, 13.5];
export const LOOKS = [
  // 0 copper: sparks rain from the ceiling, a giant sleeps behind the wall
  { open: ISLE, sky: CAVERN, lake: LAVA, rocks: [0, .7, 1], cry: [0, .7, 1], surf: [0, 0, .3, .8], falls: [0, 0, 0], bank: .35, ray: .5, hero: [7, 0, 1.5],
    wx: [{ v: [.3, -3.4, .1], sway: [.35, 1.4, 0], size: [.05, .1], len: 5, shape: STREAK, ta: 4, tb: 1, hot: 2, share: .5 }, { v: [.2, .4, 0], sway: [.7, .6, .3], size: [.05, .12], shape: EMBER, a: '#5affdc', tb: 4, hot: 1.4, blink: .7 }] },
  // 1 gold: gold dust falls
  { open: ISLE, sky: TEMPLE, lake: GOLD, rocks: [0, .5, .8], cry: [0, .6, .6], surf: [0, 0, 1, .8], falls: [0, 0, 0], bank: .15, ray: .9,
    wx: [{ v: [.15, -.75, .05], sway: [.45, .8, 0], size: [.08, .22], shape: GLINT, a: '#ffe680', b: '#fff6d0', blink: 1, hot: 1.7, share: .6 }, { v: [.1, -.4, 0], sway: [.6, .6, .3], size: [.04, .09], shape: DOT, a: '#ffd050', b: '#ff9a3a', hot: 1.4 }] },
  // 2 diamond: diamond dust snows
  { open: ISLE, sky: CRYSTAL, lake: PRISM, rocks: [0, .4, 1], cry: [1, 1, 1], surf: [.25, 0, 1, .5], falls: [0, 0, 0], bank: .1, ray: .8, hero: [9, -1, 1.5],
    wx: [{ v: [.1, -.7, 0], sway: [.5, .7, 0], size: [.09, .26], shape: GLINT, a: '#ffffff', b: '#bff4ff', blink: 1, hot: 1.8, share: .65 }, { v: [.05, -.3, 0], sway: [.5, .5, .3], size: [.05, .1], shape: GLINT, a: '#ffb0f4', b: '#a0c8ff', blink: 1, hot: 1.6 }] },
  // 3 obsidian: green ghost lights
  { open: ISLE, sky: CAVERN, lake: SLIME, rocks: [0, .8, 1], cry: [0, .8, .8], surf: [0, 0, .25, 1], falls: [0, 0, 0], bank: .7, ray: .15,
    wx: [{ v: [.12, .22, .05], sway: [1.2, .5, .6], size: [.09, .2], shape: EMBER, a: '#9dff5a', b: '#5affa0', blink: 1, hot: 1.7, share: .5 }, { v: [.4, -.3, .1], sway: [.8, .5, 0], size: [.05, .12], shape: ASH, a: '#120a24', b: '#3a2c60', solid: .9, k: .8 }] },
  // 4 heart: petals drift, everything beats
  { open: ISLE, sky: CAVERN, lake: VEINS, rocks: [0, .5, .8], cry: [0, .6, .6], surf: [0, 0, .3, 1], falls: [0, 0, 0], bank: .4, ray: .5, beat: 1, hero: [8.5, -1, 1.5],
    wx: [{ v: [.55, -.6, .1], sway: [.8, .8, .2], size: [.12, .26], shape: PETAL, a: '#ff8ac0', b: '#ffd0e4', solid: .85, share: .55 }, { v: [.1, .5, 0], sway: [.6, .6, 0], size: [.05, .12], shape: EMBER, a: '#ff5a90', b: '#ffd070', hot: 1.6, blink: .5 }] },
  // 5 ruby: embers and soot over the anvils
  { open: ISLE, sky: WAR, lake: HEX, rocks: [0, .6, 1], cry: [0, .8, .8], surf: [0, 0, .3, .9], falls: [0, 0, 0], bank: .4, ray: .3,
    wx: [{ v: [.5, 1.9, .1], sway: [.8, 1.5, 0], size: [.06, .14], shape: EMBER, a: '#ff5a5a', tb: 4, hot: 2, blink: .5, share: .65 }, { v: [.6, 2.6, .1], sway: [.5, 1.6, 0], size: [.04, .09], len: 5, shape: STREAK, ta: 4, tb: 4, hot: 2 }] },
  // 6 emerald: petals and sunlight
  { open: ISLE, sky: DESERT, lake: WATER, rocks: [0, .35, .8], cry: [0, .5, .5], surf: [.2, 0, .3, .1], falls: [0, 0, 0], bank: 0, ray: .9, hor: -5,
    wx: [{ v: [.75, -.5, .1], sway: [.9, .8, .3], size: [.11, .22], shape: PETAL, a: '#ffc0e4', b: '#ffffff', solid: .9, share: .5 }, { v: [.2, .15, 0], sway: [.9, .6, .5], size: [.05, .12], shape: DOT, a: '#fff6b0', b: '#d8ff9a', hot: 1.1 }] },
  // 7 storm: rain, lightning, thunder
  { open: ISLE, sky: STORM, lake: RAINY, rocks: [0, .7, 1], cry: [0, .7, .7], surf: [0, 0, .5, .7], falls: [0, 0, 0], bank: .4, ray: 0, storm: 1,
    wx: [{ v: [-3.4, -19, 1], sway: [0, 1, 0], size: [.018, .034], len: 26, shape: STREAK, a: '#a8c0f0', b: '#dce8ff', k: .55, share: .85 }, { v: [-1.5, .2, .1], sway: [.8, .9, .4], size: [.06, .14], shape: DOT, a: '#7a9ae0', b: '#ffe94a', k: .8 }] },
  // 8 stardust: stars fall slowly
  { open: ISLE, sky: COSMOS, lake: GALAXY, rocks: [0, .5, .8], cry: [0, .8, .8], surf: [0, 0, 1, .7], falls: [0, 0, 0], bank: .1, ray: .3, px: 42, hx: -14,
    wx: [{ v: [.3, -.55, 0], sway: [.6, .6, 0], size: [.1, .28], shape: GLINT, a: '#fff0b0', b: '#ffb0e8', blink: .9, hot: 1.6, share: .6 }, { v: [-2.4, -1.5, .2], sway: [0, 1, 0], size: [.04, .07], len: 22, shape: STREAK, a: '#ffffff', b: '#c8b0ff', hot: 1.3, n: .4 }] },
  // 9 core: burning embers in orbit
  { open: ISLE, sky: CORE, lake: SOLAR, rocks: [0, .8, 1], cry: [0, .6, .6], surf: [0, 0, .4, 1], falls: [0, 0, 0], bank: .3, ray: .4,
    wx: [{ v: [1.2, .5, .2], sway: [1.6, .8, .5], size: [.06, .15], shape: EMBER, ta: 4, tb: 1, hot: 2.2, blink: .4, share: .6 }, { v: [1.6, 1.4, .1], sway: [.8, 1.2, 0], size: [.045, .09], len: 7, shape: STREAK, a: '#fff0b0', tb: 4, hot: 2 }] },
  // 10 frozen fire
  { open: ISLE, sky: AURORA, lake: FLOES, rocks: [0, .5, 1], cry: [1, 1, .6], surf: [0, 0, 1, 0], falls: [0, 0, 0], bank: 0, ray: 0,
    wx: [{ v: [.5, -1.5, .3], sway: [.5, .9, 0], size: [.05, .13], shape: FLAKE, a: '#ffffff', b: '#cfeaff', solid: .75, share: .8 }, { v: [.2, -.35, 0], sway: [.3, .6, 0], size: [.1, .22], shape: GLINT, a: '#ffffff', b: '#a8f4ff', blink: 1, hot: 1.6 }] },
  // 11 machine city
  { open: ISLE, sky: CITY, lake: HEX, rocks: [0, .35, 1], cry: [0, 0, 0], surf: [0, 0, 0, .5], falls: [0, 0, 0], bank: .35, ray: .25,
    wx: [{ v: [.6, 2.2, .1], sway: [.5, 1.3, 0], size: [.05, .11], len: 5, shape: STREAK, ta: 4, tb: 3, a: '#ffffff', b: '#ffffff', hot: 2, share: .55 }, { v: [.5, -.5, .1], sway: [.7, .7, 0], size: [.05, .1], shape: ASH, a: '#2c2830', b: '#4a4044', solid: .8, k: .8 }] },
  // 12 poison forest
  { open: ISLE, sky: FOREST, lake: SLIME, rocks: [0, .5, .8], cry: [0, .7, 0], surf: [0, 0, .4, .6], falls: [0, 0, 0], bank: .5, ray: .45,
    wx: [{ v: [.12, .28, 0], sway: [.9, .6, .4], size: [.07, .16], shape: EMBER, ta: 3, tb: 2, blink: .8, hot: 1.5, share: .45 }, { v: [.1, .5, .05], sway: [.6, .5, 0], size: [.05, .13], shape: DOT, ta: 1, tb: 2, hot: .9 }] },
  // 13 land of sand
  { open: ISLE, sky: DESERT, lake: WHIRL, rocks: [0, .45, .7], cry: [0, 0, 0], surf: [0, 1, .5, .35], falls: [0, 0, 0], bank: 0, ray: .9, hor: -5,
    wx: [{ v: [4.5, -.15, .4], sway: [.3, 1.2, .5], size: [.04, .09], len: 9, shape: STREAK, a: '#ffe2a8', b: '#fff2d0', solid: .4, k: .55, share: .6 }, { v: [.5, -.1, 0], sway: [.5, .5, .3], size: [.05, .12], shape: GLINT, a: '#fff4c0', b: '#ffffff', blink: 1, hot: 1.2 }] },
  // 14 lava ocean
  { open: ISLE, sky: OCEAN, lake: WATER, rocks: [0, .5, 1], cry: [0, 0, .8], surf: [1, 0, 0, .3], falls: [0, 0, 0], bank: 0, ray: .9,
    wx: [{ v: [.05, 1.1, 0], sway: [.25, 2.2, 0], size: [.07, .24], shape: BUBBLE, a: '#c8fbff', b: '#ffffff', k: .85, share: .6 }, { v: [.15, .06, 0], sway: [.8, .4, .5], size: [.04, .09], shape: DOT, ta: 3, tb: 1, hot: 1.1 }] },
  // 15 crystal palaces
  { open: ISLE, sky: CRYSTAL, lake: PRISM, rocks: [0, .4, .6], cry: [1.0, 1.0, 1.0], surf: [.3, 0, 1, .7], falls: [0, 0, 0], bank: .2, ray: .9,
    wx: [{ v: [.1, -.5, 0], sway: [.4, .7, 0], size: [.1, .3], shape: GLINT, ta: 2, tb: 3, blink: 1, hot: 1.5, share: .6 }, { v: [.1, .15, 0], sway: [.6, .5, .4], size: [.05, .13], shape: DOT, ta: 1, tb: 2, hot: 1 }] },
  // 16 crimson war
  { open: ISLE, sky: WAR, lake: LAVA, rocks: [0, .9, 1], cry: [0, 0, 0], surf: [0, 0, 0, .8], falls: [0, 0, 0], bank: .5, ray: .3,
    wx: [{ v: [1.2, -.7, .2], sway: [.8, .8, 0], size: [.05, .13], shape: ASH, a: '#1a1216', b: '#6a5a5a', solid: 1, k: .9, share: .55 }, { v: [1, 1.5, .1], sway: [.7, 1.4, 0], size: [.05, .12], shape: EMBER, ta: 4, tb: 2, hot: 1.8, blink: .5 }] },
  // 17 under the stars
  { open: ISLE, sky: COSMOS, lake: GALAXY, rocks: [0, .7, 1], cry: [1, 1, 0], surf: [0, 0, .8, .8], falls: [0, 0, 0], bank: 0, ray: 0,
    wx: [{ v: [-.25, .1, .1], sway: [.5, .4, .4], size: [.08, .22], shape: GLINT, a: '#ffffff', ta: 0, tb: 2, blink: 1, hot: 1.6, share: .5 }, { v: [-.4, .16, .1], sway: [.4, .3, .4], size: [.03, .08], shape: DOT, a: '#ffffff', ta: 2, tb: 3, hot: 1.3 }] },
  // 18 the end of everything
  { open: ISLE, sky: TEMPLE, lake: GOLD, rocks: [0, .6, 1], cry: [0, 0, 0], surf: [0, 0, .5, 1], falls: [0, 0, 0], bank: .3, ray: .8,
    wx: [{ v: [.2, 1.6, 0], sway: [.6, 1.2, 0], size: [.06, .14], shape: EMBER, ta: 4, tb: 1, hot: 2, blink: .4, share: .6 }, { v: [.1, -.5, 0], sway: [.5, .6, 0], size: [.07, .18], shape: GLINT, ta: 3, tb: 1, blink: 1, hot: 1.4 }] },
];
// places whose own scenery replaces the landmark of the layer
export const ALONE = new Set([0, 2, 4]);

export const POS = {
  lavaY: 0,
  field: { cx: -2.2, cz: 0.6, size: 14, n: 112 },
  mast: { x: 10.6, z: -3.2, top: 9.6 },
  hopper: { x: 8.6, y: 2.5, z: 3.4 },
  refinery: { x: 14.9, y: 2, z: -1.9 },
  beltEnd: { x: 13.6, y: 4.6, z: -0.2 },
  platform: { x: 8.3, y: 1.55, z: 5.2 },
  reach: { minX: -9.2, maxX: 9.4, minZ: -7.2, maxZ: 7.6 },
  camera: { pos: [7.5, 19, 31.5], look: [1.5, 1.2, 0.1], fov: 33 },
};

export const LAYERS = [
  { id: 'copper', name: 'Copper Bed', depth: 100, mass: 1250, value: 1, heatRate: 0.55, geyser: 0, bombs: 5, armor: 0, colors: ['#ff9a5c', '#c65a2e', '#ffd0a0'], gem: '#53e6c8' },
  { id: 'gold', name: 'Golden Vein', depth: 200, mass: 13500, value: 4, heatRate: 0.75, geyser: 0.06, bombs: 8, armor: 3, colors: ['#ffc83a', '#e8981a', '#dfe9f6'], gem: '#ff2f5f' },
  { id: 'diamond', name: 'Diamond Cave', depth: 300, mass: 86000, value: 16, heatRate: 0.95, geyser: 0.1, bombs: 11, armor: 7, colors: ['#7fe9ff', '#3fa8ff', '#f4fbff'], gem: '#ff5fd0' },
  { id: 'obsidian', name: 'Obsidian Crater', depth: 400, mass: 730000, value: 64, heatRate: 1.2, geyser: 0.15, bombs: 14, armor: 12, colors: ['#5a3a9a', '#2c1f4a', '#c08bff'], gem: '#9dff5a' },
  { id: 'heart', name: 'Heart of the Volcano', depth: 500, mass: 4000000, value: 256, heatRate: 1.5, geyser: 0.22, bombs: 17, armor: 17, colors: ['#ff4fd8', '#a020f0', '#ffe27a'], gem: '#ffffff' },
];

export const UPGRADES = [
  { id: 'scoop', name: 'Scoop', cost: 20, growth: 1.6, max: 60 },
  { id: 'crane', name: 'Crane', cost: 45, growth: 1.95, max: 40 },
  { id: 'armor', name: 'Heat Armor', cost: 70, growth: 2.0, max: 30 },
  { id: 'robots', name: 'Robots', cost: 220, growth: 3, max: 12 },
  { id: 'belt', name: 'Robot Motor', cost: 300, growth: 1.8, max: 45 },
  { id: 'refinery', name: 'Refinery', cost: 130, growth: 1.75, max: 50 },
];

export const SKILLS = [
  { id: 'frost', name: 'Frost Wave', key: 'Q', cooldown: 45, duration: 7, layer: 0, desc: 'Freezes the lava: no heat, no danger' },
  { id: 'magnet', name: 'Magnet', key: 'W', cooldown: 40, duration: 6, layer: 1, desc: 'Minerals fly into the scoop on their own' },
  { id: 'dynamite', name: 'Dynamite', key: 'E', cooldown: 60, duration: 0, layer: 2, desc: 'Blasts the pile straight into the refinery' },
];

export const TREE = [
  { id: 'might', name: 'Magma Might', desc: 'All income +40% per level', max: 20, cost: 1, growth: 1.35 },
  { id: 'swift', name: 'Steel Cable', desc: 'Crane speed +8% per level', max: 8, cost: 2, growth: 1.5 },
  { id: 'cool', name: 'Cool Head', desc: 'Heating -7% per level', max: 6, cost: 2, growth: 1.6 },
  { id: 'crew', name: 'Loyal Crew', desc: 'Start every run with +1 robot', max: 5, cost: 3, growth: 1.8 },
  { id: 'eye', name: 'Prospector’s Eye', desc: 'Glowing vein income +50%', max: 6, cost: 2, growth: 1.6 },
  { id: 'chain', name: 'Long Combo', desc: 'Combo time +1 s, combo cap +2', max: 5, cost: 3, growth: 1.7 },
  { id: 'arcane', name: 'Quick Ritual', desc: 'Skill cooldowns -8%', max: 6, cost: 3, growth: 1.7 },
  { id: 'dream', name: 'Sleep Income', desc: 'Income while away +25%', max: 4, cost: 2, growth: 1.8 },
];

export const MUTATORS = [
  { id: 'rush', name: 'Gold Rush', good: 'Income x1.8', bad: 'Anger builds twice as fast' },
  { id: 'giant', name: 'Giant Scoop', good: 'Capacity x1.7', bad: 'Crane 30% slower' },
  { id: 'ember', name: 'Red Hot', good: 'Vein income x4', bad: 'Scoop heats 40% faster' },
  { id: 'swarm', name: 'Robot Party', good: 'Robots carry x2.5', bad: 'Manual income -35%' },
  { id: 'glass', name: 'Glass Scoop', good: 'Perfect bonus x7', bad: 'A hit resets your combo and spills the load' },
  { id: 'storm', name: 'Storm Chaser', good: 'Untouched eruption bonus x4', bad: '60% more lava bombs' },
];

export const SFX = ['dig', 'clink', 'full', 'perfect', 'unload', 'coin', 'buy', 'deny', 'click', 'hot', 'overheat', 'warn', 'bomb', 'hit', 'geyser', 'frost', 'magnet', 'dynamite', 'vein', 'combo', 'comboLost', 'angry', 'survive', 'layerDone', 'prestige', 'robotDown', 'robotFix', 'achievement'];

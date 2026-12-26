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
  { id: 'copper', name: 'Bakır Yatağı', depth: 100, mass: 1250, value: 1, heatRate: 0.55, geyser: 0, bombs: 5, armor: 0, colors: ['#ff9a5c', '#c65a2e', '#ffd0a0'], gem: '#53e6c8' },
  { id: 'gold', name: 'Altın Damarı', depth: 200, mass: 13500, value: 4, heatRate: 0.75, geyser: 0.06, bombs: 8, armor: 3, colors: ['#ffc83a', '#e8981a', '#dfe9f6'], gem: '#ff2f5f' },
  { id: 'diamond', name: 'Elmas Mağarası', depth: 300, mass: 86000, value: 16, heatRate: 0.95, geyser: 0.1, bombs: 11, armor: 7, colors: ['#7fe9ff', '#3fa8ff', '#f4fbff'], gem: '#ff5fd0' },
  { id: 'obsidian', name: 'Obsidyen Krateri', depth: 400, mass: 730000, value: 64, heatRate: 1.2, geyser: 0.15, bombs: 14, armor: 12, colors: ['#5a3a9a', '#2c1f4a', '#c08bff'], gem: '#9dff5a' },
  { id: 'heart', name: 'Volkanın Kalbi', depth: 500, mass: 4000000, value: 256, heatRate: 1.5, geyser: 0.22, bombs: 17, armor: 17, colors: ['#ff4fd8', '#a020f0', '#ffe27a'], gem: '#ffffff' },
];

export const UPGRADES = [
  { id: 'scoop', name: 'Kepçe', cost: 20, growth: 1.6, max: 60 },
  { id: 'crane', name: 'Vinç', cost: 45, growth: 1.95, max: 40 },
  { id: 'armor', name: 'Isı Zırhı', cost: 70, growth: 2.0, max: 30 },
  { id: 'robots', name: 'Robotlar', cost: 220, growth: 3, max: 12 },
  { id: 'belt', name: 'Robot Motoru', cost: 300, growth: 1.8, max: 45 },
  { id: 'refinery', name: 'Rafineri', cost: 130, growth: 1.75, max: 50 },
];

export const SKILLS = [
  { id: 'frost', name: 'Buz Dalgası', key: 'Q', cooldown: 45, duration: 7, layer: 0, desc: 'Lavı dondurur: ısınma ve tehlike yok' },
  { id: 'magnet', name: 'Mıknatıs', key: 'W', cooldown: 40, duration: 6, layer: 1, desc: 'Mineraller kepçeye kendiliğinden uçar' },
  { id: 'dynamite', name: 'Dinamit', key: 'E', cooldown: 60, duration: 0, layer: 2, desc: 'Yığını patlatır, parçalar doğrudan rafineriye uçar' },
];

export const TREE = [
  { id: 'might', name: 'Magma Gücü', desc: 'Tüm kazanç her seviyede +%40', max: 20, cost: 1, growth: 1.35 },
  { id: 'swift', name: 'Çelik Halat', desc: 'Vinç her seviyede +%8 hızlı', max: 8, cost: 2, growth: 1.5 },
  { id: 'cool', name: 'Soğuk Kan', desc: 'Isınma her seviyede -%7', max: 6, cost: 2, growth: 1.6 },
  { id: 'crew', name: 'Sadık Ekip', desc: 'Her seferine +1 robotla başla', max: 5, cost: 3, growth: 1.8 },
  { id: 'eye', name: 'Damar Gözü', desc: 'Parlayan damar kazancı +%50', max: 6, cost: 2, growth: 1.6 },
  { id: 'chain', name: 'Uzun Kombo', desc: 'Kombo süresi +1 sn, üst sınır +2', max: 5, cost: 3, growth: 1.7 },
  { id: 'arcane', name: 'Hızlı Ritüel', desc: 'Yetenek bekleme süresi -%8', max: 6, cost: 3, growth: 1.7 },
  { id: 'dream', name: 'Uykuda Kazanç', desc: 'Sen yokken kazanç +%25', max: 4, cost: 2, growth: 1.8 },
];

export const MUTATORS = [
  { id: 'rush', name: 'Altına Hücum', good: 'Kazanç x1,8', bad: 'Öfke iki kat hızlı dolar' },
  { id: 'giant', name: 'Dev Kepçe', good: 'Kapasite x1,7', bad: 'Vinç %30 yavaş' },
  { id: 'ember', name: 'Kor Gibi', good: 'Damar kazancı x4', bad: 'Kepçe %40 hızlı ısınır' },
  { id: 'swarm', name: 'Robot Bayramı', good: 'Robotlar x2,5 taşır', bad: 'Elle kazanç -%35' },
  { id: 'glass', name: 'Cam Kepçe', good: 'Kusursuz ödülü x7', bad: 'İsabet alırsan kombo sıfırlanır ve yük gider' },
  { id: 'storm', name: 'Fırtına Avcısı', good: 'Vurulmadan atlatma ödülü x4', bad: 'Lav bombaları %60 fazla' },
];

export const SFX = ['dig', 'clink', 'full', 'perfect', 'unload', 'coin', 'buy', 'deny', 'click', 'hot', 'overheat', 'warn', 'bomb', 'hit', 'geyser', 'frost', 'magnet', 'dynamite', 'vein', 'combo', 'comboLost', 'angry', 'survive', 'layerDone', 'prestige', 'robotDown', 'robotFix', 'achievement'];

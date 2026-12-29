// Everything that can hang under a Gripen. Ranges and speeds are game values:
// distances are compressed about five times so that a sortie fits in minutes.
//
// g (guidance): ir heat seeker, arh active radar, sarh needs your radar, tv
// electro-optical, mmw own radar against vehicles, arm homes on radars, ship sea
// skimmer, cruise terrain follower, laser, gps, dumb bomb, cluster, mine, seamine,
// rkt rockets, grkt guided rockets, gun, or a pod with an effect.
// at: stations (t wingtip, o outer, i inner, b belly, p sensor), n: per station,
// r: range m, v: speed m/s, d: damage, R: blast radius, kg, m: model, only: airframe.
const W = (name, g, at, n, r, v, d, R, kg, m, en, sv, uk, x = {}) => ({ name, g, at, n, r, v, d, R, kg, m, text: [en, sv, uk], ...x });
export const ARMS = {
  // air to air
  meteor: W('Meteor', 'arh', 'oib', 1, 26000, 1250, 220, 14, 190, ['ram', 3.65, 0.178], 'Ramjet missile. Keeps its speed all the way, so running does not help.', 'Rammotorrobot. Håller farten hela vägen, så det hjälper inte att fly.', 'Прямоточна ракета. Тримає швидкість до самого кінця, тож тікати марно.', { turn: 1.25, aa: 1 }),
  amraam: W('AIM-120 AMRAAM (Rb 99)', 'arh', 'oib', 1, 17000, 1150, 190, 12, 157, ['aam', 3.65, 0.178, 0.42], 'Fire-and-forget radar missile.', 'Radarjaktrobot av typen skjut och glöm.', 'Радарна ракета «вистрілив і забув».', { turn: 1.15, aa: 1 }),
  skyflash: W('Skyflash (Rb 71)', 'sarh', 'oi', 1, 12500, 1050, 200, 14, 193, ['aam', 3.7, 0.2, 0.5], 'Older radar missile. Keep your own radar on the target until it hits.', 'Äldre radarrobot. Håll egen radar på målet tills den träffar.', 'Старіша радарна ракета. Тримайте власний радар на цілі, доки вона не влучить.', { turn: 0.95, aa: 1 }),
  derby: W('Derby', 'arh', 'oi', 1, 13000, 1100, 170, 11, 121, ['aam', 3.6, 0.16, 0.36], 'Light radar missile.', 'Lätt radarrobot.', 'Легка радарна ракета.', { turn: 1.2, aa: 1 }),
  mica: W('MICA', 'arh', 'oi', 1, 14000, 1120, 170, 11, 112, ['aam', 3.1, 0.16, 0.3], 'Compact radar missile with thrust vectoring.', 'Kompakt radarrobot med riktbar dragkraft.', 'Компактна радарна ракета з керованим вектором тяги.', { turn: 1.5, aa: 1 }),
  iris: W('IRIS-T (Rb 98)', 'ir', 'to', 1, 6500, 950, 160, 9, 87, ['aam', 2.94, 0.127, 0.2], 'Dogfight missile. Fires far off the nose with the helmet sight.', 'Kurvstridsrobot. Skjuts långt åt sidan med hjälmsiktet.', 'Ракета ближнього бою. Стріляє далеко вбік за нашоломним прицілом.', { turn: 2.3, off: 1.35, aa: 1 }),
  aim9l: W('AIM-9L Sidewinder (Rb 74)', 'ir', 'to', 1, 5000, 850, 150, 9, 85, ['aam', 2.87, 0.127, 0.3], 'The classic heat seeker.', 'Den klassiska värmesökaren.', 'Класична ракета з тепловим наведенням.', { turn: 1.6, off: 0.5, aa: 1 }),
  aim9x: W('AIM-9X Sidewinder', 'ir', 'to', 1, 6300, 900, 155, 9, 85, ['aam', 3.0, 0.127, 0.16], 'Agile heat seeker for the helmet sight.', 'Rörlig värmesökare för hjälmsiktet.', 'Маневрена теплова ракета для нашоломного прицілу.', { turn: 2.2, off: 1.3, aa: 1 }),
  adarter: W('A-Darter', 'ir', 'to', 1, 6400, 900, 155, 9, 89, ['aam', 2.98, 0.166, 0.18], 'Wide-angle heat seeker.', 'Vidvinklig värmesökare.', 'Теплова ракета із широким кутом огляду.', { turn: 2.2, off: 1.25, aa: 1 }),
  python: W('Python-5', 'ir', 'to', 1, 6800, 960, 165, 9, 105, ['aam', 3.1, 0.16, 0.26], 'Heat seeker that also locks on after launch.', 'Värmesökare som även låser efter avfyrning.', 'Теплова ракета, що захоплює ціль і після пуску.', { turn: 2.1, off: 1.4, aa: 1 }),
  // guided against ground and sea
  mav: W('AGM-65 Maverick (Rb 75)', 'tv', 'oi', 1, 9000, 420, 460, 10, 210, ['agm', 2.49, 0.305], 'Television-guided anti-tank missile.', 'TV-styrd pansarvärnsrobot.', 'Протитанкова ракета з телевізійним наведенням.'),
  brimstone: W('Brimstone', 'mmw', 'oib', 3, 10500, 480, 330, 7, 150, ['tri', 1.8, 0.178], 'Three small missiles on a rack, one for each tank.', 'Tre små robotar på en balk, en per stridsvagn.', 'Три малі ракети на одній балці, по одній на танк.'),
  spear: W('SPEAR 3', 'mmw', 'ib', 4, 17000, 340, 260, 9, 400, ['quad', 1.8, 0.18], 'Four small cruise missiles with radar seekers.', 'Fyra små kryssningsrobotar med radarmålsökare.', 'Чотири малі крилаті ракети з радарним наведенням.', { only: 'e' }),
  harm: W('AGM-88 HARM', 'arm', 'oi', 1, 19000, 900, 380, 18, 360, ['aam', 4.1, 0.254, 0.55], 'Homes on enemy radars.', 'Söker sig till fiendens radar.', 'Наводиться на ворожі радари.', { rad: 1 }),
  rbs15: W('RBS 15 Gungnir', 'ship', 'oi', 1, 30000, 290, 1500, 26, 650, ['ash', 4.35, 0.5], 'Swedish anti-ship missile that skims the waves.', 'Svensk sjömålsrobot som följer vågtopparna.', 'Шведська протикорабельна ракета, що летить над самими хвилями.'),
  taurus: W('Taurus KEPD 350', 'cruise', 'ib', 1, 42000, 290, 2200, 30, 1400, ['taurus', 5.1, 1.08], 'Stealthy cruise missile that opens bunkers and bridges.', 'Smygande kryssningsrobot som öppnar bunkrar och broar.', 'Малопомітна крилата ракета проти бункерів і мостів.'),
  storm: W('Storm Shadow', 'cruise', 'i', 1, 38000, 300, 2000, 30, 1300, ['taurus', 5.1, 0.8], 'Long-range cruise missile with a two-stage warhead.', 'Kryssningsrobot med lång räckvidd och tvåstegsladdning.', 'Далекобійна крилата ракета з двоступеневою бойовою частиною.'),
  // bombs
  m71: W('Bomb m/71 120 kg', 'dumb', 'oib', 4, 0, 0, 220, 30, 480, ['mbomb', 1.9, 0.21, 4], 'Swedish fragmentation bombs, four on a rack.', 'Svenska minbomber, fyra på en balk.', 'Шведські фугасні бомби, чотири на балці.'),
  mk82: W('Mk 82', 'dumb', 'oib', 2, 0, 0, 340, 36, 460, ['mbomb', 2.2, 0.273, 2], '227 kg bombs, two on a rack.', 'Bomber på 227 kg, två på en balk.', 'Бомби по 227 кг, дві на балці.'),
  mk83: W('Mk 83', 'dumb', 'oib', 1, 0, 0, 620, 46, 460, ['bomb', 3.0, 0.357], '460 kg bomb.', 'Bomb på 460 kg.', 'Бомба на 460 кг.'),
  mk84: W('Mk 84', 'dumb', 'ib', 1, 0, 0, 1200, 62, 925, ['bomb', 3.28, 0.458], '925 kg bomb. Do not fly low.', 'Bomb på 925 kg. Flyg inte lågt.', 'Бомба на 925 кг. Не летіть низько.'),
  gbu12: W('GBU-12 Paveway II', 'laser', 'oib', 1, 9500, 0, 420, 32, 230, ['lgb', 3.3, 0.273], 'Laser-guided 227 kg bomb.', 'Laserstyrd bomb på 227 kg.', 'Бомба на 227 кг з лазерним наведенням.'),
  gbu49: W('GBU-49 Enhanced Paveway', 'laser', 'oib', 1, 10500, 0, 440, 32, 235, ['lgb', 3.3, 0.273], 'Laser and satellite guidance, works in cloud.', 'Styrs med laser och satellit, fungerar i moln.', 'Лазерне та супутникове наведення, працює крізь хмари.'),
  gbu10: W('GBU-10 Paveway II', 'laser', 'ib', 1, 9500, 0, 1350, 55, 945, ['lgb', 4.3, 0.46], 'Laser-guided 925 kg bomb for bridges.', 'Laserstyrd bomb på 925 kg för broar.', 'Бомба на 925 кг з лазерним наведенням, для мостів.'),
  gbu38: W('GBU-38 JDAM', 'gps', 'oib', 1, 11500, 0, 430, 32, 253, ['jdam', 2.4, 0.273], 'Satellite-guided. For things that stand still.', 'Satellitstyrd. För mål som står stilla.', 'Супутникове наведення. Для нерухомих цілей.'),
  gbu31: W('GBU-31 JDAM', 'gps', 'ib', 1, 11500, 0, 1300, 55, 960, ['jdam', 3.9, 0.46], 'Satellite-guided 925 kg bomb.', 'Satellitstyrd bomb på 925 kg.', 'Бомба на 925 кг із супутниковим наведенням.'),
  sdb: W('GBU-39 SDB', 'gps', 'ib', 4, 19000, 0, 300, 16, 460, ['quad', 1.8, 0.19], 'Four small glide bombs with folding wings.', 'Fyra små glidbomber med utfällbara vingar.', 'Чотири малі планерні бомби з розкладними крилами.'),
  sb: W('GBU-53 StormBreaker', 'mmw', 'ib', 4, 17000, 260, 300, 14, 470, ['quad', 1.76, 0.18], 'Four glide bombs that also hit moving targets.', 'Fyra glidbomber som även träffar rörliga mål.', 'Чотири планерні бомби, що влучають і в рухомі цілі.', { only: 'e', glide: 1 }),
  hammer: W('AASM Hammer', 'laser', 'oib', 1, 14500, 0, 460, 32, 340, ['jdam', 3.1, 0.3], 'Rocket-boosted guided bomb.', 'Raketdriven styrd bomb.', 'Керована бомба з ракетним прискорювачем.'),
  // area weapons, mines
  bk90: W('BK 90 Mjölner', 'cluster', 'i', 1, 8500, 0, 95, 15, 600, ['disp', 3.5, 0.63], 'Gliding dispenser that throws small charges over a parking area.', 'Glidande bombkapsel som strör småladdningar över ett uppställningsområde.', 'Планерна касета, що розсипає малі заряди над стоянкою.', { n2: 34, spread: 130, glide: 1 }),
  cbu87: W('CBU-87', 'cluster', 'oib', 1, 0, 0, 62, 11, 430, ['bomb', 2.33, 0.4], 'Opens in the air and covers a column.', 'Öppnar sig i luften och täcker en kolonn.', 'Розкривається в повітрі й накриває колону.', { n2: 30, spread: 85 }),
  minepod: W('Mine capsule m/90', 'mine', 'ib', 1, 0, 0, 420, 7, 600, ['disp', 3.2, 0.7], 'Lays 24 anti-vehicle mines across the road.', 'Lägger 24 fordonsminor tvärs över vägen.', 'Кладе 24 протитранспортні міни впоперек дороги.', { n2: 24, spread: 150 }),
  seamine: W('Naval mine capsule', 'seamine', 'ib', 1, 0, 0, 1400, 24, 700, ['smine', 2.6, 0.53], 'Six bottom mines on parachutes for a harbour mouth.', 'Sex bottenminor i fallskärm för en hamninfart.', 'Шість донних мін на парашутах для входу в гавань.', { n2: 6, spread: 150 }),
  // rockets and guns
  arak: W('ARAK m/70 135 mm', 'rkt', 'oib', 6, 5200, 720, 210, 14, 400, ['rpod', 2.9, 0.5, 6], 'Six heavy rockets. Swedish classic.', 'Sex tunga raketer. Svensk klassiker.', 'Шість важких реактивних снарядів. Шведська класика.'),
  hydra: W('Hydra 70', 'rkt', 'oib', 19, 4500, 700, 85, 10, 260, ['rpod', 1.7, 0.4, 19], 'Nineteen 70 mm rockets.', 'Nitton raketer på 70 mm.', 'Дев’ятнадцять реактивних снарядів калібру 70 мм.'),
  apkws: W('APKWS II', 'grkt', 'oib', 7, 6200, 690, 110, 7, 160, ['rpod', 2.0, 0.25, 7], 'Laser-guided 70 mm rockets. Cheap medicine against drones.', 'Laserstyrda 70 mm-raketer. Billig medicin mot drönare.', 'Снаряди калібру 70 мм з лазерним наведенням. Дешеві ліки від дронів.', { turn: 1.4, any: 1 }),
  gunpod: W('27 mm gun pod', 'gun', 'b', 1, 2200, 1025, 0, 0, 300, ['gpod', 4.0, 0.36], 'Extra gun with 150 rounds. The two-seaters have no gun of their own.', 'Extra kanon med 150 skott. De tvåsitsiga saknar egen kanon.', 'Додаткова гармата зі 150 снарядами. Двомісні літаки не мають власної.', { rounds: 150 }),
  gunpod30: W('30 mm gun pod m/55', 'gun', 'oi', 1, 2000, 800, 0, 0, 360, ['gpod', 3.9, 0.45], 'Old and heavy, 150 rounds.', 'Gammal och tung, 150 skott.', 'Стара й важка, 150 снарядів.', { rounds: 150 }),
  // pods, decoys and fuel
  litening: W('Litening III', 'pod', 'p', 1, 0, 0, 0, 0, 200, ['tpod', 2.2, 0.406], 'Camera and laser. Locks ground targets earlier and from farther away.', 'Kamera och laser. Låser markmål tidigare och längre bort.', 'Камера й лазер. Захоплює наземні цілі раніше та здалеку.', { fx: 'laser' }),
  recon: W('Reconnaissance pod SPK 39', 'pod', 'pb', 1, 0, 0, 0, 0, 1100, ['rpodx', 4.1, 0.6], 'Sees hidden vehicles and shares them on the datalink.', 'Ser dolda fordon och delar dem på datalänken.', 'Бачить приховану техніку й передає її каналом даних.', { fx: 'recon' }),
  arexis: W('Arexis EA pod', 'pod', 'ib', 1, 0, 0, 0, 0, 480, ['jpod', 4.1, 0.5], 'Escort jammer. Blinds the radars ahead of you, for yourself and everyone behind you.', 'Eskortstörare. Bländar radarstationerna framför dig, för dig och alla bakom dig.', 'Станція завад для супроводу. Засліплює радари попереду для вас і всіх, хто летить позаду.', { fx: 'ea' }),
  jammer: W('Jammer pod EAJP', 'pod', 'pob', 1, 0, 0, 0, 0, 350, ['jpod', 3.4, 0.4], 'Enemy radars need much longer to lock.', 'Fiendens radar behöver mycket längre tid för att låsa.', 'Ворожим радарам потрібно значно більше часу на захоплення.', { fx: 'jam' }),
  ladm: W('LADM decoy missile', 'decoy', 'oi', 2, 24000, 280, 0, 0, 160, ['mbomb', 2.4, 0.2, 2], 'Looks like a fighter on radar. Fire it ahead and follow.', 'Ser ut som ett jaktplan på radar. Skjut den framåt och följ efter.', 'На радарі схожа на винищувач. Пустіть її вперед і летіть слідом.'),
  tank11: W('Drop tank 1100 l', 'tank', 'ib', 1, 0, 0, 0, 0, 950, ['tank', 5.4, 0.7], 'More time over the target. Drag until dropped.', 'Mer tid över målet. Luftmotstånd tills den fälls.', 'Більше часу над ціллю. Гальмує, доки не скинете.', { fuel: 0.45 }),
  tank4: W('Drop tank 450 l', 'tank', 'oi', 1, 0, 0, 0, 0, 420, ['tank', 4.2, 0.48], 'A little more fuel.', 'Lite mer bränsle.', 'Трохи більше пального.', { fuel: 0.2 }),
};
export const SLOTS = ['tip', 'outer', 'inner', 'belly', 'pod'];
export const SLOT_KEY = { tip: 't', outer: 'o', inner: 'i', belly: 'b', pod: 'p' };
// how many stations of a kind each airframe has
export const stationsOf = (e) => ({ tip: 2, outer: 2, inner: 2, belly: e ? 2 : 1, pod: 1 });
export const VARIANTS = {
  C: { frame: 'gripenC', e: 0, two: 0, max: 5300, fuel: 0.82, thrust: 1, radar: 17000, gun: 120, flares: 60, cruise: 0 }, D: { frame: 'gripenD', e: 0, two: 1, max: 5000, fuel: 0.74, thrust: 1, radar: 17000, gun: 0, flares: 60, crew: 1 },
  E: { frame: 'gripenE', e: 1, two: 0, max: 7200, fuel: 1, thrust: 1.2, radar: 25000, gun: 120, flares: 90, irst: 1 }, F: { frame: 'gripenF', e: 1, two: 1, max: 6900, fuel: 0.95, thrust: 1.2, radar: 25000, gun: 0, flares: 90, irst: 1, crew: 1 },
};
export const fits = (id, slot, v) => { const w = ARMS[id]; return !!w && w.at.includes(SLOT_KEY[slot]) && (w.only !== 'e' || !!VARIANTS[v].e); };
export const optionsFor = (slot, v) => Object.keys(ARMS).filter((k) => fits(k, slot, v));
export function massOf(load, v) { const n = stationsOf(VARIANTS[v].e); return SLOTS.reduce((s, k) => s + (load[k] ? ARMS[load[k]].kg * n[k] : 0), 0); }
// Ready-made loads, chosen by what the mission is about.
export const PRESETS = {
  cap: { tip: 'iris', outer: 'meteor', inner: 'meteor', belly: 'meteor', pod: '' }, cap2: { tip: 'iris', outer: 'amraam', inner: 'amraam', belly: 'tank11', pod: '' }, police: { tip: 'iris', outer: 'amraam', inner: 'tank11', belly: 'tank11', pod: 'litening' },
  drone: { tip: 'iris', outer: 'apkws', inner: 'apkws', belly: 'gunpod', pod: 'litening' }, tank: { tip: 'iris', outer: 'brimstone', inner: 'brimstone', belly: 'cbu87', pod: 'litening' }, cas: { tip: 'iris', outer: 'mav', inner: 'gbu12', belly: 'gbu49', pod: 'litening' },
  rockets: { tip: 'iris', outer: 'arak', inner: 'arak', belly: 'mk82', pod: 'litening' }, strike: { tip: 'iris', outer: 'gbu49', inner: 'gbu10', belly: 'gbu12', pod: 'litening' }, sead: { tip: 'iris', outer: 'harm', inner: 'harm', belly: 'gbu38', pod: 'jammer' },
  ship: { tip: 'iris', outer: 'rbs15', inner: 'rbs15', belly: 'meteor', pod: '' }, deep: { tip: 'iris', outer: 'meteor', inner: 'taurus', belly: 'tank11', pod: 'jammer' }, area: { tip: 'iris', outer: 'brimstone', inner: 'bk90', belly: 'cbu87', pod: 'litening' },
  mines: { tip: 'iris', outer: 'rbs15', inner: 'seamine', belly: 'seamine', pod: 'jammer' }, road: { tip: 'iris', outer: 'brimstone', inner: 'minepod', belly: 'cbu87', pod: 'litening' }, swing: { tip: 'iris', outer: 'meteor', inner: 'gbu49', belly: 'gbu12', pod: 'litening' },
  escort: { tip: 'iris', outer: 'harm', inner: 'arexis', belly: 'gbu38', pod: 'jammer' }, school: { tip: 'iris', outer: 'amraam', inner: 'gbu12', belly: 'mk82', pod: 'litening' },
};
// a load that fits the aircraft: E-only stores are replaced on a C/D
export function legal(load, v) { const o = {}; for (const s of SLOTS) { const id = load[s]; o[s] = id && fits(id, s, v) ? id : id === 'spear' || id === 'sb' ? (s === 'inner' ? 'brimstone' : 'gbu12') : ''; } if (!VARIANTS[v].gun && !Object.values(o).some((k) => k.startsWith('gunpod')) && o.belly !== 'gunpod' && load.belly && ARMS[load.belly]?.g === 'dumb') o.belly = 'gunpod'; return o; }

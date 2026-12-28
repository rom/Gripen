// Everything that is said on the radio. key: [speaker, [English], [Swedish]].
// tools/voices.py turns every line into a sound file: assets/voice/<lang>/<key>-<n>.mp3
// and the game plays the file while the same text is shown as a subtitle.
//
// Speakers: lead wingman, aew controller in the radar aircraft, jtac soldier on the
// ground, base tower and staff, tank crew of the tanker, warn the aircraft's own
// voice, me the pilot.
import { CAMPAIGNS, MISSIONS } from './missions.js';

const N = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], S = ['ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv'];
export const LINES = {
  // the start of the sortie
  hello: ['aew', ['Good to see you up here. The datalink is live, we share the picture with you.', 'Radar contact. Your link is up. We see far, you hit hard.', 'We have you on the screen. All contacts are on your map.'], ['Bra att se er här uppe. Datalänken är igång, vi delar lägesbilden.', 'Radarkontakt. Länken är uppe. Vi ser långt, ni slår hårt.', 'Vi har er på skärmen. Alla kontakter finns på er karta.']],
  helloWing: ['lead', ['On your wing. Lead the way.', 'I have you in sight. Closing up.', 'Two is in position. Ready when you are.'], ['På din vinge. Led vägen.', 'Jag har dig i sikte. Går upp tätt.', 'Tvåan är på plats. Klar när du är klar.']],
  helloTroops: ['jtac', ['Good to hear your engine. We are in the smoke down here.', 'We need you now. They keep coming.'], ['Skönt att höra motorn. Vi ligger i röken här nere.', 'Vi behöver er nu. De kommer hela tiden.']],
  takeoff: ['base', ['Runway is yours. Cleared for take-off. Good hunting.', 'Wind calm, cleared for take-off. Come back in one piece.'], ['Banan är er. Klart för start. God jakt.', 'Vindstilla, klart för start. Kom hem hel.']],
  airborne: ['base', ['Airborne. Gear up and turn on course.'], ['I luften. Fäll in stället och sväng till kurs.']],
  // contacts, joined with a type and a clock position
  contact: ['aew', ['New contact.', 'Contact.', 'Hostile on the screen.'], ['Ny kontakt.', 'Kontakt.', 'Fiende på skärmen.']],
  wave: ['aew', ['More of them coming in.', 'New group, inbound.', 'Second wave on the scope.'], ['Fler är på väg in.', 'Ny grupp, på väg mot er.', 'Andra vågen syns på skärmen.']],
  waveL: ['lead', ['More of them. Heads up.', 'New group on the way.'], ['Fler på väg. Se upp.', 'Ny grupp på ingående.']],
  close: ['lead', ['He is close. Turn hard.', 'Merge. Watch your six.'], ['Han är nära. Sväng hårt.', 'Vi möter dem. Håll koll bakåt.']],
  aewDanger: ['aew', ['They are coming for us. We need help here.', 'Fighters closing on our position. Get them off us.'], ['De är på väg mot oss. Vi behöver hjälp.', 'Jaktplan närmar sig oss. Ta bort dem.']],
  // our own calls
  fox2: ['me', ['Fox two.'], ['Robot, robot. IR.']], fox3: ['me', ['Fox three.'], ['Robot iväg. Radar.']], fox1: ['me', ['Fox one.'], ['Robot iväg. Håller radar.']], rifle: ['me', ['Rifle.'], ['Attackrobot iväg.']], bruiser: ['me', ['Bruiser away.'], ['Sjömålsrobot iväg.']], magnum: ['me', ['Magnum.'], ['Signalsökare iväg.']], long: ['me', ['Greyhound away.'], ['Kryssningsrobot iväg.']], pickle: ['me', ['Bombs away.', 'Weapon away.'], ['Bomber fällda.', 'Vapen fällt.']], mines: ['me', ['Mines away.'], ['Minor fällda.']], rockets: ['me', ['Rockets away.'], ['Raketer iväg.']],
  // results
  killAir: ['lead', ['Splash one!', 'Good kill, he is going down.', 'Beautiful shot.', 'Scratch one.'], ['Nedskjuten!', 'Träff, han går ner.', 'Vackert skott.', 'Där rök en.']],
  killGround: ['jtac', ['Good hit. Good hit.', 'Target destroyed.', 'That one is burning.', 'Right on top of it.'], ['Bra träff. Bra träff.', 'Målet är förstört.', 'Den brinner.', 'Mitt i prick.']],
  killShip: ['aew', ['Direct hit. She is going down.', 'The ship is burning from bow to stern.'], ['Fullträff. Hon sjunker.', 'Fartyget brinner från för till akter.']],
  killWing: ['lead', ['Got one!', 'Splash, one hostile down.'], ['Jag tog en!', 'Nedskjuten, en fiende mindre.']],
  wingLost: ['aew', ['We have lost your wingman. Parachute in sight.'], ['Vi har förlorat din rotetvåa. Fallskärm i sikte.']],
  wingFire: ['lead', ['Fox three.', 'Missile away.'], ['Robot iväg.', 'Skjuter.']],
  loss: ['jtac', ['We are taking losses down here!', 'We lost a vehicle. Hurry!'], ['Vi har förluster här nere!', 'Vi förlorade ett fordon. Skynda er!']],
  press: ['jtac', ['They are almost on top of us!', 'We cannot hold much longer!'], ['De är nästan över oss!', 'Vi håller inte länge till!']],
  through: ['jtac', ['One got through!', 'They are past us. Stop the next one!'], ['En kom igenom!', 'De är förbi oss. Stoppa nästa!']],
  ff: ['jtac', ['Cease fire! Those are ours!'], ['Eld upphör! Det är våra!']],
  civil: ['base', ['Check your targets. Those are civilians.'], ['Kontrollera målen. Det är civila.']],
  goal: ['aew', ['Objective complete.', 'That part is done. Next one.'], ['Målet är uppnått.', 'Den delen är klar. Nästa.']],
  goalB: ['base', ['Good work. Next objective.', 'Confirmed. Continue.'], ['Bra jobbat. Nästa mål.', 'Bekräftat. Fortsätt.']],
  won: ['aew', ['Mission complete. Outstanding work. Come home.', 'That is all of them. You did it. Head home.'], ['Uppdraget är slutfört. Enastående. Kom hem.', 'Det var alla. Ni klarade det. Sväng hem.']],
  wonB: ['base', ['Mission complete. Outstanding work. Coffee is on.', 'We saw it all. Well flown. Come home.'], ['Uppdraget är slutfört. Enastående. Kaffet är på.', 'Vi såg alltihop. Bra fluget. Kom hem.']],
  lost: ['base', ['Break off. The mission has failed. Come home.'], ['Bryt. Uppdraget har misslyckats. Kom hem.']],
  down: ['aew', ['He is out! Good parachute. Rescue is on the way.'], ['Piloten är ute! Bra skärm. Räddningen är på väg.']],
  // wing orders
  oCover: ['lead', ['Covering you.'], ['Jag täcker dig.']], oAttack: ['lead', ['Attacking your target.'], ['Anfaller ditt mål.']], oHome: ['lead', ['Back in formation.'], ['Tillbaka i formation.']], oNone: ['lead', ['I have nothing to shoot at. Mark a target.'], ['Jag har inget att skjuta på. Markera ett mål.']],
  // refuelling
  tankHello: ['tank', ['Tanker here. Baskets are out on both wings. Pick one and come in slowly.'], ['Tanker här. Korgarna är ute på båda vingarna. Välj en och kom in sakta.']],
  tankClose: ['tank', ['Looking good. A little closer.', 'Steady. Small corrections.'], ['Ser bra ut. Lite närmare.', 'Stadigt. Små korrigeringar.']],
  tankOn: ['tank', ['Contact. Fuel is flowing.'], ['Kontakt. Bränslet flödar.']], tankOff: ['tank', ['Disconnect. Back off and try again.'], ['Tappad kontakt. Backa och försök igen.']], tankFull: ['tank', ['Tanks are full. Safe flight.'], ['Tankarna är fulla. Lycka till.']],
  // identification and airspace
  ident: ['aew', ['We copy the identification. Pictures received.'], ['Vi har identifieringen. Bilderna är mottagna.']], identWing: ['lead', ['Hold it there. Close enough to read the number.'], ['Håll läget. Så nära att numret går att läsa.']],
  // aircraft and fuel
  rearmed: ['base', ['Fuelled and armed. You are good to go.'], ['Tankad och laddad. Klar att starta.']], landHere: ['base', ['You are cleared to land. Straight in.', 'Runway is clear. Welcome home.'], ['Klart att landa. Rakt in.', 'Banan är fri. Välkommen hem.']], touchdown: ['base', ['Nice landing. Brake and hold.'], ['Snygg landning. Bromsa och håll.']], empty: ['lead', ['You are out of weapons. Land at base and rearm.'], ['Du har slut på vapen. Landa på basen och ladda om.']],
  scud: ['aew', ['Launch! A missile has left its ramp.'], ['Avfyrning! En robot har lämnat rampen.']], sead: ['aew', ['Search radar active. Stay low.'], ['Spaningsradar aktiv. Håll er lågt.']],
  // the aircraft's own voice
  wMissile: ['warn', ['Missile.', 'Missile, missile.'], ['Robot.', 'Robot, robot.']], wPull: ['warn', ['Pull up.'], ['Dra upp.']], wAlt: ['warn', ['Altitude.'], ['Höjd.']], wFuel: ['warn', ['Fuel low.'], ['Lite bränsle.']], wBingo: ['warn', ['Bingo fuel.'], ['Bränsle för hemfärd.']], wEng: ['warn', ['Engine damage.'], ['Motorskada.']], wFcs: ['warn', ['Flight controls damaged.'], ['Styrsystemet är skadat.']], wLeak: ['warn', ['Fuel leak.'], ['Bränsleläckage.']], wRadar: ['warn', ['Radar failure.'], ['Radarfel.']], wEject: ['warn', ['Eject. Eject.'], ['Skjut ut dig. Skjut ut dig.']], wFlares: ['warn', ['Flares low.'], ['Lite facklor.']], wGun: ['warn', ['Gun empty.'], ['Kanonen är tom.']], wLock: ['warn', ['Lock.'], ['Låst.']], wStall: ['warn', ['Speed.'], ['Fart.']],
  // the instructor at the flight school
  s1a: ['base', ['Welcome to the Gripen. Full throttle, and pull gently when the speed passes two hundred and fifty.'], ['Välkommen till Gripen. Full gas, och dra lugnt när farten passerar tvåhundrafemtio.']], s1b: ['base', ['Nicely done. Gear up, and follow the purple marker to the range.'], ['Snyggt. Fäll in stället och följ den lila markören till skjutfältet.']], s1c: ['base', ['There are the old hulls. Pick a target, wait for the lock, and fire.'], ['Där är de gamla vraken. Välj mål, vänta på låsning och skjut.']], s1d: ['base', ['Now the drone. Choose a missile for air targets and turn towards it.'], ['Nu drönaren. Välj en jaktrobot och sväng mot den.']], s1e: ['base', ['Well shot. Home to base. Gear down, follow the path symbol onto the runway.'], ['Bra skjutet. Hem till basen. Fäll ut stället och lägg fartvektorn på banan.']],
  s2a: ['base', ['The tanker is ahead. Get behind it, same speed, and extend the probe.'], ['Tankflygplanet ligger framför dig. Gå in bakom, samma fart, och fäll ut sonden.']], s2b: ['base', ['Look at the basket, not at the tanker. Two metres a second is plenty.'], ['Titta på korgen, inte på planet. Två meter i sekunden räcker gott.']], s3a: ['base', ['This is a road, seventeen metres wide. Full throttle and stay on the line.'], ['Det här är en väg, sjutton meter bred. Full gas och håll dig på linjen.']], s3b: ['base', ['Turn back and line up with the road. Eleven degrees alpha, and do not flare.'], ['Sväng tillbaka och lägg dig i linje med vägen. Elva graders anfallsvinkel, och plana inte ut.']],
  // spoken in the films
  f_brief: ['base', ['You have the plan. You have the aircraft. Bring everybody home.', 'They think we are asleep. Show them.', 'No speeches today. Fly well.'], ['Ni har planen. Ni har flygplanen. Ta hem alla.', 'De tror att vi sover. Visa dem.', 'Inga tal i dag. Flyg väl.']], f_aew: ['aew', ['We are on station. Everything that moves is on the link.', 'Radar is up. The sky is not empty tonight.'], ['Vi är på plats. Allt som rör sig finns på länken.', 'Radarn är igång. Himlen är inte tom i natt.']], f_jtac: ['jtac', ['They are on the road, and they are not stopping.', 'We can hear the tracks from here. Tell the pilots to hurry.'], ['De är på vägen, och de stannar inte.', 'Vi hör larvbanden härifrån. Säg åt piloterna att skynda sig.']],
  f_crew: ['tank', ['Pins are out, she is ready. Have a good one.', 'Fuelled, armed and polished. Do not scratch her.'], ['Säkringarna är ute, hon är klar. Ha en fin tur.', 'Tankad, laddad och putsad. Repa henne inte.']], f_pilot: ['me', ['Visor down. Let us go to work.', 'Systems green. Let us go.'], ['Visiret ner. Nu går vi till jobbet.', 'Allt grönt. Nu åker vi.']], f_home: ['me', ['Job done. Heading home.', 'All of us are going home. That is a good day.'], ['Jobbet är klart. Vi går hem.', 'Alla åker hem. Det är en bra dag.']], f_thanks: ['jtac', ['Thank you, Gripen. We owe you a beer.', 'It is quiet here now. Thank you.'], ['Tack, Gripen. Vi är skyldiga dig en öl.', 'Det är tyst här nu. Tack.']],
  intro1: ['aew', ['North of the Baltic, small roads end in the forest. Some of them are runways.'], ['Norr om Östersjön slutar små vägar i skogen. Några av dem är startbanor.']], intro2: ['aew', ['One fighter, five people, ten minutes. Then she is in the air again.'], ['Ett jaktplan, fem personer, tio minuter. Sedan är hon i luften igen.']], intro3: ['aew', ['She sees what the others see. She strikes where no one expects it.'], ['Hon ser det de andra ser. Hon slår till där ingen väntar sig det.']], intro4: ['aew', ['Half lion, half eagle. Gripen.'], ['Hälften lejon, hälften örn. Gripen.']],
};
// parts for contact calls
const T = { su25: ['Su twenty-five', 'Su tjugofem'], su27: ['Su twenty-seven', 'Su tjugosju'], su35: ['Su thirty-five', 'Su trettiofem'], su57: ['Su fifty-seven', 'Su femtiosju'], su34: ['Su thirty-four', 'Su trettiofyra'], mig29: ['MiG twenty-nine', 'Mig tjugonio'], mig35: ['MiG thirty-five', 'Mig trettiofem'], mig31: ['MiG thirty-one', 'Mig trettioett'], tu95: ['Bear bomber', 'Bombplan, Tu nittiofem'], tu160: ['Blackjack bomber', 'Bombplan, Tu etthundrasextio'], a50: ['Radar aircraft', 'Radarspaningsplan'], shahed: ['Attack drones', 'Attackdrönare'], orlan: ['Reconnaissance drone', 'Spaningsdrönare'], hunter: ['Stealth drone', 'Smygdrönare'], kh: ['Cruise missiles', 'Kryssningsrobotar'], mi8: ['Helicopter', 'Helikopter'], ka52: ['Attack helicopter', 'Attackhelikopter'], sam: ['Missile battery', 'Luftvärnsrobotar'], lsam: ['Long-range missile battery', 'Långräckviddigt luftvärn'], zsu: ['Anti-aircraft gun', 'Luftvärnskanon'], corvette: ['Corvette', 'Korvett'], frigate: ['Frigate', 'Fregatt'], landing: ['Landing ship', 'Landstigningsfartyg'], t72: ['Tanks', 'Stridsvagnar'] };
export const TYPES = T;
for (const [k, v] of Object.entries(T)) LINES['u_' + k] = ['aew', [v[0] + '.'], [v[1] + '.']];
for (let i = 1; i <= 12; i++) LINES['h_' + i] = ['aew', [`${N[i - 1]} o'clock.`], [`Klockan ${S[i - 1]}.`]];
// the briefing officer reads every mission text
export function allLines() { const o = { ...LINES }; for (const m of MISSIONS) o['b_' + m.id] = ['base', [m.brief[0]], [m.brief[1]]]; for (const [k, c] of Object.entries(CAMPAIGNS)) o['c_' + k] = ['base', [c.text[0]], [c.text[1]]]; return o; }

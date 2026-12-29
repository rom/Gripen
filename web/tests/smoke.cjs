// Browser smoke test: node web/tests/smoke.cjs bin/gripen
// Starts its own server on a free port, with its own data directory.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const bin = path.resolve(process.argv[2] || 'bin/gripen');
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'gripen-test-'));
const only = process.argv[3], part = (n) => !only || only === n; // one part: score, menus, phone or fly
let failed = 0;
const check = (name, ok, more = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${more}`); if (!ok) failed++; };
const freePort = () => new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
const KEY = 'gripen.settings.v1';
const ready = (p) => p.waitForFunction(() => window.gripen?.back3d && !gripen.busy && gripen.screen === 'home', null, { timeout: 60000 });

(async () => {
  const port = await freePort(), url = `http://127.0.0.1:${port}/#debug`;
  const srv = spawn(bin, ['-port', port, '-data-dir', data, '-unlock-all'], { stdio: ['ignore', 'ignore', 'inherit'] });
  // one browser per job: pages of the same site would share, and block, one process
  const open = [], launch = async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}) }); open.push(b); return b; };
  const page = async (b, o, set) => { const c = await b.newContext(o), p = await c.newPage(); p.bad = []; p.on('pageerror', (e) => p.bad.push(e.message)); p.on('console', (m) => m.type() === 'error' && p.bad.push(m.text())); await p.addInitScript(([k, s]) => localStorage.getItem(k) || localStorage.setItem(k, JSON.stringify(s)), [KEY, { quality: 'low', films: false, ...set }]); for (let i = 0; ; i++) try { await p.goto(url, { waitUntil: 'commit' }); break; } catch (e) { if (i > 20) throw e; await new Promise((r) => setTimeout(r, 200)); } return p; };

  const menus = async (b) => {
    const p = await page(b, { viewport: { width: 1280, height: 720 }, locale: 'en-US' }); await ready(p);
    check('menu', (await p.locator('.menu').innerText()).includes('FLY'));
    await p.locator('#flags button').nth(1).click(); await p.waitForTimeout(400);
    check('swedish by flag', (await p.locator('.menu').innerText()).includes('FLYG'));
    check('language is kept', await p.evaluate((k) => JSON.parse(localStorage[k]).lang === 'sv', KEY));
    for (const s of ['select', 'free', 'editor', 'top', 'help', 'settings', 'hangar']) { await p.evaluate((n) => gripen.go(n), s); await p.waitForTimeout(250); check(`screen ${s}`, await p.locator('#ui .panel h2').first().isVisible()); }
    await p.evaluate(() => gripen.go('home')); await p.locator('#flags button').nth(2).click(); await p.waitForFunction(() => /ЛЕТІТИ/i.test(document.querySelector('.menu')?.innerText), null, { timeout: 15000 }).catch(() => {});
    check('ukrainian by flag', (await p.locator('.menu').innerText()).toUpperCase().includes('ЛЕТІТИ') && await p.evaluate(() => document.fonts.check('600 20px Saira', 'Їжак')));
    for (const s of ['select', 'free', 'editor', 'top', 'help', 'settings', 'hangar']) { await p.evaluate((n) => gripen.go(n), s); await p.waitForTimeout(250); check(`ukrainian screen ${s}`, /[А-ЯІЇЄҐа-яіїєґ]{3}/.test(await p.locator('#ui .panel h2').first().innerText())); }
    // the mission editor: place, save, share, open again, fly
    const ed = await p.evaluate(async () => {
      const M = await import('/js/game/custom.js'), wait = (ms) => new Promise((r) => setTimeout(r, ms)), Q = (s) => document.querySelector(s); gripen.stage.render = () => {}; gripen.go('editor'); await wait(1500);
      const c = Q('.editor canvas'), key = (code) => c.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true })); [...document.querySelectorAll('.editor .map button')].pop().click(); key('ArrowUp'); key('Enter'); for (let i = 0; i < 9; i++) key('ArrowRight'); key('Enter'); const placed = document.querySelectorAll('.editor .dot').length;
      const bar = document.querySelectorAll('.bar .btn'); bar[1].click(); const saved = JSON.parse(localStorage['gripen.missions.v1'] || '[]'); bar[0].click(); const text = Q('.share').value, plan = M.cleanPlan(JSON.parse(text)), m = M.planMission(plan);
      const junk = [null, 1, 'x', [], {}, { v: 1, groups: 'x' }, { v: 2, groups: [] }].every((x) => M.cleanPlan(x) === null), evil = M.cleanPlan({ v: 1, id: '../x', name: 'a'.repeat(999), c: '__proto__', seed: 1e9, sky: 5, load: {}, start: 'x', from: ['a', null], wings: 'toString', groups: [{ u: 'constructor', side: 'e' }, { u: 't72', side: '__proto__' }, { u: 't72', side: 'e', n: 1e9, x: Infinity, z: 'b', t: -5, job: 'x', to: [1] }] });
      const tame = evil && evil.groups.length === 1 && evil.groups[0].n === 12 && evil.groups[0].x === 0 && evil.name.length === 48 && /^m/.test(evil.id) && evil.c === 'gotland', all = M.PLACE_IDS.length === 21 && M.PLACE_IDS.every((k) => M.PLACES[k].length === 3 && M.PLACES[k].every(Boolean));
      const before = JSON.stringify(localStorage['gripen.progress.v1'] || ''); bar[2].click(); for (let i = 0; i < 300 && (gripen.screen !== 'brief' || gripen.busy); i++) await wait(100); const brief = gripen.screen === 'brief' && gripen.game.battle.units.length >= 2; await gripen.leave('editor'); await wait(300);
      return { placed, saved: saved.length, goals: m.goals.map((g) => g.k).join(), junk, tame, all, brief, back: document.querySelectorAll('.editor .dot').length, kept: before === JSON.stringify(localStorage['gripen.progress.v1'] || '') };
    });
    check('mission editor', ed.placed === 2 && ed.saved === 1 && ed.goals === 'kill' && ed.brief && ed.back === 2 && ed.kept, JSON.stringify(ed)); check('foreign missions are checked', ed.junk && ed.tame && ed.all);
    // every list of texts has all languages, and every radio line a recording in each
    const gaps = await p.evaluate(async () => {
      const [{ CAMPAIGNS, MISSIONS }, { NAMES }, { ARMS }, { HELP }, { allLines }, { LANGS }] = await Promise.all(['game/missions', 'game/units', 'game/arms', 'ui/help', 'game/radio', 'core/i18n'].map((f) => import(`/js/${f}.js`))), n = LANGS.length, bad = [];
      const full = (at, x) => { if (!Array.isArray(x) || x.length !== n || x.some((s) => typeof s !== 'string' || !s)) bad.push(at); };
      for (const [k, c] of Object.entries(CAMPAIGNS)) for (const f of ['name', 'op', 'text']) full(`${k}.${f}`, c[f]); for (const m of MISSIONS) { full(m.id, m.title); full(m.id + '.brief', m.brief); m.goals.forEach((g, i) => full(`${m.id}.goal${i}`, g.text)); }
      for (const [k, v] of Object.entries(NAMES)) full(k, v); for (const [k, v] of Object.entries(ARMS)) full(k, v.text); HELP.forEach(([a, b], i) => { full(`help${i}`, a); full(`help${i}.html`, b); });
      const files = [], L = Object.entries(allLines()); for (const [k, v] of L) { if (v.length !== n + 1 || v.slice(1).some((x) => x.length !== v[1].length)) bad.push(k); LANGS.forEach((l, i) => v[i + 1]?.forEach((_, j) => files.push(`${l}/${k}-${j}`))); }
return { files, bad };
    }); for (const f of gaps.files) if (!fs.existsSync(path.join(__dirname, '../assets/voice', f + '.mp3'))) gaps.bad.push(f);
    check('all texts and voices in all languages', gaps.files.length > 700 && !gaps.bad.length, `${gaps.files.length} recordings ${gaps.bad.slice(0, 8).join(' ')}`);
    check('no errors in menus', !p.bad.length, p.bad.join(' | ').slice(0, 300)); await p.context().close();
  };
  const phone = async (b) => {
    for (const v of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
      const p = await page(b, { viewport: v, hasTouch: true, isMobile: true, locale: 'sv-SE' }); await ready(p); let wide = 0;
      for (const s of ['home', 'select', 'free', 'editor', 'help', 'settings']) { await p.evaluate((n) => gripen.go(n), s); await p.waitForTimeout(200); wide = Math.max(wide, await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); }
      check(`phone ${v.width}x${v.height} fits`, wide <= 0, `${wide}`); wide = 0;
      const px = await p.evaluate(async () => { const f = () => parseFloat(getComputedStyle(document.body).fontSize), a = f(); (await import('/js/core/settings.js')).save({ text: 1.75 }); return f() / a; }); check('text size setting', Math.abs(px - 1.75) < 0.02, `${px}`);
      for (const s of ['home', 'select', 'free', 'editor', 'top', 'help', 'settings', 'hangar']) { await p.evaluate((n) => gripen.go(n), s); await p.waitForTimeout(200); wide = Math.max(wide, await p.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('#ui .panel, #ui .home')].map((e) => e.scrollWidth - e.clientWidth)))); }
      check(`phone ${v.width}x${v.height} fits with the largest text`, wide <= 1, `${wide}`); await p.context().close();
    }
  };
  const fly = async (b, ids) => {
    const p = await page(b, { viewport: { width: 640, height: 360 } }); await ready(p);
    for (const id of ids) {
      const r = await p.evaluate(async (id) => {
        const { MISSIONS } = await import('/js/game/missions.js');
        gripen.busy = true; const g = await gripen.prepare(MISSIONS.find((m) => m.id === id), { diff: 'normal', demo: true }), B = g.battle, q = B.jet; gripen.stage.render = () => {}; g.begin();
        const stop = performance.now() + 9000;
        for (let i = 0; i < 30 * 45 && B.state === 'play' && performance.now() < stop; i++) g.update(1 / 30);
        return { t: B.t, shots: B.shots, ok: [q.pos.x, q.pos.y, q.pos.z, B.score, q.hdg].every(Number.isFinite), units: B.units.length };
      }, id);
      // wheels stand on the road or concrete that is drawn, not under it
      const deep = await p.evaluate(async () => {
        const { THREE } = await import('/js/gfx/common.js'), { battle: B, world: w } = gripen.game, top = w.group.children.filter((m) => m.isMesh && !m.isInstancedMesh && m.renderOrder === 1), ray = new THREE.Raycaster(); w.group.updateMatrixWorld(true); let n = 0, d = 0;
        for (const u of B.units) { if (!u.alive || !['ground'].includes(u.K.cl) || u.K.fix) continue; ray.set(new THREE.Vector3(u.x, u.y + 50, u.z), new THREE.Vector3(0, -1, 0)); const h = ray.intersectObjects(top, false)[0]; if (h) { n++; d = Math.max(d, h.point.y - u.y); } } return { n, d };
      });
      check(`mission ${id} units stand on the road`, deep.d < 0.06, JSON.stringify(deep));
      // shores need the floating point depth buffer, or the edge of the water jumps
      const depthOk = await p.evaluate(async () => {
        const st = gripen.stage, { QUALITY } = await import('/js/game/stage.js'), Q = st.Q, g = gripen.game; st.Q = { ...QUALITY.medium, aa: 4 }; st.setup(); st.render(g.scene, g.cam, null, null, 0);
        const gl = st.renderer.getContext(), ok = st.deep && st.composer.renderTarget1.depthTexture.type === 1015 && st.composer.renderTarget2.depthTexture.type === 1015, err = gl.getError(); st.Q = Q; st.setup(); return ok && !err;
      });
      check(`mission ${id} has the fine depth buffer`, depthOk);
      // the own aircraft stays still in front of the outside cameras whatever the frame rate is
      const jump = await p.evaluate(() => {
        const g = gripen.game, B = g.battle; let worst = 0; if (B.state !== 'play') return 0;
        for (const hz of [50, 60, 75, 144]) for (const view of ['chase', 'orbit']) {
          let last = null, move = null, pos = null, speed = null;
          for (let i = 0; i < 50; i++) {
            const dt = (1 + (i * 7 % 5 - 2) * 0.06) / hz; g.dc = 99; g.view = view; g.update(dt); if (B.state !== 'play') return worst; if (i < 12) { last = move = null; }
            const w = g.plane.group.position.clone(), v = w.clone().applyMatrix4(g.cam.matrixWorldInverse), m = last && v.clone().sub(last); if (m && move) worst = Math.max(worst, m.distanceTo(move));
            const s = pos && w.distanceTo(pos) / dt; if (i > 12 && speed) worst = Math.max(worst, Math.abs(s - speed) / hz); last = v; move = m; pos = w; speed = s;
          }
        }
        return worst;
      });
      check(`mission ${id} aircraft does not jump in outside views`, jump < 0.5, jump.toFixed(2) + ' m');
      // nobody in the films stands inside somebody else
      const twins = await p.evaluate(() => {
        const F = gripen.game.film, bad = []; let people = 0;
        for (const film of ['opening', 'victory']) { F.clear(); F[film]().forEach((s, i) => { s.start?.(); people = Math.max(people, F.actors.length); F.actors.forEach((a, n) => { for (const b of F.actors.slice(n + 1)) if (a.group.position.distanceTo(b.group.position) < 0.5) bad.push(`${film} ${i}`); }); }); } F.clear(); return { people, bad };
      });
      check(`mission ${id} films show nobody twice`, !twins.bad.length, JSON.stringify(twins));
      // in the films no aircraft leaps across the picture and no camera stands inside the crowns of a wood
      const cut = await p.evaluate(() => {
        const g = gripen.game, F = g.film, bad = new Set(); let step = 0, turn = 0; const dir = g.jet.pos.clone();
        for (const film of ['opening', 'victory']) {
          F.run(F[film]()); let last = new Map(), was = -1, look = null;
          for (let n = 0; F.on && n < 4000; n++) {
            const i = F.i; F.update(1 / 60); if (!F.on) break; if (F.i !== was) { was = F.i; last = new Map(); look = null; } if (i !== F.i || F.stageScene) continue;
            const c = F.cam, q = c.position, f = 0.5 / Math.tan(c.fov * Math.PI / 360), W = g.world; if (q.y < W.height(q.x, q.z) + 13 && W.wood(q.x, q.z) > 0.45) bad.add(`${film} ${i} in the wood`);
            c.getWorldDirection(dir); if (look) turn = Math.max(turn, dir.angleTo(look)); look = dir.clone();
            for (const u of [...F.props, ...g.battle.units.filter((x) => x.jet).map((x) => ({ F: 1, group: x.mesh }))]) if (u.F && u.group?.visible) { const v = u.group.position.clone().applyMatrix4(c.matrixWorldInverse); if (v.z > -1 || v.length() > 500) { last.delete(u); continue; } const x = v.x / -v.z * f, y = v.y / -v.z * f, o = last.get(u); if (o && Math.abs(x) < 1 && Math.abs(y) < 0.6) step = Math.max(step, Math.hypot(x - o[0], y - o[1])); last.set(u, [x, y]); }
          }
        } g.flying = true; return { step, turn, bad: [...bad] };
      });
      check(`mission ${id} aircraft glide through the films`, cut.step < 0.03 && cut.turn < 0.03 && !cut.bad.length, JSON.stringify(cut));
      check(`mission ${id}`, r.ok && r.units > 0 && r.t > 5, JSON.stringify(r));
    }
    check('no errors in flight', !p.bad.length, p.bad.join(' | ').slice(0, 300)); await p.context().close();
  };
  const score = async () => {
    const at = `http://127.0.0.1:${port}/api/`, { token } = await (await fetch(at + 'sortie', { method: 'POST' })).json();
    const send = () => fetch(at + 'scores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Åsa', score: 1200, difficulty: 'normal', country: 'ukraine', variant: 'E', campaign: 'suwalki', level: 1, token }) });
    check('score too soon is refused', !(await send()).ok);
    const { token: t2 } = await (await fetch(at + 'sortie', { method: 'POST' })).json(); await new Promise((r) => setTimeout(r, 11000));
    const r = await fetch(at + 'scores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Åsa', score: 1200, difficulty: 'normal', country: 'ukraine', variant: 'E', campaign: 'suwalki', level: 1, token: t2 }) });
    check('score is stored', r.status === 201); const L = (await (await fetch(at + 'scores?difficulty=all')).json()).entries; check('top 10 lists it', L?.[0]?.name === 'Åsa');
  };
  try { for (let i = 0; i < 50; i++) try { await fetch(`http://127.0.0.1:${port}/healthz`); break; } catch { await new Promise((r) => setTimeout(r, 100)); } await Promise.all([part('score') && score(), part('menus') && launch().then(menus), part('phone') && launch().then(phone), part('fly') && launch().then((b) => fly(b, ['blacksea-1', 'finland-2', 'gotland-2', 'crimea-1', 'kharkiv-4', 'aland-1']))]); } catch (e) { check('run', false, e.message.slice(0, 500)); }
  for (const b of open) await b.close(); srv.kill(); fs.rmSync(data, { recursive: true, force: true });
  console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
})();

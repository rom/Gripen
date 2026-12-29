// Interface elements that lie over the picture in flight.
import { $, h } from './dom.js';
import { t, num, pick } from '../core/i18n.js';
import { settings } from '../core/settings.js';
import { mapPage } from '../gfx/displays.js';

export class HudUI {
  constructor() { this.goals = $('#goals'); this.notes = $('#notes'); this.fd = $('#feed'); this.rd = $('#radio'); this.bn = $('#banner'); this.bm = $('#bigmap'); }
  show(g) { this.g = g; this.hide(); $('#game').hidden = false; this.sc = h('div.score', {}, '0'); this.goals.append(this.sc); this.rows = g.battle.objs.map((o) => { const e = h('div.g'); if (o.k === 'guard' || o.k === 'stop') e.classList.add('guard'); this.goals.append(e); return [o, e]; }); this.update(g); }
  hide() { $('#game').hidden = true; for (const e of [this.goals, this.notes, this.fd]) e.replaceChildren(); this.rd.className = ''; this.bn.className = ''; this.bm.hidden = true; clearTimeout(this.rt); }
  count(o) { const n = Math.max(0, o.have || 0); return o.k === 'kill' || o.k === 'ident' ? ` ${Math.min(n, o.need || o.n || 0)}/${o.need ?? o.n ?? '?'}` : o.k === 'hold' ? ` ${Math.max(0, Math.ceil(o.left ?? o.t))} s` : o.k === 'guard' ? ` ${n} (≥ ${o.need ?? o.min ?? 1})` : o.k === 'jam' ? ` ${Math.min(n, o.t)}/${o.t} s` : o.k === 'stop' ? ` ${n}/${o.max}` : o.k === 'fuel' ? ` ${n} %` : ''; }
  update(g) { const B = g.battle; this.sc.textContent = num(B.score); for (const [o, e] of this.rows) { const s = pick(o.text) + this.count(o); if (e.textContent !== s) e.textContent = s; e.classList.toggle('done', !!o.done && o.k !== 'guard' && o.k !== 'stop'); e.classList.toggle('now', o === g.goalNow); e.classList.toggle('low', (o.k === 'guard' && o.have <= o.need + 1 && o.have < (o.max0 ||= o.have)) || (o.k === 'stop' && o.have > 0 && o.have >= o.max - 1)); } if (!this.bm.hidden) this.drawBig(g); }
  add(root, e, ms, max) { root.append(e); while (root.children.length > max) root.firstChild.remove(); setTimeout(() => e.remove(), ms); }
  note(s, c = '') { this.add(this.notes, h('div.' + (c || 'n'), {}, s), 2600 + s.length * 25, 3); }
  feed(s, c = '') { this.last = h('div.' + (c || 'n'), {}, s); this.add(this.fd, this.last, 4200, 6); }
  score(n) { if (this.last?.isConnected && !this.last.querySelector('b')) this.last.append(' ', h('b', {}, (n > 0 ? '+' : '') + num(n))); }
  banner(a, b, won) { this.bn.replaceChildren(h('h2', {}, a), h('p', {}, b)); this.bn.className = 'on ' + (won ? 'won' : 'lost'); }
  radio(s, who, len) { if (!settings.subtitles) return; this.rd.querySelector('p').textContent = s; this.rd.classList.add('talk'); this.rd.dataset.who = who; clearTimeout(this.rt); this.rt = setTimeout(() => this.rd.classList.remove('talk'), len * 1000 + 700); }
  map(g) { this.bm.hidden = !this.bm.hidden; if (!this.bm.hidden) this.drawBig(g); }
  drawBig(g) { const c = this.bm; if (c.width !== 900) c.width = c.height = 900; mapPage(c.getContext('2d'), 0, 0, 900, 900, g.battle, { range: 15000, north: true, tags: g.goalTags, target: g.target }); }
}

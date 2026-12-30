import { STEP, RISE, DROP, MAX_WORDS, val, own, clean, total, count, node, pulls, level, allLevel, rest, needed, read, write } from "./balance.js";
import WORDS from "./words.js";

const OPENING = "evening3(0together3(0shift2,7vale1),6mountain3(0crane2,5picnic2))";
const PAINT = ["#c8321f", "#1f5fa8", "#e0a51b", "#2b2926", "#3f7d58"];
const $ = id => document.getElementById(id), svg = $("mobile"), panel = $("panel");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const up = s => s.toUpperCase();
const byWeight = new Map();
for (const w of WORDS) { const v = own(w); byWeight.has(v) ? byWeight.get(v).push(w) : byWeight.set(v, [w]); }

let root, sel = null, past = [], view = null, painted = 0, note = "", page = 0;

// ---- the tree ----
const each = (n, f, up = null, i = 0) => { f(n, up, i); for (const [j, m] of n.kids) each(m, f, n, j); };
const parentOf = n => { let p = null; each(root, (m, up, i) => { if (m === n) p = { up, i }; }); return p; };
const inMobile = () => { const s = new Set(); each(root, n => s.add(n.w)); return s; };

function ready(n, old) {   // give new nodes a colour and somewhere to swing from
  if (n.a === undefined) Object.assign(n, { a: old?.a ?? 0, v: 0, d: old?.d, c: old?.c ?? PAINT[painted++ % PAINT.length] });
  for (const [i, m] of n.kids) { const o = old?.kids.get(i); ready(m, o?.w === m.w ? o : null); }
}
function remember() { past.push(write(root)); if (past.length > 200) past.shift(); }
function changed() {
  ready(root);
  history.replaceState(null, "", "#" + write(root));
  draw(); say(); show(); wake();
}

// ---- where everything goes ----
const turn = (a, x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
function apart(p, q) {   // is there a line between two rotated boxes?
  for (const r of [p, q]) for (const e of [0, 1]) {
    const nx = r[e + 1][1] - r[e][1], ny = r[e][0] - r[e + 1][0];
    const span = b => { const d = b.map(([x, y]) => x * nx + y * ny); return [Math.min(...d), Math.max(...d)]; };
    const [a, b] = span(p), [c, d] = span(q);
    if (b <= c || d <= a) return true;
  }
  return false;
}
const shift = (boxes, x, y) => boxes.map(b => b.map(p => [p[0] + x, p[1] + y]));
const orders = a => a.length < 2 ? [a] : a.flatMap((x, i) => orders(a.filter((_, j) => j !== i)).map(o => [x, ...o]));
const hits = (p, q) => p.reduce((s, a) => s + q.filter(b => !apart(a, b)).length, 0);
// Boxes round every word from here down, and round every string, measured from this word's ring.
// Strings are only as long as they need to be. Of the orders to let them out in,
// take the one where the fewest strings pass behind a word, then the shortest.
function arrange(n) {
  n.t = rest(n);
  const l = (-n.k - .6) * STEP, r = (n.w.length - n.k - .4) * STEP, top = RISE - 48, low = RISE + 24;
  const me = [[l, top], [r, top], [r, low], [l, low]].map(p => turn(n.t, ...p));
  const kids = [...n.kids].map(([i, m]) => {
    const [x, y] = turn(n.t, (i - n.k) * STEP, RISE + DROP);
    return { m, x, y, ...arrange(m) };
  }).sort((a, b) => a.boxes.length - b.boxes.length);
  let best = null;
  for (const order of kids.length < 5 ? orders(kids) : [kids, [...kids].reverse()]) {
    const boxes = [me], lines = [], put = [];
    let crossed = 0;
    for (const { m, x, y, boxes: bs, lines: ls } of order) {
      let d = 22, here;
      while (hits(here = shift(bs, x, y + d), boxes) && d < 2400) d += 10;
      const mine = [[[x - 3, y], [x + 3, y], [x + 3, y + d], [x - 3, y + d]], ...shift(ls, x, y + d)];
      crossed += hits(mine, boxes.slice(1)) + hits(lines, here);
      boxes.push(...here); lines.push(...mine); put.push([m, d]);
    }
    const cost = crossed * 1000 + Math.max(...boxes.flat().map(p => p[1]));
    if (!best || cost < best.cost) best = { cost, boxes, lines, put };
  }
  for (const [m, d] of best.put) m.dt = d;
  return best;
}
function frameOf(boxes) {
  const xs = boxes.flat().map(p => p[0]), ys = boxes.flat().map(p => p[1]);
  const x0 = Math.min(...xs) - 10, x1 = Math.max(...xs) + 10, h = Math.max(...ys) + 44;
  const cw = svg.clientWidth || 800, ch = svg.clientHeight || 500;
  const s = Math.min(cw / (x1 - x0), ch / h, 1.3);
  return [(x0 + x1 - cw / s) / 2, -34, cw / s, ch / s];
}

// ---- drawing ----
const el = (tag, at, to) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in at) e.setAttribute(k, at[k]); to?.append(e); return e; };
let goal;
function draw() {
  goal = frameOf(arrange(root).boxes);
  view ??= [...goal];
  svg.replaceChildren();
  const strings = el("g", {}, svg), words = el("g", {}, svg);
  each(root, (n, _, at) => {
    n.d ??= n.dt;
    n.line = el("line", { class: "string" }, strings);
    const g = n.g = el("g", {}, words), x = i => (i - n.k) * STEP;
    el("rect", { class: "back", x: x(0) - 17, y: RISE - 43, width: (n.w.length - 1) * STEP + 34, height: 61, rx: 6 }, g);
    el("line", { class: "wire", x1: x(0), x2: x(n.w.length - 1), y1: RISE, y2: RISE }, g);
    el("line", { class: "string", x1: 0, x2: 0, y1: 0, y2: RISE - 42 }, g);
    el("circle", { class: "string", r: 3.5 }, g);
    [...n.w].forEach((c, i) => {
      const b = el("g", { class: "letter", tabindex: 0, role: "button", "aria-label": `${up(c)}, letter ${i + 1} of ${up(n.w)}` }, g);
      b.of = { n, i };
      el("rect", { class: "hit", x: x(i) - STEP / 2, y: RISE - 45, width: STEP, height: 64, rx: 5 }, b);
      if (n.kids.has(i)) el("line", { class: "string", x1: x(i), x2: x(i), y1: RISE, y2: RISE + DROP }, b);
      el("circle", { cx: x(i), cy: RISE, r: 3.1 * Math.sqrt(val(c)), fill: n.c }, b);
      el("text", { x: x(i), y: RISE - 20 }, b).textContent = up(c);
    });
  });
  mark(); place();
}
function mark() {
  for (const b of svg.querySelectorAll(".letter")) {
    const on = !!sel && b.of.n === sel.n && b.of.i === sel.i;
    b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
  }
}
function place() {
  const go = (n, x, y) => {
    n.x = x; n.y = y;
    n.g.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(n.a * 180 / Math.PI).toFixed(3)})`);
    for (const [i, m] of n.kids) {
      const [dx, dy] = turn(n.a, (i - n.k) * STEP, RISE + DROP), ax = x + dx, ay = y + dy;
      for (const [k, v] of [["x1", ax], ["y1", ay], ["x2", ax], ["y2", ay + m.d]]) m.line.setAttribute(k, v.toFixed(2));
      go(m, ax, ay + m.d);
    }
  };
  for (const [k, v] of [["x1", 0], ["y1", -4000], ["x2", 0], ["y2", 0]]) root.line.setAttribute(k, v);
  go(root, 0, 0);
  svg.setAttribute("viewBox", view.map(v => v.toFixed(2)).join(" "));
}

// ---- swaying ----
let running = 0, last = 0;
function wake() {
  if (calm.matches) {
    each(root, n => { n.a = n.t; n.v = 0; n.d = n.dt; }); view = [...goal]; place(); return;
  }
  if (!running) { last = performance.now(); running = requestAnimationFrame(tick); }
}
function tick(now) {
  let left = Math.min(.05, (now - last) / 1000), busy = false; last = now;
  const far = (a, b, e) => Math.abs(a - b) > e;
  for (; left > 0; left -= .008) {
    const dt = Math.min(left, .008), ease = 1 - Math.exp(-dt * 5);
    each(root, n => {
      const w = 6.2 / Math.sqrt(1 + n.w.length / 8);
      n.v += (-w * w * Math.sin(n.a - n.t) - 1.9 * n.v) * dt;
      n.a += n.v * dt; n.d += ((n.dt ?? 0) - n.d) * ease || 0;
      // a word that moves sideways leaves what hangs from it a little behind
      for (const [i, m] of n.kids) m.v += n.v * dt * Math.sign(n.k - i) * .8;
    });
    view = view.map((v, i) => v + (goal[i] - v) * ease);
  }
  each(root, n => { if (far(n.a, n.t, .0008) || Math.abs(n.v) > .003 || far(n.d, n.dt ?? 0, .1)) busy = true; });
  if (view.some((v, i) => far(v, goal[i], .1))) busy = true;
  if (!busy) { each(root, n => { n.a = n.t; n.v = 0; n.d = n.dt; }); view = [...goal]; }
  place();
  running = busy ? requestAnimationFrame(tick) : 0;
}

// ---- words about it ----
const list = (a, and = "and") => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + ` ${and} ` + a.at(-1);
const leans = n => { const p = pulls(n); return p.left > p.right ? "left" : "right"; };
function say() {
  const off = []; each(root, n => { if (!level(n)) off.push(n); });
  const all = count(root);
  $("state").textContent = !off.length
    ? all === 1 ? `${up(root.w)} hangs level all by itself.` : `${all === 2 ? "Both" : `All ${all}`} words hang level.`
    : off.slice(0, 3).map(n => `${up(n.w)} leans ${leans(n)}.`).join(" ") + (off.length > 3 ? ` So do ${off.length - 3} more.` : "");
  $("undo").disabled = !past.length;
}
function ideas(n, i) {
  const need = needed(n, i), used = inMobile();
  return need ? (byWeight.get(need) ?? []).filter(w => !used.has(w)) : [];
}
const make = (tag, text, to) => { const e = document.createElement(tag); if (text) e.textContent = text; to?.append(e); return e; };
const button = (text, to, f) => { const b = make("button", text, to); b.type = "button"; b.onclick = f; return b; };

// Hung from an end letter, there's nothing on the other side to hang a word from.
const stuck = n => n.w.length < 2 || (n.k > 0 && n.k < n.w.length - 1) ? ""
  : n.w.length === 2 ? `${up(n.w)} will always lean. With two letters, one side of the hook is empty.`
  : `${up(n.w)} hangs from its end, so it can't be levelled from here. Move its hook to a letter further in.`;

function show() {
  panel.replaceChildren();
  if (note) { make("p", note, panel); note = ""; }
  if (!sel) {
    let first = null; each(root, n => { if (!level(n)) first = n; });
    if (!first) { make("p", "Pick any letter to hang something from it, or to move the hook.", panel); return; }
    make("p", stuck(first) || `Pick a letter on the ${leans(first) === "left" ? "right" : "left"} side of ${up(first.w)}, the side that's up.`, panel);
    return;
  }
  const { n, i } = sel, L = up(n.w[i]), W = up(n.w), kid = n.kids.get(i), p = pulls(n);
  make("h2", `${L} in ${W}`, panel);
  const arm = Math.abs(i - n.k);
  make("p", `${L} weighs ${val(n.w[i])}. ` + (arm ? `It's ${arm} ${arm === 1 ? "step" : "steps"} from the hook, so anything here pulls ${arm === 1 ? "with just its own weight" : `with ${arm} times its weight`}.` : `${W} hangs from here, so anything added here won't tip it.`), panel);
  make("p", p.left === p.right ? `${W} is level: ${p.left} on each side.` : `${W} leans ${leans(n)}: ${p.left} on the left, ${p.right} on the right.`, panel);
  if (kid) {
    make("p", `${up(kid.w)} hangs here${kid.kids.size ? `, ${total(kid)} with everything under it` : `, weighing ${total(kid)}`}.`, panel);
  } else if (count(root) < MAX_WORDS) {
    if (stuck(n)) make("p", stuck(n), panel);
    else if (p.left !== p.right) {
      const need = needed(n, i), got = ideas(n, i);
      if (got.length) {
        make("p", `A word weighing ${need} would level it. These do, and hang level themselves:`, panel);
        const box = make("div", "", panel); box.className = "words";
        const from = page * 6 % (Math.ceil(got.length / 6) * 6);
        for (const w of got.slice(from, from + 6)) button(up(w), box, () => hang(w));
        if (got.length > 6) button("Others", box, () => { page++; show(); panel.focus({ preventScroll: true }); });
      } else {
        const good = [...n.w].map((c, j) => j).filter(j => !n.kids.has(j) && ideas(n, j).length);
        make("p", (need ? `A word weighing ${need} would level it, but I don't have one to offer. ` : "No single word hung here would level it. ")
          + (good.length ? `The ${list(good.map(j => up(n.w[j])), "or")} would work.` : "Try typing one that gets it closer."), panel);
      }
    }
    const f = make("form", "", panel), d = make("div", "", f), l = make("label", `Hang your own word from the ${L}`, d), t = make("input", "", d);
    l.htmlFor = t.id = "hangword"; t.maxLength = 40; t.autocomplete = "off"; t.spellcheck = false; t.setAttribute("autocapitalize", "off");
    make("button", "Hang", f);
    f.onsubmit = e => { e.preventDefault(); const w = clean(t.value); if (w) hang(w); else { t.value = ""; t.placeholder = "letters a to z"; t.focus(); } };
  } else make("p", `That's ${MAX_WORDS} words, which is as many as this ceiling holds.`, panel);
  const act = make("div", "", panel); act.className = "do";
  if (kid) button(`Take ${up(kid.w)} down`, act, () => { remember(); n.kids.delete(i); page = 0; changed(); panel.focus({ preventScroll: true }); });
  if (arm) button(`Hang ${W} from this ${L} instead`, act, () => { remember(); n.k = i; page = 0; changed(); panel.focus({ preventScroll: true }); });
  if (n !== root) button(`Take ${W} down`, act, () => { remember(); const at = parentOf(n); at.up.kids.delete(at.i); sel = { n: at.up, i: at.i }; page = 0; changed(); panel.focus({ preventScroll: true }); });
}

// ---- doing things ----
function hang(w) {
  remember();
  sel.n.kids.set(sel.i, node(w)); page = 0;
  changed(); panel.focus({ preventScroll: true });
}
function pickLetter(t, key) {
  const b = t.closest?.(".letter"); if (!b) return;
  sel = b.of; page = 0; mark(); show();
  if (key) (panel.querySelector(".words button, input") ?? panel).focus();
}
svg.addEventListener("click", e => pickLetter(e.target));
svg.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickLetter(e.target, true); } });
$("start").addEventListener("submit", e => {
  e.preventDefault();
  const w = clean($("word").value);
  if (!w) { $("word").value = ""; $("word").placeholder = "letters a to z"; $("word").focus(); return; }
  remember(); root = node(w); sel = null; $("word").value = "";
  changed(); panel.focus({ preventScroll: true });
});
$("undo").onclick = () => {
  const s = past.pop(); if (!s) return;
  const old = root; root = read(s); sel = null; ready(root, old.w === root.w ? old : null);
  changed(); if ($("undo").disabled) panel.focus({ preventScroll: true });
};
$("copy").onclick = async () => {
  try { await navigator.clipboard.writeText(location.href); $("copy").textContent = "Copied"; }
  catch { $("copy").textContent = "The link is in the address bar"; }
  setTimeout(() => { $("copy").textContent = "Copy a link to this mobile"; }, 2500);
};
const fromLink = () => read(decodeURIComponent(location.hash.slice(1)).toLowerCase());
addEventListener("hashchange", () => { const n = fromLink(); if (!n) return; remember(); root = n; sel = null; changed(); });
new ResizeObserver(() => { if (root) { goal = frameOf(arrange(root).boxes); wake(); } }).observe(svg);

let asked = null; try { asked = fromLink(); } catch {}
root = asked ?? read(OPENING);
ready(root);
if (asked) changed(); else { draw(); say(); show(); wake(); }

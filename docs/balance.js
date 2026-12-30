// The sums. A word is a rigid row of letters, one step apart, a = 1 up to z = 26.
// A node is { w, k, kids }: the word, the index of the letter it hangs from,
// and what hangs from it, as a Map from letter index to node.

export const MAX_LETTERS = 16, MAX_WORDS = 40;
export const STEP = 36;   // between letters
export const RISE = 54;   // from the wire up to the ring the word swings on
export const DROP = 18;   // from the wire down to where a string is tied

export const val = c => c.charCodeAt(0) - 96;
export const own = w => [...w].reduce((s, c) => s + val(c), 0);
export const clean = s => s.normalize("NFD").toLowerCase().replace(/[^a-z]/g, "").slice(0, MAX_LETTERS);

export const total = n => [...n.kids.values()].reduce((s, m) => s + total(m), own(n.w));
export const count = n => [...n.kids.values()].reduce((s, m) => s + count(m), 1);

// The letter nearest the word's own centre of weight.
export function bestHook(w) {
  const at = [...w].reduce((s, c, i) => s + i * val(c), 0) / own(w);
  return Math.round(at);
}
export const node = (w, k = bestHook(w)) => ({ w, k, kids: new Map() });

// Pull on each side of the hook: weight times steps away.
export function pulls(n) {
  let left = 0, right = 0;
  const add = (i, m) => { if (i < n.k) left += m * (n.k - i); else right += m * (i - n.k); };
  [...n.w].forEach((c, i) => add(i, val(c)));
  for (const [i, m] of n.kids) add(i, total(m));
  return { left, right };
}
export const level = n => { const p = pulls(n); return p.left === p.right; };
export const allLevel = n => level(n) && [...n.kids.values()].every(allLevel);

// Where it comes to rest: the centre of weight straight under the ring. Positive is right side down.
export function rest(n) {
  let x = 0, y = 0;
  [...n.w].forEach((c, i) => { x += val(c) * (i - n.k) * STEP; y += val(c) * RISE; });
  for (const [i, m] of n.kids) { const t = total(m); x += t * (i - n.k) * STEP; y += t * (RISE + DROP); }
  return Math.atan2(x, y);
}

// What a word hung at letter i would have to weigh to level n. Null if nothing would.
export function needed(n, i) {
  const { left, right } = pulls(n), over = right - left, arm = n.k - i;
  if (!over || !arm || Math.sign(over) !== Math.sign(arm) || over % arm) return null;
  return over / arm;
}

// heron2(0crane1,4goose2) and back again. Anything malformed gives null.
export function write(n) {
  const kids = [...n.kids].sort((a, b) => a[0] - b[0]).map(([i, m]) => i + write(m));
  return n.w + n.k + (kids.length ? `(${kids.join(",")})` : "");
}
export function read(s) {
  let p = 0, made = 0;
  const take = re => { re.lastIndex = p; const m = re.exec(s); if (!m) throw 0; p = re.lastIndex; return m[0]; };
  const one = () => {
    if (++made > MAX_WORDS) throw 0;
    const w = take(/[a-z]+/y), k = +take(/\d{1,2}/y);
    if (w.length > MAX_LETTERS || k >= w.length) throw 0;
    const n = node(w, k);
    if (s[p] === "(") {
      do {
        p++;
        const i = +take(/\d{1,2}/y);
        if (i >= w.length || n.kids.has(i)) throw 0;
        n.kids.set(i, one());
      } while (s[p] === ",");
      if (s[p++] !== ")") throw 0;
    }
    return n;
  };
  try { const n = one(); return p === s.length ? n : null; } catch { return null; }
}

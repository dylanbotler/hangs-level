// PLAYWRIGHT=/path/to/playwright/index.mjs node make/play.mjs URL DIR
import { rmSync, mkdirSync } from "node:fs";
import { node, own, level, allLevel, needed, pulls, read, write, total, MAX_WORDS } from "../docs/balance.js";
import words from "../docs/words.js";
const { chromium } = await import(process.env.PLAYWRIGHT);
const [url, dir] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
let bad = 0; const ok = (what, t) => { if (!t) bad++; console.log(t ? "  ok " : "FAIL ", what); };

ok("two letters never level", [0, 1].every(k => { const n = node("ox"); n.k = k; return !level(n); }));
ok("every suggestion hangs level", words.length > 800 && words.every(w => level(node(w))));
const h = node("heron"); // 8 5 18 15 14 from the R: 16+5 left, 15+28 right
ok("heron pulls 21 and 43", pulls(h).left === 21 && pulls(h).right === 43 && needed(h, 0) === 11 && needed(h, 1) === 22 && needed(h, 4) === null);
const deep = "evening3(0together3(0shift2,7vale1),6mountain3(0crane2,5picnic2))";
ok("opening is level, and survives writing", allLevel(read(deep)) && write(read(deep)) === deep);
ok("bad links are refused", ["", "heron", "heron9", "heron2(", "heron2(0crane2", "heron2(0crane2,0crane2)", "heron2(7crane2)", "heron2)", "<b>2", "a0(0".repeat(60) + "a0" + ")".repeat(60)].every(s => read(s) === null));

const b = await chromium.launch(), slips = [];
for (const [name, width, height, calm] of [["wide", 1280, 720], ["phone", 390, 780], ["calm", 1000, 640, true]]) {
  console.log(name);
  const p = await b.newPage({ viewport: { width, height }, reducedMotion: calm ? "reduce" : "no-preference" });
  p.on("pageerror", e => slips.push(e.message)); p.on("console", m => { if (m.type() === "error") slips.push(m.text()); });
  let k = 0; const shot = () => p.screenshot({ path: `${dir}/${name}-${++k}.png`, fullPage: name === "phone" });
  const said = () => p.textContent("#state"), hash = async () => (await p.evaluate(() => location.hash)).slice(1);
  const letter = (w, i) => p.locator(`.letter[aria-label$="letter ${i + 1} of ${w.toUpperCase()}"]`).click();
  await p.goto(url); await p.waitForTimeout(600);
  ok("opens level: " + await said(), (await said()).includes("All 7")); await shot();
  await p.fill("#word", "Zoë-Marigold"); await p.click("#start button"); await p.waitForTimeout(3500);
  ok("takes a name: " + await said(), (await hash()).startsWith("zoemarigold")); await shot();
  // Level it the way a visitor would, using the letters and buttons on the page.
  for (let i = 0; i < 11 && !(await said()).includes("level"); i++) {
    await letter("zoemarigold", i);
    const s = p.locator(".words button").first();
    if (await s.count()) { if (!k || k < 3) await shot(); await s.click(); }
  }
  await p.waitForTimeout(3000);
  ok("levelled: " + await said() + " " + await hash(), allLevel(read(await hash()))); await shot();
  // Then unsettle it by hanging a leaning word under the lower one.
  const low = (await hash()).match(/\(\d+([a-z]+)/)[1];
  await letter(low, 0); await p.fill("#hangword", "zigzag"); await p.press("#hangword", "Enter"); await p.waitForTimeout(3500);
  ok("unsettled: " + await said(), !allLevel(read(await hash()))); await shot();
  const drawn = await p.evaluate(() => [...document.querySelectorAll(".letter")].length);
  ok("a letter drawn for every letter", drawn === (await hash()).replace(/[^a-z]/g, "").length);
  const wide = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth); ok("fits the width", wide);
  await p.click("#undo"); await p.waitForTimeout(100); ok("undo", allLevel(read(await hash())));
  const link = p.url(), q = await b.newPage(); await q.goto(link); await q.waitForTimeout(200);
  ok("a link opens the same mobile", (await q.textContent("#state")) === await said()); await q.close();
  await p.focus(".letter"); await p.keyboard.press("Enter"); await p.keyboard.type("moth");
  ok("Enter on a letter leads into the panel", await p.evaluate(() => document.querySelector("#panel").contains(document.activeElement)));
  await p.close();
}
ok("no errors on the page" + slips.join("; "), !slips.length);
await b.close(); console.log(bad ? bad + " FAILED" : "all fine");

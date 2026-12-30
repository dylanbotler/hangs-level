// node make/words.mjs enable1.txt count_1w.txt > docs/words.js
// Words of ENABLE that balance on one of their own letters, commonest first.
import { readFileSync } from "node:fs";
import { bestHook, level, node } from "../docs/balance.js";
const [list, counts] = process.argv.slice(2).map(f => readFileSync(f, "utf8").trim().split(/\r?\n/));
const often = new Map(counts.map(l => { const [w, c] = l.split("\t"); return [w, +c]; }));
// Words I'd rather not suggest, in rot13 so they aren't sitting here in the open.
const skip = new Set("ahqr onor gvg shpxrq frkrf cvffrq enpvfg fhvpvqrf fynhtugre gng pevccyvat wrexvat yvovqvany nobegvat cvaxb turggbrf nyovabf nzchgrr qvfrnfrf qvnorgvp snrpny cynpragny vasnepgvba pevccyvat cnc wnpxnffrf fbpvnyvfgf gurbpenpl nagntbavmr juvgraref fhoyvathny nobegvba npar qrrz znssvn cnaglubfr".split(" "));
const slur = /^(avttre|snttbg|xvxr|fcvp|puvax|tbbx|jbt|jbc|qntb|sntf?|pbba|qnexl|qnexvr|cnxv|lvq|fcvx|fcvpx|ubaxl|ubaxvr|ergneq|genaal|furral|furravr|cvpnavaal|wvtnobb|funavat)(f|rf|vrf)?$/;
const rot13 = s => s.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97));
const out = list.filter(w => w.length > 2 && w.length < 11 && often.has(w) && level(node(w)))
  .filter(w => !slur.test(rot13(w)) && !skip.has(rot13(w)))
  .sort((a, b) => often.get(b) - often.get(a));
console.log(`// Made by make/words.mjs. Each of these balances on one of its own letters.\nexport default "${out.join(" ")}".split(" ");`);

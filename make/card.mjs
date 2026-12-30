// node make/card.mjs http://localhost:8123/ docs/card.png
const { chromium } = await import(process.env.PLAYWRIGHT ?? "playwright");
const [url, out] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: "reduce" });
await page.goto(url);
await page.addStyleTag({ content: `
  form, aside, footer, header p { display: none !important; }
  body { margin: 0; padding: 0; max-width: none; }
  header { position: absolute; left: 70px; top: 60px; }
  h1 { font-size: 92px; line-height: .95; width: 300px; margin: 0; }
  main { display: block; margin: 0; }
  #stage { position: absolute; left: 430px; top: 0; width: 740px; height: 630px; }
  svg { height: 610px !important; max-height: none !important; }` });
await page.waitForTimeout(3000);
await page.screenshot({ path: out });
await browser.close();

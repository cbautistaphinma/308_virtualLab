// Makes an editable .pptx (with speaker notes) of every deck in apps-script/Slides.gs. Needs Google Chrome and python-pptx.
// Run: node tools/slides/export.mjs [module]   → ../Slides/ITE 308 - Module 1.pptx (outside the public repo)
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {openLab, server} from './lab.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = join(here, '../../../Slides');
const only = process.argv[2];
const tmp = mkdtempSync(join(tmpdir(), 'cite-slides-'));
mkdirSync(out, {recursive: true});
const lab = await openLab({width: 1400, height: 900});
try {
  await lab.size(1400, 900, 2);
  for (const [subject, decks] of Object.entries(server.SLIDES_)) for (const [n, deck] of Object.entries(decks)) {
    if (only && only !== n) continue;
    const slides = JSON.parse(JSON.stringify(deck));
    for (const [i, s] of slides.entries()) {
      if (!s.visual) continue;
      // the diagram alone, on its last step (or `shot`), without captions and buttons
      await lab.js(`(()=>{const d=diagram(${JSON.stringify(s.visual)},'slide');d.id='shot';d.style.cssText='width:1000px;padding:12px;background:#fff';document.body.replaceChildren(d);
        const next=d.querySelector('[aria-label="Next step"]');for(let k=1;k<${s.shot || 99}&&!next.disabled;k++)next.click();
        d.querySelector('.dg-ctl').remove();d.querySelector('.dg-cap').remove()})()`);
      await lab.sleep(2200);
      s.image = join(tmp, n + '-' + i + '.png');
      await lab.shot(s.image, '#shot');
    }
    const json = join(tmp, n + '.json'), file = join(out, `${subject} - Module ${n}.pptx`);
    if (existsSync(file)) console.log('Replacing ' + file);
    writeFileSync(json, JSON.stringify({label: `${subject} · Module ${n}`, slides}));
    execFileSync('python3', [join(here, 'make_pptx.py'), json, file], {stdio: 'inherit'});
  }
} finally { await lab.close(); rmSync(tmp, {recursive: true, force: true}); }

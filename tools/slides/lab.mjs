// Runs the real lab page in headless Chrome with a mock backend (no Google sign-in, no sheet). Used to export and check slides.
import {spawn} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import vm from 'node:vm';

const APP = new URL('../../apps-script/', import.meta.url);
const read = f => readFileSync(new URL(f, APP), 'utf8');
export const server = vm.createContext({});
vm.runInContext(read('Code.gs') + '\n' + read('Labs.gs') + '\n' + read('Slides.gs') +
  '\n;this.SLIDES_=SLIDES_;this.LABS_=LABS_;this.COURSES_=COURSES_;this.WEIGHTS_=WEIGHTS_;this.COMPONENTS_=COMPONENTS_;', server);

const sleep = ms => new Promise(r => setTimeout(r, ms));

/** rpc(name, args): answers google.script.run calls from Node (return undefined to use the built-in mock).
 * role 'teacher' or 'student'; on = {'ITE 308|1': true} for decks open to students. */
export async function openLab({role = 'teacher', on = {}, width = 1280, height = 800, rpc} = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'cite-lab-'));
  const courses = Object.keys(server.COURSES_).map(s => server.courseOutline_(s));
  const common = {weights: server.WEIGHTS_, componentNames: server.COMPONENTS_, passing: 80, courses};
  const assignments = server.LABS_.filter(l => l.module === 1).map(l => ({subject: l.subject, labId: l.id, open: true, due: ''}));
  const labs = server.LABS_.map(l => server.labSummary_(l));
  if (role === 'student') courses.forEach(c => c.modules.forEach(m => { if (!on[c.subject + '|' + m.n]) m.slides = 0; }));
  const boot = role === 'teacher'
    ? {...common, user: {role, name: 'Sample Teacher', email: 'teacher@example.com'}, labs, subjects: [{name: 'ITE 308', count: 40}], assignments, media: {}, keyCounts: {}, slidesOn: on, sheetUrl: '#'}
    : {...common, user: {role, name: 'Sample Student', email: 'student@example.com', subjects: ['ITE 308']}, grades: {}, checkin: [],
      labs: labs.filter(l => l.subject === 'ITE 308' && l.module === 1).map(l => ({...l, assignment: {open: true, due: ''}, sub: null}))};
  const decks = {};
  for (const [s, mods] of Object.entries(server.SLIDES_)) for (const n of Object.keys(mods)) {
    try { decks[s + '|' + n] = server.deckFor_(role === 'teacher' ? {role} : {role, subjects: ['ITE 308']}, s, Number(n), on); } catch (e) { decks[s + '|' + n] = {error: e.message}; }
  }
  const mock = `<script>window.__errors=[];addEventListener('error',e=>__errors.push(e.message));addEventListener('unhandledrejection',e=>__errors.push(String(e.reason&&e.reason.message||e.reason)));
    window.__calls=[];let __n=0;const __wait={};window.__reply=(id,v,err,local)=>{const [ok,bad,k,a]=__wait[id];delete __wait[id];if(local){try{v=(__srv[k]||(()=>({})))(...a)}catch(e){err=e.message}}err?bad&&bad(new Error(err)):ok&&ok(v)};const __decks=${JSON.stringify(decks).replace(/</g, '\\u003c')};const __on=${JSON.stringify(on)};
    const __srv={getSlides:(s,n)=>{const d=__decks[s+'|'+n];if(d.error)throw new Error(d.error);return d},setSlides:(s,n,v)=>{__on[s+'|'+n]=v;return {...__on}},
      getLive:()=>({people:[],students:[],queue:[],labs:[],session:null,sessions:[]}),getBootstrap:()=>BOOT,getStudentView:()=>{throw new Error('mock')},openLab:()=>{throw new Error('mock')},ping:()=>({checkin:[]})};
    const __run=(ok,bad)=>new Proxy({},{get:(_,k)=>k==='withSuccessHandler'?f=>__run(f,bad):k==='withFailureHandler'?f=>__run(ok,f):(...a)=>{__calls.push([k,...a]);
      if(window.__rpc){const id=++__n;__wait[id]=[ok,bad,k,a];__rpc(JSON.stringify([id,k,a]));return}
      setTimeout(()=>{let v;try{v=(__srv[k]||(()=>({})))(...a)}catch(e){bad&&bad(e);return}ok&&ok(JSON.parse(JSON.stringify(v)))},60)}});
    window.google={script:{run:__run()}};</script>`;
  const html = read('Index.html').replace('<body>', () => '<body>' + mock).replace('<?!= boot ?>', () => JSON.stringify(boot).replace(/</g, '\\u003c'))
    .replace(/<\?!= include_\('(\w+)'\) \?>/g, (_, f) => read(f + '.html'));
  const file = join(dir, 'lab.html');
  writeFileSync(file, html);
  const port = 9500 + Math.floor(Math.random() * 400);
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=' + port,
    '--user-data-dir=' + join(dir, 'chrome'), '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank'], {stdio: 'ignore'});
  let ws, id = 0;
  for (let i = 0; i < 80 && !ws; i++) {
    try { const p = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); } catch { /* starting */ }
    if (!ws) await sleep(250);
  }
  if (!ws) throw new Error('Chrome did not start.');
  if (ws.readyState !== 1) await new Promise(r => { ws.onopen = r; });
  const pending = new Map();
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.method === 'Runtime.bindingCalled') onCall(d.params.payload); if (pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { pending.set(++id, r); ws.send(JSON.stringify({id, method, params})); });
  const onCall = payload => {
    const [n, name, args] = JSON.parse(payload);
    let v, err = '';
    try { v = rpc(name, args); } catch (e) { err = e.message; }
    setTimeout(() => send('Runtime.evaluate', {expression: `__reply(${n},${JSON.stringify(v === undefined ? null : v)},${JSON.stringify(err)},${v === undefined && !err})`}), 120);
  };
  const size = (w, h, scale = 1) => send('Emulation.setDeviceMetricsOverride', {width: w, height: h, deviceScaleFactor: scale, mobile: false});
  const js = async expression => {
    const r = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true, userGesture: true});
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'Page error');
    return r.result.result.value;
  };
  const shot = async (path, sel) => {
    const clip = sel ? await js(`(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1}})()`) : undefined;
    writeFileSync(path, Buffer.from((await send('Page.captureScreenshot', {format: 'png', clip, captureBeyondViewport: Boolean(sel)})).result.data, 'base64'));
  };
  const click = async (x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', {type, x, y, button: 'left', clickCount: 1}); await sleep(600); };
  const key = async k => { await send('Input.dispatchKeyEvent', {type: 'keyDown', key: k}); await send('Input.dispatchKeyEvent', {type: 'keyUp', key: k}); await sleep(80); };
  await size(width, height);
  await send('Page.enable');
  if (rpc) { await send('Runtime.enable'); await send('Runtime.addBinding', {name: '__rpc'}); }
  await send('Page.navigate', {url: 'file://' + file});
  await sleep(2500);
  return {file, js, shot, key, click, size, sleep, close: async () => { const gone = new Promise(r => chrome.once('exit', r)); chrome.kill(); await gone; rmSync(dir, {recursive: true, force: true, maxRetries: 5}); }};
}

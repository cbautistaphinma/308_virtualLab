// Lesson demo videos: narrated (Kokoro voice), step banner + word-timed subtitles burned in, plus an .srt.
// Usage: node tools/lesson-video/make.mjs <script.mjs> <out dir>
// The script module exports {title, url, scenes:[{say, step?, card?, act?: async c => {}}]}.
// Needs: Google Chrome, ffmpeg, and the Kokoro venv from the Vervant ad studio (voice engine reused from that skill).
import { spawn, execFileSync } from 'node:child_process'
import { writeFileSync, readFileSync, mkdirSync, existsSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const SCRIPT = resolve(process.argv[2]), OUT = resolve(process.argv[3])
const spec = (await import(pathToFileURL(SCRIPT).href)).default
const PY = homedir() + '/Vervant-Ad-Studio/.venv/bin/python'
const TTS = homedir() + '/.claude/skills/vervant-ad-video/engine/tts.py'
const VOICE = spec.voice || 'af_bella', SPEED = spec.speed || 1.0
const W = 1600, H = 900, DSF = 1.2               // filmed at 1920x1080
const sleep = ms => new Promise(r => setTimeout(r, ms))
mkdirSync(OUT + '/voice', { recursive: true })

// ---------- 1. narration (cached: only changed lines are re-voiced) ----------
const lines = {}, cacheFile = OUT + '/voice/cache.json'
const cache = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {}
spec.scenes.forEach((s, i) => { const k = 's' + String(i + 1).padStart(2, '0'); if (cache[k] !== s.say + VOICE + SPEED) lines[k] = s.say })
if (Object.keys(lines).length) {
  writeFileSync(OUT + '/voice/_todo.json', JSON.stringify(lines))
  execFileSync(PY, [TTS, OUT + '/voice/_todo.json', OUT + '/voice', VOICE, String(SPEED), resolve(SCRIPT, '../say.json')], {
    stdio: 'inherit', env: { ...process.env, ESPEAK_DATA_PATH: '/opt/homebrew/share/espeak-ng-data', PHONEMIZER_ESPEAK_LIBRARY: '/opt/homebrew/lib/libespeak-ng.dylib' } })
  for (const k in lines) cache[k] = lines[k] + VOICE + SPEED
  writeFileSync(cacheFile, JSON.stringify(cache))
}
const dur = f => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString())
const scenes = spec.scenes.map((s, i) => {
  const k = 's' + String(i + 1).padStart(2, '0')
  return { ...s, key: k, wav: `${OUT}/voice/${k}.wav`, words: JSON.parse(readFileSync(`${OUT}/voice/${k}.words.json`, 'utf8')), audio: dur(`${OUT}/voice/${k}.wav`) }
})
// subtitle chunks: up to ~8 words, break after sentence punctuation
for (const s of scenes) {
  const chunks = []; let cur = null
  for (const [t, a, b] of s.words) {
    if (!cur || cur.w.length >= 8 || (/[.!?;:]$/.test(cur.w.at(-1)) && cur.w.length >= 3)) { cur = { w: [], a }; chunks.push(cur) }
    cur.w.push(t); cur.b = b
  }
  s.chunks = chunks.map((c, i) => ({ text: c.w.join(' ').replace(/ ([,.!?;:])/g, '$1'), a: c.a, b: chunks[i + 1] ? chunks[i + 1].a : c.b + 0.4 }))
}

// ---------- 2. film ----------
const port = 9400 + Math.floor(Math.random() * 80)
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=' + port,
  '--user-data-dir=' + OUT + '/.chrome', '--hide-scrollbars', '--force-color-profile=srgb', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' })
let ws, id = 0; const pending = new Map(); let rec = null
for (let i = 0; i < 80 && !ws; i++) { try { const t = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const p = t.find(x => x.type === 'page'); if (p) ws = new WebSocket(p.webSocketDebuggerUrl) } catch {} await sleep(250) }
if (ws.readyState !== 1) await new Promise(r => ws.onopen = r)
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
ws.onmessage = m => {
  const d = JSON.parse(m.data)
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); return }
  if (d.method === 'Page.screencastFrame') {
    send('Page.screencastFrameAck', { sessionId: d.params.sessionId })
    if (rec) { rec.n++; const f = `${rec.dir}/${String(rec.n).padStart(5, '0')}.jpg`; writeFileSync(f, Buffer.from(d.params.data, 'base64')); rec.frames.push([d.params.metadata.timestamp, f]) }
  }
}
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) console.log('JS error:', r.result.exceptionDetails.exception?.description || expr); return r.result?.result?.value }
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DSF, mobile: false })
await send('Page.enable')
await send('Page.navigate', { url: spec.url }); await sleep(3500)

const UI = `(() => { if (window.__ui) return; window.__ui = 1
  const st = document.createElement('style'); st.textContent = \`
  #__cur{position:fixed;left:900px;top:520px;width:26px;height:30px;z-index:2147483647;pointer-events:none;transition:left .8s cubic-bezier(.3,.7,.2,1),top .8s cubic-bezier(.3,.7,.2,1)}
  #__cur svg{filter:drop-shadow(0 3px 4px rgba(0,0,0,.35))}
  .__pulse{position:fixed;z-index:2147483646;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(22,163,74,.4);pointer-events:none;animation:__p .6s ease-out forwards}
  @keyframes __p{from{transform:scale(.3);opacity:1}to{transform:scale(1.7);opacity:0}}
  .__ring{outline:3px solid #16a34a!important;outline-offset:4px;border-radius:8px}
  #__step{position:fixed;top:14px;left:50%;transform:translate(-50%,-8px);z-index:2147483640;background:#09090b;color:#fafafa;font:600 17px Geist,system-ui,sans-serif;
    padding:9px 18px 9px 10px;border-radius:999px;display:flex;gap:10px;align-items:center;box-shadow:0 8px 24px rgba(0,0,0,.25);opacity:0;transition:opacity .35s,transform .35s;max-width:90vw}
  #__step.on{opacity:1;transform:translate(-50%,0)}
  #__step b{background:#dbf489;color:#09090b;border-radius:999px;padding:3px 10px;font-size:13px;letter-spacing:.04em;text-transform:uppercase}
  #__sub{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:2147483640;max-width:76vw;text-align:center;
    background:rgba(9,9,11,.82);color:#fff;font:500 21px/1.35 Geist,system-ui,sans-serif;padding:8px 16px;border-radius:8px;opacity:0;transition:opacity .2s}
  #__sub.on{opacity:1}
  #__card{position:fixed;inset:0;z-index:2147483645;background:#09090b;color:#fafafa;display:flex;flex-direction:column;justify-content:center;padding:0 9vw;gap:14px;
    font-family:Geist,system-ui,sans-serif;opacity:0;pointer-events:none;transition:opacity .5s}
  #__card.on{opacity:1}
  #__card small{color:#dbf489;font:600 16px Geist Mono,monospace;letter-spacing:.06em;text-transform:uppercase}
  #__card h1{font-size:52px;line-height:1.1;margin:0;letter-spacing:-.02em;max-width:1200px}
  #__card p{font-size:22px;color:#a1a1aa;margin:0;max-width:1100px}\`
  document.head.appendChild(st)
  const mk = (id, html) => { const e = document.createElement('div'); e.id = id; e.innerHTML = html || ''; document.body.appendChild(e); return e }
  mk('__cur', '<svg width="26" height="30" viewBox="0 0 26 30"><path d="M2 2 L2 24 L8 18 L12 28 L16 26 L12 16 L21 16 Z" fill="#fff" stroke="#18232b" stroke-width="2" stroke-linejoin="round"/></svg>')
  mk('__step'); mk('__sub'); mk('__card')
  window.__el = t => typeof t !== 'string' ? t : t.startsWith('css:') ? document.querySelector(t.slice(4))
    : [...document.querySelectorAll('button,a,h1,h2,h3,strong,span,label,li,summary,p,td,th')].filter(e => e.offsetParent && (e.innerText || '').trim().startsWith(t)).sort((a, b) => a.innerText.length - b.innerText.length)[0]
  window.__pt = (e, dx, dy) => { const r = e.getBoundingClientRect(); return [r.left + (dx == null ? Math.min(r.width / 2, 60) : dx), r.top + (dy == null ? Math.min(r.height / 2, 20) : dy)] }
  window.__move = (t, dx, dy) => { const e = __el(t); if (!e) return false; const [x, y] = __pt(e, dx, dy); const c = document.getElementById('__cur'); c.style.left = x + 'px'; c.style.top = y + 'px'; return true }
  window.__ring = t => { const e = __el(t); if (!e) return false; e.classList.add('__ring'); setTimeout(() => e.classList.remove('__ring'), 1800); return true }
  window.__click = t => { const e = __el(t); if (!e) return false; const [x, y] = __pt(e); const p = document.createElement('div'); p.className = '__pulse'; p.style.left = x + 'px'; p.style.top = y + 'px'; document.body.appendChild(p); setTimeout(() => p.remove(), 700); e.click(); return true }
  window.__step = (label, text) => { const s = document.getElementById('__step'); if (!text) { s.classList.remove('on'); return }
    s.innerHTML = ''; const b = document.createElement('b'); b.textContent = label; s.append(b, document.createTextNode(text)); s.classList.add('on') }
  window.__card = c => { const e = document.getElementById('__card'); if (!c) { e.classList.remove('on'); return } e.innerHTML = '';
    for (const [tag, txt] of [['small', c.kicker], ['h1', c.title], ['p', c.sub]]) if (txt) { const x = document.createElement(tag); x.textContent = txt; e.appendChild(x) } e.classList.add('on') }
  window.__subs = chunks => { const s = document.getElementById('__sub'); (window.__subT || []).forEach(clearTimeout); window.__subT = []
    chunks.forEach(c => { window.__subT.push(setTimeout(() => { s.textContent = c.text; s.classList.add('on') }, c.a * 1000)) })
    const end = chunks.length ? chunks[chunks.length - 1].b : 0; window.__subT.push(setTimeout(() => s.classList.remove('on'), end * 1000)) }
})()`
await ev(UI)

const J = JSON.stringify
const c = {
  sleep, ev,
  move: (t, dx, dy) => ev(`__move(${J(t)}, ${J(dx)}, ${J(dy)})`).then(r => { if (!r) console.log('  not found:', t) }),
  ring: t => ev(`__ring(${J(t)})`),
  click: async t => { await c.move(t); await sleep(850); return ev(`__click(${J(t)})`) },
  caret: (after, file) => ev(`(() => { const a = document.querySelector('textarea.code'); a.focus(); const i = a.value.indexOf(${J(after)}); const p = i < 0 ? a.value.length : i + ${J(after)}.length; a.setSelectionRange(p, p); return i >= 0 })()`),
  async type(text, cps = 22) { for (const ch of text) { await send('Input.insertText', { text: ch }); await sleep(1000 / cps * (0.6 + Math.random() * 0.8)) } },
  paste: text => send('Input.insertText', { text }),
}

const segs = []  // frames/ and .chrome/ are temporary; delete after a good render
for (const s of scenes) {
  console.log(s.key, s.step || s.card?.title || '', s.audio.toFixed(1) + ' s')
  await ev(s.card ? `__card(${J(s.card)})` : '__card(null)')
  await ev(s.step ? `__step(${J(s.step[0])}, ${J(s.step[1])})` : (s.keepStep ? '1' : '__step()'))
  const dir = `${OUT}/frames/${s.key}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true })
  rec = { dir, n: 0, frames: [] }
  await send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: W * DSF, maxHeight: H * DSF, everyNthFrame: 1 })
  const t0 = Date.now()
  await ev(`__subs(${J(s.chunks)})`)
  if (s.act) await s.act(c)
  const left = (s.audio + (s.tail ?? 0.6)) * 1000 - (Date.now() - t0)
  if (left > 0) await sleep(left)
  const t1 = Date.now()
  await send('Page.stopScreencast'); await sleep(150)
  const fr = rec.frames; rec = null
  segs.push({ ...s, frames: fr, len: (t1 - t0) / 1000, t0: t0 / 1000 })
}
chrome.kill()

// ---------- 3. assemble ----------
const parts = []
let clock = 0; const srt = []
const ts = x => { const ms = Math.round(x * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}` }
for (const s of segs) {
  if (!s.frames.length) throw new Error('no frames for ' + s.key)
  // frame list with real durations: first frame covers from scene start, last frame until scene end
  const start = s.t0, end = s.t0 + s.len
  let list = ''
  s.frames.forEach(([t, f], i) => {
    const a = i === 0 ? start : t, b = i + 1 < s.frames.length ? s.frames[i + 1][0] : end
    list += `file '${f}'\nduration ${Math.max(0.001, b - a).toFixed(3)}\n`
  })
  list += `file '${s.frames.at(-1)[1]}'\n`
  writeFileSync(`${OUT}/frames/${s.key}.txt`, list)
  const clip = `${OUT}/frames/${s.key}.mp4`
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${OUT}/frames/${s.key}.txt`, '-i', s.wav,
    '-filter_complex', `[0:v]fps=30,scale=1920:1080:flags=lanczos,format=yuv420p,trim=duration=${s.len.toFixed(3)}[v];[1:a]aresample=48000,apad,atrim=duration=${s.len.toFixed(3)}[a]`,
    '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-c:a', 'aac', '-b:a', '160k', clip])
  parts.push(clip)
  for (const ch of s.chunks) srt.push([clock + ch.a, clock + Math.min(ch.b, s.len), ch.text])
  clock += s.len
}
writeFileSync(`${OUT}/parts.txt`, parts.map(p => `file '${p}'`).join('\n'))
const name = spec.file || 'demo'
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${OUT}/parts.txt`, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11',
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', `${OUT}/${name}.mp4`])
writeFileSync(`${OUT}/${name}.srt`, srt.map(([a, b, t], i) => `${i + 1}\n${ts(a)} --> ${ts(b)}\n${t}\n`).join('\n'))
writeFileSync(`${OUT}/${name} - narration.txt`, spec.title + '\n\n' + scenes.map((s, i) => `${i + 1}. ${s.step ? s.step.join(' · ') + '\n   ' : ''}${s.say}`).join('\n\n') + '\n')
console.log(`\n${OUT}/${name}.mp4  ${clock.toFixed(1)} s`)

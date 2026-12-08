// Narration for the animated lesson diagrams: one small MP3 per diagram step, read by the same Kokoro voice as the
// demo videos, plus word timings so the karaoke highlight follows the voice.
// Run (from this folder): node diagram-audio.mjs
// Writes: ../../videos/diagrams/<diagram>-<step>.mp3 (served by GitHub Pages) and ../../apps-script/DiagramAudio.html
// (the timings, included in the app). Clips are cached by text, so only new or changed steps are voiced again.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { homedir } from 'node:os'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '../..')
const CACHE = resolve(ROOT, '../Lesson Videos/Diagram audio')   // outside the repo, like the video work files
const OUT = resolve(ROOT, 'videos/diagrams')
const PY = homedir() + '/Vervant-Ad-Studio/.venv/bin/python'
const TTS = homedir() + '/.claude/skills/vervant-ad-video/engine/tts.py'
const VOICE = 'af_bella', SPEED = 0.95
const BASE = 'https://cbautistaphinma.github.io/308_virtualLab/videos/diagrams/'
mkdirSync(CACHE, { recursive: true }); mkdirSync(OUT, { recursive: true })

// ---------- the diagrams, straight from App.html ----------
export function loadDiagrams(appHtml) {
  const a = appHtml.indexOf('const DIAGRAMS = {'), b = appHtml.indexOf('\n};\n', a)
  return new Function('h', 'reduceMotion', appHtml.slice(a, b + 3) + 'return DIAGRAMS')(() => null, () => false)
}

// ---------- what is on screen vs. what is said ----------
// The app splits each text node of rich(text) on spaces; tokens must match that exactly.
export function tokens(text) {
  const segs = []
  String(text).split('`').forEach((part, i) => i % 2 ? segs.push({ code: true, s: part }) : part.split('**').forEach(p => segs.push({ code: false, s: p })))
  const out = []
  segs.forEach(seg => seg.s.split(/\s+/).filter(Boolean).forEach(w => out.push({ w, code: seg.code })))
  return out
}
const camel = w => w.replace(/([a-z])([A-Z])/g, '$1 $2')
function sayCode(w) {
  const fixed = { '[]': 'an empty array', '{}': 'empty braces', '()': '', '=>': 'arrow', '&&': 'and', '||': 'or', '===': 'equals', '!==': 'is not', '*': 'star', '…': '' }
  if (w in fixed) return fixed[w]
  const words = { req: 'request', res: 'response', vacc: 'vax', '-m': 'dash m', '--oneline': 'one line', '?': 'question mark', '+': 'plus', '${}': 'template', 'https://': 'https' }
  if (w in words) return words[w]
  if (/^[1-5]xx$/.test(w)) return w[0] + ' x x'
  // SQL keywords and HTTP methods are words, not letters (Kokoro spells out all-capital words)
  if (/^[A-Z]{3,}$/.test(w)) return w.toLowerCase()
  return camel(w)
    .replace(/https?:\/\//g, '')
    .replace(/<\/?([a-z0-9]+)[^>]*>/gi, '$1 ')
    .replace(/\.\.\./g, ' ')
    .replace(/(\w)\.(?=\w)/g, '$1 dot ').replace(/^\./, 'dot ').replace(/^#/, 'hash ')
    .replace(/\//g, ' slash ').replace(/_/g, ' ').replace(/:/g, ' ').replace(/=/g, ' equals ')
    .replace(/[{}()[\]<>;"'`#…!?,]/g, ' ')
    .replace(/\s+/g, ' ').trim()
}
function sayProse(w) {
  if (/^[→⇄↓]$/.test(w)) return w === '→' ? 'to' : ''
  if (/^(CORS|JSON|SELECT|INSERT|UPDATE|DELETE|WHERE|POST|GET|PUT|PATCH)\W*$/.test(w)) return w.replace(/[A-Z]+/, m => m === 'JSON' ? 'jason' : m.toLowerCase())
  return w.replace(/\b([1-5])xx\b/g, '$1 x x')
    .replace(/\b([1-5])0([1-9])\b/g, '$1 oh $2')       // 404 → "4 oh 4", the way developers say it
    .replace(/[*…]/g, '')
}
export const spokenOf = t => (t.code ? sayCode(t.w) : sayProse(t.w))
const hash = s => createHash('sha1').update(s + VOICE + SPEED).digest('hex').slice(0, 10)

// ---------- build ----------
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const D = loadDiagrams(readFileSync(resolve(ROOT, 'apps-script/App.html'), 'utf8'))
  const plan = []
  for (const [name, d] of Object.entries(D)) d.steps.forEach((st, i) => {
    const toks = tokens(st.text), spoken = toks.map(spokenOf)
    const say = spoken.filter(Boolean).join(' ').replace(/\s+([,.;:!?])/g, '$1')
    plan.push({ name, i, toks, spoken, say, v: hash(say) })
  })
  const todo = {}
  plan.forEach(p => { if (!existsSync(`${CACHE}/${p.v}.wav`)) todo[p.v] = p.say })
  if (Object.keys(todo).length) {
    console.log('voicing', Object.keys(todo).length, 'steps…')
    writeFileSync(CACHE + '/_todo.json', JSON.stringify(todo))
    execFileSync(PY, [TTS, CACHE + '/_todo.json', CACHE, VOICE, String(SPEED), resolve(HERE, 'say.json')], { stdio: ['ignore', 'ignore', 'inherit'] })
  }
  const manifest = {}
  for (const p of plan) {
    const mp3 = `${OUT}/${p.name}-${p.i}.mp3`, stamp = `${CACHE}/${p.name}-${p.i}.v`
    if (!existsSync(mp3) || !existsSync(stamp) || readFileSync(stamp, 'utf8') !== p.v) {
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${CACHE}/${p.v}.wav`, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ac', '1', '-ar', '24000', '-b:a', '40k', mp3])
      writeFileSync(stamp, p.v)
    }
    // Each on-screen word lights up when the voice reaches it. Spoken words are matched in order; punctuation
    // takes the time of the word before it. If the voice engine split words differently, positions are scaled.
    const said = JSON.parse(readFileSync(`${CACHE}/${p.v}.words.json`, 'utf8'))
    const n = sp => (sp.match(/[a-z0-9]+(?:'[a-z]+)?/gi) || []).length
    const S = p.spoken.reduce((a, sp) => a + n(sp), 0) || 1
    let c = 0, last = said.length ? said[0][1] : 0
    const t = p.toks.map((_, k) => {
      const m = n(p.spoken[k])
      if (m && said.length) last = said[Math.min(said.length - 1, Math.round(c * said.length / S))][1]
      c += m
      return Math.round(last * 100) / 100
    })
    ;(manifest[p.name] = manifest[p.name] || [])[p.i] = { v: p.v, t }
  }
  writeFileSync(resolve(ROOT, 'apps-script/DiagramAudio.html'),
    '<script>\n// Generated by tools/lesson-video/diagram-audio.mjs: do not edit. Voice timings for the lesson diagrams.\nconst DG_AUDIO = ' +
    JSON.stringify({ base: BASE, d: manifest }) + ';\n</script>\n')
  const kb = execFileSync('du', ['-sk', OUT]).toString().split('\t')[0]
  console.log(plan.length, 'steps ·', Object.keys(manifest).length, 'diagrams ·', kb, 'KB of audio')
}

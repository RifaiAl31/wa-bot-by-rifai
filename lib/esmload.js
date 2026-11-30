// lib/esmload.js — pemuat plugin CJS *dan* ESM.
//   • File ESM (import/export) diubah ke CommonJS di memori, lalu dijalankan — file di disk tidak diubah.
//   • Bentuk plugin yang dikenali: objek { name, command, run } (gaya LUXURY), named export (command, run, ...),
//     dan fungsi handler gaya (m, { conn, text, usedPrefix, ... }) dengan handler.command / handler.owner / handler.limit dst.
//   • Tidak didukung: top-level await (bungkus dalam fungsi async).
'use strict'

const fs = require('fs')
const path = require('path')
const vm = require('vm')
const Module = require('module')

// ---------- penanda kode (komentar / string / template dikosongkan, panjang tetap) ----------
function mask(src) {
  const out = src.split('')
  const n = src.length
  const blank = (a, b) => { for (let k = a; k < b; k++) if (out[k] !== '\n') out[k] = ' ' }
  const braces = [] // tumpukan untuk ${ } di dalam template
  let i = 0
  let prevSig = '' // karakter signifikan terakhir (untuk membedakan regex vs pembagian)
  let prevWord = ''
  const isRegexStart = () => !prevSig || /[(,=:[!&|?{};+\-*%<>~^]/.test(prevSig) || ['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'yield', 'await'].includes(prevWord)
  const readTemplate = (start) => { // mulai setelah ` atau setelah } penutup ${}
    let j = start
    while (j < n) {
      const c = src[j]
      if (c === '\\') { j += 2; continue }
      if (c === '`') { blank(start, j); return j + 1 }
      if (c === '$' && src[j + 1] === '{') { blank(start, j); braces.push('tpl'); return j + 2 }
      j++
    }
    blank(start, n)
    return n
  }
  while (i < n) {
    const c = src[i]
    const d = src[i + 1]
    if (c === '/' && d === '/') { let j = i; while (j < n && src[j] !== '\n') j++; blank(i, j); i = j; continue }
    if (c === '/' && d === '*') { const e = src.indexOf('*/', i + 2); const j = e < 0 ? n : e + 2; blank(i, j); i = j; continue }
    if (c === '"' || c === "'") {
      let j = i + 1
      while (j < n && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1
      blank(i + 1, j); i = j + 1; prevSig = c; prevWord = ''; continue
    }
    if (c === '`') { i = readTemplate(i + 1); prevSig = '`'; prevWord = ''; continue }
    if (c === '/' && isRegexStart()) {
      let j = i + 1, inClass = false
      while (j < n && src[j] !== '\n') {
        if (src[j] === '\\') { j += 2; continue }
        if (src[j] === '[') inClass = true
        else if (src[j] === ']') inClass = false
        else if (src[j] === '/' && !inClass) break
        j++
      }
      blank(i + 1, j); i = j + 1; prevSig = '/'; prevWord = 'regex'; continue
    }
    if (c === '{') braces.push('{')
    if (c === '}') {
      const top = braces.pop()
      if (top === 'tpl') { i = readTemplate(i + 1); prevSig = '`'; prevWord = ''; continue }
    }
    if (/[A-Za-z_$]/.test(c)) { let j = i; while (j < n && /[\w$]/.test(src[j])) j++; prevWord = src.slice(i, j); prevSig = 'a'; i = j; continue }
    if (/\d/.test(c)) { let j = i; while (j < n && /[\w.]/.test(src[j])) j++; prevSig = '0'; prevWord = ''; i = j; continue }
    if (!/\s/.test(c)) { prevSig = c; prevWord = '' }
    i++
  }
  return out.join('')
}

const ESM_RE = /^[ \t]*(?:import\s*(?:[\w$*{'"]|\s)|import\.meta\b|export\s+(?:default\b|\{|\*|async\b|function\b|class\b|const\b|let\b|var\b))/m
function isESM(src) {
  src = String(src || '')
  if (!/\b(?:import|export)\b/.test(src)) return false
  return ESM_RE.test(mask(src))
}

// ---------- ESM -> CJS ----------
function parseClause(clause, spec) {
  const lines = []
  const req = `__vxDef.req(${JSON.stringify(spec)})`
  let c = clause.trim()
  const tmp = `__vx_${Math.random().toString(36).slice(2, 8)}`
  const parts = []
  // default (boleh diikuti , { } atau , * as x)
  const dm = c.match(/^([A-Za-z_$][\w$]*)\s*(?:,\s*([\s\S]*))?$/)
  let rest = c
  let def = null
  if (dm && !c.startsWith('{') && !c.startsWith('*')) { def = dm[1]; rest = (dm[2] || '').trim() }
  if (def || rest) lines.push(`const ${tmp} = ${req};`)
  if (def) lines.push(`const ${def} = __vxDef(${tmp});`)
  if (rest) {
    const ns = rest.match(/^\*\s*as\s+([A-Za-z_$][\w$]*)$/)
    if (ns) lines.push(`const ${ns[1]} = ${tmp};`)
    else {
      const nm = rest.match(/^\{([\s\S]*)\}$/)
      if (nm) {
        const items = nm[1].split(',').map((s) => s.trim()).filter(Boolean).map((s) => {
          const mm = s.match(/^([\w$]+)\s+as\s+([\w$]+)$/)
          if (mm) return mm[1] === 'default' ? `default: ${mm[2]}` : `${mm[1]}: ${mm[2]}`
          return s
        })
        lines.push(`const { ${items.join(', ')} } = ${tmp};`)
      }
    }
  }
  return lines.join(' ')
}

function transform(src) {
  src = String(src).replace(/^#!.*\n/, '\n')
  const masked = mask(src)
  const edits = [] // { a, b, text }
  const trailer = []

  const stickyAt = (re, pos) => { const r = new RegExp(re.source, 'y'); r.lastIndex = pos; return r.exec(src) }
  const startRe = /^[ \t]*(import|export)\b/gm
  let m
  while ((m = startRe.exec(masked))) {
    const kw = m[1]
    const pos = m.index + m[0].length - kw.length
    let r
    if (kw === 'import') {
      if (masked[pos + 6] === '.' || /^\s*\(/.test(masked.slice(pos + 6, pos + 12))) continue // import.meta / import()
      if ((r = stickyAt(/import\s+['"]([^'"]+)['"]\s*;?/, pos))) edits.push({ a: pos, b: pos + r[0].length, text: `__vxDef.req(${JSON.stringify(r[1])});` })
      else if ((r = stickyAt(/import\s+(?!type\b)([\s\S]*?)\s*\bfrom\s*['"]([^'"]+)['"](?:\s*(?:with|assert)\s*\{[^}]*\})?\s*;?/, pos))) edits.push({ a: pos, b: pos + r[0].length, text: parseClause(r[1], r[2]) })
      else if (stickyAt(/import\s+type\b/, pos)) { const e = stickyAt(/import\s+type[^;\n]*;?/, pos); edits.push({ a: pos, b: pos + e[0].length, text: '' }) }
      continue
    }
    // export
    if ((r = stickyAt(/export\s+default\s+((?:async\s+)?function\*?|class)\s+([A-Za-z_$][\w$]*)/, pos))) {
      edits.push({ a: pos, b: pos + r[0].length, text: `${r[1]} ${r[2]}` })
      trailer.push(`exports.default = ${r[2]};`)
    } else if ((r = stickyAt(/export\s+default\s+/, pos))) {
      edits.push({ a: pos, b: pos + r[0].length, text: 'exports.default = ' })
    } else if ((r = stickyAt(/export\s+((?:async\s+)?function\*?|class)\s+([A-Za-z_$][\w$]*)/, pos))) {
      edits.push({ a: pos, b: pos + r[0].length, text: `${r[1]} ${r[2]}` })
      trailer.push(`exports.${r[2]} = ${r[2]};`)
    } else if ((r = stickyAt(/export\s+(const|let|var)\s+([A-Za-z_$][\w$]*)/, pos))) {
      edits.push({ a: pos, b: pos + r[0].length, text: `${r[1]} ${r[2]}` })
      trailer.push(`exports.${r[2]} = ${r[2]};`)
      // deklarator tambahan pada baris yang sama: export const a = 1, b = 2
      const lineEnd = masked.indexOf('\n', pos) < 0 ? masked.length : masked.indexOf('\n', pos)
      for (const mm of masked.slice(pos + r[0].length, lineEnd).matchAll(/,\s*([A-Za-z_$][\w$]*)\s*=/g)) trailer.push(`exports.${mm[1]} = ${mm[1]};`)
    } else if ((r = stickyAt(/export\s*\{([^}]*)\}\s*(?:from\s*['"]([^'"]+)['"])?\s*;?/, pos))) {
      const items = r[1].split(',').map((s) => s.trim()).filter(Boolean).map((s) => { const mm = s.match(/^([\w$]+)(?:\s+as\s+([\w$]+))?$/); return mm ? [mm[1], mm[2] || mm[1]] : null }).filter(Boolean)
      edits.push({ a: pos, b: pos + r[0].length, text: '' })
      if (r[2]) trailer.push(`{ const __r = __vxDef.req(${JSON.stringify(r[2])}); ${items.map(([a, b]) => `exports.${b} = __r.${a};`).join(' ')} }`)
      else for (const [a, b] of items) trailer.push(`exports.${b} = ${a};`)
    } else if ((r = stickyAt(/export\s*\*\s*(?:as\s+([\w$]+)\s+)?from\s*['"]([^'"]+)['"]\s*;?/, pos))) {
      edits.push({ a: pos, b: pos + r[0].length, text: '' })
      trailer.push(r[1] ? `exports.${r[1]} = __vxDef.req(${JSON.stringify(r[2])});` : `Object.assign(exports, __vxDef.req(${JSON.stringify(r[2])}));`)
    }
  }

  // const require = createRequire(import.meta.url) bentrok dengan parameter require milik CJS → dibuang (dicatat dulu agar import.meta di dalamnya tidak ikut diedit)
  const dropped = []
  for (const mm of masked.matchAll(/^[ \t]*(?:const|let|var)\s+require\s*=\s*[^;\n]*;?/gm)) { dropped.push([mm.index, mm.index + mm[0].length]); edits.push({ a: mm.index, b: mm.index + mm[0].length, text: '' }) }

  // import.meta
  for (const mm of masked.matchAll(/\bimport\.meta(?:\.(url|dirname|filename))?/g)) {
    if (dropped.some(([x, y]) => mm.index >= x && mm.index < y)) continue
    const t = { url: "require('url').pathToFileURL(__filename).href", dirname: '__dirname', filename: '__filename' }[mm[1]] || "({ url: require('url').pathToFileURL(__filename).href, dirname: __dirname, filename: __filename })"
    edits.push({ a: mm.index, b: mm.index + mm[0].length, text: t })
  }
  edits.sort((x, y) => y.a - x.a)
  let out = src
  const used = []
  for (const e of edits) {
    if (used.some(([a, b]) => e.a < b && e.b > a)) continue // tumpang tindih → lewati
    used.push([e.a, e.b])
    out = out.slice(0, e.a) + e.text + out.slice(e.b)
  }
  const head = "Object.defineProperty(exports, '__esModule', { value: true });\nconst __vxDef = (m) => (m && m.__esModule ? m.default : m); __vxDef.req = (s) => require(s);\n"
  return `${head}${out}\n;${trailer.join('\n')}\n`
}

// ---------- jalankan ----------
function compile(file, code) {
  const mod = new Module(file, module)
  mod.filename = file
  mod.paths = Module._nodeModulePaths(path.dirname(file))
  mod._compile(code, file)
  return mod.exports
}

// cek sintaks tanpa menjalankan (kode CJS maupun ESM). Hasil: null = valid, string = pesan error
function check(code) {
  try {
    const js = isESM(code) ? transform(code) : String(code)
    new vm.Script(`(function (exports, require, module, __filename, __dirname) {${js}\n})`)
    return null
  } catch (e) {
    const msg = String(e.message || e)
    return /await/.test(msg) && isESM(code) ? `${msg} (top-level await belum didukung, bungkus dalam fungsi async)` : msg
  }
}

// ---------- bentuk plugin ----------
const HANDLER_FLAGS = ['owner', 'rowner', 'mods', 'premium', 'group', 'private', 'admin', 'botAdmin']
let wrapSeq = 0

function wrapHandler(fn, file, root) {
  const e2 = require('./adapter/e2.js')
  const reg = require('./adapter/modreg.js')
  const rel = `dyn/${path.relative(root || process.cwd(), file).split(path.sep).join('/')}#${++wrapSeq}`
  const cmdsRaw = [].concat(fn.command || fn.cmd || fn.alias || [])
  const cmds = cmdsRaw.filter((c) => typeof c === 'string')
  if (fn.command instanceof RegExp || cmdsRaw.some((c) => c instanceof RegExp)) {
    const pat = [].concat(fn.command).filter((c) => c instanceof RegExp)
    // regex: ambil kata-kata polos di dalamnya sebagai daftar perintah (mis. /^(play|ytplay)$/i)
    for (const re of pat) for (const w of String(re.source).match(/[a-z0-9]{2,}/gi) || []) if (!cmds.includes(w.toLowerCase())) cmds.push(w.toLowerCase())
  }
  const tags = [].concat(fn.tags || fn.category || [])
  if (cmds.length) {
    const meta = {
      name: path.basename(file, path.extname(file)).replace(/^\d{10,}-/, ''),
      command: cmds,
      category: tags[0] || path.basename(path.dirname(file)),
      desc: [].concat(fn.help || fn.desc || [])[0] || '',
      usage: '',
      owner: !!(fn.owner || fn.rowner || fn.mods), group: !!fn.group, admin: !!fn.admin, botAdmin: !!fn.botAdmin
    }
    const p = e2.plugin(rel, meta, () => fn)
    delete p.__ported // fitur buatan sendiri: ikut aturan normal, tidak kalah dari fitur lain
    return p
  }
  if (typeof fn.before === 'function' || typeof fn.all === 'function') {
    reg.register('engine2', rel, () => fn)
    return e2.hook([rel])
  }
  return null
}

function shape(exp, file, root) {
  let p = exp
  if (p && p.__esModule && 'default' in p) p = p.default
  else if (p && p.__esModule && typeof p.run === 'function') p = p // named exports
  if (typeof p === 'function' && (p.command || p.cmd || p.before || p.all)) return wrapHandler(p, file, root)
  if (p && typeof p === 'object' && !p.run && p.handler && typeof p.handler === 'function') { // { handler, command } campuran
    const fn = p.handler
    for (const k of ['command', 'help', 'tags', ...HANDLER_FLAGS, 'limit', 'desc', 'category']) if (p[k] !== undefined && fn[k] === undefined) fn[k] = p[k]
    return wrapHandler(fn, file, root)
  }
  return p
}

// muat satu file plugin (CJS atau ESM) → objek plugin yang siap didaftarkan loader
function loadFile(full, root) {
  const src = fs.readFileSync(full, 'utf8')
  if (isESM(src)) {
    const exp = compile(full, transform(src))
    return shape(exp, full, root)
  }
  try { delete require.cache[require.resolve(full)] } catch {}
  return shape(require(full), full, root)
}

module.exports = { isESM, transform, check, loadFile, shape, compile }

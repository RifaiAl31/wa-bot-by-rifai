const ROOT = require('path').join(__dirname, '..', '..') // folder utama project
const ui = require("../console.js") // tampilan console (banner, log chat, blok error) — lihat lib/console.js
require("../banner.js").print(require("../../package.json").version)
ui.install() // rapikan semua log lama berformat "[TAG] pesan"
require("../bootstrap.js") // pasang dependency otomatis kalau belum ada (panel: cukup klik Start)
require("../ffpath.js").install() // ffmpeg bawaan masuk PATH kalau server tidak punya
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  normalizeMessageContent,
  Browsers
} = require('@whiskeysockets/baileys')
require("../quietlog.js").install()
require("../errorlog.js").install() // catat error ke logs/error.js
// Respon cepat & anti-macet: IPv4 dulu (IPv6 yang buntu bikin request menggantung di VPS/panel) + batas waktu default semua request axios
try { require('dns').setDefaultResultOrder('ipv4first') } catch {}
try { const ax = require('axios'); if (!ax.defaults.timeout) ax.defaults.timeout = 45000 } catch {}
const { Boom } = require('@hapi/boom')
const pino = require('pino')
const readline = require('readline')
const fs = require('fs')
const path = require('path')
const config = require("../../config.js")
const { userOf, getGroupInfo } = require("../utils.js")
const { addExp } = require("../db.js")
const { handleAntiLink } = require("../antilink.js")
const { handleParticipants } = require("../groups.js")
const { isBanned, handleAfk, handleBadWord, isMutedFor } = require("../guard.js")
const { startScheduler } = require("../scheduler.js")

const logger = pino({ level: 'silent' })
const pluginDir = path.join(ROOT, 'plugins')
const plugins = new Map()
global.__vanPlugins = () => [...new Set(plugins.values())] // dipakai lib/engine/registry.js (totalfitur2, benefitowner, searchplugin, dst.)
// Modul "hook" (tanpa perintah): passive(ctx) dipanggil untuk setiap pesan (return true = hentikan pemrosesan),
// onParticipants(sock, ev) untuk peristiwa anggota grup, init(sock) saat bot terhubung (harus idempoten).
const hooks = []

// ---------- Settings (mode self/public) ----------
const settingsFile = path.join(ROOT, 'settings.json')
const settings = { mode: 'public' }
try {
  Object.assign(settings, JSON.parse(fs.readFileSync(settingsFile, 'utf8')))
} catch {}
const saveSettings = () => fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2))

// ---------- Auto load plugins (rekursif) ----------
function walk(dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.name.startsWith('.')) continue
    if (entry.isDirectory()) out.push(...walk(full))
    else if (/\.(js|mjs|cjs)$/.test(entry.name)) out.push(full)
  }
  return out
}

function loadPlugins() {
  const tLoad = Date.now()
  plugins.clear()
  hooks.length = 0
  if (!fs.existsSync(pluginDir)) fs.mkdirSync(pluginDir, { recursive: true })
  const result = { loaded: 0, failed: [] }
  const cats = require("../categories.js")

  // Tahap 1: muat semua file (kategori otomatis dirapikan lewat lib/categories.js)
  const found = []
  for (const full of walk(pluginDir).sort()) {
    const file = path.relative(pluginDir, full)
    try {
      const plugin = require("../esmload.js").loadFile(full, pluginDir) // CJS atau ESM (import/export) — keduanya didukung
      if (!plugin) {
        result.failed.push({ file, error: 'format salah (butuh run & command, atau handler gaya (m, { conn }))' })
        continue
      }
      if (plugin && plugin.hook === true && (plugin.passive || plugin.onParticipants || plugin.init)) {
        found.push({ file, full, plugin, hook: true })
        continue
      }
      if (typeof plugin.run !== 'function' || !plugin.command) {
        result.failed.push({ file, error: 'format salah (butuh run & command)' })
        continue
      }
      plugin.category = cats.canon(plugin.category)
      found.push({ file, full, plugin, hook: false })
    } catch (err) {
      result.failed.push({ file, error: err.message })
    }
  }

  // Tahap 2: fitur asli LUXURY selalu menang — fitur dari engine/ (plugin.__ported = peringkat) didaftarkan paling akhir
  // dan tidak menimpa command yang sudah ada.
  found.sort((a, b) => (a.plugin.__ported || 0) - (b.plugin.__ported || 0) || (a.file < b.file ? -1 : 1))
  for (const { file, full, plugin, hook } of found) {
    if (hook) {
      hooks.push(plugin)
      result.loaded++
      continue
    }
    // catat file asal (tidak ikut ter-enumerate) untuk .addfitur / .delfitur
    Object.defineProperty(plugin, '__file', { value: full, enumerable: false, configurable: true, writable: true })
    let cmds = (Array.isArray(plugin.command) ? plugin.command : [plugin.command]).map((c) => String(c).toLowerCase())
    // plugin.override = varian terbaik hasil merge: sengaja MENIMPA command bercabang (play, tiktok, ytmp3, dst.)
    if (plugin.__ported && !plugin.override) {
      cmds = cmds.filter((c) => !plugins.has(c))
      if (!cmds.length) { result.loaded++; continue }
      plugin.command = cmds
    }
    for (const cmd of cmds) plugins.set(cmd, plugin)
    result.loaded++
  }
  // ringkasan satu baris (bukan satu baris per plugin)
  const uniq = new Set(plugins.values()).size
  global.__vxStats = { plugins: uniq, commands: plugins.size, hooks: hooks.length }
  ui.ok('PLUGIN', `${ui.bold(ui.C.white(uniq.toLocaleString('id-ID')))} plugin  ${ui.C.gray('•')}  ${ui.bold(ui.C.white(plugins.size.toLocaleString('id-ID')))} perintah  ${ui.C.gray('•')}  ${hooks.length} hook  ${ui.C.gray(`(${((Date.now() - tLoad) / 1000).toFixed(1)}s)`)}`)
  if (result.failed.length) {
    ui.warn('PLUGIN', `${result.failed.length} file dilewati/gagal dimuat:`)
    for (const f of result.failed.slice(0, 8)) console.log(`      ${ui.C.gray('↳')} ${ui.C.yellow(f.file)} ${ui.C.gray('— ' + String(f.error).slice(0, 90))}`)
    if (result.failed.length > 8) console.log(`      ${ui.C.gray(`… dan ${result.failed.length - 8} lainnya (ketik .error / cek logs/error.js)`)}`)
    try { for (const f of result.failed) require("../errorlog.js").log(`gagal memuat plugin ${f.file}`, new Error(f.error)) } catch {}
  }
  return result
}


// ---------- Helper ----------
const seen = new Set()
const prefixless = (c) => String(c || '')

// Pesan "sedang diproses" tidak perlu jadi chat: cukup reaksi ⏳. Pesan gagal ditandai ❌.
const WAIT_RE = /^\s*(⏳|⌛|🔎|🔬)|^\s*(Mengunduh|Mencari|Membuat|Menguji|Mengirim|Memproses|Menghitung|Menyiapkan|Masuk antrian)/i
const FAIL_RE = /^\s*(❌|⚠️)|gagal|tidak ditemukan|tidak bisa|tidak valid|\berror\b|ditolak|kesalahan/i

function getBody(msg) {
  const m = normalizeMessageContent(msg.message)
  if (!m) return ''

  // Tombol interaktif (quick_reply / list): id tombol dipakai sebagai perintah
  const flow = m.interactiveResponseMessage?.nativeFlowResponseMessage
  if (flow) {
    let id = ''
    try {
      const parsed = typeof flow.paramsJson === 'string' ? JSON.parse(flow.paramsJson || '{}') : flow.paramsJson || {}
      id = parsed.id || parsed.selectedId || parsed.row_id || ''
      // cadangan: cocokkan teks tombol dengan kartu yang dibalas
      if (!id) id = require("../cardreply.js").lookupByLabel(msg, parsed.display_text || m.interactiveResponseMessage?.body?.text) || ''
    } catch (err) {
      console.log('[BTN] paramsJson tidak terbaca:', err.message)
    }
    console.log(`[BTN] tombol ditekan (${flow.name || '?'}): ${id ? id.slice(0, 120) : 'KOSONG, mentah=' + String(flow.paramsJson).slice(0, 200)}`)
    return id
  }
  if (m.templateButtonReplyMessage?.selectedId) return m.templateButtonReplyMessage.selectedId

  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.buttonsResponseMessage?.selectedButtonId ||
    m.listResponseMessage?.singleSelectReply?.selectedRowId ||
    ''
  )
}

const owners = require("../owners.js")

function question(text) {
  // Console Pterodactyl hanya menampilkan baris yang diakhiri newline. Prompt readline tidak pakai newline,
  // jadi tulisannya tidak pernah muncul dan bot terlihat "stuck". Tulis dulu lewat console.log.
  console.log(text)
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: false })
  return new Promise((resolve) =>
    rl.question('> ', (answer) => {
      rl.close()
      resolve(answer)
    })
  )
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// fetchLatestBaileysVersion tidak punya timeout; kalau GitHub lambat/diblok panel, bot menggantung diam-diam.
async function getWaVersion() {
  try {
    const res = await Promise.race([
      fetchLatestBaileysVersion(),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout 8 detik')), 8000))
    ])
    return res.version
  } catch (err) {
    console.log('[BOT] gagal ambil versi WA terbaru, pakai versi bawaan Baileys:', err.message)
    return undefined
  }
}

// Identitas perangkat: Android hanya jika sesi sudah terdaftar dan Baileys mendukung Browsers.android
function pickBrowser(state) {
  const web = Browsers.ubuntu ? Browsers.ubuntu('Chrome') : ['Ubuntu', 'Chrome', '20.0.04']
  if (!state?.creds?.registered) return web
  try {
    // Otomatis: akun WhatsApp Business (platform 'smba'/'smbi') pakai SMB_ANDROID, akun biasa pakai Android
    const platform = String(state.creds.platform || '').toLowerCase()
    if (platform.startsWith('smb') && Browsers.SMB_ANDROID) return Browsers.SMB_ANDROID
    if (typeof Browsers.android === 'function') return Browsers.android('13')
  } catch {}
  console.log('[BOT] Baileys ini tidak punya Browsers.android — pakai identitas web (view-once tidak akan terkirim ke bot). Upgrade ke 7.0.0-rc14+')
  return web
}

// ---------- Start bot ----------
async function startBot() {
  console.log('[BOT] membaca sesi & menyiapkan koneksi...')
  const { state, saveCreds } = await useMultiFileAuthState(
    path.join(ROOT, config.sessionDir)
  )
  const version = await getWaVersion()

  const sock = makeWASocket({
    ...(version ? { version } : {}),
    logger,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger)
    },
    // View-once hanya dikirim WhatsApp ke perangkat Android: web saat pairing (Android merusak pairing code), Android setelah terdaftar
    browser: pickBrowser(state),
    markOnlineOnConnect: false,
    syncFullHistory: false, // jangan unduh riwayat lama: start lebih cepat & hemat RAM
    connectTimeoutMs: 60000,
    keepAliveIntervalMs: 25000,
    defaultQueryTimeoutMs: 60000,
    retryRequestDelayMs: 250,
    getMessage: async (key) => require("../viewonce.js").getStoredWAMessage(key) // simpan pesan masuk: dipakai kirim ulang & .vv
  })
  global.conn = global.mainSock = sock // fitur gaya `conn` membaca global ini

  sock.ev.on('creds.update', saveCreds)

  // jalur kirim mentah (tanpa lapisan tampilan)
  sock.__rawSend = sock.sendMessage.bind(sock)
  // Pesan rich (kartu HTML, game HTML, AI rich) langsung tampil tanpa tombol "Unduh" (lib/richfix.js). Dipasang paling dalam
  // supaya semua pengirim rich di bawahnya (richui, plugin game, engine) otomatis kebagian.
  require("../richfix.js").install(sock)
  require("../thumb.js").install() // global.getThumbnail() / getMenuMedia(): foto & GIF thumbnail dari settings.js
  // UI kartu HTML: semua balasan teks otomatis jadi kartu (lihat lib/richui.js; matikan lewat global.uiMode = 'text')
  require("../richui.js").install(sock, config)
  // Rapikan semua balasan teks fitur bergaya LUXURY (judul, garis, baris label, footer). Matikan: global.uiFormat = false
  global.__mess = config.mess
  global.__prefix = config.prefix
  require("../fmt.js").install(sock)
  // Pengirim tombol / carousel / produk / AI rich = kode LUXURY asli (engine/lib/wraper-send). Dipasang paling luar.
  await require("../adapter/send.js").install(sock)

  // ---------- Pairing code (tanpa QR) ----------
  if (!sock.authState.creds.registered) {
    // Nomor bisa diisi di settings.js (global.pairingNumber = '628xxx') atau env PAIRING_NUMBER,
    // jadi tidak perlu mengetik di console panel. Kalau kosong, bot menanyakannya di console.
    let input = process.env.PAIRING_NUMBER || global.pairingNumber || ''
    if (!String(input).replace(/[^0-9]/g, '')) input = await question('Masukkan nomor WhatsApp bot (contoh 628xxx):')
    const phoneNumber = String(input).replace(/[^0-9]/g, '')
    if (!phoneNumber) {
      console.log('Nomor tidak valid.')
      process.exit(1)
    }
    console.log(`[BOT] meminta pairing code acak untuk ${phoneNumber}...`)
    await sleep(3000) // tunggu websocket terbuka dulu
    let code
    // Selalu minta kode acak dari Baileys (jangan pakai kode tetap). Tampilkan nilai yang dikembalikan API.
    for (let i = 1; i <= 3 && !code; i++) {
      try {
        code = await sock.requestPairingCode(phoneNumber)
      } catch (err) {
        console.log(`[BOT] gagal minta pairing code (percobaan ${i}/3): ${err.message}`)
        await sleep(3000)
      }
    }
    if (!code) {
      console.log('[BOT] pairing code gagal diminta. Cek nomor (pakai kode negara, tanpa +) dan koneksi internet panel, lalu restart.')
      process.exit(1)
    }
    const display = String(code).match(/.{1,4}/g)?.join('-') || String(code)
    console.log(`[BOT] pairing code dari Baileys: ${display}`)
    ui.pairing(display, phoneNumber)
  }

  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'open') {
      ui.connected(sock, { prefix: config.prefix, mode: settings.mode, ...(global.__vxStats || {}) })
      startScheduler(sock)
      for (const h of hooks) if (typeof h.init === 'function') Promise.resolve().then(() => h.init(sock)).catch((err) => require("../errorlog.js").log('hook init: ' + (h.name || '?'), err))
      require("../voip.js").init(sock).catch(() => {})
      require("../autojoin.js").run(sock).catch((err) => console.log('[AUTOJOIN]', err.message))
      try { require("../autojoin-extra.js").run(sock).catch(() => {}) } catch {}
    }

    if (connection === 'close') {
      const code = new Boom(lastDisconnect?.error)?.output?.statusCode
      if (code === DisconnectReason.loggedOut) {
        ui.fail('SESI', 'Sesi logout. Hapus isi folder session lalu jalankan ulang untuk pairing baru.')
        process.exit(1)
      }
      ui.warn('KONEKSI', `terputus (kode ${code ?? '?'}), menyambung ulang...`)
      startBot()
    }
  })

  // ---------- Welcome / leave ----------
  sock.ev.on('group-participants.update', (ev) =>
    handleParticipants(sock, ev).catch((err) => require("../errorlog.js").log('welcome/leave grup', err))
  )
  sock.ev.on('group-participants.update', async (ev) => {
    for (const h of hooks) if (typeof h.onParticipants === 'function') { try { await h.onParticipants(sock, ev) } catch (err) { require("../errorlog.js").log('hook onParticipants: ' + (h.name || '?'), err) } }
  })

  // Satu fungsi pemroses pesan untuk bot utama DAN jadibot (parameter sock = socket yang menerima pesan)
  const handleUpsert = async (sock, { messages, type }) => {
    if (type !== 'notify' && type !== 'append') return

    for (const msg of messages) {
      try {
        if (msg.key.remoteJid === 'status@broadcast') continue
        if (!msg.message) continue // peristiwa grup/sistem atau pesan yang gagal didekripsi (diringkas oleh lib/quietlog)
        try { require("../viewonce.js").rememberWAMessage(msg) } catch {} // simpan SEMUA pesan masuk (store untuk .vv & getMessage)
        if (type === 'notify') { try { require("../viewonce.js").capture(sock, msg) } catch {}; try { require("../adapter/e9.js").captureViewOnce(sock, msg) } catch {} } // simpan media sekali-lihat saat masuk (dipakai .rvo)
        // 'append' = pesan lama/riwayat; hanya tekanan tombol yang masih baru yang diproses
        const tap = require("../cardreply.js").isTap(msg)
        if (type === 'append' && !(tap && Date.now() / 1000 - Number(msg.messageTimestamp || 0) < 120)) continue
        if (seen.has(msg.key.id)) continue
        seen.add(msg.key.id)
        if (seen.size > 2000) seen.delete(seen.values().next().value)
        if (tap) console.log(`[RX] balasan tombol diterima (${Object.keys(msg.message).join(',')}) dari ${msg.key.participant || msg.key.remoteJid}`)

        const from = msg.key.remoteJid
        const isGroup = from.endsWith('@g.us')
        const sender = isGroup
          ? msg.key.participant || msg.participant
          : msg.key.fromMe
            ? sock.user.id
            : from

        // Owner: nomor dari settings/env + resolusi @lid Baileys (bukan nama profil)
        const isOwner = await owners.resolveOwner(sock, msg, sender)

        // ---- LOG CHAT MASUK ke console (matikan: global.logChat = false di settings.js) ----
        if (type === 'notify') { try { await ui.chat(sock, msg, { from, sender, isGroup, body: '', prefix: config.prefix, content: normalizeMessageContent(msg.message) }) } catch {} }

        let body = getBody(msg).trim()
        if (tap && !body) console.log('[BTN] balasan tombol diterima tetapi tidak ada perintahnya:', JSON.stringify(msg.message).slice(0, 400))

        // Balas kartu interaktif dengan angka/kata (cadangan bila tombol tidak merespons)
        if (body && !body.startsWith(config.prefix)) {
          const viaReply = require("../cardreply.js").resolve(msg, body)
          if (viaReply) {
            console.log(`[BTN] via balasan kartu: "${body}" → ${viaReply.slice(0, 100)}`)
            body = viaReply
          }
        }

        if (isGroup && !msg.key.fromMe && sender) require("../activity.js").count(from, sender)

        // Antidelete + auto-respon grup (lib/grouptools.js). Gagal di sini tidak boleh menghentikan bot.
        let autoStop = false
        try { autoStop = await require("../grouptools.js").observe(sock, msg, { from, sender, isGroup, body, prefix: config.prefix }) } catch (err) { require("../errorlog.js").log('grouptools (antidelete/auto-respon)', err, { Chat: from }) }
        if (autoStop) continue

        // Antilink: jalan untuk semua pesan grup (bukan hanya perintah)
        if (isGroup && !msg.key.fromMe && (await handleAntiLink(sock, msg, { from, sender, body, isOwner }))) continue

        // Antibadword + AFK: jalan untuk semua pesan, bukan hanya perintah
        if (isGroup && !msg.key.fromMe && (await handleBadWord(sock, msg, { from, sender, body, isOwner }))) continue
        if (!msg.key.fromMe) await handleAfk(sock, msg, { from, sender, body, prefix: config.prefix })

        // Anti-spam grup: hanya cek info admin ketika batas flood terlewati
        if (isGroup && !msg.key.fromMe && sender && require("../antispam.js").enabled(from) && !isOwner) {
          const hit = require("../antispam.js").check(from, sender, msg.key)
          if (hit) {
            const info = await getGroupInfo(sock, from, sender)
            if (!info.isAdmin) {
              if (info.isBotAdmin) for (const k of hit.keys) sock.sendMessage(from, { delete: k }).catch(() => {})
              if (hit.warn) await sock.sendMessage(from, { text: `🚫 @${userOf(sender)} terdeteksi spam (pesan beruntun). Mohon kirim pesan dengan wajar.`, mentions: [sender] })
              continue
            }
          }
        }

        // Hook pasif plugin (anti-tagall, jawaban game tanpa prefix, dll). Return true = pesan sudah ditangani.
        if (hooks.length) {
          const hookCtx = { sock, msg, from, sender, isGroup, body, prefix: config.prefix, config, settings, isOwner }
          let stop = false
          for (const h of hooks) {
            if (typeof h.passive !== 'function') continue
            try { if (await h.passive(hookCtx)) { stop = true; break } } catch (err) { require("../errorlog.js").log('hook passive: ' + (h.name || '?'), err, { Chat: from }) }
          }
          if (stop) continue
        }
        // prefix dinamis (.setprefix) + mode tanpa prefix (.prefix off / .noprfx on) — lib/vanxone.js
        const plen = require("../adapter/core.js").prefixLen(body, isOwner, (w) => plugins.has(w))
        if (plen < 0) continue

        const args = body.slice(plen).trim().split(/\s+/)
        let command = (args.shift() || '').toLowerCase()
        if (!command) continue
        try { if (command === require("../viewonce.js").vvName()) command = 'vv' } catch {} // nama kustom dari .setvvcmd

        const plugin = plugins.get(command)
        if (!plugin) continue

        // Wajib daftar (.regis on): user belum terdaftar diminta .daftar dulu
        if (require("../adapter/core.js").regisBlock(sender, isOwner, command)) {
          await sock.sendMessage(from, { text: `Kamu belum terdaftar. Ketik *${config.prefix}daftar* dulu untuk memakai bot.` }, { quoted: msg }).catch(() => {})
          continue
        }

        // Mode self: hanya owner yang dilayani
        if (settings.mode === 'self' && !isOwner && !(isGroup && require("../adapter/owner.js").isBypass(from))) continue

        // User di-ban & grup di-mute (kecuali admin) diabaikan
        if (!isOwner && isBanned(sender)) continue
        if (isGroup && !isOwner && (await isMutedFor(sock, { from, sender, command }))) continue

        const ctx = {
          sock,
          msg,
          from,
          sender,
          isGroup,
          isOwner,
          body,
          args,
          text: args.join(' '),
          command,
          prefix: config.prefix,
          config,
          settings,
          saveSettings,
          plugins: [...new Set(plugins.values())],
          reloadPlugins: loadPlugins
        }

        // ---- Indikator proses lewat reaksi emoji: ⏳ saat menunggu, ✅ saat selesai, ❌ saat gagal ----
        const state = { waiting: false, failed: false }
        const react = (emoji) => sock.sendMessage(from, { react: { text: emoji, key: msg.key } }).catch(() => {})
        ctx.react = (emoji = '⏳') => {
          if (emoji === '⏳') {
            if (state.waiting) return Promise.resolve()
            state.waiting = true
          }
          return react(emoji)
        }
        ctx.reply = (text) => {
          const t = String(text)
          if (WAIT_RE.test(t)) return ctx.react('⏳') // "Mengunduh..." dll tidak dikirim sebagai chat
          if (state.waiting && FAIL_RE.test(t.slice(0, 120))) state.failed = true
          return sock.sendMessage(from, { text }, { quoted: msg })
        }
        // perintah yang berjalan lebih dari ±1,2 detik otomatis diberi ⏳
        const slowTimer = plugin.selfReact ? null : setTimeout(() => ctx.react('⏳'), 1200)

        if (plugin.owner && !isOwner) {
          clearTimeout(slowTimer)
          await ctx.reply(config.mess.only.owner)
          continue
        }

        if ((plugin.group || plugin.admin || plugin.botAdmin) && !isGroup) {
          clearTimeout(slowTimer)
          await ctx.reply(config.mess.only.group)
          continue
        }

        // Plugin yang membaca isAdmin / isBotAdmin / groupMetadata dari ctx otomatis mendapat info grup
        // (sebelumnya hanya plugin ber-flag admin/botAdmin, sehingga swgc/absen/topchat selalu menolak admin).
        const wantsInfo = isGroup && !plugin.admin && !plugin.botAdmin && (plugin.needsInfo || /\b(isAdmin|isBotAdmin|groupMetadata)\b/.test(String(plugin.run)))
        if (wantsInfo) {
          try {
            const info = await getGroupInfo(sock, from, sender)
            ctx.groupMetadata = info.metadata
            ctx.isAdmin = info.isAdmin
            ctx.isBotAdmin = info.isBotAdmin
          } catch (err) {
            console.log('[GROUP] gagal membaca info grup:', err.message)
            ctx.isAdmin = false
            ctx.isBotAdmin = false
          }
        }

        if (plugin.admin || plugin.botAdmin) {
          const info = await getGroupInfo(sock, from, sender)
          if (plugin.admin && !info.isAdmin && !isOwner) {
            clearTimeout(slowTimer)
            await ctx.reply(config.mess.only.admin)
            continue
          }
          if (plugin.botAdmin && !info.isBotAdmin) {
            clearTimeout(slowTimer)
            await ctx.reply(config.mess.only.badmin)
            continue
          }
          ctx.groupMetadata = info.metadata
          ctx.isAdmin = info.isAdmin
          ctx.isBotAdmin = info.isBotAdmin
        }

        // ---- Mode bertahan hidup: tiap fitur memakai energi, saldo, dan limit (lib/survival.js) ----
        let spent = null
        try {
          const gate = require("../survival.js").charge({ sender, plugin, command, isOwner, isPremium: require("../adapter/owner.js").isPremium(sender) })
          if (gate.block) { clearTimeout(slowTimer); await ctx.reply(gate.block); continue }
          spent = gate
        } catch (err) { console.log('[SURVIVAL]', err.message) }

        try { require("../cmdstats.js").hit(plugin.name || command, sender) } catch {}
        const player = addExp(sender, 10)
        if (msg.pushName) player.name = msg.pushName
        const tCmd = Date.now()
        try {
          const names = [].concat(plugin.command).map((c) => String(c).toLowerCase())
          const richui = require("../richui.js")
          await richui.run(
            {
              t0: Date.now(), name: msg.pushName || '', number: String(sender || '').split('@')[0].split(':')[0], category: plugin.category, command, body: ctx.body,
              title: String(plugin.name || command).replace(/[-_]+/g, ' '), icon: require("../menuicons.js").cmdIcon(plugin, plugin.category),
              plain: names.some((n) => richui.OPTS.plain.has(n)),
              // metadata untuk panduan & detail eksekusi otomatis (lib/uidoc.js)
              desc: plugin.desc || '', usage: plugin.usage || '', aliases: names, isGroup, isOwner,
              owner: !!plugin.owner, admin: !!plugin.admin, group: !!plugin.group, botAdmin: !!plugin.botAdmin,
              groupName: ctx.groupMetadata?.subject || ''
            },
            () => require("../menuflow.js").wrap(ctx, command, () => plugin.run(ctx))
          )
          clearTimeout(slowTimer)
          ui.cmd(command, !state.failed, Date.now() - tCmd)
          if (state.waiting) await react(state.failed ? '❌' : '✅')
        } catch (err) {
          clearTimeout(slowTimer)
          ui.cmd(command, false, Date.now() - tCmd)
          try { require("../errorlog.js").log(`.${prefixless(command)}  (plugin ${plugin.name || '?'})`, err, { Pengirim: String(sender || '').split('@')[0], Chat: isGroup ? (ctx.groupMetadata?.subject || from) : 'pribadi', Perintah: body }) } catch { console.log('[ERROR]', command, err) }
          if (spent && spent.refund) spent.refund() // fitur gagal -> biaya dikembalikan
          if (state.waiting) await react('❌')
          await sock.sendMessage(from, { text: config.mess.error.fitur }, { quoted: msg }).catch(() => {})
        }
      } catch (err) {
        try { require("../errorlog.js").log('handler pesan', err) } catch { console.log('[ERROR] handler pesan:', err) }
      }
    }
  }
  sock.ev.on('messages.upsert', (ev) => handleUpsert(sock, ev))
  global.__vxHandleUpsert = handleUpsert
}

// Satu folder session = satu proses. Dua proses sekaligus merusak sesi enkripsi (Bad MAC).
{
  const lockDir = path.join(ROOT, config.sessionDir)
  fs.mkdirSync(lockDir, { recursive: true })
  const lock = require("../singleton.js").acquire(path.join(lockDir, '.bot.pid'))
  if (!lock.ok && !process.env.ALLOW_MULTI) {
    console.log(`\n[STOP] Bot ini sudah berjalan di proses lain (PID ${lock.pid}).`)
    console.log('Menjalankan dua bot dengan folder session yang sama merusak enkripsi (error "Bad MAC").')
    console.log(`Hentikan yang lama dulu:  kill ${lock.pid}   (atau pm2 stop all / tutup tab Termux lain)\n`)
    process.exit(1)
  }
}

{
  const code = owners.newClaimCode()
  ui.note('OWNER', `${ui.C.gray('kalau bot bilang "hanya untuk owner", kirim di chat pribadi:')} ${ui.bold(ui.C.yellow(config.prefix + 'claimowner ' + code))} ${ui.C.gray('(30 mnt, sekali pakai)')}`)
}

loadPlugins()
startBot()

// unhandledRejection / uncaughtException sudah ditangani lib/errorlog.js (tampil di console + logs/error.js)

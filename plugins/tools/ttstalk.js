// tools/ttstalk — profil & statistik akun TikTok (scraper langsung ke tiktok.com, fallback ke API internal TikTok)
const axios = require('axios')
const zt = require("../../lib/adapter/zt.js")

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9,id;q=0.8',
  Referer: 'https://www.tiktok.com/',
  'Upgrade-Insecure-Requests': '1'
}

function normalizeUsername(raw) {
  const t = String(raw || '').trim()
  if (!t) return ''
  try {
    if (/^https?:\/\//i.test(t)) return new URL(t).pathname.match(/@([A-Za-z0-9._]+)/)?.[1] || ''
  } catch {}
  return t.replace(/^@+/, '').split(/[/?#]/)[0].trim()
}

function build(username, u, st, extra = {}) {
  return {
    username: u?.uniqueId || username,
    userId: u?.id != null ? String(u.id) : null,
    secUid: u?.secUid || null,
    nickname: u?.nickname ?? extra.nickname ?? null,
    signature: u?.signature ?? extra.signature ?? null,
    verified: typeof u?.verified === 'boolean' ? u.verified : null,
    privateAccount: typeof u?.privateAccount === 'boolean' ? u.privateAccount : null,
    region: u?.region || null,
    followerCount: st?.followerCount ?? null,
    followingCount: st?.followingCount ?? null,
    heartCount: st?.heartCount ?? st?.heart ?? null,
    videoCount: st?.videoCount ?? null,
    friendCount: st?.friendCount ?? null,
    avatarUrl: u?.avatarLarger || u?.avatarMedium || u?.avatarThumb || extra.avatarUrl || null
  }
}

function fromHtml(html, username) {
  if (typeof html !== 'string' || !html) return build(username, null, null)
  const uni = html.match(/<script\s+id=["']__UNIVERSAL_DATA_FOR_REHYDRATION__["'][^>]*>([\s\S]*?)<\/script>/i)
  if (uni?.[1]) {
    try {
      const scope = JSON.parse(uni[1].trim())?.__DEFAULT_SCOPE__ || {}
      const d = scope['webapp.user-detail']?.userInfo || scope['webapp.user-detail'] || null
      const user = d?.user || null
      const stats = d?.stats || d?.statsV2 || null
      if (user || stats) return build(username, user, stats)
    } catch {}
  }
  const sigi = html.match(/<script\s+id=["']SIGI_STATE["'][^>]*>([\s\S]*?)<\/script>/i)
  if (sigi?.[1]) {
    try {
      const j = JSON.parse(sigi[1].trim())
      const users = j?.UserModule?.users || {}
      const key = Object.keys(users).find((k) => String(users[k]?.uniqueId || '').toLowerCase() === username.toLowerCase()) || Object.keys(users)[0]
      if (key) return build(username, users[key], j?.UserModule?.stats?.[key] || null)
    } catch {}
  }
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s*\|\s*TikTok.*$/i, '').trim()
  const desc = html.match(/<meta\s+[^>]*name=["']description["'][^>]*content=["']([\s\S]*?)["'][^>]*>/i)?.[1]?.trim()
  const img = html.match(/<meta\s+[^>]*property=["']og:image["'][^>]*content=["']([\s\S]*?)["'][^>]*>/i)?.[1]?.trim()
  return build(username, null, null, { nickname: title, signature: desc, avatarUrl: img })
}

async function viaApi(username, secUid, profileUrl) {
  try {
    const r = await axios.get('https://www.tiktok.com/api/user/detail/', {
      timeout: 12000, params: { uniqueId: username, ...(secUid ? { secUid } : {}) },
      headers: { ...HEADERS, Accept: 'application/json, text/plain, */*', Referer: profileUrl }, validateStatus: () => true
    })
    const info = r.data?.userInfo || r.data?.data?.userInfo
    if (r.status >= 200 && r.status < 300 && info && (info.user || info.stats)) return build(username, info.user, info.stats)
  } catch {}
  return null
}

async function scrape(input) {
  const username = normalizeUsername(input)
  if (!username) return { ok: false, error: 'Input username atau URL profil TikTok tidak valid.' }
  const profileUrl = `https://www.tiktok.com/@${encodeURIComponent(username)}`
  try {
    const res = await axios.get(profileUrl, { timeout: 15000, maxRedirects: 5, headers: HEADERS, validateStatus: () => true })
    let account = fromHtml(typeof res.data === 'string' ? res.data : '', username)
    if (account.followerCount === null && account.userId === null) {
      const api = await viaApi(username, account.secUid, profileUrl)
      if (api) account = { ...account, ...api, nickname: api.nickname ?? account.nickname, signature: api.signature ?? account.signature, avatarUrl: api.avatarUrl ?? account.avatarUrl }
    }
    return { ok: res.status >= 200 && res.status < 400, status: res.status, account }
  } catch (err) {
    return { ok: false, error: err?.message || 'Gagal mengambil detail akun TikTok.' }
  }
}

module.exports = {
  name: 'ttstalk',
  command: ['ttstalk', 'tiktokstalk', 'stalktt'],
  category: 'tools',
  emoji: '🎵',
  desc: 'Lihat profil & statistik akun TikTok',
  usage: '<username / link profil>',
  run: async ({ sock, msg, from, args, prefix, reply }) => {
    const input = zt.input(msg, args)
    if (!normalizeUsername(input)) return reply(`Masukkan username TikTok.\nContoh: ${prefix}ttstalk tiktok`)
    await reply('⏳ Mencari akun TikTok...')
    const r = await scrape(input)
    const a = r.account
    if (!r.ok || !a || (a.followerCount === null && a.userId === null && !a.nickname)) return reply(`❌ Akun TikTok tidak ditemukan atau tidak bisa diambil.${r.error ? `\n${r.error}` : ''}`)
    const link = `https://www.tiktok.com/@${a.username}`
    await zt.profileCard(sock, from, msg, {
      icon: '🎵', eyebrow: 'Profil TikTok', name: a.nickname || a.username, sub: `@${a.username}`, photo: a.avatarUrl, text: a.signature || '',
      chips: [a.verified ? '✅ Terverifikasi' : '', a.privateAccount ? '🔒 Privat' : ''].filter(Boolean),
      rows: [['Region', a.region], ['User ID', a.userId], ['Pengikut', zt.n(a.followerCount)], ['Mengikuti', zt.n(a.followingCount)], ['Total like', zt.n(a.heartCount)], ['Total video', zt.n(a.videoCount)], ['Teman', zt.n(a.friendCount)], ['Profil', link]],
      copy: [{ label: 'Salin link', value: link }]
    })
  }
}

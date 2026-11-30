// stalker/robloxstalk — profil lengkap akun Roblox (username / userId): detail, presence, friends, followers, grup, badge, game
const axios = require('axios')
const zt = require("../../lib/adapter/zt.js")

const H = {
  Accept: 'application/json, text/plain, */*',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  Referer: 'https://www.roblox.com/'
}
const T = 15000
const getJ = (url, params) => axios.get(url, { headers: H, params, timeout: T }).then((r) => r.data)
const postJ = (url, body) => axios.post(url, body, { headers: { ...H, 'Content-Type': 'application/json' }, timeout: T }).then((r) => r.data)
const first = (r) => (r && Array.isArray(r.data) ? r.data[0] || null : null)
const PRESENCE = ['Offline', 'Online', 'Sedang bermain', 'Di Roblox Studio']

async function scrape(input) {
  const raw = String(input || '').trim()
  if (!raw) return { ok: false, error: 'Input username atau userId tidak boleh kosong.' }
  try {
    let userId
    if (/^\d+$/.test(raw)) userId = Number(raw)
    else {
      const look = first(await postJ('https://users.roblox.com/v1/usernames/users', { usernames: [raw], excludeBannedUsers: false }))
      if (!look?.id) return { ok: false, error: `Akun Roblox "${raw}" tidak ditemukan.` }
      userId = look.id
    }
    const detail = await getJ(`https://users.roblox.com/v1/users/${userId}`)
    const ok = (p) => p.then((v) => v, () => null)
    const [presence, head, friends, followers, followings, groups, badges, games] = await Promise.all([
      ok(postJ('https://presence.roblox.com/v1/presence/users', { userIds: [Number(userId)] }).then((r) => r.userPresences?.[0] || null)),
      ok(getJ('https://thumbnails.roblox.com/v1/users/avatar-headshot', { userIds: userId, size: '420x420', format: 'Png', isCircular: false }).then(first)),
      ok(getJ(`https://friends.roblox.com/v1/users/${userId}/friends/count`).then((r) => r.count)),
      ok(getJ(`https://friends.roblox.com/v1/users/${userId}/followers/count`).then((r) => r.count)),
      ok(getJ(`https://friends.roblox.com/v1/users/${userId}/followings/count`).then((r) => r.count)),
      ok(getJ(`https://groups.roblox.com/v1/users/${userId}/groups/roles`).then((r) => r.data || [])),
      ok(getJ(`https://badges.roblox.com/v1/users/${userId}/badges`, { limit: 100, sortOrder: 'Desc' }).then((r) => r.data || [])),
      ok(getJ(`https://games.roblox.com/v2/users/${userId}/games`, { accessFilter: 'Public', limit: 50, sortOrder: 'Asc' }).then((r) => r.data || []))
    ])
    return { ok: true, userId, detail, presence, avatar: head?.imageUrl || null, friends, followers, followings, groups: groups || [], badges: badges || [], games: games || [] }
  } catch (err) {
    const msg = err?.response?.data?.errors?.[0]?.message || err?.message || 'Gagal mengambil detail akun Roblox.'
    return { ok: false, error: msg }
  }
}

module.exports = {
  name: 'robloxstalk',
  command: ['robloxstalk', 'rbxstalk', 'roblox'],
  category: 'stalker',
  emoji: '🎮',
  desc: 'Profil lengkap akun Roblox (username / userId)',
  usage: '<username / userId>',
  run: async ({ sock, msg, from, args, prefix, reply }) => {
    const input = zt.input(msg, args).split(/\s+/)[0]
    if (!input) return reply(`Masukkan username atau userId Roblox.\nContoh: ${prefix}robloxstalk Roblox`)
    await reply('⏳ Mencari akun Roblox...')
    const r = await scrape(input)
    if (!r.ok) return reply(`❌ ${r.error}`)
    const d = r.detail || {}
    const link = `https://www.roblox.com/users/${r.userId}/profile`
    const topGroups = r.groups.slice(0, 3).map((g) => g.group?.name).filter(Boolean).join(', ')
    const topGames = r.games.slice(0, 3).map((g) => g.name).filter(Boolean).join(', ')
    await zt.profileCard(sock, from, msg, {
      icon: '🎮', eyebrow: 'Profil Roblox', name: d.displayName || d.name, sub: `@${d.name}`, photo: r.avatar, text: d.description || '',
      chips: [d.hasVerifiedBadge ? '✅ Terverifikasi' : '', d.isBanned ? '🚫 Diblokir' : ''].filter(Boolean),
      rows: [
        ['User ID', r.userId], ['Dibuat', d.created ? String(d.created).slice(0, 10) : ''], ['Status', PRESENCE[r.presence?.userPresenceType] || ''],
        ['Lokasi terakhir', r.presence?.lastLocation], ['Teman', zt.n(r.friends)], ['Pengikut', zt.n(r.followers)], ['Mengikuti', zt.n(r.followings)],
        ['Grup', r.groups.length ? `${r.groups.length}${topGroups ? ` (${topGroups})` : ''}` : '0'], ['Badge', r.badges.length], ['Game publik', r.games.length ? `${r.games.length}${topGames ? ` (${topGames})` : ''}` : '0'], ['Profil', link]
      ],
      copy: [{ label: 'Salin link', value: link }]
    })
  }
}

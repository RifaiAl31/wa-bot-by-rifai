// .cekdep — owner: cek paket npm yang dibutuhkan fitur sudah terpasang atau belum.
const S = require("../../lib/adapter/core.js")
const path = require('path')
const { createRequire } = require('module')

const handler = async (m, { reply }) => {
	const req = createRequire(path.join(process.cwd(), 'index.js'))
	const pk = req(path.join(process.cwd(), 'package.json'))
	const all = { ...(pk.dependencies || {}), ...(pk.optionalDependencies || {}) }
	const missing = []
	for (const name of Object.keys(all)) {
		try { req.resolve(name) } catch (e) {
			try { req.resolve(name + '/package.json') } catch { missing.push(name) }
		}
	}
	if (!missing.length) return reply(`✅ Semua ${Object.keys(all).length} paket terpasang.`)
	return reply(`⚠️ *${missing.length} paket belum terpasang:*\n\n${missing.map((x) => '• ' + x).join('\n')}\n\nJalankan: \`npm install\` lalu restart bot.\nFitur yang butuh paket di atas akan menampilkan "Dependensi belum terpasang".`)
}

handler.command = ['cekdep', 'cekfitur']
handler.owner = true

module.exports = S.wrap(handler, { category: 'owner' })

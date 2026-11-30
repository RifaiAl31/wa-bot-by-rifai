// owner/owner-cekidgc — satu file: metadata + kode fitur (gabungan dari engine2/plugins/owner/owner-cekidgc.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "cekidgrup"
  ],
  "category": "owner",
  "owner": true,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur cekidgrup (dari LUXURY-pack)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/owner").split('\\').join('/')
module.exports = __vx.plugin("owner/owner-cekidgc", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/owner-cekidgc.js'
  const __vxExports = {};
  let handler = async (m) => {
    if (!m.isGroup) throw 'Fitur ini hanya bisa dipakai di grup!'
  
    let id = m.chat
    m.reply(`🆔 *ID Grup:*\n${id}`)
  }
  
  handler.help = ['cekidgc']
  handler.tags = ['owner']
  handler.command = /^cekid(gc|grup)?$/i
  handler.owner = true
  handler.limit = false
  
  const __vxDefault = handler
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})

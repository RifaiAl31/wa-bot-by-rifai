// premium/cekswgc — satu file: metadata + kode fitur (gabungan dari engine2/plugins/premium/cekswgc.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "cekswgc"
  ],
  "category": "premium",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur cekswgc (dari LUXURY-pack)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/premium").split('\\').join('/')
module.exports = __vx.plugin("premium/cekswgc", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/cekswgc.js'
  const __vxExports = {};
  let handler = async (m) => {
    console.log(
      JSON.stringify(m.message, null, 2)
    )
  
    m.reply('Pesan berhasil dilog ke console.')
  }
  
  handler.command = /^cekswgc$/i
  
  const __vxDefault = handler
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})

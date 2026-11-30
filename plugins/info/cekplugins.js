// info/cekplugins — fitur tambahan (plugins.zip), disesuaikan untuk LUXURY
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "cekplugins"
  ],
  "category": "info",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur cekplugins",
  "usage": ".cekplugins"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/info/cekplugins", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/cekplugins.js"
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxImp = async (m) => { const r = require(m); return r && r.__esModule ? r : Object.assign({ default: r }, r) };
  const __vxExports = {};
  let handler = async (m, { conn }) => {
      let pluginsObj = (global.pg || (typeof pg !== 'undefined' ? pg : null))?.plugins || global.plugins || {};
      let keys = Object.keys(pluginsObj);
      
      let text = `📊 *PLUGIN INSPECTOR*\n\n` +
                 `🔹 *Total Plugin Loaded:* ${keys.length} file\n\n` +
                 `📋 *Contoh 10 Plugin Pertama:*\n`;
  
      for (let i = 0; i < Math.min(10, keys.length); i++) {
          text += `├─ ⚡ \`${keys[i]}\`\n`;
      }
      text += `└─────────────────────────`;
  
      m.reply(text.trim());
  };
  
  handler.help = ['cekplugins'];
  handler.tags = ['info'];
  handler.command = /^cekplugins$/i;
  
  
  
  const __vxDefault = handler

  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  for (const k of ['before', 'all']) { if (typeof __vxExports[k] === 'function' && typeof __vxDefault === 'function' && !__vxDefault[k]) __vxDefault[k] = __vxExports[k] }
  return __vxExports
})

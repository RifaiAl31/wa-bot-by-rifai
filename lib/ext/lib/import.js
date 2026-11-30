'use strict'
Object.defineProperty(exports, "__esModule", { value: true });
const __vxExports = {};
// Shim LUXURY: buttons-send.js milik LUXURY meng-import '../import.js' (import global LUXURY yang berat).
// Di LUXURY cukup menyediakan global yang dipakai helper pengirim.
const polls = {}
if (typeof global.getPollCommands !== 'function') global.getPollCommands = () => polls



Object.defineProperties(exports, Object.getOwnPropertyDescriptors(__vxExports));

// PM2: pm2 start bin/ecosystem.config.js
const path = require('path')
module.exports = {
  apps: [
    {
      name: 'LUXURY',
      script: 'index.js',
      cwd: path.join(__dirname, '..'),
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      env: { NODE_ENV: 'production' }
    }
  ]
}

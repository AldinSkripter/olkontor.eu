// pm2-Konfiguration (Alternative zu systemd). Start: pm2 start deploy/pm2/ecosystem.config.cjs && pm2 save && pm2 startup
module.exports = {
  apps: [
    {
      name: 'oelkontor',
      script: 'server.js',
      cwd: '/srv/oelkontor/app',
      instances: 1, // eine Instanz: Caches und Rate-Limits sind für einen Prozess ausgelegt
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '600M',
      kill_timeout: 15000,
      env: {
        NODE_ENV: 'production',
        PORT: '3000',
        HOSTNAME_BIND: '127.0.0.1',
        // DATABASE_URL, APP_SECRET usw. stehen in /srv/oelkontor/app/.env (wird von server.js geladen)
      },
    },
  ],
};

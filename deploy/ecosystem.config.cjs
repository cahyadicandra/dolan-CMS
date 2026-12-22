// Konfigurasi PM2 untuk menjalankan DOLAN API di server produksi.
// Jalankan dari root repo: pm2 start deploy/ecosystem.config.cjs && pm2 save
module.exports = {
  apps: [
    {
      name: 'dolan-api',
      cwd: './api',
      script: 'src/index.js',
      instances: 1, // WAJIB 1 karena state permainan Socket.IO disimpan di memori proses
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
  ],
};

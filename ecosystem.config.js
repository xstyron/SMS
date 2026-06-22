// PM2 ecosystem file — used on Ubuntu/Linux for production
// Usage: pm2 start ecosystem.config.js
module.exports = {
  apps: [
    {
      name: 'sms-server',
      script: './server/src/app.js',
      cwd: __dirname,
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 5000,
      },
      env_development: {
        NODE_ENV: 'development',
        PORT: 5000,
      },
    },
  ],
};

module.exports = {
  apps: [
    {
      name: 'ai-library-os-backend',
      script: './index.js',
      instances: 'max',
      exec_mode: 'cluster',
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'development',
        PORT: 5000
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: process.env.PORT || 5000
      },
      kill_timeout: 10000,
      listen_timeout: 10000
    }
  ]
};

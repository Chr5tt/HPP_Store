'use strict';
require('dotenv').config();
const { createApp } = require('./app');
const { sequelize } = require('./models');
const { validateSchema } = require('./config/validateSchema');

async function start() {
  await sequelize.authenticate();
  await validateSchema();
  console.log(`MySQL terhubung: ${process.env.DB_NAME}@${process.env.DB_HOST || 'localhost'}`);
  const app = await createApp();
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '0.0.0.0';
  const server = app.listen(port, host, () => {
    console.log(`Express berjalan di http://${host}:${port}`);
    console.log(`Apollo GraphQL: http://localhost:${port}/graphql`);
  });
  const shutdown = async () => { server.close(async()=>{await app.locals.apollo.stop();await sequelize.close();process.exit(0);}); };
  process.on('SIGINT',shutdown); process.on('SIGTERM',shutdown);
}
start().catch(err=>{console.error('Gagal menjalankan backend:',err.message);process.exit(1);});

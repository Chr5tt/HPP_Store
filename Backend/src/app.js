'use strict';
const express = require('express');
const cors = require('cors');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@as-integrations/express5');
const apiRouter = require('./routes/api');
const { optionalAuth } = require('./middleware/authMiddleware');
const { typeDefs, resolvers } = require('./graphql/schema');
const { sequelize } = require('./models');

async function createApp() {
  const app = express();
  const origins = (process.env.CORS_ORIGIN || '').split(',').map(x=>x.trim()).filter(Boolean);
  app.disable('x-powered-by');
  app.set('trust proxy', process.env.TRUST_PROXY === '1');
  app.use((req,res,next)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','same-origin');res.setHeader('Cache-Control','no-store');next();});
  app.use(cors({ origin: origins.length ? origins : true, credentials: true, methods:['GET','POST','PUT','PATCH','DELETE','OPTIONS'], allowedHeaders:['Content-Type','Authorization','X-Requested-With'] }));
  app.use(express.json({ limit: '1mb' }));
  app.get('/', (req,res)=>res.json({data:{name:'WarungKu HPP API',version:'2.0.0',status:'running',health:'/api/health',graphql:'/graphql'}}));
  app.use('/api', apiRouter);

  const apollo = new ApolloServer({ typeDefs, resolvers, introspection: process.env.NODE_ENV !== 'production' });
  await apollo.start();
  app.use('/graphql', optionalAuth, expressMiddleware(apollo, { context: async ({req}) => ({ user:req.user || null }) }));

  app.use((err,req,res,next)=>{
    if(res.headersSent) return next(err);
    const code = err.name === 'SequelizeUniqueConstraintError' ? 409 : err.name === 'SequelizeForeignKeyConstraintError' ? 409 : 500;
    const message = code===500 ? 'Terjadi kesalahan pada server.' : 'Data bertentangan dengan data yang sudah ada atau relasi database.';
    if(process.env.NODE_ENV!=='production') console.error(err);
    res.status(code).json({error:{code:code===500?'INTERNAL_ERROR':'DATABASE_CONFLICT',message}});
  });
  app.locals.apollo = apollo;
  app.locals.sequelize = sequelize;
  return app;
}
module.exports = { createApp };

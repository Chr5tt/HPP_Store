'use strict';
const { GraphQLScalarType, GraphQLError, Kind } = require('graphql');
const { User, Category, Product, ProductCost, HppHistory, Sale, Store, UserSetting } = require('../models');
const { calculateChecked } = require('../lib/hpp');
const { HttpError } = require('../lib/errors');

const typeDefs = `
  scalar JSON
  type User { id: ID!, name: String!, email: String!, phone: String, role: String!, status: String! }
  type Category { id: ID!, name: String!, is_active: Boolean, sort_order: Int }
  type Product { id: ID!, user_id: ID!, category_id: ID, name: String!, emoji: String, portions: Int!, selling_price: Float!, total_bahan: Float, total_biaya: Float, hpp_total: Float, hpp_per_portion: Float, profit_per_portion: Float, margin_percent: Float, category: Category, items: [ProductCost!], history: [HppHistory!] }
  type ProductCost { id: ID!, kind: String!, name: String!, emoji: String, amount: Float!, sort_order: Int }
  type HppHistory { id: ID!, hpp_per_portion: Float!, selling_price: Float!, margin_percent: Float, created_at: String }
  type Sale { id: ID!, product_id: ID!, quantity: Int!, unit_price: Float!, unit_hpp: Float!, sold_at: String, product: Product }
  type Store { id: ID!, name: String!, open_time: String, close_time: String, address: String }
  type UserSetting { user_id: ID!, notif_orders: Boolean, notif_hpp: Boolean, notif_weekly: Boolean, notif_promo: Boolean, dark_mode: Boolean, animations: Boolean, click_sound: Boolean, language: String }
  type HppCalculation { portions: Int!, total_bahan: Float!, total_biaya: Float!, hpp_total: Float!, hpp_per_portion: Float!, selling_price: Float!, profit_per_portion: Float!, margin_percent: Float, margin_level: String!, suggested_price: Float! }
  type Query { me: User, categories: [Category!]!, products: [Product!]!, product(id: ID!): Product, sales: [Sale!]!, store: Store, settings: UserSetting }
  type Mutation { calculateHpp(portions: Int!, items: [JSON!]!, selling_price: Float, target_margin: Float): HppCalculation! }
`;
function parseJsonLiteral(ast) {
  if (ast.kind === Kind.STRING) return ast.value;
  if (ast.kind === Kind.INT || ast.kind === Kind.FLOAT) return Number(ast.value);
  if (ast.kind === Kind.BOOLEAN) return ast.value;
  if (ast.kind === Kind.OBJECT) return Object.fromEntries(ast.fields.map(f => [f.name.value, parseJsonLiteral(f.value)]));
  if (ast.kind === Kind.LIST) return ast.values.map(parseJsonLiteral);
  if (ast.kind === Kind.NULL) return null;
  return undefined;
}
const JSONScalar = new GraphQLScalarType({
  name: 'JSON',
  serialize: v => v,
  parseValue: v => v,
  parseLiteral(ast) { return parseJsonLiteral(ast); }
});
const requireUser = (ctx) => {
  if (!ctx.user) throw new GraphQLError('Silakan login terlebih dahulu.', { extensions: { code: 'UNAUTHENTICATED', http: { status: 401 } } });
  return ctx.user;
};
const iso = (v) => (v ? new Date(v).toISOString() : null);
const resolvers = {
  HppHistory: { created_at: (o) => iso(o.created_at) },
  Sale: { sold_at: (o) => iso(o.sold_at) },
  JSON: JSONScalar,
  Query: {
    me: (_,__,ctx) => ctx.user ? ctx.user : null,
    categories: (_,__,ctx) => { requireUser(ctx); return Category.findAll({where:{is_active:true},order:[['sort_order','ASC']]}); },
    products: (_,__,ctx) => { requireUser(ctx); const where={deleted_at:null}; if(ctx.user.role==='user')where.user_id=ctx.user.id; return Product.findAll({where,include:[{model:Category,as:'category'},{model:ProductCost,as:'items'},{model:HppHistory,as:'history'}],order:[['created_at','DESC']]}); },
    product: (_, {id},ctx) => { requireUser(ctx); const where={id,deleted_at:null};if(ctx.user.role==='user')where.user_id=ctx.user.id;return Product.findOne({where,include:[{model:Category,as:'category'},{model:ProductCost,as:'items'},{model:HppHistory,as:'history'}]}); },
    sales: (_,__,ctx) => { requireUser(ctx); if(ctx.user.role==='admin')return Sale.findAll({include:[{model:Product,as:'product'}],order:[['sold_at','DESC']],limit:200});return Sale.findAll({where:{user_id:ctx.user.id},include:[{model:Product,as:'product'}],order:[['sold_at','DESC']],limit:200}); },
    store: (_,__,ctx) => { requireUser(ctx); return Store.findOne({where:{user_id:ctx.user.id}}); },
    settings: (_,__,ctx) => { requireUser(ctx); return UserSetting.findByPk(ctx.user.id); },
  },
  Mutation: {
    calculateHpp: (_,args,ctx) => {
      requireUser(ctx);
      try { return calculateChecked(args); }
      catch (e) { if (e instanceof HttpError) throw new GraphQLError(e.message, { extensions: { code: 'BAD_USER_INPUT', details: e.details } }); throw e; }
    },
  },
};
module.exports = { typeDefs, resolvers };

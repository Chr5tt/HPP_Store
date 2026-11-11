'use strict';
const { sequelize, Category, AppSetting, User, Store, UserSetting } = require('./models');
const { hashPassword } = require('./lib/security');

async function bootstrap() {
  // Database harus sudah diimpor dari dump MySQL. Tidak menjalankan sync({alter:true})
  // agar skema dan data yang sudah ada tidak tertimpa.
  await sequelize.authenticate();
  const defaults = ['Makanan','Minuman','Snack'];
  for (let i=0;i<defaults.length;i++) await Category.findOrCreate({where:{name:defaults[i]},defaults:{is_active:true,sort_order:i+1}});
  await AppSetting.findOrCreate({where:{key:'registration_open'},defaults:{value:'1'}});
  const email=(process.env.ADMIN_EMAIL||'admin@warungku.id').toLowerCase();
  let admin=await User.findOne({where:{email}});
  if(!admin && process.env.ADMIN_PASSWORD){
    admin=await User.create({name:process.env.ADMIN_NAME||'Administrator',email,phone:'',address:'',password_hash:await hashPassword(process.env.ADMIN_PASSWORD),role:'admin',status:'active',must_change_password:false,failed_attempts:0,created_at:new Date(),updated_at:new Date()});
    await UserSetting.findOrCreate({where:{user_id:admin.id}});
  }
  return {admin};
}
if(require.main===module) bootstrap().then(()=>{console.log('Bootstrap MySQL selesai.');return sequelize.close();}).catch(e=>{console.error(e);process.exit(1);});
module.exports={bootstrap};

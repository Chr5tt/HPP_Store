require('dotenv').config();
const { sequelize, User, UserSetting } = require('./src/models');
const { hashPassword } = require('./src/lib/security');

(async () => {
  const password = process.argv[2];
  if (!password || password.length < 8) {
    console.error('Pakai: node reset-admin.js PasswordBaru123');
    process.exit(1);
  }
  const email = (process.env.ADMIN_EMAIL || 'admin@warungku.id').toLowerCase();
  const hash = await hashPassword(password);
  let user = await User.findOne({ where: { email } });
  if (user) {
    await user.update({ password_hash: hash, role: 'admin', status: 'active', failed_attempts: 0, locked_until: null, must_change_password: false, updated_at: new Date() });
    console.log('Password admin diperbarui:', email);
  } else {
    user = await User.create({ name: 'Administrator', email, phone: '', address: '', password_hash: hash, role: 'admin', status: 'active' });
    await UserSetting.findOrCreate({ where: { user_id: user.id }, defaults: { user_id: user.id } });
    console.log('Admin dibuat:', email);
  }
  await sequelize.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
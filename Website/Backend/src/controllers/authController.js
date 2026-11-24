'use strict';
const { Op } = require('sequelize');
const { User, Session, Store, UserSetting, AppSetting, AuditLog, Notification, sequelize } = require('../models');
const { hashPassword, verifyPassword, needsRehash, dummyVerify } = require('../lib/security');
const { check, checkPasswordPolicy } = require('../lib/validate');
const { E, HttpError } = require('../lib/errors');
const { safeUser, createSession, setSessionCookie } = require('../lib/http');

const registerSchema = {
  name: { type: 'string', required: true, min: 2, max: 191, label: 'Nama' },
  email: { type: 'email', required: true, max: 191, label: 'Email' },
  phone: { type: 'phone', allowEmpty: true, max: 50, label: 'Telepon' },
  store_name: { type: 'string', allowEmpty: true, max: 191, label: 'Nama toko' },
};

async function login(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) throw new HttpError(422, 'VALIDATION_ERROR', 'Email dan password wajib diisi.');
  const invalid = () => new HttpError(401, 'INVALID_CREDENTIALS', 'Email atau password salah.');
  if (password.length > 128) throw invalid();

  const user = await User.findOne({ where: { email } });
  if (!user) { await dummyVerify(password); throw invalid(); }
  if (user.locked_until && new Date(user.locked_until) > new Date()) throw new HttpError(429, 'ACCOUNT_LOCKED', 'Akun dikunci sementara.');
  if (!(await verifyPassword(password, user.password_hash))) {
    const attempts = Number(user.failed_attempts || 0) + 1;
    await user.update(attempts >= 5 ? { failed_attempts: 0, locked_until: new Date(Date.now() + 15 * 60_000) } : { failed_attempts: attempts });
    throw invalid();
  }
  if (user.status !== 'active') throw new HttpError(403, 'ACCOUNT_DISABLED', 'Akun dinonaktifkan.');

  let session;
  await sequelize.transaction(async (t) => {
    const patch = { failed_attempts: 0, locked_until: null, last_login_at: new Date() };
    if (needsRehash(user.password_hash)) patch.password_hash = await hashPassword(password);
    await user.update(patch, { transaction: t });
    session = await createSession(user, req, t);
    await AuditLog.create({ user_id: user.id, actor_email: user.email, action: 'auth.login', entity: 'user', entity_id: user.id, ip: (req.ip || '').slice(0, 64) }, { transaction: t });
  });
  setSessionCookie(res, session.token, session.expiresAt);
  res.json({ data: { token: session.token, expires_at: session.expiresAt, user: safeUser(user) } });
}

async function register(req, res) {
  const v = check(req.body, registerSchema);
  checkPasswordPolicy(req.body.password, 'password');
  const setting = await AppSetting.findByPk('registration_open');
  if (setting?.value === '0') throw new HttpError(403, 'REGISTRATION_CLOSED', 'Pendaftaran ditutup.');
  if (await User.findOne({ where: { email: v.email } })) throw E.conflict('EMAIL_TAKEN', 'Email sudah terdaftar.');

  const password_hash = await hashPassword(req.body.password);
  let session;
  const user = await sequelize.transaction(async (t) => {
    const u = await User.create({ name: v.name, email: v.email, phone: v.phone || '', address: '', password_hash, role: 'user', status: 'active' }, { transaction: t });
    await Store.create({ user_id: u.id, name: v.store_name || `Warung ${v.name.split(' ')[0]}` }, { transaction: t });
    await UserSetting.create({ user_id: u.id }, { transaction: t });
    session = await createSession(u, req, t);
    return u;
  });
  setSessionCookie(res, session.token, session.expiresAt);
  res.status(201).json({ data: { token: session.token, expires_at: session.expiresAt, user: safeUser(user) } });
}

async function logout(req, res) {
  await req.session.update({ revoked_at: new Date() });
  res.clearCookie('sid', { httpOnly: true, sameSite: 'strict', path: '/' });
  res.json({ data: { logged_out: true } });
}

async function me(req, res) {
  const [store, settings, unread] = await Promise.all([
    Store.findOne({ where: { user_id: req.user.id } }),
    UserSetting.findByPk(req.user.id),
    Notification.count({ where: { user_id: req.user.id, is_read: false } }),
  ]);
  res.json({ data: { user: safeUser(req.user), store, settings, unread_notifications: unread } });
}

async function changePassword(req, res) {
  const old = String(req.body.current_password || '');
  const fresh = String(req.body.new_password || '');
  if (!(await verifyPassword(old, req.user.password_hash))) throw new HttpError(422, 'INVALID_PASSWORD', 'Password lama salah.');
  checkPasswordPolicy(fresh, 'new_password');
  if (fresh === old) throw E.validation({ new_password: 'Password baru harus berbeda dari password lama.' });
  if (req.body.confirm_password !== undefined && req.body.confirm_password !== fresh) throw E.validation({ confirm_password: 'Konfirmasi password tidak cocok.' });
  await req.user.update({ password_hash: await hashPassword(fresh), must_change_password: false, updated_at: new Date() });
  await Session.update({ revoked_at: new Date() }, { where: { user_id: req.user.id, id: { [Op.ne]: req.session.id }, revoked_at: null } });
  res.json({ data: { changed: true } });
}

module.exports = { login, register, logout, me, changePassword };

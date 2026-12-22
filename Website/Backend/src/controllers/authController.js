'use strict';
const { Op } = require('sequelize');
const { User, Session, Store, UserSetting, AppSetting, AuditLog, Notification, PasswordReset, sequelize, DeletedUser } = require('../models');
const { newToken, hashToken } = require('../lib/security');
const { sendMail } = require('../lib/mailer');
const { notifyAdmins } = require('../lib/notify');
const { hashPassword, verifyPassword, needsRehash, dummyVerify } = require('../lib/security');
const { check, checkPasswordPolicy } = require('../lib/validate');
const { E, HttpError } = require('../lib/errors');
const { safeUser, createSession, setSessionCookie, clientInfo } = require('../lib/http');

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
  if (!user) {
    await dummyVerify(password);
    // Akun yang dihapus admin tercatat di arsip: beri tahu dengan jelas agar pengguna tidak mengira salah ketik.
    const gone = await DeletedUser.findOne({ where: { email }, order: [['deleted_at', 'DESC']] });
    if (gone) {
      const when = new Intl.DateTimeFormat('id-ID', { timeZone: process.env.APP_TZ || 'Asia/Jakarta', dateStyle: 'long' }).format(new Date(gone.deleted_at));
      throw new HttpError(403, 'ACCOUNT_DELETED', `Akun dengan email ini sudah dihapus oleh admin pada ${when}. Anda bisa mendaftar kembali dengan email yang sama atau hubungi admin.`);
    }
    throw new HttpError(404, 'ACCOUNT_NOT_FOUND', 'Akun dengan email ini belum terdaftar. Silakan daftar terlebih dahulu.');
  }
  if (user.locked_until && new Date(user.locked_until) > new Date()) throw new HttpError(429, 'ACCOUNT_LOCKED', 'Akun dikunci sementara.');
  if (!(await verifyPassword(password, user.password_hash))) {
    const attempts = Number(user.failed_attempts || 0) + 1;
    await user.update(attempts >= 5 ? { failed_attempts: 0, locked_until: new Date(Date.now() + 15 * 60_000) } : { failed_attempts: attempts });
    if (attempts >= 5) {
      await notifyAdmins({
        type: 'account_locked', icon: 'lock', color: 'red', title: `Akun ${user.name} terkunci sementara`,
        body: `5 kali salah password berturut-turut. Akun dikunci 15 menit.\n\nNama: ${user.name}\nEmail: ${user.email}\nAlamat IP: ${req.ip || '-'}\n\nJika ini terus berulang, kemungkinan ada yang mencoba menebak password. Pertimbangkan reset password atau nonaktifkan akun dari menu Pengguna.`,
      });
    }
    throw new HttpError(401, 'WRONG_PASSWORD', 'Password salah. Periksa kembali password Anda.');
  }
  if (user.status !== 'active') throw new HttpError(403, 'ACCOUNT_DISABLED', 'Akun dinonaktifkan.');

  let session;
  await sequelize.transaction(async (t) => {
    const patch = { failed_attempts: 0, locked_until: null, last_login_at: new Date() };
    if (needsRehash(user.password_hash)) patch.password_hash = await hashPassword(password);
    await user.update(patch, { transaction: t });
    session = await createSession(user, req, t);
    await AuditLog.create({ user_id: user.id, actor_email: user.email, action: 'auth.login', entity: 'user', entity_id: user.id, ip: (req.ip || '').slice(0, 64), ...clientInfo(req) }, { transaction: t });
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
  await notifyAdmins({
    type: 'user_registered', icon: 'userplus', color: 'green', title: `Pengguna baru: ${user.name}`,
    body: `${user.name} baru saja mendaftar sebagai pemilik warung.\n\nNama: ${user.name}\nEmail: ${user.email}\nTelepon: ${user.phone || '-'}\nNama warung: ${v.store_name || `Warung ${v.name.split(' ')[0]}`}`,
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

const RESET_TTL_MIN = 30;

/** Kirim link reset ke email. Jawaban selalu sama agar tidak bisa dipakai menebak email terdaftar. */
async function forgotPassword(req, res) {
  const { email } = check(req.body, { email: { type: 'email', required: true, max: 191, label: 'Email' } });
  const ok = { data: { sent: true, message: 'Jika email terdaftar, link reset password sudah dikirim. Cek kotak masuk atau folder spam.' } };
  const user = await User.findOne({ where: { email: email.toLowerCase() } });
  if (!user || user.status !== 'active') return res.json(ok);

  await PasswordReset.update({ used_at: new Date() }, { where: { user_id: user.id, used_at: null } });
  const token = newToken();
  await PasswordReset.create({ user_id: user.id, token_hash: hashToken(token), expires_at: new Date(Date.now() + RESET_TTL_MIN * 60_000), ip: (req.ip || '').slice(0, 64), ...clientInfo(req) });

  const base = (process.env.APP_URL || (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',')[0]).replace(/\/$/, '');
  const link = `${base}/reset-password?token=${encodeURIComponent(token)}`;
  let emailed = false;
  let mailError = '';
  try {
    emailed = (await sendMail({
      to: user.email, subject: 'Reset password WarungKu HPP',
      text: `Halo ${user.name},\n\nKami menerima permintaan reset password akun WarungKu HPP Anda. Buka link berikut untuk membuat password baru (berlaku ${RESET_TTL_MIN} menit):\n\n${link}\n\nAbaikan email ini jika Anda tidak meminta reset password.`,
      html: `<p>Halo ${user.name.replace(/[<>&"]/g, '')},</p><p>Kami menerima permintaan reset password akun WarungKu HPP Anda. Klik tombol di bawah untuk membuat password baru (berlaku ${RESET_TTL_MIN} menit).</p><p><a href="${link}" style="display:inline-block;padding:12px 20px;background:#172B25;color:#D9F27A;border-radius:10px;text-decoration:none;font-weight:600">Buat password baru</a></p><p style="color:#7B8797;font-size:12px">Abaikan email ini jika Anda tidak meminta reset password.</p>`,
    })) === true;
  } catch (err) {
    mailError = err.message;
    console.error('[mailer] Gagal mengirim email reset:', err.message);
  }
  await notifyAdmins({
    type: 'password_reset_request', icon: 'key', color: 'orange', title: `${user.name} meminta reset password${emailed ? '' : ' (email gagal)'}`,
    body: `${emailed ? `Link reset password sudah dikirim ke email pengguna dan berlaku ${RESET_TTL_MIN} menit.` : `Email reset GAGAL terkirim${mailError ? ` (${mailError})` : ' (SMTP belum diatur)'}. Pengguna belum menerima link.`}\n\nNama: ${user.name}\nEmail: ${user.email}\nAlamat IP: ${req.ip || '-'}\n\nJika pengguna mengaku tidak menerima email, Anda bisa membantu lewat menu Pengguna > Reset password.`,
  }, { excludeId: user.id });
  await AuditLog.create({ user_id: user.id, actor_email: user.email, action: 'auth.password_reset_request', entity: 'user', entity_id: user.id, ip: (req.ip || '').slice(0, 64), ...clientInfo(req) });
  res.json(ok);
}

/** Pakai token dari email untuk mengganti password. */
async function resetPassword(req, res) {
  const token = String(req.body.token || '');
  const fresh = String(req.body.password || '');
  const invalid = () => new HttpError(400, 'RESET_TOKEN_INVALID', 'Link reset tidak valid atau sudah kedaluwarsa. Minta link baru.');
  if (!token) throw invalid();
  const row = await PasswordReset.findOne({ where: { token_hash: hashToken(token), used_at: null, expires_at: { [Op.gt]: new Date() } } });
  if (!row) throw invalid();
  checkPasswordPolicy(fresh, 'password');
  if (req.body.confirm_password !== undefined && req.body.confirm_password !== fresh) throw E.validation({ confirm_password: 'Konfirmasi password tidak cocok.' });
  const user = await User.findByPk(row.user_id);
  if (!user || user.status !== 'active') throw invalid();

  await sequelize.transaction(async (t) => {
    await user.update({ password_hash: await hashPassword(fresh), must_change_password: false, failed_attempts: 0, locked_until: null, updated_at: new Date() }, { transaction: t });
    await row.update({ used_at: new Date() }, { transaction: t });
    // Keluarkan semua sesi lama supaya orang yang mungkin tahu password lama tidak tetap login.
    await Session.update({ revoked_at: new Date() }, { where: { user_id: user.id, revoked_at: null }, transaction: t });
  });
  await AuditLog.create({ user_id: user.id, actor_email: user.email, action: 'auth.password_reset', entity: 'user', entity_id: user.id, ip: (req.ip || '').slice(0, 64), ...clientInfo(req) });
  res.json({ data: { reset: true } });
}

module.exports = { login, register, logout, me, changePassword, forgotPassword, resetPassword };

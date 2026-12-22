'use strict';
const { Session, AuditLog } = require('../models');
const { E } = require('./errors');
const { newToken, hashToken } = require('./security');

const SESSION_HOURS = 168;

const safeUser = (u) => ({
  id: u.id, name: u.name, email: u.email, phone: u.phone, address: u.address, role: u.role, status: u.status,
  must_change_password: Boolean(u.must_change_password), created_at: u.created_at, last_login_at: u.last_login_at,
});

/** Info perangkat klien: user-agent dan (bila ada) nama model perangkat dari header X-Device-Model / Sec-CH-UA-Model. */
function clientInfo(req) {
  const model = String(req.headers['x-device-model'] || req.headers['sec-ch-ua-model'] || '').replace(/^"|"$/g, '').trim();
  return { user_agent: String(req.headers['user-agent'] || '').slice(0, 255), device: model.slice(0, 100) || null };
}

/** Catat audit. Kegagalan mencatat tidak boleh menggagalkan aksi yang sudah berhasil. */
async function audit(req, action, entity = null, entityId = null, meta = null) {
  try {
    await AuditLog.create({ user_id: req.user?.id || null, actor_email: req.user?.email || null, action, entity, entity_id: entityId, ip: (req.ip || '').slice(0, 64), ...clientInfo(req), meta: meta ? JSON.stringify(meta) : null });
  } catch (e) { console.error('Gagal mencatat audit:', e.message); }
}

async function createSession(user, req, transaction) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 3600_000);
  await Session.create({
    user_id: user.id, token_hash: hashToken(token), expires_at: expiresAt,
    ip: (req.ip || '').slice(0, 64), user_agent: (req.get('user-agent') || '').slice(0, 500),
  }, { transaction });
  return { token, expiresAt };
}

const setSessionCookie = (res, token, expiresAt) => res.cookie('sid', token, {
  httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', expires: expiresAt, path: '/',
});

/** Ambil :id dari URL. Nilai non-angka dianggap tidak ditemukan. */
function idParam(req) {
  if (!/^\d{1,10}$/.test(String(req.params.id))) throw E.notFound();
  return Number(req.params.id);
}

module.exports = { clientInfo, safeUser, audit, createSession, setSessionCookie, idParam };

'use strict';

function audit(ctx, action, entity = null, entityId = null, meta = null, actor = null) {
  const u = actor || ctx.user || null;
  ctx.db
    .prepare('INSERT INTO audit_logs (user_id, actor_email, action, entity, entity_id, ip, meta) VALUES (?,?,?,?,?,?,?)')
    .run(u ? u.id : null, u ? u.email : null, action, entity, entityId, ctx.ip || null, meta ? JSON.stringify(meta) : null);
}

function notify(db, userId, { type = 'info', icon = '🔔', color = 'orange', title, body }) {
  db.prepare('INSERT INTO notifications (user_id, type, icon, color, title, body) VALUES (?,?,?,?,?,?)')
    .run(userId, type, icon, color, title, body);
}

function getAppSetting(db, key, fallback = '') {
  const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

function setAppSetting(db, key, value) {
  db.prepare('INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, String(value));
}

const toBool = (n) => n === 1 || n === true;

function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    role: row.role,
    status: row.status,
    must_change_password: toBool(row.must_change_password),
    created_at: row.created_at,
    last_login_at: row.last_login_at,
  };
}

module.exports = { audit, notify, getAppSetting, setAppSetting, publicUser, toBool };

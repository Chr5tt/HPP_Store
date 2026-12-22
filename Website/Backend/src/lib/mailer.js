'use strict';
/**
 * Pengirim email. Pakai SMTP bila SMTP_HOST diisi di .env (butuh paket nodemailer).
 * Tanpa SMTP (mode pengembangan), isi email dicetak ke console agar link reset tetap bisa dipakai.
 */
let transport;
function getTransport() {
  if (transport !== undefined) return transport;
  if (!process.env.SMTP_HOST) {
    if (process.env.SMTP_USER) console.warn('[mailer] SMTP_USER diisi tetapi SMTP_HOST kosong, jadi email TIDAK dikirim (link reset hanya dicetak di terminal). Isi SMTP_HOST, misalnya smtp.gmail.com.');
    return (transport = null);
  }
  if (!process.env.SMTP_PASS) console.warn('[mailer] SMTP_HOST diisi tetapi SMTP_PASS kosong. Untuk Gmail, isi dengan App Password 16 karakter.');
  const nodemailer = require('nodemailer');
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === '1',
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  return transport;
}

async function sendMail({ to, subject, text, html }) {
  const tr = getTransport();
  if (!tr) {
    console.log(`\n[mailer] SMTP belum diatur. Email untuk ${to}:\nSubjek: ${subject}\n${text}\n`);
    return false;
  }
  try {
    await tr.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text, html });
    console.log(`[mailer] Email "${subject}" terkirim ke ${to}`);
    return true;
  } catch (err) {
    if (err.code === 'EAUTH') err.message = `Login SMTP ditolak (${err.responseCode || 535}). Untuk Gmail gunakan App Password 16 karakter, bukan password Gmail: Akun Google > Keamanan > Verifikasi 2 Langkah > Sandi aplikasi. Isi SMTP_PASS tanpa spasi lalu restart backend.`;
    throw err;
  }
}

module.exports = { sendMail };

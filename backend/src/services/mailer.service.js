const nodemailer = require('nodemailer');

let transporter = null;
let warnedAtStartup = false;

function isConfigured() {
  if (process.env.SMTP_DEV_CONSOLE === 'true') return false;
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  return Boolean(SMTP_HOST?.trim() && SMTP_USER?.trim() && SMTP_PASS?.trim());
}

function getTransporter() {
  if (transporter) return transporter;
  if (!isConfigured()) return null;
  const SMTP_HOST = process.env.SMTP_HOST.trim();
  const SMTP_PORT = process.env.SMTP_PORT;
  const SMTP_USER = process.env.SMTP_USER.trim();
  const SMTP_PASS = process.env.SMTP_PASS.trim();
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: parseInt(SMTP_PORT, 10) || 587,
    secure: parseInt(SMTP_PORT, 10) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
  });
  return transporter;
}

function warnNotConfiguredOnce() {
  if (warnedAtStartup) return;
  warnedAtStartup = true;
  console.warn(
    '\n========================================================================\n' +
    '  [mailer] SMTP IS NOT CONFIGURED — verification emails are NOT being\n' +
    '  delivered. Codes will be printed to THIS console only.\n' +
    '\n' +
    '  To send real emails, add these to backend/.env and restart:\n' +
    '    SMTP_HOST=smtp.gmail.com\n' +
    '    SMTP_PORT=587\n' +
    '    SMTP_USER=<your-gmail-address>\n' +
    '    SMTP_PASS=<16-char Gmail App Password>\n' +
    '    SMTP_FROM="Maareeye <your-gmail-address>"\n' +
    '\n' +
    '  Get an App Password at https://myaccount.google.com/apppasswords\n' +
    '  (requires 2FA enabled on the Google account).\n' +
    '========================================================================\n'
  );
}

async function sendMail({ to, subject, text, html }) {
  const t = getTransporter();
  if (!t) {
    warnNotConfiguredOnce();
    console.log(`[mailer] DEV CONSOLE DELIVERY -> ${to}\n         SUBJECT: ${subject}\n         BODY:    ${text}\n`);
    return { dev: true };
  }
  const from = formatFromAddress();
  try {
    return await t.sendMail({ from, to, subject, text, html });
  } catch (err) {
    if (process.env.SMTP_REQUIRE_DELIVERY === 'true') throw err;

    console.warn(`[mailer] SMTP delivery failed (${err.message}). Falling back to console code for local development.`);
    console.log(`[mailer] DEV CONSOLE DELIVERY -> ${to}\n         SUBJECT: ${subject}\n         BODY:    ${text}\n`);
    return { dev: true, fallback: true, error: err.message };
  }
}

function formatFromAddress() {
  const user = process.env.SMTP_USER?.trim();
  const configuredFrom = process.env.SMTP_FROM?.trim();

  if (!configuredFrom) return user;
  if (configuredFrom.includes('@')) return configuredFrom;

  return `"${configuredFrom.replace(/"/g, '')}" <${user}>`;
}

async function sendVerificationCode(email, code) {
  const subject = 'Your Maareeye verification code';
  const text = `Your Maareeye verification code is ${code}. It expires in 3 minutes.`;
  const html = `<p>Your Maareeye verification code is <strong style="font-size:20px;letter-spacing:2px">${code}</strong>.</p><p>It expires in 3 minutes.</p>`;
  return sendMail({ to: email, subject, text, html });
}

async function sendPasswordResetCode(email, code) {
  const subject = 'Your Maareeye password reset code';
  const text = `Your password reset code is ${code}. It expires in 3 minutes.`;
  const html = `<p>Your password reset code is <strong style="font-size:20px;letter-spacing:2px">${code}</strong>.</p><p>It expires in 3 minutes.</p>`;
  return sendMail({ to: email, subject, text, html });
}

function checkConfigAtStartup() {
  if (!isConfigured()) warnNotConfiguredOnce();
  else console.log('[mailer] SMTP configured — verification emails will be sent via', process.env.SMTP_HOST);
}

module.exports = { sendMail, sendVerificationCode, sendPasswordResetCode, isConfigured, checkConfigAtStartup };

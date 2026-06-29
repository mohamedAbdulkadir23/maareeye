const dns = require('dns').promises;
const bcrypt = require('bcryptjs');
const oracledb = require('oracledb');
const { query } = require('../config/db');
const { signToken } = require('../middleware/auth');
const { HttpError } = require('../middleware/errorHandler');
const { mapRow } = require('../utils/rowMap');
const store = require('../services/registrationStore.service');
const { sendVerificationCode } = require('../services/mailer.service');

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo';

async function emailDomainHasMx(email) {
  const domain = email.split('@')[1];
  if (!domain) return { checked: true, hasMx: false };

  const lookup = dns.resolveMx(domain);
  const timeout = new Promise((resolve) => {
    setTimeout(() => resolve(null), 2000);
  });

  try {
    const records = await Promise.race([lookup, timeout]);
    if (records === null) return { checked: false, hasMx: true };
    return { checked: true, hasMx: Array.isArray(records) && records.length > 0 };
  } catch (err) {
    if (err.code === 'ENOTFOUND' || err.code === 'ENODATA') {
      return { checked: true, hasMx: false };
    }
    return { checked: false, hasMx: true };
  }
}

function getPublicApiBaseUrl(req) {
  const configured = process.env.API_PUBLIC_URL?.trim();
  if (configured) return configured.replace(/\/$/, '');

  return `${req.protocol}://${req.get('host')}`;
}

function getFrontendBaseUrl() {
  return (
    process.env.FRONTEND_URL ||
    process.env.CORS_ORIGIN?.split(',')[0] ||
    'http://localhost:5173'
  ).trim().replace(/\/$/, '');
}

function getGoogleRedirectUri(req) {
  return process.env.GOOGLE_REDIRECT_URI?.trim() || `${getPublicApiBaseUrl(req)}/api/auth/google/callback`;
}

function requireGoogleConfig() {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    throw new HttpError(500, 'Google sign-in is not configured yet.');
  }
}

async function fetchJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error_description || data.error || 'Google request failed');
  }

  return data;
}

function assertEmailDomainLooksRight(email) {
  const domain = email.split('@')[1]?.toLowerCase();

  if (!domain) {
    throw new HttpError(400, 'Enter a valid email address.');
  }

  const gmailTypos = new Set(['gamil.com', 'gmial.com', 'gmai.com', 'gmail.co', 'gmail.con']);
  if (gmailTypos.has(domain) || (domain.includes('gmail') && domain !== 'gmail.com')) {
    throw new HttpError(400, 'This does not look like a Gmail address. Did you mean to use @gmail.com?');
  }
}

async function registerRequest(req, res) {
  const { fullName, email, password, currency } = req.body;
  const lower = email.toLowerCase().trim();

  assertEmailDomainLooksRight(lower);

  const mx = await emailDomainHasMx(lower);
  if (mx.checked && !mx.hasMx) {
    throw new HttpError(400, 'This email address does not exist — its domain has no mail servers. Check the spelling.');
  }

  const existing = await query('SELECT id FROM users WHERE email = :email', { email: lower });
  if (existing.rows.length) throw new HttpError(409, 'Email is already registered');

  const hash = await bcrypt.hash(password, 10);
  const code = store.generateCode();
  store.put(lower, {
    code,
    fullName: fullName.trim(),
    passwordHash: hash,
    currency: currency || 'USD',
  });

  let delivery;
  try {
    delivery = await sendVerificationCode(lower, code);
  } catch (err) {
    console.error('[mailer] send failed:', err);
    throw new HttpError(502, `Could not send verification email (${err.message}). Try again in a moment.`);
  }

  res.json({
    ok: true,
    email: lower,
    expiresInSeconds: Math.floor(store.TTL_MS / 1000),
    ...(delivery?.dev ? { devCode: code } : {}),
  });
}

async function registerVerify(req, res) {
  const { email, code } = req.body;
  const lower = email.toLowerCase().trim();

  const pending = store.get(lower);
  if (!pending) throw new HttpError(410, 'Verification code expired. Please register again.');
  if (String(code).trim() !== pending.code) {
    store.bumpAttempts(lower);
    throw new HttpError(401, 'Incorrect verification code. Please enter the correct code.');
  }

  const insert = await query(
    `INSERT INTO users (full_name, email, password_hash, currency)
     VALUES (:fullName, :email, :hash, :currency)
     RETURNING id, full_name, email, currency INTO :id, :fname, :em, :cur`,
    {
      fullName: pending.fullName,
      email: lower,
      hash: pending.passwordHash,
      currency: pending.currency,
      id:    { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
      fname: { type: oracledb.STRING, dir: oracledb.BIND_OUT, maxSize: 200 },
      em:    { type: oracledb.STRING, dir: oracledb.BIND_OUT, maxSize: 200 },
      cur:   { type: oracledb.STRING, dir: oracledb.BIND_OUT, maxSize: 16  },
    },
  );
  store.remove(lower);

  const user = {
    id: insert.outBinds.id[0],
    full_name: insert.outBinds.fname[0],
    email: insert.outBinds.em[0],
    currency: insert.outBinds.cur[0],
  };
  const token = signToken(user);
  res.status(201).json({ token, user: mapRow(user) });
}

async function login(req, res) {
  const { email, password } = req.body;
  const lower = email.toLowerCase().trim();

  const r = await query(
    `SELECT id, full_name, email, password_hash, currency
       FROM users WHERE email = :email`,
    { email: lower },
  );
  if (!r.rows.length) throw new HttpError(401, 'Invalid email or password');

  const row = r.rows[0];
  const ok = await bcrypt.compare(password, row.PASSWORD_HASH);
  if (!ok) throw new HttpError(401, 'Invalid email or password');

  const user = {
    id: row.ID,
    full_name: row.FULL_NAME,
    email: row.EMAIL,
    currency: row.CURRENCY,
  };
  const token = signToken(user);
  res.json({ token, user: mapRow(user) });
}

async function googleStart(req, res) {
  requireGoogleConfig();

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: getGoogleRedirectUri(req),
    response_type: 'code',
    scope: 'openid email profile',
    prompt: 'select_account',
  });

  res.redirect(`${GOOGLE_AUTH_URL}?${params.toString()}`);
}

async function googleCallback(req, res) {
  try {
    requireGoogleConfig();

    const code = String(req.query.code || '');
    if (!code) throw new HttpError(400, 'Google did not return an authorization code.');

    const tokenData = await fetchJson(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: getGoogleRedirectUri(req),
        grant_type: 'authorization_code',
      }),
    });

    const profile = await fetchJson(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!profile.email || !profile.email_verified) {
      throw new HttpError(400, 'Google account email is not verified.');
    }

    const email = profile.email.toLowerCase().trim();
    const existing = await query(
      `SELECT id, full_name, email, currency
         FROM users WHERE email = :email`,
      { email },
    );

    let user;
    if (existing.rows.length) {
      user = mapRow(existing.rows[0]);
    } else {
      const insert = await query(
        `INSERT INTO users (full_name, email, password_hash, currency)
         VALUES (:fullName, :email, :hash, :currency)
         RETURNING id, full_name, email, currency INTO :id, :fname, :em, :cur`,
        {
          fullName: profile.name || email.split('@')[0],
          email,
          hash: `google-oauth:${profile.sub}`,
          currency: 'USD',
          id:    { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
          fname: { type: oracledb.STRING, dir: oracledb.BIND_OUT, maxSize: 200 },
          em:    { type: oracledb.STRING, dir: oracledb.BIND_OUT, maxSize: 200 },
          cur:   { type: oracledb.STRING, dir: oracledb.BIND_OUT, maxSize: 16  },
        },
      );

      user = mapRow({
        id: insert.outBinds.id[0],
        full_name: insert.outBinds.fname[0],
        email: insert.outBinds.em[0],
        currency: insert.outBinds.cur[0],
      });
    }

    const token = signToken({
      id: user.id,
      full_name: user.fullName || user.full_name,
      email: user.email,
      currency: user.currency,
    });
    const frontendUrl = getFrontendBaseUrl();
    const params = new URLSearchParams({
      token,
      user: Buffer.from(JSON.stringify(user), 'utf8').toString('base64url'),
    });

    res.redirect(`${frontendUrl}/auth/google/callback?${params.toString()}`);
  } catch (err) {
    console.error('[google-auth] failed:', err.message);
    const frontendUrl = getFrontendBaseUrl();
    const params = new URLSearchParams({ error: err.message || 'Google sign-in failed' });
    res.redirect(`${frontendUrl}/auth/google/callback?${params.toString()}`);
  }
}

async function me(req, res) {
  const r = await query(
    `SELECT id, full_name, email, currency, created_at
       FROM users WHERE id = :id`,
    { id: req.user.id },
  );
  if (!r.rows.length) throw new HttpError(404, 'User not found');
  res.json({ user: mapRow(r.rows[0]) });
}

async function forgotPasswordRequest(req, res) {
  const { email } = req.body;
  const lower = email.toLowerCase().trim();

  const existing = await query(
    `SELECT id FROM users WHERE email = :email`,
    { email: lower },
  );
  if (!existing.rows.length) {
    throw new HttpError(404, 'No account found with this email address');
  }

  const resetStore = require('../services/passwordResetStore.service');
  const { sendPasswordResetCode } = require('../services/mailer.service');
  
  const code = resetStore.generateCode();
  resetStore.put(lower, { code });

  let delivery;
  try {
    delivery = await sendPasswordResetCode(lower, code);
  } catch (err) {
    console.error('[mailer] send failed:', err);
    throw new HttpError(502, `Could not send password reset email (${err.message}). Try again in a moment.`);
  }

  res.json({
    ok: true,
    email: lower,
    expiresInSeconds: Math.floor(resetStore.TTL_MS / 1000),
    ...(delivery?.dev ? { devCode: code } : {}),
  });
}

async function forgotPasswordValidate(req, res) {
  const { email, code } = req.body;
  const lower = email.toLowerCase().trim();

  const resetStore = require('../services/passwordResetStore.service');
  const pending = resetStore.get(lower);
  if (!pending) {
    throw new HttpError(410, 'Password reset code expired. Please request a new one.');
  }

  if (String(code).trim() !== pending.code) {
    resetStore.bumpAttempts(lower);
    throw new HttpError(401, 'Incorrect reset code. Please enter the correct code.');
  }

  res.json({ ok: true });
}

async function forgotPasswordVerify(req, res) {
  const { email, code, newPassword } = req.body;
  const lower = email.toLowerCase().trim();

  const resetStore = require('../services/passwordResetStore.service');
  const pending = resetStore.get(lower);
  
  if (!pending) {
    throw new HttpError(410, 'Password reset code expired. Please request a new one.');
  }
  
  if (String(code).trim() !== pending.code) {
    resetStore.bumpAttempts(lower);
    throw new HttpError(401, 'Incorrect reset code. Please enter the correct code.');
  }

  const hash = await bcrypt.hash(newPassword, 10);
  
  await query(
    `UPDATE users SET password_hash = :hash, updated_at = SYSTIMESTAMP WHERE email = :email`,
    { hash, email: lower },
  );

  resetStore.remove(lower);

  const user = await query(
    `SELECT id, full_name, email, currency FROM users WHERE email = :email`,
    { email: lower },
  );

  const token = signToken({
    id: user.rows[0].ID,
    full_name: user.rows[0].FULL_NAME,
    email: user.rows[0].EMAIL,
    currency: user.rows[0].CURRENCY,
  });

  res.json({
    ok: true,
    token,
    user: mapRow(user.rows[0]),
  });
}

module.exports = { registerRequest, registerVerify, login, googleStart, googleCallback, me, forgotPasswordRequest, forgotPasswordValidate, forgotPasswordVerify };

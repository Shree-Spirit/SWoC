import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import nodemailer from 'nodemailer';

const CODE_TTL_SECONDS = 10 * 60;
const JWT_TTL_SECONDS = 30 * 60;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function json(res, status, data) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(data);
}

function config() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error('JWT_SECRET must contain at least 32 bytes.');
  return secret;
}

async function redis(command, ...args) {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) throw new Error('Upstash Redis is not configured.');
  const base = process.env.UPSTASH_REDIS_REST_URL.replace(/\/$/, '');
  const url = `${base}/${[command, ...args].map((value) => encodeURIComponent(String(value))).join('/')}`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}` } });
  if (!response.ok) throw new Error('Redis request failed.');
  const result = await response.json();
  if (result.error) throw new Error('Redis command failed.');
  return result.result;
}

function keyForEmail(email) {
  return createHmac('sha256', process.env.JWT_SECRET).update(email).digest('hex');
}

function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  return (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0])?.trim() || req.socket?.remoteAddress || 'unknown';
}

async function countWithinLimit(key, limit, seconds) {
  const count = Number(await redis('INCR', key));
  if (count === 1) await redis('EXPIRE', key, seconds);
  return count <= limit;
}

function makeJwt(email) {
  const secret = config();
  const issued = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ iss: 'contribuguide', aud: 'contribuguide-workspace', sub: email, email, iat: issued, exp: issued + JWT_TTL_SECONDS })).toString('base64url');
  const message = `${header}.${payload}`;
  return `${message}.${createHmac('sha256', secret).update(message).digest('base64url')}`;
}

function verifyJwt(token) {
  try {
    const secret = config();
    const [headerPart, payloadPart, signaturePart] = token.split('.');
    if (!headerPart || !payloadPart || !signaturePart) return null;
    const header = JSON.parse(Buffer.from(headerPart, 'base64url').toString());
    const payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString());
    if (header.alg !== 'HS256' || payload.iss !== 'contribuguide' || payload.aud !== 'contribuguide-workspace') return null;
    if (typeof payload.email !== 'string' || payload.sub !== payload.email || !Number.isFinite(payload.exp) || payload.exp <= Date.now() / 1000) return null;
    const expected = createHmac('sha256', secret).update(`${headerPart}.${payloadPart}`).digest();
    const actual = Buffer.from(signaturePart, 'base64url');
    return actual.length === expected.length && timingSafeEqual(actual, expected) ? { email: payload.email } : null;
  } catch {
    return null;
  }
}

function accessCookie(token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `cg_access=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${JWT_TTL_SECONDS}${secure}`;
}

function clearCookie() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `cg_access=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}

function tokenFromCookie(req) {
  const entry = (req.headers.cookie || '').split(';').map((part) => part.trim()).find((part) => part.startsWith('cg_access='));
  if (!entry) return '';
  try { return decodeURIComponent(entry.slice('cg_access='.length)); } catch { return ''; }
}

function validEmail(email) {
  return typeof email === 'string' && email.length <= 254 && EMAIL_PATTERN.test(email);
}

async function sendCode(email, code) {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !SMTP_FROM) throw new Error('SMTP is not configured.');
  const transport = nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT), secure: SMTP_SECURE === 'true', auth: { user: SMTP_USER, pass: SMTP_PASS } });
  await transport.sendMail({
    from: SMTP_FROM,
    to: email,
    subject: 'Your ContribuGuide sign-in code',
    text: `Your ContribuGuide verification code is ${code}. It expires in 10 minutes. If you did not request it, you can ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#182326"><p style="font-size:18px;font-weight:700">Sign in to ContribuGuide</p><p>Enter this code to open your workspace:</p><p style="font-size:30px;font-weight:700;letter-spacing:7px;padding:16px;background:#f1f0e8;display:inline-block">${code}</p><p>This code expires in 10 minutes. If you did not request it, you can ignore this email.</p></div>`,
  });
}

export async function requestCode(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!validEmail(email)) return json(res, 400, { error: 'Enter a valid email address.' });
  try {
    config();
    if (!process.env.SMTP_HOST || !process.env.SMTP_PORT || !process.env.SMTP_USER || !process.env.SMTP_PASS || !process.env.SMTP_FROM) throw new Error('SMTP is not configured.');
    const emailKey = keyForEmail(email);
    const ipKey = createHmac('sha256', process.env.JWT_SECRET).update(clientIp(req)).digest('hex');
    if (!(await countWithinLimit(`cg:mail:email:${emailKey}`, 3, 900)) || !(await countWithinLimit(`cg:mail:ip:${ipKey}`, 10, 3600))) {
      return json(res, 429, { error: 'Too many code requests. Wait a little before trying again.' });
    }
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const digest = createHmac('sha256', process.env.JWT_SECRET).update(`${email}:${code}`).digest('hex');
    await redis('SET', `cg:code:${emailKey}`, JSON.stringify({ digest }), 'EX', CODE_TTL_SECONDS);
    await sendCode(email, code);
    return json(res, 200, { ok: true, message: 'A sign-in code was sent if the address can receive mail.' });
  } catch (error) {
    console.error('Email sign-in request failed:', error.message);
    return json(res, 503, { error: 'Email sign-in is temporarily unavailable. Check the server configuration and try again.' });
  }
}

export async function verifyCode(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
  if (!validEmail(email) || !/^\d{6}$/.test(code)) return json(res, 400, { error: 'Enter the six-digit code sent to your email.' });
  try {
    config();
    const emailKey = keyForEmail(email);
    const ipKey = createHmac('sha256', process.env.JWT_SECRET).update(clientIp(req)).digest('hex');
    const attempts = await countWithinLimit(`cg:verify:email:${emailKey}`, 8, 900);
    const ipAllowed = await countWithinLimit(`cg:verify:ip:${ipKey}`, 30, 900);
    if (!attempts || !ipAllowed) return json(res, 429, { error: 'Too many attempts. Request a new code and try again.' });
    const value = await redis('GET', `cg:code:${emailKey}`);
    if (!value) return json(res, 401, { error: 'That code expired or is no longer valid. Request a new one.' });
    const expected = Buffer.from(JSON.parse(value).digest);
    const actual = Buffer.from(createHmac('sha256', process.env.JWT_SECRET).update(`${email}:${code}`).digest('hex'));
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return json(res, 401, { error: 'That code does not match. Check it and try again.' });
    const consumed = await redis('GETDEL', `cg:code:${emailKey}`);
    if (!consumed) return json(res, 401, { error: 'That code has already been used. Request a new one.' });
    res.setHeader('Set-Cookie', accessCookie(makeJwt(email)));
    return json(res, 200, { ok: true, user: { email } });
  } catch (error) {
    console.error('Email code verification failed:', error.message);
    return json(res, 503, { error: 'Email sign-in is temporarily unavailable. Try again later.' });
  }
}

export async function currentUser(req, res) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed.' });
  try {
    const user = verifyJwt(tokenFromCookie(req));
    return user ? json(res, 200, { user }) : json(res, 401, { error: 'Authentication required.' });
  } catch {
    return json(res, 503, { error: 'Authentication is temporarily unavailable.' });
  }
}

export async function logout(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
  res.setHeader('Set-Cookie', clearCookie());
  return json(res, 200, { ok: true });
}

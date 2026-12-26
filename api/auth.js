import { currentUser, logout, requestCode, verifyCode } from '../server/auth.js';

const operations = {
  'request-code': requestCode,
  'verify-code': verifyCode,
  me: currentUser,
  logout,
};

export default async function handler(req, res) {
  const operation = new URL(req.url || '/', 'https://contribuguide.local').searchParams.get('operation');
  const route = operations[operation];
  if (!route) return res.status(404).json({ error: 'Not found.' });
  return route(req, res);
}

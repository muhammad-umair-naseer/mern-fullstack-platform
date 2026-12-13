import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import Joi from 'joi';
import { getDB } from '../../setup/db.js';
import { isUserAdmin } from '../../middleware/auth.js';
import { registerSchema, resendSchema, verifySchema } from '../../validation/schemas.js';
import { queueVerificationEmail } from '../../services/queue.service.js';
import { CODE_TTL_MIN, makeCode, codeBlocked, claimAttempt, hashCode } from './verification.service.js';

const resetSchema = Joi.object({
  email: registerSchema.extract('email'),
  token: Joi.string().hex().length(64).required(),
  password: registerSchema.extract('password'),
  confirmPassword: Joi.string().valid(Joi.ref('password')).required(),
});
const invalid = { message: 'Invalid or expired code. Please try again or request a new code.' };

// Signup only uses the challenge fields before verification. Serialize changes
// for verified learners and distinguish reset codes from single-use grants.
const withLearner = async (email, action) => {
  const db = getDB();
  return db.transaction(async () => {
    const user = await db.prepare('SELECT * FROM users WHERE email = ? AND emailVerified = 1 FOR UPDATE').get(email);
    if (!user || isUserAdmin(user) || user.role === 'admin') return null;
    return action(db, user);
  })();
};

export async function requestReset(req, res) {
  const { value, error } = resendSchema.required().validate(req.body);
  if (error) return res.status(400).json({ message: 'Enter a valid email address.' });
  const mail = await withLearner(value.email, async (db, user) => {
    if (codeBlocked(user)) return null;
    const code = makeCode();
    const now = Date.now();
    await db.prepare(`UPDATE users SET verifyCode = ?, verifyExpires = ?, verifySentAt = ?,
      verifyAttempts = CASE WHEN verifyLockUntil IS NULL THEN verifyAttempts ELSE 0 END,
      verifyLockUntil = NULL WHERE id = ?`).run(
      hashCode(user, 'reset:' + code), new Date(now + CODE_TTL_MIN * 60000).toISOString(),
      new Date(now).toISOString(), user.id
    );
    return { name: user.name, email: user.email, code, purpose: 'password-reset' };
  });
  if (mail) void queueVerificationEmail(mail).catch(() => console.error('Password reset email failed'));
  return res.json({ message: 'If the account is eligible, a code will arrive by email.' });
}

export async function checkReset(req, res) {
  const { value, error } = verifySchema.required().validate(req.body);
  if (error) return res.status(400).json(invalid);
  const token = await withLearner(value.email, async (db, user) => {
    if (!user.verifyCode || user.verifyCode.startsWith('grant:') || !(Date.parse(user.verifyExpires) > Date.now())) return null;
    if (!(await claimAttempt(db, user))) return null;
    const expected = Buffer.from(hashCode(user, 'reset:' + value.code));
    const stored = Buffer.from(user.verifyCode);
    if (stored.length !== expected.length || !crypto.timingSafeEqual(stored, expected)) return null;
    const grant = crypto.randomBytes(32).toString('hex');
    await db.prepare(`UPDATE users SET verifyCode = ?, verifyExpires = ?,
      verifyAttempts = 0, verifyLockUntil = NULL WHERE id = ?`).run(
      'grant:' + hashCode(user, 'grant:' + grant), new Date(Date.now() + 5 * 60000).toISOString(), user.id
    );
    return grant;
  });
  if (!token) return res.status(400).json(invalid);
  return res.set('Cache-Control', 'no-store').json({ token });
}

export async function completeReset(req, res) {
  const { value, error } = resetSchema.required().validate(req.body);
  if (error) return res.status(400).json({ message: 'Use matching passwords of at least 8 characters and at most 72 bytes.' });
  const changed = await withLearner(value.email, async (db, user) => {
    if (!(Date.parse(user.verifyExpires) > Date.now()) || user.verifyCode !== 'grant:' + hashCode(user, 'grant:' + value.token)) return false;
    await db.prepare(`UPDATE users SET passwordHash = ?, tokenVersion = tokenVersion + 1,
      verifyCode = NULL, verifyExpires = NULL, verifySentAt = NULL, verifyAttempts = 0,
      verifyLockUntil = NULL, updatedAt = ? WHERE id = ?`).run(
      await bcrypt.hash(value.password, 10), new Date().toISOString(), user.id
    );
    return true;
  });
  if (!changed) return res.status(400).json({ message: 'Reset session expired. Request another code.' });
  return res.json({ message: 'Password updated. Sign in with your new password.' });
}

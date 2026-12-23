import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { HouseholdMember, User } from '../database/models.js';

export function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}
export async function requireAuth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.user = await User.findById(payload.sub).select('-passwordHash');
    if (!req.user) return res.status(401).json({ success: false, message: 'User not found' });
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
}
export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ success: false, message: 'Administrator access required' });
  next();
}
export async function requireHousehold(req, res, next) {
  const householdId = req.params.id || req.params.householdId;
  if (!householdId) return res.status(400).json({ success: false, message: 'Household is required' });
  const member = await HouseholdMember.findOne({ householdId, userId: req.user._id, status: 'active' });
  if (!member) return res.status(403).json({ success: false, message: 'Household access denied' });
  req.householdId = householdId;
  req.membership = member;
  next();
}

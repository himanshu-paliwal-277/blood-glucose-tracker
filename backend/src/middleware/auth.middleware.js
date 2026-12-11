import jwt from 'jsonwebtoken';
import { AppError } from './error.middleware.js';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';

  if (!token) {
    return next(new AppError(401, 'Please log in.'));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.id, email: payload.email };
    return next();
  } catch {
    return next(new AppError(401, 'Please log in.'));
  }
}

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppError } from '../middleware/error.middleware.js';
import { createUser, findUserByEmail, findUserById } from '../models/user.model.js';
import { validateLogin, validateRegister } from '../validators/auth.validator.js';

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export async function register(req, res, next) {
  try {
    const parsed = validateRegister(req.body);
    if (typeof parsed === 'string') {
      throw new AppError(400, parsed);
    }

    const existing = await findUserByEmail(parsed.email);
    if (existing) {
      throw new AppError(409, 'An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(parsed.password, 10);
    const user = await createUser({
      name: parsed.name,
      email: parsed.email,
      passwordHash,
    });

    return res.status(201).json({
      user,
      token: signToken(user),
    });
  } catch (error) {
    if (error.code === '23505') {
      return next(new AppError(409, 'An account with this email already exists.'));
    }
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const parsed = validateLogin(req.body);
    if (typeof parsed === 'string') {
      throw new AppError(400, parsed);
    }

    const user = await findUserByEmail(parsed.email);
    const passwordMatches = user
      ? await bcrypt.compare(parsed.password, user.password_hash)
      : false;

    if (!user || !passwordMatches) {
      throw new AppError(401, 'Invalid email or password.');
    }

    return res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        created_at: user.created_at,
      },
      token: signToken(user),
    });
  } catch (error) {
    return next(error);
  }
}

export async function me(req, res, next) {
  try {
    const user = await findUserById(req.user.id);
    if (!user) {
      throw new AppError(401, 'Please log in.');
    }
    return res.json({ user });
  } catch (error) {
    return next(error);
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegister(body) {
  const name = String(body?.name ?? '').trim();
  const email = String(body?.email ?? '').trim().toLowerCase();
  const password = String(body?.password ?? '');

  if (!name) return 'Please enter your name.';
  if (name.length > 100) return 'Name must be 100 characters or fewer.';
  if (!email) return 'Please enter your email.';
  if (!EMAIL_PATTERN.test(email)) return 'Please enter a valid email.';
  if (!password) return 'Please enter a password.';
  if (password.length < 8) return 'Password must be at least 8 characters.';

  return { name, email, password };
}

export function validateLogin(body) {
  const email = String(body?.email ?? '').trim().toLowerCase();
  const password = String(body?.password ?? '');

  if (!email || !password) return 'Please enter your email and password.';

  return { email, password };
}

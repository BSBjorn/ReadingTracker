const jwt = require('jsonwebtoken');

const DEV_FALLBACK_SECRET = 'dev-secret-change-in-production';
const PLACEHOLDER_SECRET = 'generate-with-openssl-rand-hex-32';

// Refuse to boot in production with a missing or placeholder JWT secret.
if (process.env.NODE_ENV === 'production') {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret === DEV_FALLBACK_SECRET || secret === PLACEHOLDER_SECRET) {
    throw new Error(
      'JWT_SECRET must be set to a strong random value in production. ' +
        'Generate one with: openssl rand -hex 32'
    );
  }
}

const JWT_SECRET = process.env.JWT_SECRET || DEV_FALLBACK_SECRET;

/**
 * Middleware to verify JWT token and attach user info to request
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = { id: decoded.userId, email: decoded.email };
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

/**
 * Generate a JWT token for a user
 */
function generateToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

module.exports = { authenticate, generateToken, JWT_SECRET };
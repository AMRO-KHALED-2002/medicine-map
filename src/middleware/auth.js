const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

function signToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, pharmacy_id: user.pharmacy_id },
    SECRET,
    { expiresIn: '7d' }
  );
}

// auth(['admin']) أو auth(['pharmacist','admin']) أو auth() لأي مستخدم مسجّل
function auth(roles = []) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Login required' });
    try {
      req.user = jwt.verify(token, SECRET);
    } catch {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    if (roles.length && !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Not allowed' });
    }
    next();
  };
}

// الصيدلي يدير صيدليته فقط، والمشرف يدير الكل
function canManagePharmacy(req, res, next) {
  const id = Number(req.params.id);
  if (req.user.role === 'admin') return next();
  if (req.user.role === 'pharmacist' && req.user.pharmacy_id === id) return next();
  return res.status(403).json({ error: 'You can only manage your own pharmacy' });
}

module.exports = { signToken, auth, canManagePharmacy };

const jwt = require('jsonwebtoken');

const secret = process.env.JWT_SECRET || 'change_this_secret';

function verifyToken(req){
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) return auth.split(' ')[1];
  // support token via query (useful for EventSource)
  if (req.query && req.query.token) return req.query.token;
  return null;
}

module.exports = function(requiredRole){
  return (req, res, next) => {
    const token = verifyToken(req);
    if (!token) return res.status(401).json({ error: 'No token' });
    try {
      const payload = jwt.verify(token, secret);
      req.user = payload;
      if (requiredRole && payload.role !== requiredRole) return res.status(403).json({ error: 'Forbidden' });
      next();
    } catch (err) {
      return res.status(401).json({ error: 'Invalid token' });
    }
  };
};


import jwt from 'jsonwebtoken';

export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }

  const token = authHeader.slice(7);

  try {
    const user = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256']
    });

    if (
      typeof user === 'string' ||
      !user.sub ||
      !user.exp
    ) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }

    req.user = { id: user.sub };
    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token'
    });
  }
}

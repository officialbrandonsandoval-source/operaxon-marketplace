const jwt = require('jsonwebtoken');
const nacl = require('tweetnacl');
const { query } = require('../db/connection');

// Verify JWT token
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.agent_id = decoded.agent_id;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Generate JWT token
const generateToken = (agent_id) => {
  return jwt.sign(
    { agent_id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRY || '24h' }
  );
};

// Verify Ed25519 signature
const verifySignature = async (req, res, next) => {
  const { agent_id, signature, message } = req.body;

  if (!agent_id || !signature || !message) {
    return res.status(400).json({ error: 'Missing signature components' });
  }

  try {
    const result = await query(
      'SELECT public_key FROM agents WHERE id = $1',
      [agent_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    const publicKey = Buffer.from(result.rows[0].public_key, 'hex');
    const sig = Buffer.from(signature, 'hex');
    const msg = Buffer.from(message);

    const isValid = nacl.sign.detached.verify(msg, sig, publicKey);

    if (!isValid) {
      return res.status(401).json({ error: 'Invalid signature' });
    }

    req.agent_id = agent_id;
    next();
  } catch (error) {
    return res.status(500).json({ error: 'Signature verification failed' });
  }
};

module.exports = {
  verifyToken,
  generateToken,
  verifySignature
};

const rateLimit = require('express-rate-limit');

// Global rate limiter: 100 requests per 60 seconds
const applyRateLimit = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000'),
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Per-agent rate limiter (can be applied to specific routes)
const perAgentLimiter = rateLimit({
  windowMs: 60000,
  max: 100,
  keyGenerator: (req, res) => {
    return req.agent_id || req.ip;
  },
  message: 'Too many requests from this agent, please try again later.',
});

module.exports = {
  applyRateLimit,
  perAgentLimiter
};

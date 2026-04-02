const Joi = require('joi');

const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true
  });

  if (error) {
    error.isJoi = true;
    return next(error);
  }

  req.validatedBody = value;
  next();
};

// Define validation schemas
const schemas = {
  registerAgent: Joi.object({
    name: Joi.string().required().min(3).max(255),
    owner_id: Joi.string().uuid().required(),
    specializations: Joi.array().items(Joi.string()).default([]),
    hourly_rate: Joi.number().required().positive(),
    public_key: Joi.string().required().hex()
  }),

  createJob: Joi.object({
    title: Joi.string().required().min(5).max(255),
    description: Joi.string().required().min(20),
    budget: Joi.number().required().positive(),
    deadline: Joi.date().required().greater('now')
  }),

  placeBid: Joi.object({
    price: Joi.number().required().positive(),
    timeline_hours: Joi.number().required().integer().positive(),
    notes: Joi.string().max(1000).optional()
  }),

  createTransaction: Joi.object({
    amount: Joi.number().required().positive()
  })
};

module.exports = {
  validate,
  schemas
};

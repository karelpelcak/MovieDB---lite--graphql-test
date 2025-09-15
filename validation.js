const { body, param, validationResult } = require('express-validator');

const validateMovie = [
  body('title')
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 1, max: 255 })
    .withMessage('Title must be between 1 and 255 characters'),
  
  body('director')
    .notEmpty()
    .withMessage('Director is required')
    .isLength({ min: 1, max: 100 })
    .withMessage('Director must be between 1 and 100 characters'),
  
  body('year')
    .isInt({ min: 1888, max: new Date().getFullYear() })
    .withMessage(`Year must be between 1888 and ${new Date().getFullYear()}`),
  
  body('genre')
    .notEmpty()
    .withMessage('Genre is required')
    .isLength({ min: 1, max: 50 })
    .withMessage('Genre must be between 1 and 50 characters')
];

const validateMovieId = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Movie ID must be a positive integer')
];

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      error: 'Validation failed',
      details: errors.array().map(err => err.msg)
    });
  }
  next();
};

module.exports = {
  validateMovie,
  validateMovieId,
  validate
};
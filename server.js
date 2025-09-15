const express = require('express');
const cors = require('cors');
const { createHandler } = require('graphql-http/lib/use/express');
const rateLimit = require('express-rate-limit');
const path = require('path');

const { getMovies, getMovieById, addMovie, updateMovie, deleteMovie } = require('./movies');
const { createUser, authenticateUser, generateToken } = require('./auth');
const { authenticate, authorizeAdmin } = require('./middleware');

const { schema, rootValue } = require('./graphql');

const { validateMovie, validateMovieId, validate } = require('./validation');

const logger = require('./logger');

const { swaggerUi, specs } = require('./swagger');

const app = express();
const PORT = process.env.PORT || 4001;

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100, 
  message: {
    error: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true, 
  legacyHeaders: false, 
});

app.use(limiter);

app.use(express.static(path.join(__dirname, 'public')));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     description: Create a new user account
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: Bad request
 *       500:
 *         description: Internal server error
 */
app.post('/auth/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password are required' });
    }
    
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }
    
    const newUser = await createUser({ username, email, password });
    logger.info('User registered successfully', { userId: newUser.id, username: newUser.username });
    
    const token = generateToken(newUser);
    
    res.status(201).json({
      message: 'User registered successfully',
      user: newUser,
      token
    });
  } catch (error) {
    logger.error('Error registering user:', error);
    if (error.message.includes('already exists')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login a user
 *     description: Authenticate a user and return a JWT token
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
app.post('/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }
    
    const user = await authenticateUser(username, password);
    logger.info('User logged in successfully', { userId: user.id, username: user.username });
    
    const token = generateToken(user);
    
    res.json({
      message: 'Login successful',
      user: { id: user.id, username: user.username, email: user.email, role: user.role },
      token
    });
  } catch (error) {
    logger.warn('Failed login attempt', { error: error.message });
    if (error.message.includes('Invalid username or password')) {
      return res.status(401).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /movies:
 *   get:
 *     summary: Get all movies
 *     description: Retrieve a list of all movies
 *     responses:
 *       200:
 *         description: A list of movies
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Movie'
 *       500:
 *         description: Internal server error
 */

app.use(cors());
app.use(express.json());

/**
 * @swagger
 * /movies:
 *   get:
 *     summary: Get all movies
 *     description: Retrieve a list of all movies
 *     responses:
 *       200:
 *         description: A list of movies
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Movie'
 *       500:
 *         description: Internal server error
 */
app.get('/movies', (req, res) => {
  logger.info('GET /movies - Retrieving all movies');
  try {
    getMovies().then(allMovies => {
      logger.info(`Successfully retrieved ${allMovies.length} movies`);
      res.json(allMovies);
    }).catch(error => {
      logger.error('Error retrieving movies:', error);
      res.status(500).json({ error: error.message });
    });
  } catch (error) {
    logger.error('Unexpected error retrieving movies:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /movies/{id}:
 *   get:
 *     summary: Get a movie by ID
 *     description: Retrieve a specific movie by its ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Movie ID
 *     responses:
 *       200:
 *         description: A movie object
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Movie'
 *       400:
 *         description: Bad request
 *       404:
 *         description: Movie not found
 *       500:
 *         description: Internal server error
 */
app.get('/movies/:id', validateMovieId, validate, (req, res) => {
  const id = parseInt(req.params.id);
  logger.info(`GET /movies/${id} - Retrieving movie by ID`);
  
  try {
    getMovieById(id).then(movie => {
      if (!movie) {
        logger.warn(`Movie with ID ${id} not found`);
        return res.status(404).json({ error: 'Movie not found' });
      }
      logger.info(`Successfully retrieved movie with ID ${id}`);
      res.json(movie);
    }).catch(error => {
      logger.error(`Error retrieving movie with ID ${id}:`, error);
      res.status(500).json({ error: error.message });
    });
  } catch (error) {
    logger.error(`Unexpected error retrieving movie with ID ${id}:`, error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /movies:
 *   post:
 *     summary: Create a new movie
 *     description: Create a new movie entry
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               director:
 *                 type: string
 *               year:
 *                 type: integer
 *               genre:
 *                 type: string
 *     responses:
 *       201:
 *         description: Movie created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Movie'
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
app.post('/movies', authenticate, validateMovie, validate, (req, res) => {
  const { title, director, year, genre } = req.body;
  logger.info('POST /movies - Creating new movie', { title, director, year, genre });
  
  try {
    addMovie({ title, director, year, genre }).then(newMovie => {
      logger.info(`Successfully created movie with ID ${newMovie.id}`, { movieId: newMovie.id });
      res.status(201).json(newMovie);
    }).catch(error => {
      if (error.message.includes('required') || error.message.includes('must be')) {
        logger.warn('Validation error when creating movie:', error.message);
        return res.status(400).json({ error: error.message });
      }
      logger.error('Error creating movie:', error);
      res.status(500).json({ error: error.message });
    });
  } catch (error) {
    logger.error('Unexpected error creating movie:', error);
    if (error.message.includes('required') || error.message.includes('must be')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /movies/{id}:
 *   put:
 *     summary: Update a movie
 *     description: Update an existing movie entry
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Movie ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               director:
 *                 type: string
 *               year:
 *                 type: integer
 *               genre:
 *                 type: string
 *     responses:
 *       200:
 *         description: Movie updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Movie'
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Movie not found
 *       500:
 *         description: Internal server error
 */
app.put('/movies/:id', authenticate, validateMovieId, validateMovie, validate, (req, res) => {
  const id = parseInt(req.params.id);
  const { title, director, year, genre } = req.body;
  logger.info(`PUT /movies/${id} - Updating movie`, { movieId: id, title, director, year, genre });
  
  try {
    updateMovie(id, { title, director, year, genre }).then(updatedMovie => {
      if (!updatedMovie) {
        logger.warn(`Movie with ID ${id} not found for update`);
        return res.status(404).json({ error: 'Movie not found' });
      }
      logger.info(`Successfully updated movie with ID ${id}`, { movieId: id });
      res.json(updatedMovie);
    }).catch(error => {
      if (error.message.includes('required') || error.message.includes('must be')) {
        logger.warn(`Validation error when updating movie with ID ${id}:`, error.message);
        return res.status(400).json({ error: error.message });
      }
      logger.error(`Error updating movie with ID ${id}:`, error);
      res.status(500).json({ error: error.message });
    });
  } catch (error) {
    logger.error(`Unexpected error updating movie with ID ${id}:`, error);
    if (error.message.includes('required') || error.message.includes('must be')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /movies/{id}:
 *   delete:
 *     summary: Delete a movie
 *     description: Delete an existing movie entry
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Movie ID
 *     responses:
 *       200:
 *         description: Movie deleted successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Movie not found
 *       500:
 *         description: Internal server error
 */
app.delete('/movies/:id', authenticate, validateMovieId, validate, (req, res) => {
  const id = parseInt(req.params.id);
  logger.info(`DELETE /movies/${id} - Deleting movie`, { movieId: id });
  
  try {
    deleteMovie(id).then(deletedMovie => {
      if (!deletedMovie) {
        logger.warn(`Movie with ID ${id} not found for deletion`);
        return res.status(404).json({ error: 'Movie not found' });
      }
      logger.info(`Successfully deleted movie with ID ${id}`, { movieId: id });
      res.json({ message: 'Movie deleted successfully' });
    }).catch(error => {
      logger.error(`Error deleting movie with ID ${id}:`, error);
      res.status(500).json({ error: error.message });
    });
  } catch (error) {
    logger.error(`Unexpected error deleting movie with ID ${id}:`, error);
    res.status(500).json({ error: error.message });
  }
});

app.all('/graphql', createHandler({
  schema: schema,
  rootValue: rootValue,
}));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  logger.info(`Server is running on port ${PORT}`);
  logger.info(`REST API available at http://localhost:${PORT}/movies`);
  logger.info(`GraphQL API available at http://localhost:${PORT}/graphql`);
  logger.info(`Swagger Docs available at http://localhost:${PORT}/api-docs`);
  logger.info(`Frontend available at http://localhost:${PORT}`);
});

module.exports = app;
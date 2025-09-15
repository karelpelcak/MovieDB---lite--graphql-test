const request = require('supertest');
const app = require('../test-server');

describe('Movie API', () => {
  let authToken;
  
  beforeAll(async () => {
    await request(app)
      .post('/auth/register')
      .send({
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123'
      });
    
    const res = await request(app)
      .post('/auth/login')
      .send({
        username: 'testuser',
        password: 'password123'
      });
    
    authToken = res.body.token;
  });

  describe('GET /movies', () => {
    it('should return all movies', async () => {
      const res = await request(app)
        .get('/movies')
        .expect(200);
      
      expect(res.body).toBeInstanceOf(Array);
    });
  });

  describe('GET /movies/:id', () => {
    it('should return a movie by ID', async () => {
      const res = await request(app)
        .get('/movies/1')
        .expect(200);
      
      expect(res.body).toHaveProperty('id', 1);
      expect(res.body).toHaveProperty('title');
      expect(res.body).toHaveProperty('director');
      expect(res.body).toHaveProperty('year');
      expect(res.body).toHaveProperty('genre');
    });

    it('should return 404 for non-existent movie', async () => {
      await request(app)
        .get('/movies/99999')
        .expect(404);
    });

    it('should return 400 for invalid movie ID', async () => {
      await request(app)
        .get('/movies/invalid')
        .expect(400);
    });
  });

  describe('POST /movies', () => {
    const newMovie = {
      title: 'Test Movie',
      director: 'Test Director',
      year: 2023,
      genre: 'Test Genre'
    };

    it('should create a new movie', async () => {
      const res = await request(app)
        .post('/movies')
        .set('Authorization', `Bearer ${authToken}`)
        .send(newMovie)
        .expect(201);
      
      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('title', newMovie.title);
      expect(res.body).toHaveProperty('director', newMovie.director);
      expect(res.body).toHaveProperty('year', newMovie.year);
      expect(res.body).toHaveProperty('genre', newMovie.genre);
    });

    it('should return 400 for invalid movie data', async () => {
      await request(app)
        .post('/movies')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '',
          director: 'Test Director',
          year: 2023,
          genre: 'Test Genre'
        })
        .expect(400);
    });
    
    it('should return 401 for unauthorized access', async () => {
      await request(app)
        .post('/movies')
        .send(newMovie)
        .expect(401);
    });
  });

  describe('PUT /movies/:id', () => {
    const updatedMovie = {
      title: 'Updated Movie',
      director: 'Updated Director',
      year: 2024,
      genre: 'Updated Genre'
    };

    it('should update an existing movie', async () => {
      const createRes = await request(app)
        .post('/movies')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Original Movie',
          director: 'Original Director',
          year: 2023,
          genre: 'Original Genre'
        })
        .expect(201);

      const movieId = createRes.body.id;

      const res = await request(app)
        .put(`/movies/${movieId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updatedMovie)
        .expect(200);
      
      expect(res.body).toHaveProperty('id', movieId);
      expect(res.body).toHaveProperty('title', updatedMovie.title);
      expect(res.body).toHaveProperty('director', updatedMovie.director);
      expect(res.body).toHaveProperty('year', updatedMovie.year);
      expect(res.body).toHaveProperty('genre', updatedMovie.genre);
    });

    it('should return 404 for non-existent movie', async () => {
      await request(app)
        .put('/movies/99999')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updatedMovie)
        .expect(404);
    });

    it('should return 400 for invalid movie ID', async () => {
      await request(app)
        .put('/movies/invalid')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updatedMovie)
        .expect(400);
    });
    
    it('should return 401 for unauthorized access', async () => {
      await request(app)
        .put('/movies/1')
        .send(updatedMovie)
        .expect(401);
    });
  });

  describe('DELETE /movies/:id', () => {
    it('should delete an existing movie', async () => {
      const createRes = await request(app)
        .post('/movies')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Movie to Delete',
          director: 'Test Director',
          year: 2023,
          genre: 'Test Genre'
        })
        .expect(201);

      const movieId = createRes.body.id;

      await request(app)
        .delete(`/movies/${movieId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      await request(app)
        .get(`/movies/${movieId}`)
        .expect(404);
    });

    it('should return 404 for non-existent movie', async () => {
      await request(app)
        .delete('/movies/99999')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('should return 400 for invalid movie ID', async () => {
      await request(app)
        .delete('/movies/invalid')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);
    });
    
    it('should return 401 for unauthorized access', async () => {
      await request(app)
        .delete('/movies/1')
        .expect(401);
    });
  });
});
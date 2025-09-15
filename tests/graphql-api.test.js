const request = require('supertest');
const app = require('../test-server');

describe('GraphQL Movie API', () => {
  let authToken;
  
  beforeAll(async () => {
    await request(app)
      .post('/auth/register')
      .send({
        username: 'testuser2',
        email: 'test2@example.com',
        password: 'password123'
      });
    
    const res = await request(app)
      .post('/auth/login')
      .send({
        username: 'testuser2',
        password: 'password123'
      });
    
    authToken = res.body.token;
  });

  describe('movies query', () => {
    it('should return all movies', async () => {
      const res = await request(app)
        .post('/graphql')
        .send({
          query: `
            query {
              movies {
                id
                title
                director
                year
                genre
              }
            }
          `
        })
        .expect(200);
      
      expect(res.body.data.movies).toBeInstanceOf(Array);
    });
  });

  describe('movie query', () => {
    it('should return a movie by ID', async () => {
      const res = await request(app)
        .post('/graphql')
        .send({
          query: `
            query {
              movie(id: 1) {
                id
                title
                director
                year
                genre
              }
            }
          `
        })
        .expect(200);
      
      expect(res.body.data.movie).toHaveProperty('id', 1);
      expect(res.body.data.movie).toHaveProperty('title');
      expect(res.body.data.movie).toHaveProperty('director');
      expect(res.body.data.movie).toHaveProperty('year');
      expect(res.body.data.movie).toHaveProperty('genre');
    });

    it('should return null for non-existent movie', async () => {
      const res = await request(app)
        .post('/graphql')
        .send({
          query: `
            query {
              movie(id: 99999) {
                id
                title
              }
            }
          `
        })
        .expect(200);
      
      expect(res.body.data.movie).toBeNull();
    });
  });

  describe('addMovie mutation', () => {
    it('should create a new movie', async () => {
      const res = await request(app)
        .post('/graphql')
        .send({
          query: `
            mutation {
              addMovie(input: {
                title: "Test Movie"
                director: "Test Director"
                year: 2023
                genre: "Test Genre"
              }) {
                id
                title
                director
                year
                genre
              }
            }
          `
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(res.body.data.addMovie).toHaveProperty('id');
      expect(res.body.data.addMovie).toHaveProperty('title', 'Test Movie');
      expect(res.body.data.addMovie).toHaveProperty('director', 'Test Director');
      expect(res.body.data.addMovie).toHaveProperty('year', 2023);
      expect(res.body.data.addMovie).toHaveProperty('genre', 'Test Genre');
    });

    it('should return error for invalid movie data', async () => {
      const res = await request(app)
        .post('/graphql')
        .send({
          query: `
            mutation {
              addMovie(input: {
                title: ""
                director: "Test Director"
                year: 2023
                genre: "Test Genre"
              }) {
                id
                title
              }
            }
          `
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(res.body.errors).toBeInstanceOf(Array);
      expect(res.body.errors.length).toBeGreaterThan(0);
    });
  });

  describe('updateMovie mutation', () => {
    it('should update an existing movie', async () => {
      const createRes = await request(app)
        .post('/graphql')
        .send({
          query: `
            mutation {
              addMovie(input: {
                title: "Original Movie"
                director: "Original Director"
                year: 2023
                genre: "Original Genre"
              }) {
                id
                title
              }
            }
          `
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      const movieId = createRes.body.data.addMovie.id;

      const res = await request(app)
        .post('/graphql')
        .send({
          query: `
            mutation {
              updateMovie(id: ${movieId}, input: {
                title: "Updated Movie"
                director: "Updated Director"
                year: 2024
                genre: "Updated Genre"
              }) {
                id
                title
                director
                year
                genre
              }
            }
          `
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(res.body.data.updateMovie).toHaveProperty('id', movieId);
      expect(res.body.data.updateMovie).toHaveProperty('title', 'Updated Movie');
      expect(res.body.data.updateMovie).toHaveProperty('director', 'Updated Director');
      expect(res.body.data.updateMovie).toHaveProperty('year', 2024);
      expect(res.body.data.updateMovie).toHaveProperty('genre', 'Updated Genre');
    });

    it('should return null for non-existent movie', async () => {
      const res = await request(app)
        .post('/graphql')
        .send({
          query: `
            mutation {
              updateMovie(id: 99999, input: {
                title: "Updated Movie"
                director: "Updated Director"
                year: 2024
                genre: "Updated Genre"
              }) {
                id
                title
              }
            }
          `
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(res.body.data.updateMovie).toBeNull();
    });
  });

  describe('deleteMovie mutation', () => {
    it('should delete an existing movie', async () => {
      const createRes = await request(app)
        .post('/graphql')
        .send({
          query: `
            mutation {
              addMovie(input: {
                title: "Movie to Delete"
                director: "Test Director"
                year: 2023
                genre: "Test Genre"
              }) {
                id
                title
              }
            }
          `
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      const movieId = createRes.body.data.addMovie.id;

      const res = await request(app)
        .post('/graphql')
        .send({
          query: `
            mutation {
              deleteMovie(id: ${movieId})
            }
          `
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(res.body.data.deleteMovie).toBe(true);
    });

    it('should return false for non-existent movie', async () => {
      const res = await request(app)
        .post('/graphql')
        .send({
          query: `
            mutation {
              deleteMovie(id: 99999)
            }
          `
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(res.body.data.deleteMovie).toBe(false);
    });
  });
  
  describe('Authentication', () => {
    it('should register a new user', async () => {
      const res = await request(app)
        .post('/graphql')
        .send({
          query: `
            mutation {
              register(input: {
                username: "newuser"
                email: "newuser@example.com"
                password: "password123"
              }) {
                token
                user {
                  id
                  username
                  email
                }
              }
            }
          `
        })
        .expect(200);
      
      expect(res.body.data.register).toHaveProperty('token');
      expect(res.body.data.register.user).toHaveProperty('username', 'newuser');
      expect(res.body.data.register.user).toHaveProperty('email', 'newuser@example.com');
    });

    it('should login a user', async () => {
      const res = await request(app)
        .post('/graphql')
        .send({
          query: `
            mutation {
              login(input: {
                username: "testuser2"
                password: "password123"
              }) {
                token
                user {
                  id
                  username
                }
              }
            }
          `
        })
        .expect(200);
      
      expect(res.body.data.login).toHaveProperty('token');
      expect(res.body.data.login.user).toHaveProperty('username', 'testuser2');
    });
  });
});
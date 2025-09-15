const { buildSchema } = require('graphql');
const { getMovies, getMovieById, addMovie, updateMovie, deleteMovie } = require('./movies');
const { createUser, authenticateUser, generateToken } = require('./auth');

const schema = buildSchema(`
  type Movie {
    id: Int!
    title: String!
    director: String!
    year: Int!
    genre: String!
    createdAt: String
    updatedAt: String
  }

  input MovieInput {
    title: String!
    director: String!
    year: Int!
    genre: String!
  }

  input MovieFilter {
    genre: String
    year: Int
  }

  type User {
    id: Int!
    username: String!
    email: String!
    role: String!
    createdAt: String
  }

  input UserInput {
    username: String!
    email: String!
    password: String!
  }

  input LoginInput {
    username: String!
    password: String!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type Query {
    movies(filter: MovieFilter): [Movie!]!
    movie(id: Int!): Movie
    searchMovies(query: String!): [Movie!]!
  }

  type Mutation {
    addMovie(input: MovieInput!): Movie!
    updateMovie(id: Int!, input: MovieInput!): Movie
    deleteMovie(id: Int!): Boolean!
    
    register(input: UserInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!
  }
`);

const rootValue = {
  movies: async ({ filter }) => {
    try {
      const allMovies = await getMovies();
      
      if (!filter) {
        return allMovies;
      }
      
      return allMovies.filter(movie => {
        if (filter.genre && movie.genre !== filter.genre) {
          return false;
        }
        if (filter.year && movie.year !== filter.year) {
          return false;
        }
        return true;
      });
    } catch (error) {
      throw new Error(error.message);
    }
  },
  movie: async ({ id }) => {
    try {
      return await getMovieById(id);
    } catch (error) {
      throw new Error(error.message);
    }
  },
  searchMovies: async ({ query }) => {
    try {
      const allMovies = await getMovies();
      const searchTerm = query.toLowerCase();
      
      return allMovies.filter(movie => 
        movie.title.toLowerCase().includes(searchTerm) ||
        movie.director.toLowerCase().includes(searchTerm) ||
        movie.genre.toLowerCase().includes(searchTerm)
      );
    } catch (error) {
      throw new Error(error.message);
    }
  },
  addMovie: async ({ input }) => {
    try {
      return await addMovie(input);
    } catch (error) {
      throw new Error(error.message);
    }
  },
  updateMovie: async ({ id, input }) => {
    try {
      return await updateMovie(id, input);
    } catch (error) {
      throw new Error(error.message);
    }
  },
  deleteMovie: async ({ id }) => {
    try {
      const deletedMovie = await deleteMovie(id);
      return !!deletedMovie;
    } catch (error) {
      throw new Error(error.message);
    }
  },
  register: async ({ input }) => {
    try {
      const { username, email, password } = input;
      
      if (!username || !email || !password) {
        throw new Error('Username, email, and password are required');
      }
      
      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters long');
      }
      
      const newUser = await createUser({ username, email, password });
      
      const token = generateToken(newUser);
      
      return {
        token,
        user: newUser
      };
    } catch (error) {
      throw new Error(error.message);
    }
  },
  login: async ({ input }) => {
    try {
      const { username, password } = input;
      
      if (!username || !password) {
        throw new Error('Username and password are required');
      }
      
      const user = await authenticateUser(username, password);
      
      const token = generateToken(user);
      
      const { password_hash, ...userWithoutPassword } = user;
      
      return {
        token,
        user: userWithoutPassword
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }
};

module.exports = {
  schema,
  rootValue
};
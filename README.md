# MovieDB - GraphQL & REST API

A comprehensive movie database application with both GraphQL and REST APIs built with Node.js, Express, and GraphQL.

## Description

This project provides a full-featured movie database with CRUD operations accessible through both REST and GraphQL endpoints. It includes user authentication, data validation, error handling, and a web-based frontend interface.

## Features

- RESTful API endpoints for movie operations
- GraphQL API for flexible data querying
- User authentication with JWT tokens
- SQLite database persistence
- Input validation and sanitization
- Rate limiting for security
- Comprehensive API documentation with Swagger
- Web-based frontend interface
- Logging and error monitoring
- Environment configuration management

## Technologies Used

- Node.js
- Express.js
- GraphQL
- SQLite3
- JWT Authentication
- Bcrypt.js
- Swagger UI
- Bootstrap 5
- Winston Logging

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   ```

2. Navigate to the project directory:
   ```bash
   cd MovieDB---lite--graphql-test
   ```

3. Install dependencies:
   ```bash
   npm install
   ```

### Running the Application

Start the server:
```bash
npm start
```

For development with auto-restart:
```bash
npm run dev
```

The server will start on port 4000 by default.

## API Endpoints

### Authentication

| Method | Endpoint         | Description              |
|--------|------------------|--------------------------|
| POST   | `/auth/register` | Register a new user      |
| POST   | `/auth/login`    | Login and get JWT token  |

### REST API

| Method | Endpoint       | Description           | Authentication Required |
|--------|----------------|-----------------------|-------------------------|
| GET    | `/movies`      | Get all movies        | No                      |
| GET    | `/movies/:id`  | Get a specific movie  | No                      |
| POST   | `/movies`      | Add a new movie       | Yes                     |
| PUT    | `/movies/:id`  | Update a movie        | Yes                     |
| DELETE | `/movies/:id`  | Delete a movie        | Yes                     |

### GraphQL API

Endpoint: `/graphql`

#### Queries

- `movies(filter: MovieFilter)`: Get all movies with optional filtering
- `movie(id: Int!)`: Get a specific movie by ID
- `searchMovies(query: String!)`: Search movies by title, director, or genre

#### Mutations

- `addMovie(input: MovieInput!)`: Add a new movie
- `updateMovie(id: Int!, input: MovieInput!)`: Update an existing movie
- `deleteMovie(id: Int!)`: Delete a movie
- `register(input: UserInput!)`: Register a new user
- `login(input: LoginInput!)`: Login and get JWT token

## Data Model

### Movie Object

```javascript
{
  id: Int
  title: String
  director: String
  year: Int
  genre: String
  createdAt: String
  updatedAt: String
}
```

### User Object

```javascript
{
  id: Int
  username: String
  email: String
  role: String
  createdAt: String
  updatedAt: String
}
```

### Sample Movie Data

The application comes with sample data including:
- The Shawshank Redemption (1994)
- The Godfather (1972)
- The Dark Knight (2008)

Default admin user:
- Username: admin
- Password: admin123

## Usage Examples

### REST API Examples

1. Register a new user:
   ```bash
   curl -X POST http://localhost:4000/auth/register \
        -H "Content-Type: application/json" \
        -d '{"username":"testuser","email":"test@example.com","password":"password123"}'
   ```

2. Login to get a token:
   ```bash
   curl -X POST http://localhost:4000/auth/login \
        -H "Content-Type: application/json" \
        -d '{"username":"testuser","password":"password123"}'
   ```

3. Get all movies:
   ```bash
   curl http://localhost:4000/movies
   ```

4. Add a new movie (requires authentication):
   ```bash
   curl -X POST http://localhost:4000/movies \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer YOUR_JWT_TOKEN" \
        -d '{"title":"Inception","director":"Christopher Nolan","year":2010,"genre":"Sci-Fi"}'
   ```

### GraphQL Examples

1. Register a new user:
   ```graphql
   mutation {
     register(input: {
       username: "testuser"
       email: "test@example.com"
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
   ```

2. Login to get a token:
   ```graphql
   mutation {
     login(input: {
       username: "testuser"
       password: "password123"
     }) {
       token
       user {
         id
         username
       }
     }
   }
   ```

3. Get all movies with filtering:
   ```graphql
   query {
     movies(filter: { genre: "Action" }) {
       id
       title
       director
       year
       genre
     }
   }
   ```

4. Search movies:
   ```graphql
   query {
     searchMovies(query: "Knight") {
       id
       title
       director
       year
     }
   }
   ```

5. Add a new movie:
   ```graphql
   mutation {
     addMovie(input: {
       title: "Inception"
       director: "Christopher Nolan"
       year: 2010
       genre: "Sci-Fi"
     }) {
       id
       title
     }
   }
   ```

## Project Structure

```
.
├── server.js           # Main server file
├── movies.js           # Movie data operations
├── database.js         # SQLite database setup
├── auth.js             # Authentication functions
├── middleware.js       # Express middleware
├── graphql.js          # GraphQL schema and resolvers
├── validation.js       # Input validation
├── logger.js           # Logging utility
├── swagger.js          # Swagger configuration
├── package.json        # Project dependencies and scripts
├── .env                # Environment variables
├── README.md           # This file
├── public/             # Frontend assets
│   ├── index.html      # Main HTML file
│   ├── styles.css      # Custom CSS
│   └── script.js       # Frontend JavaScript
├── tests/              # Test files
│   ├── rest-api.test.js
│   └── graphql-api.test.js
└── logs/               # Log files
    ├── combined.log
    └── error.log
```

## Running Tests

```bash
npm test
```

## API Documentation

- REST API documentation: http://localhost:4000/api-docs
- GraphQL playground: http://localhost:4000/graphql

## Web Interface

Access the web interface at: http://localhost:4000

## Environment Variables

Create a `.env` file in the project root with the following variables:

```
PORT=4000
NODE_ENV=development
DB_PATH=./movies.db
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=24h
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a pull request

## License

This project is licensed under the MIT License.

## Author

Karel Pelcak
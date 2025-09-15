require('dotenv').config();

const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'movies.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS movies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    director TEXT NOT NULL,
    year INTEGER NOT NULL,
    genre TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  
  db.run('CREATE INDEX IF NOT EXISTS idx_movies_title ON movies(title)');
  db.run('CREATE INDEX IF NOT EXISTS idx_movies_genre ON movies(genre)');
  db.run('CREATE INDEX IF NOT EXISTS idx_movies_year ON movies(year)');
  db.run('CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)');
  db.run('CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)');
  
  db.get('SELECT COUNT(*) as count FROM movies', (err, row) => {
    if (err) {
      console.error('Error checking movies table:', err);
    } else if (row.count === 0) {
      const sampleMovies = [
        { title: 'The Shawshank Redemption', director: 'Frank Darabont', year: 1994, genre: 'Drama' },
        { title: 'The Godfather', director: 'Francis Ford Coppola', year: 1972, genre: 'Crime' },
        { title: 'The Dark Knight', director: 'Christopher Nolan', year: 2008, genre: 'Action' }
      ];
      
      const stmt = db.prepare('INSERT INTO movies (title, director, year, genre) VALUES (?, ?, ?, ?)');
      sampleMovies.forEach(movie => {
        stmt.run(movie.title, movie.director, movie.year, movie.genre);
      });
      stmt.finalize();
      console.log('Sample movies inserted into database');
    }
  });
});

module.exports = db;
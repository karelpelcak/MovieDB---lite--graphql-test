const db = require('./database');

function validateMovie(movie) {
  const errors = [];
  
  if (!movie.title || typeof movie.title !== 'string' || movie.title.trim() === '') {
    errors.push('Title is required and must be a non-empty string');
  }
  
  if (!movie.director || typeof movie.director !== 'string' || movie.director.trim() === '') {
    errors.push('Director is required and must be a non-empty string');
  }
  
  if (!movie.year || typeof movie.year !== 'number' || movie.year < 1888 || movie.year > new Date().getFullYear()) {
    errors.push(`Year is required and must be between 1888 and ${new Date().getFullYear()}`);
  }
  
  if (!movie.genre || typeof movie.genre !== 'string' || movie.genre.trim() === '') {
    errors.push('Genre is required and must be a non-empty string');
  }
  
  return errors;
}

function getMovies() {
  return new Promise((resolve, reject) => {
    db.all('SELECT *, created_at as createdAt, updated_at as updatedAt FROM movies ORDER BY id', (err, rows) => {
      if (err) {
        reject(new Error('Failed to retrieve movies: ' + err.message));
      } else {
        resolve(rows);
      }
    });
  });
}

function getMovieById(id) {
  return new Promise((resolve, reject) => {
    if (typeof id !== 'number' || id <= 0) {
      reject(new Error('Invalid movie ID'));
      return;
    }
    
    db.get('SELECT *, created_at as createdAt, updated_at as updatedAt FROM movies WHERE id = ?', [id], (err, row) => {
      if (err) {
        reject(new Error('Failed to retrieve movie: ' + err.message));
      } else {
        resolve(row || null);
      }
    });
  });
}

function addMovie(movie) {
  return new Promise((resolve, reject) => {
    const errors = validateMovie(movie);
    if (errors.length > 0) {
      reject(new Error(errors.join(', ')));
      return;
    }
    
    const { title, director, year, genre } = movie;
    const stmt = db.prepare('INSERT INTO movies (title, director, year, genre) VALUES (?, ?, ?, ?)');
    stmt.run(title, director, year, genre, function(err) {
      if (err) {
        reject(new Error('Failed to add movie: ' + err.message));
      } else {
        const newMovie = { id: this.lastID, title, director, year, genre };
        resolve(newMovie);
      }
    });
    stmt.finalize();
  });
}

function updateMovie(id, updates) {
  return new Promise((resolve, reject) => {
    if (typeof id !== 'number' || id <= 0) {
      reject(new Error('Invalid movie ID'));
      return;
    }
    
    // First, get the existing movie
    getMovieById(id).then(movieToUpdate => {
      if (!movieToUpdate) {
        resolve(null);
        return;
      }
      
      // Merge updates with existing data
      const updatedMovie = { ...movieToUpdate, ...updates };
      
      // Validate the updated movie
      const errors = validateMovie(updatedMovie);
      if (errors.length > 0) {
        reject(new Error(errors.join(', ')));
        return;
      }
      
      const { title, director, year, genre } = updatedMovie;
      const stmt = db.prepare('UPDATE movies SET title = ?, director = ?, year = ?, genre = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
      stmt.run(title, director, year, genre, id, function(err) {
        if (err) {
          reject(new Error('Failed to update movie: ' + err.message));
        } else if (this.changes === 0) {
          resolve(null);
        } else {
          resolve({ id, title, director, year, genre });
        }
      });
      stmt.finalize();
    }).catch(reject);
  });
}

function deleteMovie(id) {
  return new Promise((resolve, reject) => {
    if (typeof id !== 'number' || id <= 0) {
      reject(new Error('Invalid movie ID'));
      return;
    }
    
    db.get('SELECT * FROM movies WHERE id = ?', [id], (err, row) => {
      if (err) {
        reject(new Error('Failed to find movie: ' + err.message));
        return;
      }
      
      if (!row) {
        resolve(null);
        return;
      }
      
      const stmt = db.prepare('DELETE FROM movies WHERE id = ?');
      stmt.run(id, function(err) {
        if (err) {
          reject(new Error('Failed to delete movie: ' + err.message));
        } else if (this.changes === 0) {
          resolve(null);
        } else {
          resolve(row);
        }
      });
      stmt.finalize();
    });
  });
}

module.exports = {
  getMovies,
  getMovieById,
  addMovie,
  updateMovie,
  deleteMovie
};
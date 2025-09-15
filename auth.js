const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./database');

db.get('SELECT COUNT(*) as count FROM users', (err, row) => {
  if (err) {
    console.error('Error checking users table:', err);
  } else if (row.count === 0) {
    const saltRounds = 10;
    bcrypt.hash('admin123', saltRounds, (err, hash) => {
      if (err) {
        console.error('Error hashing default password:', err);
      } else {
        const stmt = db.prepare('INSERT OR IGNORE INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)');
        stmt.run('admin', 'admin@example.com', hash, 'admin', function(err) {
          if (err) {
            console.error('Error inserting default admin user:', err);
          } else if (this.changes > 0) {
            console.log('Default admin user created with username: admin and password: admin123');
          }
        });
        stmt.finalize();
      }
    });
  }
});

function createUser(userData) {
  return new Promise((resolve, reject) => {
    const { username, email, password, role = 'user' } = userData;
    
    const saltRounds = 10;
    bcrypt.hash(password, saltRounds, (err, hash) => {
      if (err) {
        reject(new Error('Error hashing password: ' + err.message));
        return;
      }
      
      // Insert user into database
      const stmt = db.prepare('INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)');
      stmt.run(username, email, hash, role, function(err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint failed')) {
            reject(new Error('Username or email already exists'));
          } else {
            reject(new Error('Error creating user: ' + err.message));
          }
        } else {
          const newUser = { id: this.lastID, username, email, role };
          resolve(newUser);
        }
      });
      stmt.finalize();
    });
  });
}

function authenticateUser(username, password) {
  return new Promise((resolve, reject) => {
    db.get('SELECT *, created_at as createdAt, updated_at as updatedAt FROM users WHERE username = ?', [username], (err, user) => {
      if (err) {
        reject(new Error('Error authenticating user: ' + err.message));
        return;
      }
      
      if (!user) {
        reject(new Error('Invalid username or password'));
        return;
      }
      
      bcrypt.compare(password, user.password_hash, (err, result) => {
        if (err) {
          reject(new Error('Error comparing passwords: ' + err.message));
          return;
        }
        
        if (result) {
          const { password_hash, ...userWithoutPassword } = user;
          resolve(userWithoutPassword);
        } else {
          reject(new Error('Invalid username or password'));
        }
      });
    });
  });
}

function generateToken(user) {
  const payload = {
    id: user.id,
    username: user.username,
    role: user.role
  };
  
  const secret = process.env.JWT_SECRET || 'your-secret-key';
  const options = {
    expiresIn: process.env.JWT_EXPIRES_IN || '24h'
  };
  
  return jwt.sign(payload, secret, options);
}

function verifyToken(token) {
  const secret = process.env.JWT_SECRET || 'your-secret-key';
  return new Promise((resolve, reject) => {
    jwt.verify(token, secret, (err, decoded) => {
      if (err) {
        reject(new Error('Invalid token: ' + err.message));
      } else {
        resolve(decoded);
      }
    });
  });
}

module.exports = {
  createUser,
  authenticateUser,
  generateToken,
  verifyToken
};
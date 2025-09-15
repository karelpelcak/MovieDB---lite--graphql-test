let authToken = localStorage.getItem('authToken') || null;
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;

const loginBtn = document.getElementById('loginBtn');
const registerBtn = document.getElementById('registerBtn');
const addMovieBtn = document.getElementById('addMovieBtn');
const moviesContainer = document.getElementById('moviesContainer');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const addMovieForm = document.getElementById('addMovieForm');
const toast = document.getElementById('toast');
const toastBody = document.getElementById('toastBody');

function showToast(message, type = 'success') {
    toastBody.textContent = message;
    toast.classList.remove('bg-success', 'bg-danger', 'bg-warning');
    toast.classList.add(`bg-${type === 'error' ? 'danger' : type === 'warning' ? 'warning' : 'success'}`);
    const bsToast = new bootstrap.Toast(toast);
    bsToast.show();
}

function updateAuthUI() {
    if (authToken && currentUser) {
        loginBtn.innerHTML = `<i class="bi bi-person"></i> ${currentUser.username}`;
        loginBtn.classList.remove('btn-outline-light');
        loginBtn.classList.add('btn-outline-success');
        registerBtn.style.display = 'none';
        addMovieBtn.style.display = 'inline-block';
    } else {
        loginBtn.innerHTML = '<i class="bi bi-box-arrow-in-right"></i> Login';
        loginBtn.classList.remove('btn-outline-success');
        loginBtn.classList.add('btn-outline-light');
        registerBtn.style.display = 'inline-block';
        addMovieBtn.style.display = 'none';
    }
}

async function fetchMovies() {
    try {
        const response = await fetch('/movies');
        const movies = await response.json();
        
        if (movies.length === 0) {
            moviesContainer.innerHTML = '<div class="col-12"><p class="text-center">No movies found.</p></div>';
            return;
        }
        
        moviesContainer.innerHTML = movies.map(movie => `
            <div class="col-md-4 mb-4">
                <div class="card movie-card h-100">
                    <div class="card-body d-flex flex-column">
                        <h5 class="card-title">${movie.title}</h5>
                        <p class="card-text flex-grow-1">
                            <strong>Director:</strong> ${movie.director}<br>
                            <strong>Year:</strong> ${movie.year}<br>
                            <strong>Genre:</strong> ${movie.genre}
                        </p>
                        <div class="mt-auto">
                            <small class="text-muted">ID: ${movie.id}</small>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error fetching movies:', error);
        moviesContainer.innerHTML = '<div class="col-12"><p class="text-center text-danger">Error loading movies.</p></div>';
    }
}

async function login(username, password) {
    try {
        const response = await fetch('/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            authToken = data.token;
            currentUser = data.user;
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            updateAuthUI();
            bootstrap.Modal.getInstance(document.getElementById('loginModal')).hide();
            showToast('Login successful!');
        } else {
            showToast(data.error || 'Login failed', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showToast('Network error during login', 'error');
    }
}

async function register(username, email, password) {
    try {
        const response = await fetch('/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            authToken = data.token;
            currentUser = data.user;
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            updateAuthUI();
            bootstrap.Modal.getInstance(document.getElementById('registerModal')).hide();
            showToast('Registration successful!');
        } else {
            showToast(data.error || 'Registration failed', 'error');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showToast('Network error during registration', 'error');
    }
}

async function addMovie(title, director, year, genre) {
    try {
        const response = await fetch('/movies', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ title, director, year, genre })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            bootstrap.Modal.getInstance(document.getElementById('addMovieModal')).hide();
            showToast('Movie added successfully!');
            fetchMovies(); 
        } else {
            showToast(data.error || 'Failed to add movie', 'error');
        }
    } catch (error) {
        console.error('Add movie error:', error);
        showToast('Network error while adding movie', 'error');
    }
}

loginBtn.addEventListener('click', () => {
    if (authToken && currentUser) {
        authToken = null;
        currentUser = null;
        localStorage.removeItem('authToken');
        localStorage.removeItem('currentUser');
        updateAuthUI();
        showToast('You have been logged out.');
    } else {
        new bootstrap.Modal(document.getElementById('loginModal')).show();
    }
});

registerBtn.addEventListener('click', () => {
    new bootstrap.Modal(document.getElementById('registerModal')).show();
});

addMovieBtn.addEventListener('click', () => {
    if (!authToken) {
        showToast('Please login to add movies', 'warning');
        return;
    }
    new bootstrap.Modal(document.getElementById('addMovieModal')).show();
});

loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    login(username, password);
});

registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('registerUsername').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    register(username, email, password);
});

addMovieForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('movieTitle').value;
    const director = document.getElementById('movieDirector').value;
    const year = parseInt(document.getElementById('movieYear').value);
    const genre = document.getElementById('movieGenre').value;
    addMovie(title, director, year, genre);
});

document.addEventListener('DOMContentLoaded', () => {
    updateAuthUI();
    fetchMovies();
});
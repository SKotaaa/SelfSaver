// Initialize users in localStorage if not present
if (!localStorage.getItem('shelfsaverUsers')) {
    localStorage.setItem('shelfsaverUsers', JSON.stringify([]));
}

// Handle login form submission
document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value.trim();

    // Get users from localStorage
    const users = JSON.parse(localStorage.getItem('shelfsaverUsers'));

    // Check credentials
    const user = users.find(u => u.email === email && u.password === password);
    if (user) {
        // Store token in localStorage
        localStorage.setItem('shelfsaverToken', 'loggedIn');
        // Redirect to main app
        window.location.href = 'index.html';
    } else {
        alert('Invalid email or password. Try again.');
    }

    // Backend integration (uncomment when ready)
    /*
    fetch('/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    })
    .then(response => response.json())
    .then(data => {
        if (data.token) {
            localStorage.setItem('shelfsaverToken', data.token);
            window.location.href = 'index.html';
        } else {
            alert('Login failed: ' + data.message);
        }
    })
    .catch(error => {
        console.error('Login error:', error);
        alert('An error occurred. Please try again.');
    });
    */
});

// Handle registration form submission
document.getElementById('register-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value.trim();
    const confirmPassword = document.getElementById('regConfirmPassword').value.trim();

    // Basic email validation
    if (!email.includes('@') || !email.includes('.')) {
        alert('Please enter a valid email address.');
        return;
    }

    // Check if passwords match
    if (password !== confirmPassword) {
        alert('Passwords do not match.');
        return;
    }

    // Get users from localStorage
    let users = JSON.parse(localStorage.getItem('shelfsaverUsers'));

    // Check if email is unique
    if (users.some(u => u.email === email)) {
        alert('Email already exists. Please use a different email.');
        return;
    }

    // Add new user
    users.push({ email, password });
    localStorage.setItem('shelfsaverUsers', JSON.stringify(users));

    // Close modal and notify user
    alert('Registration successful! Please log in.');
    const registerModal = bootstrap.Modal.getInstance(document.getElementById('registerModal'));
    registerModal.hide();
    document.getElementById('register-form').reset();

    // Backend integration (uncomment when ready)
    /*
    fetch('/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert('Registration successful! Please log in.');
            registerModal.hide();
            document.getElementById('register-form').reset();
        } else {
            alert('Registration failed: ' + data.message);
        }
    })
    .catch(error => {
        console.error('Registration error:', error);
        alert('An error occurred. Please try again.');
    });
    */
});
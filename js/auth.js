$(document).ready(function() {
    checkAuth();

    $('#loginForm').on('submit', function(e) {
        e.preventDefault();
        handleLogin();
    });

    $('#logoutBtn').on('click', function() {
        handleLogout();
    });

    displayUserInfo();
});

function checkAuth() {
    const currentPage = window.location.pathname.split('/').pop();
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const allowedPages = ['index.html', 'login.html'];

    if (!allowedPages.includes(currentPage) && !isLoggedIn) {
        window.location.href = 'login.html';
        return;
    }

    if (isLoggedIn && (currentPage === 'index.html' || currentPage === '')) {
        window.location.href = 'menu.html';
    }
}

function handleLogin() {
    const email = $('#email').val();
    const password = $('#password').val();
    const errorDiv = $('#errorMessage');

    if (!email || !password) {
        showError('Por favor, completa todos los campos');
        return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showError('Por favor, ingresa un email válido');
        return;
    }

    if (validateCredentials(email, password)) {
        // Guardar información de sesión
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('userEmail', email);
        localStorage.setItem('userName', email.split('@')[0]);

        window.location.href = 'menu.html';
    } else {
        showError('Credenciales incorrectas. Intenta nuevamente.');
    }
}

function validateCredentials(email, password) {
    const validCredentials = {
        'admin@alkewallet.com': 'admin123',
        'usuario@test.com': 'test123',
        'demo@demo.com': 'demo123'
    };

    return validCredentials[email] === password;
}

function handleLogout() {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');

    window.location.href = 'login.html';
}

function displayUserInfo() {
    const userEmail = localStorage.getItem('userEmail');
    if (userEmail) {
        $('#userEmail').text(userEmail);
    }
}

function showError(message) {
    const errorDiv = $('#errorMessage');
    errorDiv.text(message);
    errorDiv.removeClass('d-none');
    
    setTimeout(function() {
        errorDiv.addClass('d-none');
    }, 5000);
}

function showSuccess(message) {
    console.log('Success:', message);
}

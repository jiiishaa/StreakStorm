// assets/js/auth.js

document.addEventListener('DOMContentLoaded', () => {
    // Check if already logged in
    apiCall('auth/check_session.php').then(res => {
        if (res.authenticated) {
            window.location.href = 'dashboard.html';
        }
    }).catch(() => { /* Not logged in, stay on page */ });

    // UI Toggles
    const loginBtn = document.getElementById('showLogin');
    const registerBtn = document.getElementById('showRegister');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    if (loginBtn && registerBtn) {
        loginBtn.addEventListener('click', () => {
            loginBtn.classList.add('active');
            registerBtn.classList.remove('active');
            loginForm.classList.remove('hidden');
            registerForm.classList.add('hidden');
        });

        registerBtn.addEventListener('click', () => {
            registerBtn.classList.add('active');
            loginBtn.classList.remove('active');
            registerForm.classList.remove('hidden');
            loginForm.classList.add('hidden');
        });
    }

    // Login Submission
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const ident = document.getElementById('loginIdent').value;
            const pass = document.getElementById('loginPass').value;

            try {
                const res = await apiCall('auth/login.php', 'POST', {
                    username: ident.includes('@') ? undefined : ident,
                    email: ident.includes('@') ? ident : undefined,
                    password: pass
                });
                showToast(res.message, 'success');
                // Redirect logic
                checkSetupAndRedirect();
            } catch (error) {
                // Toasts handled in utils
            }
        });
    }

    // Register Submission
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('regUsername').value;
            const email = document.getElementById('regEmail').value;
            const password = document.getElementById('regPass').value;

            try {
                const res = await apiCall('auth/register.php', 'POST', { username, email, password });
                showToast(res.message, 'success');
                // Redirect logic
                window.location.href = 'setup.html'; // New users always need setup
            } catch (error) {
                // Toasts handled in utils
            }
        });
    }

    async function checkSetupAndRedirect() {
        try {
            const prefs = await apiCall('user/preferences.php');
            if (prefs.data) {
                window.location.href = 'dashboard.html';
            } else {
                window.location.href = 'setup.html';
            }
        } catch (e) {
            window.location.href = 'setup.html';
        }
    }
});

const api = {
    baseUrl: '/api',
    token: null,

    async init() {
        this.token = localStorage.getItem('token');
        this.updateNav();
    },

    async request(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        try {
            const response = await fetch(url, {
                ...options,
                headers,
                credentials: 'include'
            });

            if (response.status === 401) {
                this.logout();
                throw new Error('Session expired');
            }

            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Request failed');
            }

            return data;
        } catch (err) {
            throw err;
        }
    },

    get(endpoint) {
        return this.request(endpoint);
    },

    post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },

    put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },

    delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    },

    isLoggedIn() {
        return !!this.token;
    },

    logout() {
        this.token = null;
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        this.updateNav();
        window.location.href = '/';
    },

    setAuth(token, user) {
        this.token = token;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        this.updateNav();
    },

    getUser() {
        const userStr = localStorage.getItem('user');
        return userStr ? JSON.parse(userStr) : null;
    },

    updateNav() {
        const user = this.getUser();
        const navLogin = document.getElementById('nav-login');
        const navRegister = document.getElementById('nav-register');
        const navUser = document.getElementById('nav-user');
        const navAdmin = document.getElementById('nav-admin');
        const navCart = document.getElementById('nav-cart');

        if (!navLogin) return;

        if (this.isLoggedIn() && user) {
            navLogin.style.display = 'none';
            navRegister.style.display = 'none';
            navUser.style.display = 'block';
            document.getElementById('user-name').textContent = user.name || user.email;
            
            if (user.role === 'admin') {
                navAdmin.style.display = 'block';
            } else {
                navAdmin.style.display = 'none';
            }
        } else {
            navLogin.style.display = 'block';
            navRegister.style.display = 'block';
            navUser.style.display = 'none';
            navAdmin.style.display = 'none';
        }
    }
};

window.api = api;

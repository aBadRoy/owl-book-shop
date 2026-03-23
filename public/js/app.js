document.addEventListener('DOMContentLoaded', () => {
    api.init();
});

document.addEventListener('click', (e) => {
    if (e.target.id === 'logout-btn') {
        e.preventDefault();
        api.logout();
    }
});

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container') || createToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast show bg-${type} border-0`;
    toast.innerHTML = `<div class="toast-body text-white">${message}</div>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container position-fixed top-0 end-0 p-3';
    document.body.appendChild(container);
    return container;
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatCurrency(amount) {
    return '$' + parseFloat(amount).toFixed(2);
}

async function requireAuth() {
    if (!api.isLoggedIn()) {
        window.location.href = '/login';
        return false;
    }
    return true;
}

async function requireAdmin() {
    const user = api.getUser();
    if (!user || user.role !== 'admin') {
        showToast('Admin access required', 'danger');
        window.location.href = '/';
        return false;
    }
    return true;
}

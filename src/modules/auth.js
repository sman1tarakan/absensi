/**
 * AUTHENTICATION MODULE
 * Menangani logika login, logout, dan proteksi halaman admin.
 */

export const auth = {
    // Kredensial Admin (Silahkan ubah sesuai kebutuhan)
    // Di dunia nyata, ini biasanya diverifikasi di sisi server (backend)
    credentials: {
        username: "admin123",
        password: "password123"
    },

    /**
     * Memeriksa kecocokan login
     */
    login(username, password) {
        if (username === this.credentials.username && password === this.credentials.password) {
            // Enkripsi sesi sederhana menggunakan Base64 agar tidak terbaca polos di LocalStorage
            const sessionData = btoa(JSON.stringify({
                user: username,
                loginAt: new Date().getTime(),
                isAuthorized: true
            }));
            
            localStorage.setItem('admin_session', sessionData);
            return true;
        }
        return false;
    },

    /**
     * Memeriksa apakah user memiliki akses (Guard)
     * Digunakan di admin-dashboard.html
     */
    checkAccess() {
        const session = localStorage.getItem('admin_session');
        if (!session) return false;

        try {
            const decoded = JSON.parse(atob(session));
            // Sesi berlaku selama 24 jam
            const oneDay = 24 * 60 * 60 * 1000;
            const isExpired = (new Date().getTime() - decoded.loginAt) > oneDay;

            if (isExpired) {
                this.logout();
                return false;
            }

            return decoded.isAuthorized;
        } catch (e) {
            return false;
        }
    },

    /**
     * Alias untuk checkAccess (untuk kompatibilitas dengan app-admin.js)
     */
    checkSession() {
        return this.checkAccess();
    },

    /**
     * Menghapus sesi dan keluar
     */
    logout() {
        localStorage.removeItem('admin_session');
        window.location.href = 'admin-login.html';
    }
};
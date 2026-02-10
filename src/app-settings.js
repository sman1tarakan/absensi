import { auth } from './modules/auth.js';
import { ui } from './modules/ui-render.js';

// Proteksi Halaman: Tendang balik ke login jika belum login
if (!auth.checkSession()) {
    window.location.href = 'admin-login.html';
}

// --- Element Selectors ---
const el = {
    // App Info
    appName: document.getElementById('appName'),
    schoolName: document.getElementById('schoolName'),
    className: document.getElementById('className'),

    // Email Config
    emailHost: document.getElementById('emailHost'),
    emailPort: document.getElementById('emailPort'),
    emailSecure: document.getElementById('emailSecure'),
    emailUser: document.getElementById('emailUser'),
    emailPass: document.getElementById('emailPass'),
    emailFrom: document.getElementById('emailFrom'),

    // Attendance Settings
    attendanceStartTime: document.getElementById('attendanceStartTime'),
    attendanceEndTime: document.getElementById('attendanceEndTime'),
    lateThreshold: document.getElementById('lateThreshold'),

    // System Settings
    notificationEnabled: document.getElementById('notificationEnabled'),
    autoBackup: document.getElementById('autoBackup'),
    backupFrequency: document.getElementById('backupFrequency'),
    maxFileSize: document.getElementById('maxFileSize'),

    // Buttons
    btnSaveSettings: document.getElementById('btn-save-settings'),
    btnTestEmail: document.getElementById('btn-test-email'),
    btnResetSettings: document.getElementById('btn-reset-settings'),
    btnLogout: document.getElementById('btn-logout')
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    loadSettings();

    // Event Listeners
    el.btnSaveSettings.addEventListener('click', saveSettings);
    el.btnTestEmail.addEventListener('click', testEmail);
    el.btnResetSettings.addEventListener('click', resetSettings);
    el.btnLogout.addEventListener('click', handleLogout);
});

// --- Load Settings from Server ---
async function loadSettings() {
    try {
        const response = await fetch('http://localhost:5000/api/settings');
        if (!response.ok) throw new Error('Failed to load settings');

        const settings = await response.json();
        populateForm(settings);

    } catch (err) {
        ui.showNotif('Gagal memuat pengaturan!', 'error');
        console.error('Load settings error:', err);
    }
}

// --- Populate Form with Settings Data ---
function populateForm(settings) {
    // App Info
    el.appName.value = settings.appName || '';
    el.schoolName.value = settings.schoolName || '';
    el.className.value = settings.className || '';

    // Email Config
    el.emailHost.value = settings.emailHost || '';
    el.emailPort.value = settings.emailPort || 587;
    el.emailSecure.checked = settings.emailSecure || false;
    el.emailUser.value = settings.emailUser || '';
    el.emailPass.value = settings.emailPass || '';
    el.emailFrom.value = settings.emailFrom || '';

    // Attendance Settings
    el.attendanceStartTime.value = settings.attendanceStartTime || '07:00';
    el.attendanceEndTime.value = settings.attendanceEndTime || '08:00';
    el.lateThreshold.value = settings.lateThreshold || 15;

    // System Settings
    el.notificationEnabled.checked = settings.notificationEnabled !== false;
    el.autoBackup.checked = settings.autoBackup || false;
    el.backupFrequency.value = settings.backupFrequency || 'weekly';
    el.maxFileSize.value = settings.maxFileSize || 5;
}

// --- Save Settings to Server ---
async function saveSettings() {
    try {
        const settingsData = {
            // App Info
            appName: el.appName.value,
            schoolName: el.schoolName.value,
            className: el.className.value,

            // Email Config
            emailHost: el.emailHost.value,
            emailPort: parseInt(el.emailPort.value),
            emailSecure: el.emailSecure.checked,
            emailUser: el.emailUser.value,
            emailPass: el.emailPass.value,
            emailFrom: el.emailFrom.value,

            // Attendance Settings
            attendanceStartTime: el.attendanceStartTime.value,
            attendanceEndTime: el.attendanceEndTime.value,
            lateThreshold: parseInt(el.lateThreshold.value),

            // System Settings
            notificationEnabled: el.notificationEnabled.checked,
            autoBackup: el.autoBackup.checked,
            backupFrequency: el.backupFrequency.value,
            maxFileSize: parseInt(el.maxFileSize.value)
        };

        const response = await fetch('http://localhost:5000/api/settings', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(settingsData)
        });

        if (!response.ok) throw new Error('Failed to save settings');

        const result = await response.json();
        ui.showNotif('Pengaturan berhasil disimpan!', 'success');

    } catch (err) {
        ui.showNotif('Gagal menyimpan pengaturan!', 'error');
        console.error('Save settings error:', err);
    }
}

// --- Test Email Configuration ---
async function testEmail() {
    try {
        // Get current email settings
        const emailUser = el.emailUser.value;
        if (!emailUser) {
            ui.showNotif('Email pengirim belum diisi!', 'warning');
            return;
        }

        const testEmailData = {
            to: emailUser,
            subject: 'Test Email - E-Presensi System',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #2563eb;">Test Email Berhasil!</h2>
                    <p>Pengaturan email Anda sudah benar dan siap digunakan.</p>
                    <p><strong>Waktu Test:</strong> ${new Date().toLocaleString('id-ID')}</p>
                    <hr>
                    <p style="color: #6b7280; font-size: 12px;">
                        Email ini dikirim oleh sistem E-Presensi XII-I
                    </p>
                </div>
            `
        };

        const response = await fetch('http://localhost:5000/api/send-email', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(testEmailData)
        });

        if (!response.ok) throw new Error('Failed to send test email');

        const result = await response.json();
        ui.showNotif('Email test berhasil dikirim!', 'success');

    } catch (err) {
        ui.showNotif('Gagal mengirim email test!', 'error');
        console.error('Test email error:', err);
    }
}

// --- Reset Settings to Default ---
async function resetSettings() {
    if (!confirm('Apakah Anda yakin ingin mereset semua pengaturan ke default?')) {
        return;
    }

    try {
        const defaultSettings = {
            appName: 'E-Presensi XII-I',
            schoolName: 'SMK Kesehatan 1',
            className: 'XII - I Kesehatan 1',
            emailPort: 587,
            emailSecure: false,
            attendanceStartTime: '07:00',
            attendanceEndTime: '08:00',
            lateThreshold: 15,
            notificationEnabled: true,
            autoBackup: false,
            backupFrequency: 'weekly',
            maxFileSize: 5
        };

        const response = await fetch('http://localhost:5000/api/settings', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(defaultSettings)
        });

        if (!response.ok) throw new Error('Failed to reset settings');

        populateForm(defaultSettings);
        ui.showNotif('Pengaturan berhasil direset ke default!', 'success');

    } catch (err) {
        ui.showNotif('Gagal mereset pengaturan!', 'error');
        console.error('Reset settings error:', err);
    }
}

// --- Handle Logout ---
function handleLogout(e) {
    e.preventDefault();
    if (confirm('Apakah Anda yakin ingin keluar?')) {
        auth.logout();
        window.location.href = 'admin-login.html';
    }
}

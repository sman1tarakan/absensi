import { findSiswaByNIS } from './config/database.js';
import { ui } from './modules/ui-render.js';

const el = {
    nama: document.getElementById('nama-siswa'),
    nis: document.getElementById('nis-siswa'),
    kelas: document.getElementById('kelas-siswa'),
    totalAbsen: document.getElementById('total-absen'),
    hadirCount: document.getElementById('hadir-count'),
    izinCount: document.getElementById('izin-count'),
    sakitCount: document.getElementById('sakit-count'),
    riwayatBody: document.getElementById('riwayat-body'),
    btnLogout: document.getElementById('btn-logout')
};

document.addEventListener('DOMContentLoaded', () => {
    console.log('Initializing student dashboard...');
    initDashboard();
});

function initDashboard() {
    const urlParams = new URLSearchParams(window.location.search);
    const nis = urlParams.get('nis');

    if (!nis) {
        ui.showNotif("NIS tidak ditemukan! Kembali ke halaman utama.", "error");
        setTimeout(() => window.location.href = 'index.html', 2000);
        return;
    }

    const siswa = findSiswaByNIS(nis);
    if (!siswa) {
        ui.showNotif("Siswa tidak ditemukan!", "error");
        setTimeout(() => window.location.href = 'index.html', 2000);
        return;
    }

    // Display student info
    el.nama.textContent = siswa.nama;
    el.nis.textContent = `NIS: ${siswa.nis}`;
    el.kelas.textContent = `Kelas: ${siswa.kelas}`;

    // Load attendance data
    loadAttendanceData(nis);

    // Logout functionality
    el.btnLogout.addEventListener('click', () => {
        window.location.href = 'index.html';
    });
}

async function loadAttendanceData(nis) {
    try {
        const response = await fetch('http://localhost:5000/api/rekap');
        if (!response.ok) throw new Error('Failed to fetch data');

        const allData = await response.json();
        const studentData = allData.filter(item => item.nis === nis);

        // Calculate statistics
        const totalAbsen = studentData.length;
        const hadirCount = studentData.filter(item => item.status === 'Hadir').length;
        const izinCount = studentData.filter(item => item.status === 'Izin').length;
        const sakitCount = studentData.filter(item => item.status === 'Sakit').length;

        // Update stats
        el.totalAbsen.textContent = totalAbsen;
        el.hadirCount.textContent = hadirCount;
        el.izinCount.textContent = izinCount;
        el.sakitCount.textContent = sakitCount;

        // Display attendance history
        displayAttendanceHistory(studentData);

    } catch (error) {
        console.error('Error loading attendance data:', error);
        ui.showNotif("Gagal memuat data absensi!", "error");
        el.riwayatBody.innerHTML = '<tr><td colspan="3" class="text-center">Gagal memuat data</td></tr>';
    }
}

function displayAttendanceHistory(data) {
    if (data.length === 0) {
        el.riwayatBody.innerHTML = '<tr><td colspan="3" class="text-center">Belum ada data absensi</td></tr>';
        return;
    }

    // Sort by date descending
    data.sort((a, b) => new Date(b.waktu) - new Date(a.waktu));

    const rows = data.map(item => {
        const date = new Date(item.waktu);
        const tanggal = date.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
        const waktu = date.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit'
        });

        let statusClass = '';
        switch (item.status) {
            case 'Hadir':
                statusClass = 'status-hadir';
                break;
            case 'Izin':
                statusClass = 'status-izin';
                break;
            case 'Sakit':
                statusClass = 'status-sakit';
                break;
        }

        return `
            <tr>
                <td>${tanggal}</td>
                <td>${waktu}</td>
                <td><span class="status-badge ${statusClass}">${item.status}</span></td>
            </tr>
        `;
    }).join('');

    el.riwayatBody.innerHTML = rows;
}

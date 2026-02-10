import { auth } from './modules/auth.js';
import { ui } from './modules/ui-render.js'; // Import diperbaiki ke ui-render.js
import { exporter } from './modules/exporter.js'; // Import untuk export Excel
import { findSiswaByNIS } from './config/database.js';

// Proteksi Halaman: Tendang balik ke login jika belum login
if (!auth.checkSession()) {
    window.location.href = 'admin-login.html';
}

// --- State Management ---
let allData = [];
let filteredData = []; // Data yang sudah difilter berdasarkan tanggal

// --- Element Selector ---
const el = {
    tableBody: document.getElementById('table-body'),
    searchInput: document.getElementById('search-siswa'),
    dateFilter: document.getElementById('date-filter'), // Selector untuk filter tanggal
    btnRefresh: document.getElementById('btn-refresh'),
    btnLogout: document.getElementById('btn-logout'),
    btnExport: document.getElementById('btn-export'), // Selector untuk export
    statHadir: document.getElementById('stat-total-hadir'),
    statSync: document.getElementById('stat-last-sync'),

    // Bulk operations
    selectAllCheckbox: document.getElementById('select-all-checkbox'),
    btnSelectAll: document.getElementById('btn-select-all'),
    btnBulkUpdate: document.getElementById('btn-bulk-update'),
    btnBulkDelete: document.getElementById('btn-bulk-delete'),
    btnImportCsv: document.getElementById('btn-import-csv'),
    btnExportCsv: document.getElementById('btn-export-csv')
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    // Set default date ke hari ini
    const today = new Date().toISOString().split('T')[0];
    el.dateFilter.value = today;

    fetchData();
    initCalendar();
    initNotifications();

    // Auto-refresh setiap 1 menit
    setInterval(fetchData, 60000);
});

// --- 1. Ambil Data dari Backend ---
async function fetchData() {
    try {
        el.tableBody.innerHTML = `<tr><td colspan="6" class="text-center">Memperbarui data...</td></tr>`;
        
        const response = await fetch('http://localhost:5000/api/rekap');
        if (!response.ok) throw new Error("Gagal mengambil data");
        
        allData = await response.json();
        applyFilters(); // Terapkan filter setelah fetch
        
    } catch (err) {
        ui.showNotif("Gagal sinkronisasi data server!", "error");
        el.tableBody.innerHTML = `<tr><td colspan="6" class="text-center text-danger">Terjadi kesalahan koneksi.</td></tr>`;
    }
}

// --- 2. Filter Data Berdasarkan Tanggal ---
function applyFilters() {
    const selectedDate = el.dateFilter.value; // Format YYYY-MM-DD
    const searchKeyword = el.searchInput.value.toLowerCase();
    
    // Filter berdasarkan tanggal
    filteredData = allData.filter(item => {
        const itemDate = new Date(item.waktu).toISOString().split('T')[0]; // Ambil YYYY-MM-DD dari waktu
        return itemDate === selectedDate;
    });
    
    // Filter berdasarkan search (nama atau NIS)
    const finalData = filteredData.filter(item => 
        item.nama.toLowerCase().includes(searchKeyword) || 
        item.nis.toString().includes(searchKeyword)
    );
    
    renderTable(finalData);
    updateStats(finalData);
}

// --- 3. Render Data ke Tabel ---
function renderTable(data) {
    el.tableBody.innerHTML = "";

    if (data.length === 0) {
        el.tableBody.innerHTML = `<tr><td colspan="6" class="text-center">Belum ada data absensi di tanggal ini.</td></tr>`;
        return;
    }

    data.forEach((item, index) => {
        const date = new Date(item.waktu);
        const timeString = date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

        // Badge berdasarkan status
        let statusBadge = '<span class="badge-success">HADIR</span>';
        if (item.status === 'Izin') statusBadge = '<span class="badge-warning">IZIN</span>';
        if (item.status === 'Sakit') statusBadge = '<span class="badge-danger">SAKIT</span>';

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td><strong>${timeString}</strong></td>
            <td>${item.nis}</td>
            <td class="fw-600"><a href="#" onclick="viewStudentProfile('${item.nis}')" class="student-link">${item.nama}</a></td>
            <td>
                <div style="display: flex; gap: 10px;">
                    <img src="${item.foto}" class="img-preview" alt="Foto" onclick="viewImage('${item.foto}')" style="cursor:pointer; width:40px; border-radius:4px;">
                    <img src="${item.ttd}" class="img-preview" alt="TTD" onclick="viewImage('${item.ttd}')" style="cursor:pointer; width:40px; border-radius:4px; background: white;">
                </div>
            </td>
            <td>${statusBadge}</td>
        `;
        el.tableBody.appendChild(row);
    });
}

// --- 4. Update Statistik ---
function updateStats(data) {
    el.statHadir.innerText = data.length;
    const now = new Date();
    el.statSync.innerText = now.getHours() + ":" + String(now.getMinutes()).padStart(2, '0');

    // Update analytics stats
    updateAnalyticsStats(data);
}

// --- 5. Event Listeners ---
el.dateFilter.addEventListener('change', applyFilters); // Filter saat tanggal berubah
el.searchInput.addEventListener('input', applyFilters); // Filter saat search berubah

el.btnExport.addEventListener('click', async (e) => {
    e.preventDefault();
    try {
        // Get selected date from filter
        const selectedDate = el.dateFilter.value;
        // Open PDF export in new window with date parameter
        window.open(`http://localhost:5000/api/export-pdf?date=${selectedDate}`, '_blank');
        ui.showNotif('Laporan PDF berhasil dibuat!', 'success');
    } catch (err) {
        ui.showNotif('Gagal membuat laporan PDF!', 'error');
    }
});

el.btnImportCsv.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('csv-file-input').click();
});

el.btnExportCsv.addEventListener('click', async (e) => {
    e.preventDefault();
    try {
        // Open CSV export in new window
        window.open('http://localhost:5000/api/export-csv', '_blank');
        ui.showNotif('Laporan CSV berhasil dibuat!', 'success');
    } catch (err) {
        ui.showNotif('Gagal membuat laporan CSV!', 'error');
    }
});

// Handle CSV file selection for import
document.getElementById('csv-file-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
        ui.showNotif('File harus berformat CSV!', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
        const csvData = event.target.result;
        try {
            const response = await fetch('http://localhost:5000/api/import-attendance', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ csvData })
            });

            const result = await response.json();
            if (result.success) {
                ui.showNotif(result.message, 'success');
                fetchData(); // Refresh data
            } else {
                ui.showNotif(result.message, 'error');
            }
        } catch (err) {
            ui.showNotif('Gagal mengimpor data CSV!', 'error');
        }
    };
    reader.readAsText(file);
});

el.btnRefresh.addEventListener('click', fetchData);

el.btnLogout.addEventListener('click', (e) => {
    e.preventDefault();
    if(confirm("Apakah Anda yakin ingin keluar?")) {
        auth.logout();
        window.location.href = 'admin-login.html';
    }
});

// --- 6. Update Analytics Stats ---
function updateAnalyticsStats(data) {
    const hadir = data.filter(item => item.status === 'Hadir').length;
    const izin = data.filter(item => item.status === 'Izin').length;
    const sakit = data.filter(item => item.status === 'Sakit').length;
    const total = data.length;

    // Update individual stat numbers
    document.getElementById('hadir-count').textContent = hadir;
    document.getElementById('izin-count').textContent = izin;
    document.getElementById('sakit-count').textContent = sakit;

    // Calculate attendance rate (only counting 'Hadir' as present)
    const attendanceRate = total > 0 ? Math.round((hadir / total) * 100) : 0;

    // Update attendance rate bar and percentage
    const rateFill = document.getElementById('attendance-rate-fill');
    const ratePercentage = document.getElementById('attendance-percentage');

    if (rateFill && ratePercentage) {
        rateFill.style.width = `${attendanceRate}%`;
        ratePercentage.textContent = `${attendanceRate}%`;
    }
}

// --- Calendar Functions ---
function initCalendar() {
    const calendarGrid = document.getElementById('calendar-grid');
    const currentMonthYear = document.getElementById('current-month-year');
    const prevMonthBtn = document.getElementById('prev-month');
    const nextMonthBtn = document.getElementById('next-month');

    let currentDate = new Date();

    function renderCalendar(date) {
        const year = date.getFullYear();
        const month = date.getMonth();

        // Update header
        const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
                           'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        currentMonthYear.textContent = `${monthNames[month]} ${year}`;

        // Clear grid
        calendarGrid.innerHTML = '';

        // Add day headers
        const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
        dayNames.forEach(day => {
            const dayHeader = document.createElement('div');
            dayHeader.className = 'calendar-day calendar-day-header';
            dayHeader.textContent = day;
            calendarGrid.appendChild(dayHeader);
        });

        // Get first day of month and last day
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startDate = new Date(firstDay);
        startDate.setDate(startDate.getDate() - firstDay.getDay());

        // Generate calendar days
        const today = new Date();
        for (let i = 0; i < 42; i++) {
            const day = new Date(startDate);
            day.setDate(startDate.getDate() + i);

            const dayElement = document.createElement('div');
            dayElement.className = 'calendar-day';
            dayElement.textContent = day.getDate();

            // Check if day is in current month
            if (day.getMonth() !== month) {
                dayElement.classList.add('calendar-day-other-month');
            }

            // Check if day is today
            if (day.toDateString() === today.toDateString()) {
                dayElement.classList.add('today');
            }

            // Add attendance data (simplified - you can enhance this)
            const attendanceData = getAttendanceForDate(day);
            if (attendanceData) {
                if (attendanceData.hadir > 0) dayElement.classList.add('attendance-present');
                else if (attendanceData.izin > 0) dayElement.classList.add('attendance-izin');
                else if (attendanceData.sakit > 0) dayElement.classList.add('attendance-sakit');
                else dayElement.classList.add('attendance-absent');
            }

            calendarGrid.appendChild(dayElement);
        }
    }

    function getAttendanceForDate(date) {
        const dateStr = date.toISOString().split('T')[0];
        const dayData = allData.filter(item => {
            const itemDate = new Date(item.waktu).toISOString().split('T')[0];
            return itemDate === dateStr;
        });

        if (dayData.length === 0) return null;

        return {
            hadir: dayData.filter(item => item.status === 'Hadir').length,
            izin: dayData.filter(item => item.status === 'Izin').length,
            sakit: dayData.filter(item => item.status === 'Sakit').length
        };
    }

    prevMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar(currentDate);
    });

    nextMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar(currentDate);
    });

    renderCalendar(currentDate);
}

// --- Real-time Notifications ---
function initNotifications() {
    let lastDataCount = 0;

    function checkForNewData() {
        const currentCount = allData.length;
        if (currentCount > lastDataCount && lastDataCount > 0) {
            const newEntries = currentCount - lastDataCount;
            ui.showNotif(`${newEntries} absensi baru telah ditambahkan!`, 'success');
        }
        lastDataCount = currentCount;
    }

    // Check every 30 seconds
    setInterval(checkForNewData, 30000);
}

// Helper untuk memperbesar gambar menggunakan modal
window.viewImage = (src) => {
    const modal = document.getElementById('media-modal');
    const modalImage = document.getElementById('modal-image');
    const closeBtn = document.getElementById('close-modal');

    modalImage.src = src;
    modal.style.display = 'flex';

    const closeModal = () => {
        modal.style.display = 'none';
    };

    closeBtn.onclick = closeModal;
    modal.onclick = (e) => {
        if (e.target === modal) closeModal();
    };
};

// --- Student Profile Function ---
window.viewStudentProfile = (nis) => {
    // Find student data from database
    const studentData = findSiswaByNIS(nis);
    if (!studentData) {
        ui.showNotif('Data siswa tidak ditemukan!', 'error');
        return;
    }

    // Get student's attendance history
    const studentAttendance = allData.filter(item => item.nis === nis);

    // Create modal HTML
    const modalHTML = `
        <div id="student-modal" class="modal-overlay" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); z-index: 10000; display: flex; align-items: center; justify-content: center;">
            <div class="modal-content glass-morphism" style="max-width: 600px; width: 90%; max-height: 80vh; overflow-y: auto; padding: 30px; position: relative;">
                <button onclick="closeStudentModal()" style="position: absolute; top: 15px; right: 15px; background: none; border: none; font-size: 24px; color: var(--text-dim); cursor: pointer;">&times;</button>

                <div class="student-header" style="text-align: center; margin-bottom: 30px;">
                    <h2 style="margin-bottom: 10px; color: var(--primary);">${studentData.nama}</h2>
                    <p style="color: var(--text-dim);">NIS: ${studentData.nis} | Kelas: ${studentData.kelas}</p>
                </div>

                <div class="student-stats" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(100px, 1fr)); gap: 15px; margin-bottom: 30px;">
                    <div class="stat-card" style="text-align: center; padding: 15px; background: var(--surface-light); border-radius: 8px;">
                        <div style="font-size: 24px; font-weight: 800; color: var(--secondary);">${studentAttendance.filter(a => a.status === 'Hadir').length}</div>
                        <div style="font-size: 12px; color: var(--text-dim);">HADIR</div>
                    </div>
                    <div class="stat-card" style="text-align: center; padding: 15px; background: var(--surface-light); border-radius: 8px;">
                        <div style="font-size: 24px; font-weight: 800; color: #f59e0b;">${studentAttendance.filter(a => a.status === 'Izin').length}</div>
                        <div style="font-size: 12px; color: var(--text-dim);">IZIN</div>
                    </div>
                    <div class="stat-card" style="text-align: center; padding: 15px; background: var(--surface-light); border-radius: 8px;">
                        <div style="font-size: 24px; font-weight: 800; color: #ef4444;">${studentAttendance.filter(a => a.status === 'Sakit').length}</div>
                        <div style="font-size: 12px; color: var(--text-dim);">SAKIT</div>
                    </div>
                    <div class="stat-card" style="text-align: center; padding: 15px; background: var(--surface-light); border-radius: 8px;">
                        <div style="font-size: 24px; font-weight: 800; color: var(--primary);">${studentAttendance.length}</div>
                        <div style="font-size: 12px; color: var(--text-dim);">TOTAL</div>
                    </div>
                </div>

                <div class="attendance-history">
                    <h3 style="margin-bottom: 15px; color: var(--text-main);">Riwayat Absensi</h3>
                    <div style="max-height: 300px; overflow-y: auto;">
                        ${studentAttendance.length > 0 ?
                            studentAttendance.slice(-10).reverse().map(att => `
                                <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px; background: var(--surface-light); border-radius: 6px; margin-bottom: 8px;">
                                    <div>
                                        <div style="font-weight: 600;">${new Date(att.waktu).toLocaleDateString('id-ID')}</div>
                                        <div style="font-size: 12px; color: var(--text-dim);">${new Date(att.waktu).toLocaleTimeString('id-ID')}</div>
                                    </div>
                                    <span class="status-badge ${att.status === 'Hadir' ? 'status-hadir' : att.status === 'Izin' ? 'status-izin' : 'status-sakit'}">${att.status}</span>
                                </div>
                            `).join('') :
                            '<p style="text-align: center; color: var(--text-dim); padding: 20px;">Belum ada data absensi</p>'
                        }
                    </div>
                </div>
            </div>
        </div>
    `;

    // Add modal to page
    document.body.insertAdjacentHTML('beforeend', modalHTML);
};

// Helper function to close modal
window.closeStudentModal = () => {
    const modal = document.getElementById('student-modal');
    if (modal) modal.remove();
};

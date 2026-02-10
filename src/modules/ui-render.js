/**
 * UI RENDER MODULE
 * Menangani semua perubahan tampilan, notifikasi, dan render tabel.
 */

export const ui = {
    /**
     * Memunculkan notifikasi Toast yang cantik
     * @param {string} message - Pesan yang ingin disampaikan
     * @param {string} type - 'success', 'error', atau 'warning'
     */
    showNotif(message, type = 'success') {
        const container = document.getElementById('notif-container');
        if (!container) return;

        const notif = document.createElement('div');
        notif.className = `notification glass-morphism animate-fade-in ${type}`;
        
        // Icon berdasarkan tipe
        const icon = type === 'success' ? 'fa-check-circle' : (type === 'error' ? 'fa-exclamation-triangle' : 'fa-info-circle');
        
        notif.innerHTML = `
            <i class="fas ${icon}"></i>
            <span>${message}</span>
        `;

        container.appendChild(notif);

        // Hapus otomatis setelah 4 detik
        setTimeout(() => {
            notif.classList.add('fade-out');
            setTimeout(() => notif.remove(), 500);
        }, 4000);
    },

    /**
     * Merender data absensi ke dalam tabel Admin Dashboard
     * @param {Array} data - List data dari storage/backend
     */
    renderTable(data) {
        const tableBody = document.getElementById('table-body');
        if (!tableBody) return;

        if (data.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="6" class="text-center">Belum ada data absensi hari ini.</td></tr>`;
            return;
        }

        tableBody.innerHTML = data.map((item, index) => `
            <tr class="animate-fade-in">
                <td>${index + 1}</td>
                <td>${item.waktu}</td>
                <td><span class="badge-nis">${item.nis}</span></td>
                <td><strong>${item.nama}</strong></td>
                <td class="media-cell">
                    <button class="btn-view" onclick="window.previewMedia('${item.foto}', 'Foto')">
                        <i class="fas fa-image"></i> Foto
                    </button>
                    <button class="btn-view" onclick="window.previewMedia('${item.ttd}', 'TTD')">
                        <i class="fas fa-signature"></i> TTD
                    </button>
                </td>
                <td><span class="status-success">Hadir</span></td>
            </tr>
        `).join('');

        // Update Stats di Dashboard
        const totalHadir = document.getElementById('stat-total-hadir');
        if (totalHadir) totalHadir.innerText = data.length;

        const lastSync = document.getElementById('stat-last-sync');
        if (lastSync) lastSync.innerText = new Date().toLocaleTimeString();
    }
};

/**
 * Global Helper untuk preview media (Foto/TTD)
 * Ditempel ke window agar bisa dipanggil dari atribut onclick HTML
 */
window.previewMedia = (src, title) => {
    // Sederhananya kita buka di tab baru, tapi karena ini sistem terproteksi,
    // di masa depan ini bisa diubah menjadi Modal Pop-up di dalam UI.
    const win = window.open("");
    win.document.write(`
        <html>
            <head><title>Preview ${title}</title></head>
            <body style="margin:0; background:#0f172a; display:flex; justify-content:center; align-items:center;">
                <img src="${src}" style="max-width:90%; border-radius:10px; border:2px solid #4f46e5;">
            </body>
        </html>
    `);
};
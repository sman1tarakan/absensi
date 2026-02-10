import { auth } from './modules/auth.js';
import { ui } from './modules/ui-render.js';

// Proteksi Halaman: Tendang balik ke login jika belum login
if (!auth.checkSession()) {
    window.location.href = 'admin-login.html';
}

// --- State Management ---
let allStudents = [];
let filteredStudents = [];
let currentPage = 1;
const itemsPerPage = 10;
let editingStudent = null;

// --- Element Selector ---
const el = {
    tableBody: document.getElementById('students-table-body'),
    searchInput: document.getElementById('search-student'),
    filterKelas: document.getElementById('filter-kelas'),
    filterStatus: document.getElementById('filter-status'),
    btnAddStudent: document.getElementById('btn-add-student'),
    btnLogout: document.getElementById('btn-logout'),
    studentModal: document.getElementById('student-modal'),
    deleteModal: document.getElementById('delete-modal'),
    studentForm: document.getElementById('student-form'),
    pagination: document.getElementById('pagination')
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    fetchStudents();
    setupEventListeners();
});

// --- Setup Event Listeners ---
function setupEventListeners() {
    el.searchInput.addEventListener('input', applyFilters);
    el.filterKelas.addEventListener('change', applyFilters);
    el.filterStatus.addEventListener('change', applyFilters);
    el.btnAddStudent.addEventListener('click', () => openStudentModal());
    el.btnLogout.addEventListener('click', handleLogout);
    el.studentForm.addEventListener('submit', handleFormSubmit);
}

// --- 1. Fetch Students from Backend ---
async function fetchStudents() {
    try {
        el.tableBody.innerHTML = `<tr><td colspan="7" class="text-center">Memuat data siswa...</td></tr>`;

        const response = await fetch('http://localhost:5000/api/students');
        if (!response.ok) throw new Error("Gagal mengambil data siswa");

        allStudents = await response.json();
        applyFilters();

    } catch (err) {
        ui.showNotif("Gagal memuat data siswa!", "error");
        el.tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">Terjadi kesalahan koneksi.</td></tr>`;
    }
}

// --- 2. Apply Filters and Search ---
function applyFilters() {
    const searchKeyword = el.searchInput.value.toLowerCase();
    const selectedKelas = el.filterKelas.value;
    const selectedStatus = el.filterStatus.value;

    filteredStudents = allStudents.filter(student => {
        const matchesSearch = student.nama.toLowerCase().includes(searchKeyword) ||
                             student.nis.toString().includes(searchKeyword);
        const matchesKelas = !selectedKelas || student.kelas === selectedKelas;
        const matchesStatus = !selectedStatus || student.status === selectedStatus;

        return matchesSearch && matchesKelas && matchesStatus;
    });

    currentPage = 1;
    renderTable();
    renderPagination();
}

// --- 3. Render Table ---
function renderTable() {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const studentsToShow = filteredStudents.slice(startIndex, endIndex);

    el.tableBody.innerHTML = "";

    if (studentsToShow.length === 0) {
        el.tableBody.innerHTML = `<tr><td colspan="7" class="text-center">Tidak ada data siswa ditemukan.</td></tr>`;
        return;
    }

    studentsToShow.forEach((student, index) => {
        const statusBadge = student.status === 'Aktif'
            ? '<span class="badge-success">Aktif</span>'
            : '<span class="badge-danger">Tidak Aktif</span>';

        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${student.nis}</strong></td>
            <td>${student.nama}</td>
            <td>${student.kelas}</td>
            <td>${student.email || '-'}</td>
            <td>${student.no_hp || '-'}</td>
            <td>${statusBadge}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn-edit" onclick="editStudent('${student.nis}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-delete" onclick="deleteStudent('${student.nis}', '${student.nama}')" title="Hapus">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        el.tableBody.appendChild(row);
    });
}

// --- 4. Render Pagination ---
function renderPagination() {
    const totalPages = Math.ceil(filteredStudents.length / itemsPerPage);

    if (totalPages <= 1) {
        el.pagination.innerHTML = '';
        return;
    }

    let paginationHTML = '<div class="pagination-controls">';

    // Previous button
    if (currentPage > 1) {
        paginationHTML += `<button class="page-btn" onclick="changePage(${currentPage - 1})"><i class="fas fa-chevron-left"></i></button>`;
    }

    // Page numbers
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);

    if (startPage > 1) {
        paginationHTML += `<button class="page-btn" onclick="changePage(1)">1</button>`;
        if (startPage > 2) {
            paginationHTML += '<span class="pagination-dots">...</span>';
        }
    }

    for (let i = startPage; i <= endPage; i++) {
        const activeClass = i === currentPage ? 'active' : '';
        paginationHTML += `<button class="page-btn ${activeClass}" onclick="changePage(${i})">${i}</button>`;
    }

    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            paginationHTML += '<span class="pagination-dots">...</span>';
        }
        paginationHTML += `<button class="page-btn" onclick="changePage(${totalPages})">${totalPages}</button>`;
    }

    // Next button
    if (currentPage < totalPages) {
        paginationHTML += `<button class="page-btn" onclick="changePage(${currentPage + 1})"><i class="fas fa-chevron-right"></i></button>`;
    }

    paginationHTML += '</div>';
    el.pagination.innerHTML = paginationHTML;
}

// --- 5. Modal Functions ---
function openStudentModal(student = null) {
    editingStudent = student;
    const modalTitle = student ? 'Edit Siswa' : 'Tambah Siswa';
    document.getElementById('modal-title').textContent = modalTitle;

    if (student) {
        // Fill form with student data
        document.getElementById('nis').value = student.nis;
        document.getElementById('nama').value = student.nama;
        document.getElementById('kelas').value = student.kelas;
        document.getElementById('email').value = student.email || '';
        document.getElementById('no_hp').value = student.no_hp || '';
        document.getElementById('jenis_kelamin').value = student.jenis_kelamin || 'Laki-laki';
        document.getElementById('tanggal_lahir').value = student.tanggal_lahir ?
            new Date(student.tanggal_lahir).toISOString().split('T')[0] : '';
        document.getElementById('alamat').value = student.alamat || '';
        document.getElementById('status').value = student.status || 'Aktif';

        // Disable NIS field when editing
        document.getElementById('nis').disabled = true;
    } else {
        // Clear form
        el.studentForm.reset();
        document.getElementById('nis').disabled = false;
    }

    el.studentModal.style.display = 'flex';
}

function closeStudentModal() {
    el.studentModal.style.display = 'none';
    editingStudent = null;
    el.studentForm.reset();
}

// --- 6. Form Handling ---
async function handleFormSubmit(e) {
    e.preventDefault();

    const formData = new FormData(e.target);
    const studentData = Object.fromEntries(formData);

    // Convert empty strings to null for optional fields
    Object.keys(studentData).forEach(key => {
        if (studentData[key] === '') {
            studentData[key] = null;
        }
    });

    try {
        let response;
        if (editingStudent) {
            // Update student
            response = await fetch(`http://localhost:5000/api/students/${editingStudent.nis}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(studentData)
            });
        } else {
            // Add new student
            response = await fetch('http://localhost:5000/api/students', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(studentData)
            });
        }

        const result = await response.json();

        if (result.success) {
            ui.showNotif(result.message, 'success');
            closeStudentModal();
            fetchStudents();
        } else {
            ui.showNotif(result.message, 'error');
        }

    } catch (err) {
        ui.showNotif("Terjadi kesalahan saat menyimpan data!", "error");
    }
}

// --- 7. Delete Student ---
window.deleteStudent = (nis, nama) => {
    document.getElementById('delete-student-name').textContent = nama;
    el.deleteModal.style.display = 'flex';

    document.getElementById('btn-confirm-delete').onclick = async () => {
        try {
            const response = await fetch(`http://localhost:5000/api/students/${nis}`, {
                method: 'DELETE'
            });

            const result = await response.json();

            if (result.success) {
                ui.showNotif(result.message, 'success');
                closeDeleteModal();
                fetchStudents();
            } else {
                ui.showNotif(result.message, 'error');
            }

        } catch (err) {
            ui.showNotif("Terjadi kesalahan saat menghapus data!", "error");
        }
    };
};

function closeDeleteModal() {
    el.deleteModal.style.display = 'none';
}

// --- 8. Edit Student ---
window.editStudent = (nis) => {
    const student = allStudents.find(s => s.nis === nis);
    if (student) {
        openStudentModal(student);
    }
};

// --- 9. Change Page ---
window.changePage = (page) => {
    currentPage = page;
    renderTable();
    renderPagination();
};

// --- 10. Logout ---
function handleLogout(e) {
    e.preventDefault();
    if(confirm("Apakah Anda yakin ingin keluar?")) {
        auth.logout();
        window.location.href = 'admin-login.html';
    }
}

// --- Helper Functions ---
window.closeStudentModal = closeStudentModal;
window.closeDeleteModal = closeDeleteModal;

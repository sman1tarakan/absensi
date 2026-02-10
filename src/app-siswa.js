import { findSiswaByNIS } from './config/database.js';
import { ui } from './modules/ui-render.js';
import { emailService } from './modules/email-service.js';

let stream = null;
let isPhotoTaken = false;

const el = {
    form: document.getElementById('form-absen'),
    nis: document.getElementById('nis-siswa'),
    nama: document.getElementById('nama-siswa'),
    status: document.getElementById('status-absen'),
    video: document.getElementById('video-preview'),
    canvasPhoto: document.getElementById('canvas-photo'),
    photoResult: document.getElementById('photo-result'),
    btnSnap: document.getElementById('btn-snap'),
    btnRetake: document.getElementById('btn-retake'),
    canvasSig: document.getElementById('signature-canvas'),
    btnClearSig: document.getElementById('btn-clear-sig'),
    btnSubmit: document.getElementById('btn-submit')
};

document.addEventListener('DOMContentLoaded', () => {
    console.log('Initializing app-siswa.js');
    initCamera();
    initSignature();
});

// --- 1. Logika Database (Auto-fill Nama) ---
el.nis.addEventListener('input', (e) => {
    console.log('NIS input triggered:', e.target.value);
    const dataSiswa = findSiswaByNIS(e.target.value);
    console.log('Data siswa found:', dataSiswa);
    if (dataSiswa) {
        el.nama.value = dataSiswa.nama;
        ui.showNotif(`Siswa ditemukan: ${dataSiswa.nama}`, 'success');
        // Show dashboard link if NIS is valid
        document.getElementById('link-dashboard').style.display = 'inline-block';
        document.getElementById('link-dashboard').href = `siswa-dashboard.html?nis=${e.target.value}`;
    } else {
        el.nama.value = "";
        document.getElementById('link-dashboard').style.display = 'none';
    }
});

// --- 2. Logika Kamera ---
async function initCamera() {
    try {
        console.log('Initializing camera...');
        // Coba kamera depan dulu, jika gagal coba belakang
        let constraints = { video: { facingMode: "user" }, audio: false };
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        console.log('Camera (user) initialized successfully');
    } catch (err) {
        console.warn('Camera (user) failed, trying environment:', err);
        try {
            let constraints = { video: { facingMode: "environment" }, audio: false };
            stream = await navigator.mediaDevices.getUserMedia(constraints);
            console.log('Camera (environment) initialized successfully');
        } catch (err2) {
            console.error('Camera error:', err2);
            ui.showNotif("Gagal akses kamera! Pastikan izin diberikan dan kamera tersedia.", "error");
            return;
        }
    }
    
    if (stream) {
        el.video.srcObject = stream;
        console.log('Video stream assigned to element');
    }
}

el.btnSnap.addEventListener('click', () => {
    console.log('Snap button clicked');
    if (!stream) {
        ui.showNotif("Kamera tidak tersedia!", "error");
        return;
    }

    const context = el.canvasPhoto.getContext('2d');
    // Set canvas to 4x6 aspect ratio (320x480 pixels for smaller file size)
    el.canvasPhoto.width = 320;
    el.canvasPhoto.height = 480;

    // Calculate aspect ratios and crop to maintain proper proportions
    const aspectRatio = el.canvasPhoto.width / el.canvasPhoto.height; // 0.666 for 4x6
    const videoAspect = el.video.videoWidth / el.video.videoHeight;
    let sx, sy, sWidth, sHeight;

    if (videoAspect > aspectRatio) {
        // Video is wider, crop width to match aspect ratio
        sHeight = el.video.videoHeight;
        sWidth = el.video.videoHeight * aspectRatio;
        sx = (el.video.videoWidth - sWidth) / 2;
        sy = 0;
    } else {
        // Video is taller, crop height to match aspect ratio
        sWidth = el.video.videoWidth;
        sHeight = el.video.videoWidth / aspectRatio;
        sx = 0;
        sy = (el.video.videoHeight - sHeight) / 2;
    }

    // Draw the cropped and scaled image
    context.drawImage(el.video, sx, sy, sWidth, sHeight, 0, 0, el.canvasPhoto.width, el.canvasPhoto.height);

    const dataUrl = el.canvasPhoto.toDataURL('image/jpeg', 0.8); // Reduce quality to 80% for smaller size
    el.photoResult.src = dataUrl;

    el.video.classList.add('photo-hidden');
    el.photoResult.classList.remove('photo-hidden');
    el.btnSnap.classList.add('photo-hidden');
    el.btnRetake.classList.remove('photo-hidden');
    isPhotoTaken = true;
});

el.btnRetake.addEventListener('click', () => {
    console.log('Retake button clicked');
    el.video.classList.remove('photo-hidden');
    el.photoResult.classList.add('photo-hidden');
    el.btnSnap.classList.remove('photo-hidden');
    el.btnRetake.classList.add('photo-hidden');
    isPhotoTaken = false;
});

// --- 3. Logika Tanda Tangan ---
let isDrawing = false;
function initSignature() {
    console.log('Initializing signature...');
    const ctx = el.canvasSig.getContext('2d');
    el.canvasSig.width = el.canvasSig.offsetWidth;
    el.canvasSig.height = el.canvasSig.offsetHeight;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';

    const startDrawing = (e) => {
        isDrawing = true;
        draw(e);
    };
    const stopDrawing = () => {
        isDrawing = false;
        ctx.beginPath();
    };
    const draw = (e) => {
        if (!isDrawing) return;
        const rect = el.canvasSig.getBoundingClientRect();
        const x = (e.clientX || e.touches[0].clientX) - rect.left;
        const y = (e.clientY || e.touches[0].clientY) - rect.top;
        
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y);
    };

    el.canvasSig.addEventListener('mousedown', startDrawing);
    el.canvasSig.addEventListener('mousemove', draw);
    window.addEventListener('mouseup', stopDrawing);
    
    el.canvasSig.addEventListener('touchstart', (e) => { e.preventDefault(); startDrawing(e.touches[0]); });
    el.canvasSig.addEventListener('touchmove', (e) => { e.preventDefault(); draw(e.touches[0]); });
    el.canvasSig.addEventListener('touchend', stopDrawing);
}

el.btnClearSig.addEventListener('click', () => {
    console.log('Clear signature clicked');
    const ctx = el.canvasSig.getContext('2d');
    ctx.clearRect(0, 0, el.canvasSig.width, el.canvasSig.height);
});

// --- 4. Submit Data ke Backend ---
el.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    console.log('Form submitted');

    if (!isPhotoTaken) return ui.showNotif("Ambil foto terlebih dahulu!", "error");
    if (!el.nama.value) return ui.showNotif("NIS tidak valid!", "error");

    el.btnSubmit.disabled = true;
    el.btnSubmit.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Mengirim...';

    const payload = {
        nis: el.nis.value,
        nama: el.nama.value,
        status: el.status.value,
        foto: el.photoResult.src,
        ttd: el.canvasSig.toDataURL('image/png'),
        waktu: new Date().toISOString()
    };

    try {
        const response = await fetch('http://localhost:5000/api/absen', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            ui.showNotif("Absensi berhasil terkirim!", "success");

            // Send confirmation email
            const siswa = findSiswaByNIS(payload.nis);
            if (siswa && siswa.email) {
                const emailData = { ...payload, email: siswa.email };
                emailService.sendConfirmationEmail(emailData);
            }

            setTimeout(() => location.reload(), 2000);
        } else {
            throw new Error();
        }
    } catch (err) {
        console.error('Submit error:', err);
        ui.showNotif("Gagal terhubung ke server!", "error");
        el.btnSubmit.disabled = false;
        el.btnSubmit.innerText = "KIRIM PRESENSI SEKARANG";
    }
});
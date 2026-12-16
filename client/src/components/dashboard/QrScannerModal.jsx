// Pemilik: Ardy. Modal pemindai QR pairing smartboard (kamera + unggah gambar cadangan).
import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import Ikon from './Ikon';

function ekstrakKodePairing(teks) {
  const bersih = String(teks || '').trim().toUpperCase();
  const tanpaPrefix = bersih.startsWith('DOLAN-PAIR:') ? bersih.slice('DOLAN-PAIR:'.length).trim() : bersih;
  return /^[A-Z0-9]{6}$/.test(tanpaPrefix) ? tanpaPrefix : '';
}

function pesanKamera(err) {
  const nama = err?.name || '';
  if (nama === 'NotAllowedError' || nama === 'PermissionDeniedError') {
    return 'Izin kamera ditolak. Izinkan akses kamera di browser, atau pilih gambar QR di bawah.';
  }
  if (nama === 'NotFoundError' || nama === 'DevicesNotFoundError') {
    return 'Kamera tidak ditemukan pada perangkat ini. Anda bisa memilih gambar QR atau mengetik kode 6 huruf.';
  }
  if (nama === 'NotReadableError') {
    return 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi tersebut atau pilih gambar QR.';
  }
  return 'Kamera tidak dapat diakses. Pastikan halaman memakai HTTPS/localhost atau unggah gambar QR.';
}

export default function QrScannerModal({ open, onClose, onDetected }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;

  const [statusKamera, setStatusKamera] = useState('memuat'); // memuat | aktif | galat
  const [galat, setGalat] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return undefined;
    let aktif = true;
    let stream = null;
    let rafId = 0;
    let terakhirScan = 0;

    const hentikan = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        stream = null;
      }
    };

    const pindaiFrame = (waktu) => {
      if (!aktif) return;
      rafId = requestAnimationFrame(pindaiFrame);
      if (waktu - terakhirScan < 120) return;
      terakhirScan = waktu;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const hasil = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
      if (!hasil?.data) return;

      const kode = ekstrakKodePairing(hasil.data);
      if (!kode) {
        setGalat('QR terbaca, tetapi bukan QR pairing smartboard DOLAN.');
        return;
      }
      aktif = false;
      hentikan();
      onDetectedRef.current(kode);
    };

    async function mulaiKamera() {
      setGalat('');
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatusKamera('galat');
        setGalat('Browser ini tidak mendukung akses kamera langsung (butuh HTTPS/localhost). Gunakan unggah gambar QR atau ketik kode.');
        return;
      }
      setStatusKamera('memuat');
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (!aktif) {
          hentikan();
          return;
        }
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {});
        }
        setStatusKamera('aktif');
        rafId = requestAnimationFrame(pindaiFrame);
      } catch (err) {
        if (!aktif) return;
        setStatusKamera('galat');
        setGalat(pesanKamera(err));
      }
    }

    mulaiKamera();
    return () => {
      aktif = false;
      hentikan();
    };
  }, [open]);

  if (!open) return null;

  const pindaiFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setGalat('');
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = canvasRef.current || document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const hasil = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
        if (!hasil?.data) {
          setGalat('QR tidak terdeteksi pada gambar tersebut. Coba gambar yang lebih jelas.');
          return;
        }
        const kode = ekstrakKodePairing(hasil.data);
        if (!kode) {
          setGalat('QR pada gambar bukan QR pairing smartboard DOLAN.');
          return;
        }
        onDetected(kode);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setGalat('File gambar tidak bisa dibaca.');
    };
    img.src = url;
  };

  return (
    <div
      className="dash-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-title"
      onClick={onClose}
    >
      <section className="dash-modal dash-qr-modal" onClick={(e) => e.stopPropagation()}>
        <div className="dash-modal-head">
          <div>
            <h2 id="qr-scanner-title" style={{ margin: 0, fontSize: 19 }}>
              Scan QR Smartboard
            </h2>
            <p className="dash-page-subtitle">
              Arahkan kamera ke QR code yang tampil di layar smartboard kelas.
            </p>
          </div>
          <button
            type="button"
            className="dash-icon-btn"
            onClick={onClose}
            title="Tutup pemindai"
            aria-label="Tutup pemindai"
          >
            <Ikon nama="batal" />
          </button>
        </div>

        <div className="dash-qr-viewer">
          <video ref={videoRef} playsInline muted className="dash-qr-video" />
          <canvas ref={canvasRef} hidden />
          {statusKamera === 'aktif' && <div className="dash-qr-reticle" aria-hidden="true" />}
          {statusKamera === 'memuat' && (
            <div className="dash-qr-overlay">Membuka kamera...</div>
          )}
          {statusKamera === 'galat' && (
            <div className="dash-qr-overlay">Kamera tidak tersedia</div>
          )}
        </div>

        {galat && (
          <div className="dash-alert-error" role="alert">
            {galat}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={pindaiFile}
              hidden
            />
            <button
              type="button"
              className="dash-btn dash-btn-secondary dash-btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              Pilih gambar QR
            </button>
          </div>
          <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={onClose}>
            Batal
          </button>
        </div>
      </section>
    </div>
  );
}

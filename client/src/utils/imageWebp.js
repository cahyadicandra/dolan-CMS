// Konversi gambar apa pun (PNG/JPG/GIF/WebP) menjadi Data URL WebP ringkas di browser.
export async function convertImageToWebp(file, { maxSize = 256, quality = 0.85 } = {}) {
  if (!file) throw new Error('Pilih file gambar terlebih dahulu.');
  if (!String(file.type || '').startsWith('image/')) {
    throw new Error('File harus berupa gambar (PNG, JPG, atau WebP).');
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Format gambar tidak dapat diproses browser.'));
    el.src = dataUrl;
  });

  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;
  if (!srcWidth || !srcHeight) {
    throw new Error('Ukuran gambar tidak valid.');
  }

  const side = Math.min(srcWidth, srcHeight);
  const sx = Math.floor((srcWidth - side) / 2);
  const sy = Math.floor((srcHeight - side) / 2);
  const target = Math.min(maxSize, side);

  const canvas = document.createElement('canvas');
  canvas.width = target;
  canvas.height = target;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung pemrosesan gambar.');

  ctx.drawImage(img, sx, sy, side, side, 0, 0, target, target);

  let currentQuality = quality;
  let webpUrl = canvas.toDataURL('image/webp', currentQuality);

  if (!webpUrl.startsWith('data:image/webp')) {
    throw new Error('Browser ini belum mendukung konversi gambar ke format WebP.');
  }

  while (webpUrl.length > 200_000 && currentQuality > 0.4) {
    currentQuality = Math.max(0.4, currentQuality - 0.15);
    webpUrl = canvas.toDataURL('image/webp', currentQuality);
  }

  return webpUrl;
}

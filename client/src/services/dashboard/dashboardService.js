// Pemilik: Ardy. Service layer Dashboard Guru (mendukung mode dummy & API lewat PAKAI_DUMMY).
import { bacaDb, soalSiapMain, tambahNotif, tulisDb, uid } from '../mock/db';
import { connectWithKode, putuskanSmartboard } from '../mock/pairingMock';
import { TEMPLATE_GAMES } from './mockData';
import { normalisasiDurasiSesi } from '../../utils/soal';
import { PAKAI_DUMMY, panggilApi } from './http';

const loadStore = bacaDb;
const saveStore = tulisDb;

export { langgananDb as subscribeData } from '../mock/db';

// --- Ringkasan & Referensi ---
export async function getBerandaSummary() {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    const totalSoal = store.soal.length;
    const sudahDireview = store.soal.filter((s) => s.statusReview === 'direview').length;
    const soalHots = store.soal.filter((s) => ['C4', 'C5', 'C6'].includes(s.levelBloom)).length;

    return {
      stats: { total: totalSoal, direview: sudahDireview, hots: soalHots },
      templates: TEMPLATE_GAMES,
      notifikasi: store.notifikasi,
      smartboard: store.smartboard,
    };
  }

  const [stats, templates, notifikasi, smartboard] = await Promise.all([
    panggilApi('get', '/soal/stats'),
    panggilApi('get', '/templates'),
    panggilApi('get', '/notifikasi'),
    panggilApi('get', '/smartboard/status'),
  ]);
  return { stats, templates, notifikasi, smartboard };
}

export async function getReferensiMateri() {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    return { mapel: store.mapel, bab: store.bab, kelas: store.kelas };
  }

  const [mapel, kelas] = await Promise.all([
    panggilApi('get', '/mapel'),
    panggilApi('get', '/kelas'),
  ]);
  const babPerMapel = await Promise.all(mapel.map((m) => panggilApi('get', `/mapel/${m.id}/bab`)));
  return { mapel, bab: babPerMapel.flat(), kelas };
}

// --- Paket soal (mapel -> bab). Sama dengan GET /soal/paket ---
export async function getPaketSoal() {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    return store.mapel.map((mapel) => ({
      mapel,
      paket: store.bab
        .filter((b) => b.mapelId === mapel.id)
        .map((bab) => {
          const soal = store.soal.filter((s) => s.babId === bab.id);
          const perTipe = { pilihan_ganda: 0, benar_salah: 0, pilihan_ganda_kompleks: 0 };
          soal.forEach((s) => {
            perTipe[s.tipeSoal] = (perTipe[s.tipeSoal] || 0) + 1;
          });
          return {
            bab,
            jumlahSoal: soal.length,
            direview: soal.filter((s) => s.statusReview === 'direview').length,
            perTipe,
          };
        }),
    }));
  }

  return panggilApi('get', '/soal/paket');
}

export async function getBab(babId) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    const bab = store.bab.find((b) => b.id === babId) || null;
    const mapel = bab ? store.mapel.find((m) => m.id === bab.mapelId) : null;
    return bab ? { bab, mapel } : null;
  }

  const paketList = await getPaketSoal();
  for (const grup of paketList) {
    const ketemu = grup.paket.find((p) => String(p.bab.id) === String(babId));
    if (ketemu) return { bab: ketemu.bab, mapel: grup.mapel };
  }
  return null;
}

/** Tambah paket (bab) baru di satu mapel. */
export async function createBab(mapelId, nama) {
  const bersih = String(nama || '').trim();
  if (!bersih) throw new Error('Nama bab wajib diisi.');

  if (PAKAI_DUMMY) {
    const store = loadStore();
    const nomor = store.bab.filter((b) => b.mapelId === mapelId).length + 1;
    const baru = { id: uid('bab'), mapelId, nama: `Bab ${nomor}: ${bersih}` };
    store.bab.push(baru);
    saveStore(store);
    return baru;
  }

  return panggilApi('post', `/mapel/${mapelId}/bab`, { data: { nama: bersih } });
}

export async function getNotifikasi() {
  if (PAKAI_DUMMY) {
    return loadStore().notifikasi;
  }
  return panggilApi('get', '/notifikasi');
}

// --- Bank Soal ---
export async function listSoal(filters = {}) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    return store.soal.filter((item) => {
      if (filters.mapelId && item.mapelId !== filters.mapelId) return false;
      if (filters.babId && item.babId !== filters.babId) return false;
      if (filters.tipeSoal && item.tipeSoal !== filters.tipeSoal) return false;
      if (filters.statusReview && item.statusReview !== filters.statusReview) return false;
      if (filters.levelBloom && item.levelBloom !== filters.levelBloom) return false;
      if (filters.kesulitan && item.kesulitan !== filters.kesulitan) return false;
      if (filters.query) {
        const q = filters.query.toLowerCase();
        if (!item.teks.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }

  return panggilApi('get', '/soal', {
    params: {
      mapelId: filters.mapelId || undefined,
      babId: filters.babId || undefined,
      tipeSoal: filters.tipeSoal || undefined,
      statusReview: filters.statusReview || undefined,
      levelBloom: filters.levelBloom || undefined,
      kesulitan: filters.kesulitan || undefined,
      q: filters.query || undefined,
      limit: 100,
    },
  });
}

export async function getSoalById(id) {
  if (PAKAI_DUMMY) {
    return loadStore().soal.find((s) => s.id === id) || null;
  }
  return panggilApi('get', `/soal/${id}`);
}

export async function createSoal(payload) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    const newSoal = {
      ...payload,
      id: uid('soal'),
      statusReview: payload.statusReview || 'draft',
      createdAt: new Date().toISOString(),
    };
    store.soal.unshift(newSoal);
    store.notifikasi.unshift({
      id: uid('notif'),
      judul: 'Soal baru ditambahkan',
      deskripsi: newSoal.teks.slice(0, 60) + (newSoal.teks.length > 60 ? '...' : ''),
      createdAt: new Date().toISOString(),
      tipe: 'soal_baru',
    });
    saveStore(store);
    return newSoal;
  }

  return panggilApi('post', '/soal', { data: payload });
}

export async function updateSoal(id, payload) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    const idx = store.soal.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Soal tidak ditemukan');
    store.soal[idx] = { ...store.soal[idx], ...payload };
    saveStore(store);
    return store.soal[idx];
  }

  return panggilApi('put', `/soal/${id}`, { data: payload });
}

export async function toggleReviewSoal(id, statusBerikutnya) {
  if (PAKAI_DUMMY) {
    return updateSoal(id, { statusReview: statusBerikutnya });
  }
  if (statusBerikutnya === 'direview') {
    return panggilApi('patch', `/soal/${id}/review`);
  }
  return panggilApi('put', `/soal/${id}`, { data: { statusReview: statusBerikutnya } });
}

export async function deleteSoal(id) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    store.soal = store.soal.filter((s) => s.id !== id);
    saveStore(store);
    return;
  }
  await panggilApi('delete', `/soal/${id}`);
}

// --- Sesi Game & Smartboard ---
export async function getSmartboardStatus() {
  if (PAKAI_DUMMY) {
    return loadStore().smartboard;
  }
  return panggilApi('get', '/smartboard/status');
}

export async function connectSmartboard(kode) {
  const clean = (kode || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(clean)) {
    throw new Error('Kode pairing harus 6 karakter huruf atau angka.');
  }

  if (PAKAI_DUMMY) {
    const { smartboard } = connectWithKode(clean);
    const store = loadStore();
    tambahNotif(store, {
      judul: 'Smartboard terhubung',
      deskripsi: `${smartboard.nama} terhubung lewat kode ${clean}.`,
      tipe: 'smartboard_terhubung',
    });
    saveStore(store);
    return store.smartboard;
  }

  const res = await panggilApi('post', '/smartboard/connect', { data: { kode: clean } });
  return res.smartboard || res;
}

export async function disconnectSmartboard() {
  if (PAKAI_DUMMY) {
    putuskanSmartboard();
    return loadStore().smartboard;
  }
  await panggilApi('post', '/smartboard/disconnect');
  return { id: null, nama: '', terhubung: false };
}

/** Jumlah soal siap main (sudah direview) di satu bab. */
export async function hitungSoalSiap(babId) {
  if (!babId) return 0;
  if (PAKAI_DUMMY) {
    return soalSiapMain(loadStore(), babId).length;
  }
  const daftar = await listSoal({ babId, statusReview: 'direview' });
  return daftar.length;
}

export async function listSesi() {
  if (PAKAI_DUMMY) {
    return loadStore().sesi;
  }
  return panggilApi('get', '/sesi', { params: { limit: 100 } });
}

export async function createSesiGame(payload) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    const bab = store.bab.find((b) => b.id === payload.babId);
    const jumlahSoal = Number(payload.jumlahSoal) || 0;

    const soalSiap = soalSiapMain(store, payload.babId);
    if (!bab) throw new Error('Pilih bab terlebih dahulu.');
    if (soalSiap.length === 0) {
      throw new Error('Belum ada soal yang sudah direview di bab ini. Tambah atau review soal dulu.');
    }
    if (jumlahSoal < 1) throw new Error('Jumlah soal minimal 1.');
    if (jumlahSoal > soalSiap.length) {
      throw new Error(`Soal siap main di bab ini hanya ${soalSiap.length}. Kurangi jumlah soal.`);
    }
    const durasiSoal = normalisasiDurasiSesi(payload.durasiSoal);

    const kodeDipakai = new Set(store.sesi.filter((s) => s.status !== 'selesai').map((s) => s.kodeRuang));
    let kodeRuang;
    do {
      kodeRuang = String(Math.floor(100000 + Math.random() * 900000));
    } while (kodeDipakai.has(kodeRuang));

    const tampil = Boolean(payload.tampilkan && store.smartboard.terhubung);
    const newSesi = {
      id: uid('sesi'),
      kelasId: payload.kelasId,
      mapelId: bab.mapelId,
      babId: payload.babId,
      template: payload.template,
      mode: payload.mode,
      jumlahSoal,
      durasiSoal,
      soalIds: soalSiap.slice(0, jumlahSoal).map((s) => s.id),
      kodeRuang,
      status: 'siap',
      smartboardId: tampil ? store.smartboard.id : null,
      tampilAt: tampil ? new Date().toISOString() : null,
      pemain: [],
      createdAt: new Date().toISOString(),
      selesaiAt: null,
      pemenang: null,
      peringkat: [],
    };
    store.sesi.unshift(newSesi);
    tambahNotif(store, {
      judul: 'Sesi game dibuat',
      deskripsi: tampil
        ? `Sesi dikirim ke ${store.smartboard.nama}. Kode ruang ${kodeRuang}.`
        : `Sesi siap dengan kode ruang ${kodeRuang}. Smartboard belum terhubung.`,
      tipe: 'sesi_dibuat',
    });
    saveStore(store);
    return newSesi;
  }

  return panggilApi('post', '/sesi', { data: payload });
}

export async function tampilkanSesi(sesiId) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    if (!store.smartboard.terhubung) throw new Error('Hubungkan smartboard terlebih dahulu.');
    const sesi = store.sesi.find((s) => s.id === sesiId);
    if (!sesi || sesi.status === 'selesai') throw new Error('Sesi sudah selesai.');
    sesi.smartboardId = store.smartboard.id;
    sesi.tampilAt = new Date().toISOString();
    saveStore(store);
    return sesi;
  }

  const sb = await getSmartboardStatus();
  if (!sb?.terhubung) throw new Error('Hubungkan smartboard terlebih dahulu.');
  return panggilApi('post', `/sesi/${sesiId}/tampilkan`, { data: { smartboardId: sb.id } });
}

// --- Kelas & Siswa ---
export async function listKelas() {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    return store.kelas.map((k) => ({
      ...k,
      jumlahSiswa: store.siswa.filter((s) => s.kelasId === k.id).length,
    }));
  }
  return panggilApi('get', '/kelas');
}

export async function createKelas(payload) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    const baru = { id: uid('kelas'), ...payload };
    store.kelas.push(baru);
    saveStore(store);
    return baru;
  }
  return panggilApi('post', '/kelas', { data: payload });
}

export async function updateKelas(id, payload) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    const idx = store.kelas.findIndex((k) => k.id === id);
    if (idx === -1) throw new Error('Kelas tidak ditemukan');
    store.kelas[idx] = { ...store.kelas[idx], ...payload };
    saveStore(store);
    return store.kelas[idx];
  }
  return panggilApi('put', `/kelas/${id}`, { data: payload });
}

export async function deleteKelas(id) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    store.kelas = store.kelas.filter((k) => k.id !== id);
    store.siswa = store.siswa.filter((s) => s.kelasId !== id);
    saveStore(store);
    return;
  }
  await panggilApi('delete', `/kelas/${id}`);
}

export async function listSiswaByKelas(kelasId) {
  if (PAKAI_DUMMY) {
    return loadStore().siswa.filter((s) => s.kelasId === kelasId);
  }
  return panggilApi('get', `/kelas/${kelasId}/siswa`, { params: { limit: 100 } });
}

export async function createSiswa(payload) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    const baru = { id: uid('siswa'), ...payload };
    store.siswa.push(baru);
    saveStore(store);
    return baru;
  }
  return panggilApi('post', `/kelas/${payload.kelasId}/siswa`, {
    data: { nama: payload.nama, nis: payload.nis },
  });
}

export async function updateSiswa(id, payload) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    const idx = store.siswa.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Siswa tidak ditemukan');
    store.siswa[idx] = { ...store.siswa[idx], ...payload };
    saveStore(store);
    return store.siswa[idx];
  }
  return panggilApi('put', `/siswa/${id}`, { data: payload });
}

export async function deleteSiswa(id) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    store.siswa = store.siswa.filter((s) => s.id !== id);
    saveStore(store);
    return;
  }
  await panggilApi('delete', `/siswa/${id}`);
}

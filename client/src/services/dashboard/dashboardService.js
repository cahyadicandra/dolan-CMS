// Pemilik: Ardy. Service layer Dashboard Guru (mendukung mode dummy & API lewat PAKAI_DUMMY).
import { bacaDb, bacaSekolahDummy, soalSiapMain, tambahNotif, tulisDb, uid } from '../mock/db';
import { connectWithKode, putuskanSmartboard } from '../mock/pairingMock';
import { TEMPLATE_GAMES } from './mockData';
import { normalisasiDurasiSesi } from '../../utils/soal';
import { kodeAcak, TIM } from '../../utils/tim';
import { PAKAI_DUMMY, panggilApi, panggilApiPenuh } from './http';

const loadStore = bacaDb;
const saveStore = tulisDb;
const urutNama = (daftar) => [...daftar].sort((a, b) => a.nama.localeCompare(b.nama, 'id'));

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
    // status smartboard hanya pelengkap: kalau gagal, beranda tetap tampil
    panggilApi('get', '/smartboard/status').catch(() => ({ terhubung: false })),
  ]);
  return { stats, templates, notifikasi, smartboard };
}

export async function getReferensiMateri() {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    return {
      mapel: urutNama(store.mapel),
      bab: [...store.bab].sort((a, b) => a.nomor - b.nomor),
      kelas: store.kelas.map((k) => lengkapiKelas(store, k)),
    };
  }

  const [mapel, kelas] = await Promise.all([
    panggilApi('get', '/mapel'),
    panggilApi('get', '/kelas'),
  ]);
  const babPerMapel = await Promise.all(mapel.map((m) => panggilApi('get', `/mapel/${m.id}/bab`)));
  return { mapel, bab: babPerMapel.flat(), kelas };
}

/** Daftar template game (GET /templates). Sumbernya server; dummy memakai salinan kontrak. */
export async function listTemplates() {
  if (PAKAI_DUMMY) return TEMPLATE_GAMES;
  return panggilApi('get', '/templates');
}

/** Daftar sekolah terdaftar (GET /sekolah) untuk profil guru. */
export async function listSekolah() {
  if (PAKAI_DUMMY) return [...bacaSekolahDummy()].sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
  return panggilApi('get', '/sekolah');
}

// --- Paket soal (mapel -> bab). Sama dengan GET /soal/paket ---
export async function getPaketSoal() {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    return urutNama(store.mapel).map((mapel) => ({
      mapel,
      paket: babUrut(store, mapel.id)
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

// --- Kelola mapel & bab (docs/API.md §3.5). Mode dummy meniru aturan backend. ---

const rapikanNama = (nama, label) => {
  const bersih = String(nama || '').trim().replace(/\s+/g, ' ');
  if (!bersih) throw new Error(`Nama ${label} wajib diisi.`);
  return bersih;
};
const samaNama = (a, b) => a.toLowerCase() === b.toLowerCase();
const babUrut = (store, mapelId) =>
  store.bab.filter((b) => b.mapelId === mapelId).sort((a, b) => a.nomor - b.nomor);
const nomoriUlang = (daftar) =>
  daftar.forEach((b, i) => {
    b.nomor = i + 1;
  });

/** Pesan 409 kalau bab masih dipakai soal/sesi/latihan; '' kalau kosong. */
function pesanBabTerpakai(store, babIds, subjek) {
  const pakai = (daftar = []) => daftar.filter((x) => babIds.includes(x.babId)).length;
  const bagian = [
    [pakai(store.soal), 'soal'],
    [pakai(store.sesi), 'sesi'],
    [pakai(store.latihan), 'latihan'],
  ]
    .filter(([n]) => n)
    .map(([n, label]) => `${n} ${label}`);
  return bagian.length ? `${subjek} masih dipakai ${bagian.join(', ')}. Pindahkan atau hapus dulu isinya.` : '';
}

export async function createMapel(nama) {
  const bersih = rapikanNama(nama, 'mapel');
  if (!PAKAI_DUMMY) return panggilApi('post', '/mapel', { data: { nama: bersih } });
  const store = loadStore();
  if (store.mapel.some((m) => samaNama(m.nama, bersih))) throw new Error(`Mapel "${bersih}" sudah ada.`);
  const baru = { id: uid('mapel'), nama: bersih };
  store.mapel.push(baru);
  saveStore(store);
  return baru;
}

export async function updateMapel(id, nama) {
  const bersih = rapikanNama(nama, 'mapel');
  if (!PAKAI_DUMMY) return panggilApi('put', `/mapel/${id}`, { data: { nama: bersih } });
  const store = loadStore();
  const mapel = store.mapel.find((m) => m.id === id);
  if (!mapel) throw new Error('Mapel tidak ditemukan.');
  if (store.mapel.some((m) => m.id !== id && samaNama(m.nama, bersih))) throw new Error(`Mapel "${bersih}" sudah ada.`);
  mapel.nama = bersih;
  saveStore(store);
  return { ...mapel };
}

export async function deleteMapel(id) {
  if (!PAKAI_DUMMY) {
    await panggilApi('delete', `/mapel/${id}`);
    return;
  }
  const store = loadStore();
  const mapel = store.mapel.find((m) => m.id === id);
  if (!mapel) throw new Error('Mapel tidak ditemukan.');
  const babIds = store.bab.filter((b) => b.mapelId === id).map((b) => b.id);
  const pesan = pesanBabTerpakai(store, babIds, `Mapel ${mapel.nama}`);
  if (pesan) throw new Error(pesan);
  store.mapel = store.mapel.filter((m) => m.id !== id);
  store.bab = store.bab.filter((b) => b.mapelId !== id);
  saveStore(store);
}

/** Tambah paket (bab) baru di akhir daftar bab satu mapel. */
export async function createBab(mapelId, nama) {
  const bersih = rapikanNama(nama, 'bab');
  if (!PAKAI_DUMMY) return panggilApi('post', `/mapel/${mapelId}/bab`, { data: { nama: bersih } });
  const store = loadStore();
  const daftar = babUrut(store, mapelId);
  if (daftar.some((b) => samaNama(b.nama, bersih))) throw new Error(`Bab "${bersih}" sudah ada di mapel ini.`);
  const baru = { id: uid('bab'), mapelId, nomor: daftar.length + 1, nama: bersih };
  store.bab.push(baru);
  saveStore(store);
  return baru;
}

export async function updateBab(id, nama) {
  const bersih = rapikanNama(nama, 'bab');
  if (!PAKAI_DUMMY) return panggilApi('put', `/bab/${id}`, { data: { nama: bersih } });
  const store = loadStore();
  const bab = store.bab.find((b) => b.id === id);
  if (!bab) throw new Error('Bab tidak ditemukan.');
  if (store.bab.some((b) => b.id !== id && b.mapelId === bab.mapelId && samaNama(b.nama, bersih))) {
    throw new Error(`Bab "${bersih}" sudah ada di mapel ini.`);
  }
  bab.nama = bersih;
  saveStore(store);
  return { ...bab };
}

export async function deleteBab(id) {
  if (!PAKAI_DUMMY) {
    await panggilApi('delete', `/bab/${id}`);
    return;
  }
  const store = loadStore();
  const bab = store.bab.find((b) => b.id === id);
  if (!bab) throw new Error('Bab tidak ditemukan.');
  const pesan = pesanBabTerpakai(store, [id], `Bab ${bab.nomor}: ${bab.nama}`);
  if (pesan) throw new Error(pesan);
  store.bab = store.bab.filter((b) => b.id !== id);
  nomoriUlang(babUrut(store, bab.mapelId));
  saveStore(store);
}

/** Simpan urutan bab baru satu mapel (babIds = semua bab mapel itu). */
export async function urutkanBab(mapelId, babIds) {
  if (!PAKAI_DUMMY) return panggilApi('put', `/mapel/${mapelId}/bab/urutan`, { data: { babIds } });
  const store = loadStore();
  const daftar = babIds.map((id) => store.bab.find((b) => b.id === id && b.mapelId === mapelId));
  if (daftar.some((b) => !b) || daftar.length !== babUrut(store, mapelId).length) {
    throw new Error('Urutan bab tidak lengkap.');
  }
  nomoriUlang(daftar);
  saveStore(store);
  return babUrut(store, mapelId);
}

/** Notifikasi terbaru dulu. `dibaca` disimpan di server, jadi sama di semua perangkat guru. */
export async function getNotifikasi() {
  if (PAKAI_DUMMY) {
    return loadStore().notifikasi.map((n) => ({ ...n, dibaca: Boolean(n.dibaca) }));
  }
  return panggilApi('get', '/notifikasi');
}

export async function bacaNotifikasi(id) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    const n = store.notifikasi.find((x) => x.id === id);
    if (!n) throw new Error('Notifikasi tidak ditemukan');
    n.dibaca = true;
    saveStore(store);
    return { ok: true };
  }
  return panggilApi('patch', `/notifikasi/${id}/baca`);
}

/** Tandai semua notifikasi sudah dibaca (dipanggil saat lonceng dibuka). */
export async function bacaSemuaNotifikasi() {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    const belum = store.notifikasi.filter((n) => !n.dibaca);
    if (belum.length) {
      belum.forEach((n) => {
        n.dibaca = true;
      });
      saveStore(store);
    }
    return { ok: true, jumlah: belum.length };
  }
  return panggilApi('patch', '/notifikasi/baca-semua');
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

/** Membuat soal otomatis memakai OpenRouter AI (POST /soal/generate-ai). */
export async function generateSoalAi(payload) {
  if (PAKAI_DUMMY) {
    throw new Error('Fitur Buat soal AI membutuhkan server API aktif (VITE_PAKAI_DUMMY=false).');
  }
  return panggilApi('post', '/soal/generate-ai', { data: payload });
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
  return panggilApi('patch', `/soal/${id}/review`, { data: { statusReview: statusBerikutnya } });
}

/** Hapus soal. Ditolak kalau soal sudah dipakai sesi atau latihan (riwayat nilai harus utuh). */
export async function deleteSoal(id) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    const pakai = (daftar = []) => daftar.filter((x) => (x.soalIds || []).includes(id)).length;
    const bagian = [
      [pakai(store.sesi), 'sesi'],
      [pakai(store.latihan), 'latihan'],
    ]
      .filter(([n]) => n)
      .map(([n, label]) => `${n} ${label}`);
    if (bagian.length) {
      throw new Error(`Soal ini sudah dipakai ${bagian.join(' dan ')}, jadi tidak bisa dihapus supaya riwayat nilai tetap utuh.`);
    }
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
  const clean = String(kode || '')
    .trim()
    .toUpperCase()
    .replace(/^DOLAN-PAIR:/, '');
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

export async function getLaporanSesi(id) {
  if (!PAKAI_DUMMY) return panggilApi('get', `/laporan/sesi/${id}`);

  const store = loadStore();
  const sesi = store.sesi.find((item) => String(item.id) === String(id));
  if (!sesi) throw new Error('Sesi tidak ditemukan.');
  const peringkat = [...(sesi.peringkat || [])].sort((a, b) => (b.skor || 0) - (a.skor || 0));
  const soal = (sesi.soalIds || [])
    .map((soalId) => store.soal.find((item) => item.id === soalId))
    .filter(Boolean);
  const jumlahBenar = peringkat.reduce((total, row) => total + Number(row.benar || 0), 0);
  return {
    sesi: {
      id: sesi.id,
      nama: sesi.nama || null,
      template: sesi.template,
      status: sesi.status,
      kelas: store.kelas.find((item) => item.id === sesi.kelasId) || null,
      bab: store.bab.find((item) => item.id === sesi.babId) || null,
      selesaiAt: sesi.selesaiAt,
    },
    ringkasan: {
      jumlahPeserta: peringkat.length,
      soalDimainkan: soal.length,
      rataBenar: peringkat.length && soal.length
        ? jumlahBenar / (peringkat.length * soal.length)
        : null,
    },
    peringkat,
    perSoal: soal.map((item) => ({
      soalId: item.id,
      teks: item.teks,
      levelBloom: item.levelBloom,
      persenBenar: null,
      distribusi: { A: 0, B: 0, C: 0, D: 0 },
    })),
  };
}

export async function getLaporanKelas(kelasId) {
  if (!PAKAI_DUMMY) return panggilApi('get', `/laporan/kelas/${kelasId}`);

  const store = loadStore();
  const kelas = store.kelas.find((item) => String(item.id) === String(kelasId));
  if (!kelas) throw new Error('Kelas tidak ditemukan.');
  const siswa = store.siswa.filter((item) => String(item.kelasId) === String(kelasId));
  const riwayat = store.sesi
    .filter((item) => String(item.kelasId) === String(kelasId) && item.status === 'selesai')
    .map((item) => {
      const bab = store.bab.find((entry) => entry.id === item.babId);
      const peringkat = [...(item.peringkat || [])].sort((a, b) => (b.skor || 0) - (a.skor || 0));
      return {
        id: item.id,
        nama: item.nama || null,
        template: item.template,
        mode: item.mode,
        bab,
        selesaiAt: item.selesaiAt,
        jumlahPeserta: peringkat.length,
        rataBenar: peringkat.length && item.jumlahSoal
          ? peringkat.reduce((total, row) => total + Number(row.benar || 0), 0) / (peringkat.length * item.jumlahSoal)
          : null,
        pemenang: item.pemenang || null,
      };
    });
  return {
    kelas: {
      id: kelas.id,
      nama: kelas.nama,
      tahunAjaran: kelas.tahunAjaran || null,
      jumlahSiswa: siswa.length,
    },
    ringkasan: {
      sesiSelesai: riwayat.length,
      jumlahJawaban: 0,
      akurasi: null,
    },
    perBloom: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'].map((level) => ({
      level,
      jumlahJawaban: 0,
      persenBenar: null,
    })),
    riwayatSesi: riwayat,
    perSiswa: siswa.map((item) => {
      const sesiDiikuti = riwayat.filter((itemSesi) =>
        (store.sesi.find((s) => s.id === itemSesi.id)?.peringkat || []).some((row) => String(row.siswaId) === String(item.id)),
      ).length;
      return {
        siswaId: item.id,
        nama: item.nama,
        nis: item.nis || null,
        sesiDiikuti,
        rataSkorSesi: null,
        latihanDikerjakan: 0,
        jumlahJawaban: 0,
        akurasi: null,
      };
    }),
  };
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
      nama: String(payload.nama || '').trim() || null,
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

export async function akhiriSesi(sesiId) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    const sesi = store.sesi.find((s) => s.id === sesiId);
    if (!sesi) throw new Error('Sesi tidak ditemukan.');
    if (sesi.status === 'selesai') return sesi;
    const peringkat = [...(sesi.pemain || [])]
      .map((p) => ({
        siswaId: p.siswaId,
        nama: p.nama,
        maskot: p.maskot ?? null,
        benar: p.benar ?? null,
        skor: p.skor || 0,
      }))
      .sort((a, b) => b.skor - a.skor);
    sesi.status = 'selesai';
    sesi.selesaiAt = new Date().toISOString();
    sesi.peringkat = peringkat;
    sesi.pemenang = peringkat[0] ? { nama: peringkat[0].nama, skor: peringkat[0].skor } : null;
    saveStore(store);
    return sesi;
  }

  return panggilApi('post', `/sesi/${sesiId}/akhiri`);
}

export async function deleteSesi(sesiId) {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    const sesi = store.sesi.find((s) => s.id === sesiId);
    if (!sesi) throw new Error('Sesi tidak ditemukan.');
    if (sesi.status !== 'siap') {
      throw new Error('Sesi yang sudah dimulai tidak bisa dihapus. Akhiri saja supaya hasilnya tersimpan.');
    }
    store.sesi = store.sesi.filter((s) => s.id !== sesiId);
    saveStore(store);
    return { ok: true };
  }

  await panggilApi('delete', `/sesi/${sesiId}`);
  return { ok: true };
}

// --- Kelas & Siswa ---
// --- Kelas & siswa (docs/API.md §3.4). Siswa bergabung sendiri lewat kode kelas; guru tidak membuat siswa. ---

const kelasDummy = (store, id) => {
  const kelas = store.kelas.find((k) => k.id === id);
  if (!kelas) throw new Error('Kelas tidak ditemukan.');
  return kelas;
};

const lengkapiKelas = (store, k) => ({
  ...k,
  sekolah: k.sekolah || null,
  jumlahSiswa: store.siswa.filter((s) => s.kelasId === k.id).length,
});

const kodeKelasUnik = (store) => {
  let kode = kodeAcak();
  while (store.kelas.some((k) => k.kodeKelas === kode)) kode = kodeAcak();
  return kode;
};

/** Siswa seperti dilihat guru (kontrak "Siswa (dilihat guru)"). */
const keSiswa = (s) => ({
  id: s.id,
  nama: s.nama,
  email: s.email || '',
  nis: s.nis || null,
  tim: s.tim || null,
  bergabungAt: s.bergabungAt || null,
});

const bacaBodyKelas = (payload = {}) => {
  const nama = String(payload.nama || '').trim();
  if (!nama) throw new Error('Nama kelas wajib diisi.');
  const tahunAjaran = String(payload.tahunAjaran || '').trim() || null;
  if (tahunAjaran && !/^\d{4}\/\d{4}$/.test(tahunAjaran)) throw new Error('Tahun ajaran berformat 2026/2027.');
  return { nama, waliKelas: String(payload.waliKelas || '').trim() || null, tahunAjaran };
};

export async function listKelas() {
  if (PAKAI_DUMMY) {
    const store = loadStore();
    return store.kelas.map((k) => lengkapiKelas(store, k));
  }
  return panggilApi('get', '/kelas');
}

export async function createKelas(payload) {
  const body = bacaBodyKelas(payload);
  if (!PAKAI_DUMMY) return panggilApi('post', '/kelas', { data: body });
  const store = loadStore();
  const baru = { id: uid('kelas'), ...body, kodeKelas: kodeKelasUnik(store) };
  store.kelas.push(baru);
  if (store.smartboard?.terhubung && store.smartboard.nama === 'Smartboard kelas') {
    store.smartboard = { ...store.smartboard, nama: `Ruang ${baru.nama}` };
  }
  saveStore(store);
  return lengkapiKelas(store, baru);
}

export async function updateKelas(id, payload) {
  const body = bacaBodyKelas(payload);
  if (!PAKAI_DUMMY) return panggilApi('put', `/kelas/${id}`, { data: body });
  const store = loadStore();
  const kelas = kelasDummy(store, id);
  Object.assign(kelas, body);
  saveStore(store);
  return lengkapiKelas(store, kelas);
}

/** Hapus kelas. Akun siswanya tidak ikut terhapus, hanya jadi tanpa kelas. */
export async function deleteKelas(id) {
  if (!PAKAI_DUMMY) {
    await panggilApi('delete', `/kelas/${id}`);
    return;
  }
  const store = loadStore();
  kelasDummy(store, id);
  store.kelas = store.kelas.filter((k) => k.id !== id);
  store.siswa.forEach((s) => {
    if (s.kelasId === id) Object.assign(s, { kelasId: null, tim: null, bergabungAt: null });
  });
  saveStore(store);
}

/** Buat kode kelas baru; QR & kode lama tidak berlaku lagi. */
export async function kodeKelasBaru(id) {
  if (!PAKAI_DUMMY) return panggilApi('post', `/kelas/${id}/kode-baru`);
  const store = loadStore();
  const kelas = kelasDummy(store, id);
  kelas.kodeKelas = kodeKelasUnik(store);
  saveStore(store);
  return lengkapiKelas(store, kelas);
}

export async function listSiswaByKelas(kelasId) {
  if (!PAKAI_DUMMY) {
    const awal = await panggilApiPenuh('get', `/kelas/${kelasId}/siswa`, { params: { page: 1, limit: 100 } });
    const rows = Array.isArray(awal?.data) ? [...awal.data] : [];
    const totalPages = Number(awal?.meta?.totalPages || 1);
    if (totalPages > 1) {
      const sisa = await Promise.all(
        Array.from({ length: totalPages - 1 }, (_, i) =>
          panggilApi('get', `/kelas/${kelasId}/siswa`, { params: { page: i + 2, limit: 100 } }),
        ),
      );
      sisa.forEach((halaman) => {
        if (Array.isArray(halaman)) rows.push(...halaman);
      });
    }
    return rows;
  }
  return loadStore()
    .siswa.filter((s) => s.kelasId === kelasId)
    .map(keSiswa)
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
}

/** Guru menambahkan siswa langsung ke kelas agar siswa cukup masuk dengan Kode kelas + NIS. */
export async function tambahSiswaKelas(kelasId, payload) {
  if (!PAKAI_DUMMY) {
    return panggilApi('post', `/kelas/${kelasId}/siswa`, { data: payload });
  }
  const store = loadStore();
  const kelas = kelasDummy(store, kelasId);
  const nama = String(payload.nama || '').trim().replace(/\s+/g, ' ');
  const nis = String(payload.nis || '').trim();
  const emailInput = String(payload.email || '').trim().toLowerCase();
  const tim = payload.tim ? String(payload.tim).toUpperCase() : null;
  if (nama.length < 3) throw new Error('Nama siswa minimal 3 huruf.');
  if (!nis) throw new Error('NIS wajib diisi agar siswa bisa langsung masuk.');
  if (tim && !TIM.some((t) => t.id === tim)) throw new Error('Tim harus A, B, C, D, atau kosong.');
  if (store.siswa.some((s) => s.kelasId === kelasId && s.nis === nis)) {
    throw new Error(`NIS ${nis} sudah dipakai di kelas ini.`);
  }
  const email = emailInput || `${nis}.${kelas.kodeKelas}`.toLowerCase().replace(/[^a-z0-9.]+/g, '') + '@siswa.dolan.id';
  if (store.siswa.some((s) => s.email === email)) throw new Error('Email sudah terdaftar.');
  const siswa = {
    id: uid('s'),
    nama,
    email,
    nis,
    tim,
    kelasId,
    bergabungAt: new Date().toISOString(),
    loginTerakhir: null,
  };
  store.siswa.push(siswa);
  saveStore(store);
  return keSiswa(siswa);
}

/** Guru mengisi NIS atau memindah tim siswa. `patch` = { nis? , tim? } (tim null = tanpa tim). */
export async function ubahSiswaKelas(kelasId, siswaId, patch) {
  if (patch.tim !== undefined && patch.tim !== null && !TIM.some((t) => t.id === patch.tim)) {
    throw new Error('Tim harus A, B, C, D, atau kosong.');
  }
  if (!PAKAI_DUMMY) return panggilApi('patch', `/kelas/${kelasId}/siswa/${siswaId}`, { data: patch });
  const store = loadStore();
  const siswa = store.siswa.find((s) => s.id === siswaId && s.kelasId === kelasId);
  if (!siswa) throw new Error('Siswa tidak ada di kelas ini.');
  if (patch.nis !== undefined) siswa.nis = String(patch.nis || '').trim() || null;
  if (patch.tim !== undefined) siswa.tim = patch.tim || null;
  saveStore(store);
  return keSiswa(siswa);
}

/** Keluarkan siswa dari kelas. Akunnya tetap ada dan bisa bergabung lagi dengan kode kelas. */
export async function keluarkanSiswa(kelasId, siswaId) {
  if (!PAKAI_DUMMY) {
    await panggilApi('delete', `/kelas/${kelasId}/siswa/${siswaId}`);
    return;
  }
  const store = loadStore();
  const siswa = store.siswa.find((s) => s.id === siswaId && s.kelasId === kelasId);
  if (!siswa) throw new Error('Siswa tidak ada di kelas ini.');
  Object.assign(siswa, { kelasId: null, tim: null, bergabungAt: null });
  saveStore(store);
}

/** 4 tim kelas beserta anggotanya (GET /kelas/:id/tim). */
export async function listTimKelas(kelasId) {
  if (!PAKAI_DUMMY) return panggilApi('get', `/kelas/${kelasId}/tim`);
  const siswa = loadStore().siswa.filter((s) => s.kelasId === kelasId);
  return TIM.map((t) => ({
    id: t.id,
    nama: t.nama,
    anggota: siswa.filter((s) => s.tim === t.id).map((s) => ({ id: s.id, nama: s.nama })),
  }));
}

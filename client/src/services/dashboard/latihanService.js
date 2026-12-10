// Latihan mandiri yang disusun guru (docs/API.md §3.12). Mendukung mode dummy & API lewat PAKAI_DUMMY.
import { bacaDb, tambahNotif, ubahDb, uid } from '../mock/db';
import { PAKAI_DUMMY, panggilApi } from './http';
import { bisaDilatih, kesulitanLatihan, laporanLatihan, levelRentang, ringkasanLatihan } from '../../utils/latihan';

const sama = (a, b) => String(a) === String(b);

/** Bentuk objek Latihan sesuai kontrak dari data mock. */
function lengkapi(db, latihan) {
  const bab = db.bab.find((b) => sama(b.id, latihan.babId)) || null;
  const mapel = bab ? db.mapel.find((m) => sama(m.id, bab.mapelId)) : null;
  const soal = latihan.soalIds.map((id) => db.soal.find((s) => sama(s.id, id))).filter(Boolean);
  return {
    ...latihan,
    mapel: mapel ? { id: mapel.id, nama: mapel.nama } : null,
    bab: bab ? { id: bab.id, nomor: bab.nomor, nama: bab.nama } : null,
    kelas: latihan.kelasIds
      .map((id) => db.kelas.find((k) => sama(k.id, id)))
      .filter(Boolean)
      .map((k) => ({ id: k.id, nama: k.nama })),
    jumlahSoal: soal.length,
    levelRentang: levelRentang(soal),
    kesulitan: kesulitanLatihan(soal),
    ringkasan: ringkasanLatihan(latihan, db.siswa, db.percobaanLatihan || []),
  };
}

function cariLatihan(db, id) {
  const latihan = (db.latihan || []).find((l) => sama(l.id, id));
  if (!latihan) throw new Error('Latihan tidak ditemukan.');
  return latihan;
}

export async function listLatihan() {
  if (PAKAI_DUMMY) {
    const db = bacaDb();
    return (db.latihan || [])
      .map((l) => lengkapi(db, l))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  return panggilApi('get', '/latihan');
}

/** Latihan + daftar soal lengkapnya. */
export async function getLatihan(id) {
  if (PAKAI_DUMMY) {
    const db = bacaDb();
    const latihan = cariLatihan(db, id);
    const soal = latihan.soalIds.map((sid) => db.soal.find((s) => sama(s.id, sid))).filter(Boolean);
    return { ...lengkapi(db, latihan), soal };
  }
  return panggilApi('get', `/latihan/${id}`);
}

function validasi(db, payload, latihanLama) {
  const bab = db.bab.find((b) => sama(b.id, payload.babId));
  if (!bab) throw new Error('Pilih paket (bab) terlebih dahulu.');
  if (!payload.kelasIds?.length) throw new Error('Pilih minimal satu kelas tujuan.');
  if (!payload.soalIds?.length) throw new Error('Pilih minimal satu soal.');

  const soalValid = payload.soalIds.every((id) => {
    const soal = db.soal.find((s) => sama(s.id, id));
    return soal && sama(soal.babId, bab.id) && bisaDilatih(soal);
  });
  if (!soalValid) throw new Error('Soal latihan harus dari bab ini, sudah direview, dan bertipe pilihan ganda atau benar/salah.');

  if (latihanLama) {
    const sudahDikerjakan = (db.percobaanLatihan || []).some((p) => sama(p.latihanId, latihanLama.id));
    const soalBerubah = latihanLama.soalIds.join() !== payload.soalIds.join();
    if (sudahDikerjakan && soalBerubah) {
      throw new Error('Soal tidak bisa diubah karena sudah ada siswa yang mengerjakan. Buat latihan baru saja.');
    }
  }
  return bab;
}

/** Buat (tanpa id) atau ubah latihan. payload: { judul, babId, soalIds, kelasIds, izinkanPetunjuk, tenggat, status } */
export async function simpanLatihan(payload, id = null) {
  if (PAKAI_DUMMY) {
    return ubahDb((db) => {
      db.latihan = db.latihan || [];
      const lama = id ? cariLatihan(db, id) : null;
      const bab = validasi(db, payload, lama);
      const judul = payload.judul?.trim() || `Latihan ${bab.nama}`;
      const status = payload.status || lama?.status || 'draft';
      const data = {
        judul,
        babId: bab.id,
        kelasIds: payload.kelasIds,
        soalIds: payload.soalIds,
        izinkanPetunjuk: payload.izinkanPetunjuk !== false,
        tenggat: payload.tenggat || null,
        status,
        terbitAt: status === 'terbit' ? lama?.terbitAt || new Date().toISOString() : lama?.terbitAt || null,
      };

      if (lama) {
        Object.assign(lama, data);
        return lengkapi(db, lama);
      }
      const baru = { id: uid('latihan'), createdAt: new Date().toISOString(), ...data };
      db.latihan.unshift(baru);
      if (status === 'terbit') {
        tambahNotif(db, {
          judul: 'Latihan diterbitkan',
          deskripsi: `${judul} kini muncul di aplikasi siswa.`,
          tipe: 'soal_baru',
        });
      }
      return lengkapi(db, baru);
    });
  }

  const body = { ...payload, tenggat: payload.tenggat || null };
  return id ? panggilApi('put', `/latihan/${id}`, { data: body }) : panggilApi('post', '/latihan', { data: body });
}

export async function ubahStatusLatihan(id, status) {
  if (PAKAI_DUMMY) {
    return ubahDb((db) => {
      const latihan = cariLatihan(db, id);
      latihan.status = status;
      if (status === 'terbit' && !latihan.terbitAt) latihan.terbitAt = new Date().toISOString();
      return lengkapi(db, latihan);
    });
  }
  return panggilApi('patch', `/latihan/${id}/status`, { data: { status } });
}

export async function hapusLatihan(id) {
  if (PAKAI_DUMMY) {
    ubahDb((db) => {
      db.latihan = (db.latihan || []).filter((l) => !sama(l.id, id));
      db.percobaanLatihan = (db.percobaanLatihan || []).filter((p) => !sama(p.latihanId, id));
    });
    return;
  }
  await panggilApi('delete', `/latihan/${id}`);
}

export async function getLaporanLatihan(id) {
  if (PAKAI_DUMMY) {
    const db = bacaDb();
    const latihan = cariLatihan(db, id);
    const soalList = latihan.soalIds.map((sid) => db.soal.find((s) => sama(s.id, sid))).filter(Boolean);
    return {
      latihan: lengkapi(db, latihan),
      ...laporanLatihan({
        latihan,
        soalList,
        semuaSiswa: db.siswa,
        kelasList: db.kelas,
        semuaPercobaan: db.percobaanLatihan || [],
      }),
    };
  }
  const [laporan, latihan] = await Promise.all([
    panggilApi('get', `/laporan/latihan/${id}`),
    panggilApi('get', `/latihan/${id}`),
  ]);
  return { ...laporan, latihan };
}

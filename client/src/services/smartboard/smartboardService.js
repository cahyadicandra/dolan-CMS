// Pembuat: Audy. Service smartboard.
//
// Data diambil dari mock database bersama (services/mock/db.js), sama dengan dashboard guru,
// jadi sesi yang dibuat guru langsung muncul di sini. Data mentah berbentuk kontrak API
// (docs/API.md); fungsi toView*() menerjemahkannya ke bentuk yang dipakai halaman & game.
//
// Alur smartboard:
//   login (pairing) -> beranda (daftar sesi) -> lobi (QR gabung siswa) -> game -> hasil -> laporan

import { bacaDb, langgananDb, soalSiapMain, tambahNotif, ubahDb } from "../mock/db";
import { hurufUntukTipe, labelBab, labelTipe, normalisasiDurasiSesi, teksKunci } from "../../utils/soal";
import { ambilMaskot, pilihMaskotAcak } from "../../utils/maskot";
import {
  connectWithKode,
  putuskanSmartboard,
  requestPairing as mockRequestPairing,
  waitForPairing as mockWaitForPairing,
} from "../mock/pairingMock";
import { PAKAI_DUMMY } from "../dashboard/http";
import { TIM as TIM_KELAS } from "../../utils/tim";
import * as sbApi from "./smartboardApi";

/** true = data tiruan (tombol simulasi demo boleh tampil); false = server sungguhan (VITE_PAKAI_DUMMY=false). */
export const MODE_DEMO = PAKAI_DUMMY;

const STORAGE_KEY = "dolan_sb_connection";
const KEY_TAMPIL_TERAKHIR = "dolan_sb_tampil_terakhir";
const CONNECTION_EVENT = "sb:connection-change";

/** Isi QR yang di-scan aplikasi siswa untuk gabung sesi. Lihat docs/API.md §3.8 */
const QR_GABUNG_PREFIX = "DOLAN-JOIN:";

// ---------------------------------------------------------------------------
// Label tampilan untuk nilai enum kontrak
// ---------------------------------------------------------------------------

const NAMA_TEMPLATE = {
  speed_clash: "Speed Clash",
  territory_grid: "Rebut Sawah", // nama dari pedoman dosen; id tetap territory_grid
  coin_wager: "Coin Wager",
};

const LABEL_STATUS = {
  siap: "Siap",
  berjalan: "Aktif",
  selesai: "Selesai",
};

export const TEMPLATE_ROUTES = {
  "Speed Clash": "speed-clash",
  "Rebut Sawah": "territory-grid",
  "Coin Wager": "coin-wager",
};

// ---------------------------------------------------------------------------
// Penerjemah data -> bentuk kontrak -> bentuk tampilan
// ---------------------------------------------------------------------------

function jumlahSiswaKelas(db, kelasId) {
  return db.siswa.filter((s) => s.kelasId === kelasId).length;
}

/** Sesi di database (id datar) -> SesiGame sesuai kontrak (dengan kelas/mapel/bab). */
function lengkapiSesi(db, sesi) {
  const kelas = db.kelas.find((k) => k.id === sesi.kelasId);
  const mapel = db.mapel.find((m) => m.id === sesi.mapelId);
  const bab = db.bab.find((b) => b.id === sesi.babId);
  return {
    ...sesi,
    kelas: { id: sesi.kelasId, nama: kelas?.nama || "-", jumlahSiswa: jumlahSiswaKelas(db, sesi.kelasId) },
    mapel: { id: sesi.mapelId, nama: mapel?.nama || "-" },
    bab: { id: sesi.babId, nomor: bab?.nomor, nama: bab?.nama || "-" },
    // siswa lama tanpa maskot diberi maskot tetap berdasarkan id-nya
    pemain: (sesi.pemain || []).map((p) => ({ ...p, maskot: ambilMaskot(p.maskot, p.siswaId).id })),
  };
}

/** Mode API: SesiGame dari server sudah lengkap; cukup pastikan maskot pemain valid. */
function lengkapiSesiApi(sesi) {
  return {
    ...sesi,
    pemain: (sesi.pemain || []).map((p) => ({ ...p, maskot: ambilMaskot(p.maskot, p.siswaId).id })),
  };
}

function formatWaktuMain(iso) {
  if (!iso) return undefined;
  return new Date(iso).toLocaleString("id-ID", {
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toViewKelas(kelas) {
  return { id: kelas.id, name: kelas.nama, students: kelas.jumlahSiswa };
}

function toViewSession(sesi) {
  const babTitle = labelBab(sesi.bab);
  const customName = typeof sesi.nama === "string" ? sesi.nama.trim() : "";
  return {
    id: sesi.id,
    title: customName || babTitle,
    babTitle,
    customName: Boolean(customName),
    className: sesi.kelas.nama,
    subject: sesi.mapel.nama,
    template: NAMA_TEMPLATE[sesi.template] || sesi.template,
    status: LABEL_STATUS[sesi.status] || sesi.status,
    questionsCount: sesi.jumlahSoal,
    // yang dihitung adalah siswa yang benar-benar gabung; sebelum ada yang gabung pakai jumlah kelas
    studentsCount: sesi.pemain.length || sesi.kelas.jumlahSiswa,
    joinedCount: sesi.pemain.length,
    roomCode: sesi.kodeRuang,
    playedAt: formatWaktuMain(sesi.selesaiAt),
    winner: sesi.pemenang?.nama,
    topScore: sesi.pemenang?.skor,
  };
}

export function toViewQuestion(soal) {
  const tipe = soal.tipeSoal || "pilihan_ganda";
  return {
    id: soal.id,
    type: tipe,
    typeLabel: labelTipe(tipe),
    multiple: tipe === "pilihan_ganda_kompleks",
    question: soal.teks,
    duration: soal.durasi,
    // benar/salah cukup 2 opsi (A = Benar, B = Salah)
    options: hurufUntukTipe(tipe).map((key) => ({ key, text: soal.opsi[key] })),
    // string ("B") atau array (["A","C"]) untuk pilih lebih dari satu
    answer: soal.kunci,
    answerLabel: teksKunci(soal),
    explanation: soal.pembahasan,
  };
}

function toViewLeaderboardRow(row) {
  return { id: row.id, name: row.nama, score: row.skor };
}

// ---------------------------------------------------------------------------
// Koneksi smartboard (disimpan per tab)
// ---------------------------------------------------------------------------

function emitConnectionChange() {
  window.dispatchEvent(new Event(CONNECTION_EVENT));
}

export function subscribeConnectionChange(listener) {
  window.addEventListener(CONNECTION_EVENT, listener);
  return () => window.removeEventListener(CONNECTION_EVENT, listener);
}

/** Dipanggil setiap data (sesi, pemain, status smartboard) berubah. */
export function subscribeSmartboardData(listener) {
  if (!PAKAI_DUMMY) {
    const lepasApi = sbApi.langgananData(listener);
    const lepasDb = langgananDb(listener);
    return () => {
      lepasApi();
      lepasDb();
    };
  }
  return langgananDb(listener);
}

export function getSmartboardConnection() {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSmartboardConnection(connection) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(connection));
  } catch {
    // abaikan
  }
  emitConnectionChange();
}

/** Putus dari sisi smartboard: hapus koneksi tab ini dan beri tahu dashboard. */
export function clearSmartboardConnection() {
  const token = getSmartboardConnection()?.token;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // abaikan
  }
  if (PAKAI_DUMMY) putuskanSmartboard();
  else sbApi.putuskan(token);
  emitConnectionChange();
}

/** Hapus koneksi tab ini saja (dipakai saat guru sudah memutus dari dashboard). */
export function forgetSmartboardConnection() {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // abaikan
  }
  if (!PAKAI_DUMMY) sbApi.lupakanKoneksi();
  emitConnectionChange();
}

/** Masih tersambung di sisi server (guru belum memutus dari dashboard)? */
export function isSmartboardStillLinked() {
  if (!PAKAI_DUMMY) return sbApi.masihTerhubung();
  return Boolean(bacaDb().smartboard?.terhubung);
}

// ---------------------------------------------------------------------------
// Pairing (docs/API.md §3.3): smartboard menampilkan kode, guru memasukkannya di dashboard
// ---------------------------------------------------------------------------

function kelasAwal() {
  const db = bacaDb();
  return db.kelas[0]?.nama || "-";
}

/** Minta kode pairing: POST /smartboard/pairing -> Promise<{ pairingId, kode, expiresAt }> */
export async function requestPairing(options) {
  if (!PAKAI_DUMMY) return sbApi.requestPairing();
  return mockRequestPairing(options);
}

/**
 * Tunggu guru memasukkan kode di dashboard (event socket `pairing:paired`).
 * onConnected dipanggil dengan data koneksi yang sudah disimpan; onExpired saat kode habis.
 * Return fungsi untuk berhenti.
 */
export function waitForPairing(pairingId, onConnected, onExpired) {
  const simpan = ({ token, smartboard, guru }) => {
    const connection = {
      connected: true,
      mode: "pairing",
      token,
      smartboard,
      guru,
      className: PAKAI_DUMMY ? kelasAwal() : "-",
    };
    setSmartboardConnection(connection);
    onConnected(connection);
  };
  if (!PAKAI_DUMMY) return sbApi.waitForPairing(pairingId, simpan, onExpired);
  return mockWaitForPairing(pairingId, simpan);
}

/** Khusus demo (npm run dev): pura-pura guru memasukkan kode dari dashboard. */
export function simulateTeacherConnect(kode) {
  if (!PAKAI_DUMMY) throw new Error("Masukkan kode ini di dashboard guru (menu Sesi game).");
  connectWithKode(kode);
}

/** POST /smartboard/login -> { token, guru, smartboard } */
export async function loginTeacherForSmartboard({ email, password }) {
  const cleanEmail = String(email || "").trim();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    throw new Error("Masukkan email guru yang valid.");
  }
  if (String(password || "").length < 6) {
    throw new Error("Kata sandi minimal 6 karakter.");
  }

  if (!PAKAI_DUMMY) {
    const { token, guru, smartboard } = await sbApi.loginTeacher({ email: cleanEmail, password });
    const connection = { connected: true, mode: "teacher", teacherEmail: cleanEmail, token, guru, smartboard, className: "-" };
    setSmartboardConnection(connection);
    return connection;
  }

  const smartboard = { id: 2, nama: "Ruang XI IPA 2", terhubung: true };
  ubahDb((db) => {
    db.smartboard = smartboard;
  });

  const connection = {
    connected: true,
    mode: "teacher",
    teacherEmail: cleanEmail,
    smartboard,
    className: kelasAwal(),
  };
  setSmartboardConnection(connection);
  return connection;
}

/**
 * Pindah otomatis ke lobi saat guru menekan "Tampilkan di smartboard" di dashboard.
 * Nanti: event socket `sesi:tampil`. Return fungsi untuk berhenti.
 */
export function waitForSesiTampil(onTampil) {
  if (!PAKAI_DUMMY) return sbApi.waitForSesiTampil(onTampil);
  let terakhir = Number(window.sessionStorage.getItem(KEY_TAMPIL_TERAKHIR)) || Date.now();
  const cek = () => {
    const db = bacaDb();
    const sbId = db.smartboard?.id;
    const baru = db.sesi
      .filter((s) => s.status !== "selesai" && s.smartboardId === sbId && s.tampilAt)
      .filter((s) => new Date(s.tampilAt).getTime() > terakhir)
      .sort((a, b) => new Date(b.tampilAt) - new Date(a.tampilAt))[0];
    if (baru) {
      terakhir = new Date(baru.tampilAt).getTime();
      try {
        window.sessionStorage.setItem(KEY_TAMPIL_TERAKHIR, String(terakhir));
      } catch {
        // abaikan
      }
      onTampil(baru.id);
    }
  };
  return langgananDb(cek);
}

// ---------------------------------------------------------------------------
// Data halaman
// ---------------------------------------------------------------------------

/** Nanti: GET /smartboard/sesi (siap/berjalan) + riwayat */
export function getSmartboardDashboardData() {
  if (!PAKAI_DUMMY) {
    // smartboard tidak membaca daftar kelas guru; kelas diambil dari sesi yang ada
    const daftar = sbApi.daftarSesi();
    const sesi = (daftar || []).map((s) => toViewSession(lengkapiSesiApi(s)));
    const kelas = new Map();
    (daftar || []).forEach((s) => kelas.set(s.kelas.id, toViewKelas(s.kelas)));
    const classes = [...kelas.values()].sort((a, b) => a.name.localeCompare(b.name, "id"));
    return {
      memuat: daftar === undefined,
      activeClass: classes[0]?.name || "-",
      classes,
      readySessions: sesi.filter((item) => item.status !== "Selesai"),
      historySessions: sesi.filter((item) => item.status === "Selesai"),
    };
  }
  const db = bacaDb();
  const connection = getSmartboardConnection();
  const classes = db.kelas.map((k) => toViewKelas({ ...k, jumlahSiswa: jumlahSiswaKelas(db, k.id) }));
  const sessions = db.sesi.map((s) => toViewSession(lengkapiSesi(db, s)));

  return {
    activeClass: connection?.className || classes[0]?.name || "-",
    classes,
    readySessions: sessions.filter((item) => item.status !== "Selesai"),
    historySessions: sessions.filter((item) => item.status === "Selesai"),
  };
}

/** Nanti: GET /sesi/:id + event socket `question:show` / `leaderboard:update` */
export function getSessionData(sessionId) {
  if (!PAKAI_DUMMY) {
    // soal dikirim server satu per satu (question:show), jadi di sini hanya sesi & pemain
    const sesi = sbApi.satuSesi(sessionId);
    if (sesi === undefined) return { memuat: true, session: null, questions: [], leaderboard: [], players: [] };
    if (!sesi) return { session: null, questions: [], leaderboard: [], players: [] };
    const lengkap = lengkapiSesiApi(sesi);
    return {
      session: toViewSession(lengkap),
      status: sesi.status,
      template: sesi.template,
      questions: [],
      durasiSoal: sesi.durasiSoal ?? null,
      leaderboard: lengkap.pemain.map((p) => toViewLeaderboardRow({ id: p.siswaId, nama: p.nama, skor: 0 })),
      players: lengkap.pemain,
    };
  }
  const db = bacaDb();
  const sesi = db.sesi.find((item) => item.id === sessionId);
  if (!sesi) return { session: null, questions: [], leaderboard: [] };

  const lengkap = lengkapiSesi(db, sesi);
  const soal = sesi.soalIds?.length
    ? sesi.soalIds.map((id) => db.soal.find((s) => s.id === id)).filter(Boolean)
    : soalSiapMain(db, sesi.babId).slice(0, sesi.jumlahSoal);

  return {
    session: toViewSession(lengkap),
    status: sesi.status,
    // durasi seragam dari pengaturan sesi menggantikan durasi tiap soal
    questions: soal.map(toViewQuestion).map((q) => (sesi.durasiSoal ? { ...q, duration: sesi.durasiSoal } : q)),
    durasiSoal: sesi.durasiSoal ?? null,
    // sebelum aplikasi siswa ada, peringkat berisi pemain yang sudah gabung dengan skor 0
    leaderboard: lengkap.pemain.map((p) => toViewLeaderboardRow({ id: p.siswaId, nama: p.nama, skor: p.skor || 0 })),
    // siswa yang sudah gabung di lobi: { siswaId, nama }
    players: lengkap.pemain,
  };
}

// ---------------------------------------------------------------------------
// Jawaban siswa (mock). Nanti diganti event socket `answer:submit` dari aplikasi siswa.
// ---------------------------------------------------------------------------

const acak = (daftar) => daftar[Math.floor(Math.random() * daftar.length)];

/**
 * Buat jawaban tiruan untuk satu soal: kapan tiap siswa menjawab (detik sejak soal tampil),
 * opsi yang dipilih, dan (Coin Wager) berapa koin yang dipertaruhkan.
 * saldoKoin: { [siswaId]: koin } untuk mode taruhan.
 */
export function simulateStudentAnswers(question, players, saldoKoin = null) {
  const durasi = question.duration || 30;
  const kunci = Array.isArray(question.answer) ? question.answer : [question.answer];
  const semuaHuruf = question.options.map((o) => o.key);
  const hurufSalah = semuaHuruf.filter((k) => !kunci.includes(k));

  return players.map((p) => {
    const dasar = { siswaId: p.siswaId, nama: p.nama };
    // sesekali (±3%) ada siswa yang tidak sempat menjawab
    if (Math.random() < 0.03) return { ...dasar, opsi: null, detik: null, taruhan: 0 };

    const detik = Math.round((1 + Math.random() * durasi * 0.85) * 10) / 10;
    const benar = Math.random() < 0.65;
    let opsi;
    if (question.multiple) {
      opsi = benar ? [...kunci] : hurufSalah.length ? [kunci[0], acak(hurufSalah)] : [kunci[0]];
    } else {
      opsi = benar ? kunci[0] : acak(hurufSalah.length ? hurufSalah : semuaHuruf);
    }

    let taruhan = 0;
    if (saldoKoin) {
      const saldo = saldoKoin[p.siswaId] ?? 0;
      // makin yakin, makin besar taruhannya (10%–50% saldo), kelipatan 10
      taruhan = Math.min(saldo, Math.max(10, Math.round((saldo * (0.1 + Math.random() * 0.4)) / 10) * 10));
    }
    return { ...dasar, opsi, detik, taruhan };
  });
}

// ---------------------------------------------------------------------------
// Tim untuk Territory Grid: siswa di lobi dibagi rata ke tim sungai
// ---------------------------------------------------------------------------

// urutan & nama dari theme/tokens.js (A Komering, B Ogan, C Lematang, D Musi)
const TIM_SUNGAI = TIM_KELAS.map((t) => ({ id: t.nama.replace("Tim ", "").toLowerCase(), nama: t.nama, huruf: t.id }));

/** 2–4 tim tergantung jumlah siswa (±2 siswa per tim), dibagi bergiliran. */
export function bagiTim(players) {
  const jumlahTim = Math.min(4, Math.max(2, Math.ceil(players.length / 2)));
  const tim = TIM_SUNGAI.slice(0, jumlahTim).map((t) => ({ ...t, anggota: [] }));
  players.forEach((p, i) => tim[i % jumlahTim].anggota.push(p));
  return tim;
}

/** Data lobi: kode ruang, isi QR, dan siswa yang sudah gabung. */
export function getLobbyData(sessionId) {
  if (!PAKAI_DUMMY) {
    const sesi = sbApi.satuSesi(sessionId);
    if (sesi === undefined) return { memuat: true };
    if (!sesi) return null;
    const lengkap = lengkapiSesiApi(sesi);
    return {
      session: toViewSession(lengkap),
      status: sesi.status,
      roomCode: sesi.kodeRuang,
      qrValue: `${QR_GABUNG_PREFIX}${sesi.kodeRuang}`,
      players: lengkap.pemain,
      classSize: lengkap.kelas.jumlahSiswa,
      durasiSoal: sesi.durasiSoal ?? null,
    };
  }
  const db = bacaDb();
  const sesi = db.sesi.find((item) => item.id === sessionId);
  if (!sesi) return null;
  const lengkap = lengkapiSesi(db, sesi);
  return {
    session: toViewSession(lengkap),
    status: sesi.status,
    roomCode: sesi.kodeRuang,
    qrValue: `${QR_GABUNG_PREFIX}${sesi.kodeRuang}`,
    players: lengkap.pemain,
    classSize: lengkap.kelas.jumlahSiswa,
    durasiSoal: sesi.durasiSoal ?? null,
  };
}

/**
 * Ubah durasi per soal dari lobi, hanya sebelum permainan dimulai.
 * durasi: null (ikuti tiap soal) atau 5–300 detik. Nanti: PATCH /sesi/:id { durasiSoal }
 */
export async function setSessionDuration(sessionId, durasi) {
  const nilai = normalisasiDurasiSesi(durasi);
  if (!PAKAI_DUMMY) {
    await sbApi.ubahDurasi(sessionId, nilai);
    return;
  }
  ubahDb((db) => {
    const sesi = db.sesi.find((s) => s.id === sessionId);
    if (!sesi) throw new Error("Sesi tidak ditemukan.");
    if (sesi.status !== "siap") throw new Error("Durasi tidak bisa diubah setelah permainan dimulai.");
    sesi.durasiSoal = nilai;
  });
}

/**
 * Khusus demo: pura-pura satu siswa kelas ini scan QR dan gabung.
 * Nanti: aplikasi siswa memanggil POST /sesi/join lalu server emit `room:player-joined`.
 */
export function simulateStudentJoin(sessionId) {
  if (!PAKAI_DUMMY) return null; // siswa sungguhan gabung dari aplikasi Android
  return ubahDb((db) => {
    const sesi = db.sesi.find((s) => s.id === sessionId);
    if (!sesi || sesi.status === "selesai") return null;
    sesi.pemain = sesi.pemain || [];
    const sudah = new Set(sesi.pemain.map((p) => p.siswaId));
    const siswa = db.siswa.find((s) => s.kelasId === sesi.kelasId && !sudah.has(s.id));
    if (!siswa) return null;
    // di aplikasi Android siswa memilih maskot sendiri; di demo dipilihkan acak (usahakan tidak kembar)
    const maskot = pilihMaskotAcak(sesi.pemain.map((p) => p.maskot));
    sesi.pemain.push({ siswaId: siswa.id, nama: siswa.nama, maskot, joinedAt: new Date().toISOString() });
    return siswa;
  });
}

/** Mulai permainan. Nanti: socket `game:start` (status -> berjalan). */
export function startSession(sessionId) {
  // mode API: halaman game yang mengirim `game:start` setelah tersambung ke sesi
  if (!PAKAI_DUMMY) return;
  ubahDb((db) => {
    const sesi = db.sesi.find((s) => s.id === sessionId);
    if (sesi && sesi.status === "siap") {
      sesi.status = "berjalan";
      sesi.mulaiAt = new Date().toISOString();
    }
  });
}

/**
 * Simpan hasil akhir & tutup sesi supaya masuk ke Laporan dashboard.
 * rows: [{ id, name, score }] dari papan peringkat game. Nanti: socket `game:end`.
 */
export function finishSession(sessionId, rows) {
  // mode API: server yang mengunci hasil & menghitung pemenang (game:end)
  if (!PAKAI_DUMMY) return;
  ubahDb((db) => {
    const sesi = db.sesi.find((s) => s.id === sessionId);
    if (!sesi || sesi.status === "selesai") return;
    const peringkat = [...rows]
      .sort((a, b) => b.score - a.score)
      .map((r) => ({ siswaId: r.id, nama: r.name, maskot: r.maskot ?? null, benar: r.correct ?? null, skor: r.score }));
    sesi.status = "selesai";
    sesi.selesaiAt = new Date().toISOString();
    sesi.peringkat = peringkat;
    sesi.pemenang = peringkat[0] ? { nama: peringkat[0].nama, skor: peringkat[0].skor } : null;
    const kelas = db.kelas.find((k) => k.id === sesi.kelasId);
    tambahNotif(db, {
      judul: "Sesi selesai",
      deskripsi: `${NAMA_TEMPLATE[sesi.template] || sesi.template} kelas ${kelas?.nama || "-"} selesai. Pemenang: ${
        sesi.pemenang?.nama || "-"
      }.`,
      tipe: "sesi_selesai",
    });
  });
}

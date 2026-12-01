// Pembuat: Audy. Service & data dummy smartboard sebelum integrasi REST/socket dari docs/API.md.

const STORAGE_KEY = "asalink_sb_connection";
const CONNECTION_EVENT = "sb:connection-change";
const PAIRING_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const CLASSES = [
  { id: "cls-1", name: "XI IPA 2", students: 28 },
  { id: "cls-2", name: "XI IPA 1", students: 30 },
  { id: "cls-3", name: "X IPA 3", students: 26 },
];

export const TEMPLATE_ROUTES = {
  "Speed Clash": "speed-clash",
  "Territory Grid": "territory-grid",
  "Coin Wager": "coin-wager",
};

const DUMMY_SESSIONS = [
  {
    id: "SES-2401",
    title: "Klasifikasi Makhluk Hidup",
    className: "XI IPA 2",
    subject: "Biologi",
    template: "Speed Clash",
    status: "Siap",
    questionsCount: 4,
    studentsCount: 28,
  },
  {
    id: "SES-2402",
    title: "Hukum Newton & Gerak",
    className: "XI IPA 1",
    subject: "Fisika",
    template: "Territory Grid",
    status: "Aktif",
    questionsCount: 4,
    studentsCount: 30,
  },
  {
    id: "SES-2403",
    title: "Persamaan Eksponen",
    className: "X IPA 3",
    subject: "Matematika",
    template: "Coin Wager",
    status: "Siap",
    questionsCount: 3,
    studentsCount: 26,
  },
  {
    id: "SES-2398",
    title: "Struktur Sel Tumbuhan",
    className: "XI IPA 2",
    subject: "Biologi",
    template: "Speed Clash",
    status: "Selesai",
    questionsCount: 10,
    studentsCount: 28,
    playedAt: "Kemarin · 09:30",
    winner: "Tim Aster",
    topScore: 3240,
  },
  {
    id: "SES-2395",
    title: "Usaha dan Energi",
    className: "XI IPA 1",
    subject: "Fisika",
    template: "Territory Grid",
    status: "Selesai",
    questionsCount: 12,
    studentsCount: 30,
    playedAt: "2 hari lalu · 13:15",
    winner: "Tim Ungu",
    topScore: 15,
  },
];

const DEFAULT_QUESTIONS = [
  {
    id: "q-1",
    question: "Hewan berikut yang termasuk vertebrata berdarah dingin dan mengalami metamorfosis adalah...",
    duration: 25,
    options: [
      { key: "A", text: "Ikan mas" },
      { key: "B", text: "Katak hijau" },
      { key: "C", text: "Burung pipit" },
      { key: "D", text: "Kuda laut" },
    ],
    answer: "B",
    explanation: "Katak hijau adalah amfibi yang poikiloterm (berdarah dingin) dan bermetamorfosis dari berudu.",
  },
  {
    id: "q-2",
    question: "Tingkatan takson tumbuhan yang berada tepat di bawah famili adalah...",
    duration: 20,
    options: [
      { key: "A", text: "Ordo" },
      { key: "B", text: "Kelas" },
      { key: "C", text: "Genus" },
      { key: "D", text: "Spesies" },
    ],
    answer: "C",
    explanation: "Urutan takson dari atas: Kingdom - Divisi - Kelas - Ordo - Famili - Genus - Spesies.",
  },
  {
    id: "q-3",
    question: "Organel sel yang berfungsi sebagai tempat respirasi seluler dan penghasil ATP adalah...",
    duration: 20,
    options: [
      { key: "A", text: "Ribosom" },
      { key: "B", text: "Mitokondria" },
      { key: "C", text: "Lisosom" },
      { key: "D", text: "Badan Golgi" },
    ],
    answer: "B",
    explanation: "Mitokondria memecah glukosa untuk menghasilkan energi kimia dalam bentuk ATP.",
  },
  {
    id: "q-4",
    question: "Penulisan nama ilmiah padi yang sesuai kaidah binomial nomenklatur adalah...",
    duration: 20,
    options: [
      { key: "A", text: "oryza sativa" },
      { key: "B", text: "Oryza Sativa" },
      { key: "C", text: "Oryza sativa" },
      { key: "D", text: "ORYZA SATIVA" },
    ],
    answer: "C",
    explanation: "Kata pertama (genus) diawali huruf kapital dan kata kedua (penunjuk spesies) huruf kecil semua.",
  },
];

const QUESTIONS_BY_SESSION = {
  "SES-2402": [
    {
      id: "fis-1",
      question: "Sebuah benda tetap diam atau bergerak lurus beraturan jika resultan gaya sama dengan nol. Pernyataan ini merupakan...",
      duration: 25,
      options: [
        { key: "A", text: "Hukum I Newton" },
        { key: "B", text: "Hukum II Newton" },
        { key: "C", text: "Hukum III Newton" },
        { key: "D", text: "Hukum Kekekalan Momentum" },
      ],
      answer: "A",
      explanation: "Hukum I Newton dikenal sebagai hukum kelembaman (inersia) saat ΣF = 0.",
    },
    {
      id: "fis-2",
      question: "Benda bermassa 4 kg dikenai gaya total 20 N. Percepatan yang dialami benda adalah...",
      duration: 25,
      options: [
        { key: "A", text: "2 m/s²" },
        { key: "B", text: "5 m/s²" },
        { key: "C", text: "16 m/s²" },
        { key: "D", text: "80 m/s²" },
      ],
      answer: "B",
      explanation: "Berdasarkan Hukum II Newton: a = F / m = 20 / 4 = 5 m/s².",
    },
    {
      id: "fis-3",
      question: "Saat mendayung perahu ke belakang, perahu terdorong ke depan. Peristiwa ini menunjukkan...",
      duration: 20,
      options: [
        { key: "A", text: "Gaya gesek statis" },
        { key: "B", text: "Hukum Gravitasi" },
        { key: "C", text: "Hukum I Newton" },
        { key: "D", text: "Hukum III Newton" },
      ],
      answer: "D",
      explanation: "Pasangan gaya aksi-reaksi sama besar dan berlawanan arah (Hukum III Newton).",
    },
    {
      id: "fis-4",
      question: "Satuan gaya dalam Sistem Internasional (SI) adalah...",
      duration: 15,
      options: [
        { key: "A", text: "Joule" },
        { key: "B", text: "Watt" },
        { key: "C", text: "Newton" },
        { key: "D", text: "Pascal" },
      ],
      answer: "C",
      explanation: "1 Newton setara dengan 1 kg·m/s².",
    },
  ],
  "SES-2403": [
    {
      id: "mat-1",
      question: "Nilai x yang memenuhi persamaan 2^(x+1) = 16 adalah...",
      duration: 25,
      options: [
        { key: "A", text: "2" },
        { key: "B", text: "3" },
        { key: "C", text: "4" },
        { key: "D", text: "5" },
      ],
      answer: "B",
      explanation: "16 = 2^4, sehingga x + 1 = 4 dan diperoleh x = 3.",
    },
    {
      id: "mat-2",
      question: "Hasil penyederhanaan dari (3^4 × 3^2) / 3^3 adalah...",
      duration: 20,
      options: [
        { key: "A", text: "3" },
        { key: "B", text: "9" },
        { key: "C", text: "27" },
        { key: "D", text: "81" },
      ],
      answer: "C",
      explanation: "3^(4 + 2 - 3) = 3^3 = 27.",
    },
    {
      id: "mat-3",
      question: "Nilai dari 5^0 + 2^-1 adalah...",
      duration: 20,
      options: [
        { key: "A", text: "1/2" },
        { key: "B", text: "3/2" },
        { key: "C", text: "5/2" },
        { key: "D", text: "6" },
      ],
      answer: "B",
      explanation: "5^0 = 1 dan 2^-1 = 1/2, sehingga 1 + 1/2 = 3/2.",
    },
  ],
};

export const dummyLeaderboard = [
  { id: "team-aster", name: "Tim Aster", score: 2840 },
  { id: "team-orion", name: "Tim Orion", score: 2610 },
  { id: "team-nova", name: "Tim Nova", score: 2450 },
  { id: "team-lyra", name: "Tim Lyra", score: 2180 },
];

function emitConnectionChange() {
  window.dispatchEvent(new Event(CONNECTION_EVENT));
}

export function subscribeConnectionChange(listener) {
  window.addEventListener(CONNECTION_EVENT, listener);
  return () => window.removeEventListener(CONNECTION_EVENT, listener);
}

export function generatePairingCode() {
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += PAIRING_CHARS[Math.floor(Math.random() * PAIRING_CHARS.length)];
  }
  return { code, expiresIn: 60 };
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
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(connection));
  emitConnectionChange();
}

export function clearSmartboardConnection() {
  window.sessionStorage.removeItem(STORAGE_KEY);
  emitConnectionChange();
}

export async function pairWithCode(rawCode) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) {
    throw new Error("Kode pairing harus 6 karakter huruf atau angka.");
  }

  const connection = {
    connected: true,
    mode: "pairing",
    roomCode: code,
    className: CLASSES[0].name,
  };
  setSmartboardConnection(connection);
  return connection;
}

export async function loginTeacherForSmartboard({ email, password }) {
  const cleanEmail = String(email || "").trim();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    throw new Error("Masukkan email guru yang valid.");
  }
  if (String(password || "").length < 6) {
    throw new Error("Kata sandi minimal 6 karakter.");
  }

  const connection = {
    connected: true,
    mode: "teacher",
    teacherEmail: cleanEmail,
    className: CLASSES[0].name,
  };
  setSmartboardConnection(connection);
  return connection;
}

export function getSmartboardDashboardData() {
  const connection = getSmartboardConnection();
  const activeClass = connection?.className || CLASSES[0].name;
  const readySessions = DUMMY_SESSIONS.filter((item) => item.status !== "Selesai");
  const historySessions = DUMMY_SESSIONS.filter((item) => item.status === "Selesai");

  return {
    activeClass,
    classes: CLASSES,
    readySessions,
    historySessions,
  };
}

export function getSessionData(sessionId) {
  const session =
    DUMMY_SESSIONS.find((item) => item.id === sessionId) || {
      id: sessionId || "SES-DEMO",
      title: "Sesi Kuis Kelas",
      className: "XI IPA 2",
      subject: "Umum",
      template: "Speed Clash",
      status: "Aktif",
      questionsCount: DEFAULT_QUESTIONS.length,
      studentsCount: 28,
    };

  const questions = QUESTIONS_BY_SESSION[session.id] || DEFAULT_QUESTIONS;
  const leaderboard = dummyLeaderboard.map((row) => ({ ...row }));

  return { session, questions, leaderboard };
}

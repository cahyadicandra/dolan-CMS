// Ikon garis 24x24 (stroke currentColor) untuk tombol aksi dashboard, senada dengan ikon sidebar.
const PATH_IKON = {
  hasil: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  edit: (
    <>
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
      <path d="m13.5 6.5 4 4" />
    </>
  ),
  terbit: <path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />,
  tutup: (
    <>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </>
  ),
  hapus: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  kiri: <path d="m15 6-6 6 6 6" />,
  kanan: <path d="m9 6 6 6-6 6" />,
  simpan: <path d="M5 12.5 10 17 19 7" />,
  keluar: <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h11" />,
  batal: <path d="M6 6l12 12M18 6 6 18" />,
};

export default function Ikon({ nama, ukuran = 17 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={ukuran}
      height={ukuran}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATH_IKON[nama]}
    </svg>
  );
}

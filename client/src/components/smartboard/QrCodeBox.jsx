// Pembuat: Audy. Komponen SVG QR Code otomatis untuk pairing smartboard.
import { useMemo } from "react";
import { generateQrMatrix } from "./qrEncoder";

export default function QrCodeBox({ value, label = "QR code pairing smartboard", ukuran = 230 }) {
  const matrix = useMemo(() => generateQrMatrix(value), [value]);
  const quietZone = 3;
  const totalSize = matrix.length + quietZone * 2;

  return (
    <div className="qr-frame" role="img" aria-label={label}>
      <svg
        viewBox={`0 0 ${totalSize} ${totalSize}`}
        width={ukuran}
        height={ukuran}
        shapeRendering="crispEdges"
      >
        <rect width={totalSize} height={totalSize} fill="#ffffff" />
        {matrix.map((row, r) =>
          row.map((isDark, c) =>
            isDark ? (
              <rect
                key={`${r}-${c}`}
                x={c + quietZone}
                y={r + quietZone}
                width="1"
                height="1"
                fill="#120f2b"
              />
            ) : null
          )
        )}
      </svg>
    </div>
  );
}

// Pembuat: Audy. Encoder QR Code ISO/IEC 18004 (Byte mode, ECC Level M, Versi 1-5) tanpa library eksternal.

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function polyMul(p, q) {
  const res = new Uint8Array(p.length + q.length - 1);
  for (let i = 0; i < p.length; i += 1) {
    for (let j = 0; j < q.length; j += 1) {
      res[i + j] ^= gfMul(p[i], q[j]);
    }
  }
  return res;
}

function rsGenerator(degree) {
  let g = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    g = polyMul(g, new Uint8Array([1, GF_EXP[i]]));
  }
  return g;
}

function rsComputeEc(data, ecCount) {
  const gen = rsGenerator(ecCount);
  const buf = new Uint8Array(data.length + ecCount);
  buf.set(data);
  for (let i = 0; i < data.length; i += 1) {
    const coef = buf[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j += 1) {
        buf[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return buf.slice(data.length);
}

// Versi 1-5 dengan Error Correction Level M (indikator bit = 00)
const VERSION_SPECS = [
  { version: 1, size: 21, dataCodewords: 16, ecPerBlock: 10, blocks: 1, align: [] },
  { version: 2, size: 25, dataCodewords: 28, ecPerBlock: 16, blocks: 1, align: [6, 18] },
  { version: 3, size: 29, dataCodewords: 44, ecPerBlock: 26, blocks: 1, align: [6, 22] },
  { version: 4, size: 33, dataCodewords: 64, ecPerBlock: 18, blocks: 2, align: [6, 26] },
  { version: 5, size: 37, dataCodewords: 86, ecPerBlock: 24, blocks: 2, align: [6, 30] },
];

function encodeBytePayload(text) {
  const bytes = new TextEncoder().encode(text);
  const spec = VERSION_SPECS.find((item) => bytes.length <= item.dataCodewords - 2);
  if (!spec) {
    throw new Error("Teks QR terlalu panjang (maksimal 84 byte).");
  }

  const bits = [];
  const pushBits = (value, length) => {
    for (let i = length - 1; i >= 0; i -= 1) {
      bits.push((value >> i) & 1);
    }
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8);
  for (const byte of bytes) pushBits(byte, 8);

  const maxBits = spec.dataCodewords * 8;
  const terminatorLen = Math.min(4, maxBits - bits.length);
  pushBits(0, terminatorLen);

  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let b = 0; b < 8; b += 1) val = (val << 1) | bits[i + b];
    codewords.push(val);
  }

  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (codewords.length < spec.dataCodewords) {
    codewords.push(padBytes[padIdx % 2]);
    padIdx += 1;
  }

  return { spec, codewords: new Uint8Array(codewords) };
}

function buildCodewordStream(spec, dataCodewords) {
  const blockLen = spec.dataCodewords / spec.blocks;
  const dataBlocks = [];
  const ecBlocks = [];

  for (let b = 0; b < spec.blocks; b += 1) {
    const slice = dataCodewords.slice(b * blockLen, (b + 1) * blockLen);
    dataBlocks.push(slice);
    ecBlocks.push(rsComputeEc(slice, spec.ecPerBlock));
  }

  const stream = [];
  for (let i = 0; i < blockLen; i += 1) {
    for (let b = 0; b < spec.blocks; b += 1) stream.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ecPerBlock; i += 1) {
    for (let b = 0; b < spec.blocks; b += 1) stream.push(ecBlocks[b][i]);
  }
  return stream;
}

function createMatrix(size) {
  return Array.from({ length: size }, () => new Int8Array(size)); // 0 empty, 1 dark, -1 light
}

function placeFinder(modules, reserved, row, col) {
  const size = modules.length;
  for (let dr = -1; dr <= 7; dr += 1) {
    for (let dc = -1; dc <= 7; dc += 1) {
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r >= size || c < 0 || c >= size) continue;
      const isBorder = dr === -1 || dr === 7 || dc === -1 || dc === 7;
      const isDark =
        !isBorder &&
        (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
      modules[r][c] = isDark ? 1 : -1;
      reserved[r][c] = 1;
    }
  }
}

function placeAlignment(modules, reserved, centerRow, centerCol) {
  for (let dr = -2; dr <= 2; dr += 1) {
    for (let dc = -2; dc <= 2; dc += 1) {
      const r = centerRow + dr;
      const c = centerCol + dc;
      if (reserved[r][c]) continue;
      const isDark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
      modules[r][c] = isDark ? 1 : -1;
      reserved[r][c] = 1;
    }
  }
}

function buildBaseMatrix(spec) {
  const { size, align } = spec;
  const modules = createMatrix(size);
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));

  placeFinder(modules, reserved, 0, 0);
  placeFinder(modules, reserved, 0, size - 7);
  placeFinder(modules, reserved, size - 7, 0);

  for (const r of align) {
    for (const c of align) {
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) {
        continue;
      }
      placeAlignment(modules, reserved, r, c);
    }
  }

  for (let i = 8; i < size - 8; i += 1) {
    const val = i % 2 === 0 ? 1 : -1;
    if (!reserved[6][i]) {
      modules[6][i] = val;
      reserved[6][i] = 1;
    }
    if (!reserved[i][6]) {
      modules[i][6] = val;
      reserved[i][6] = 1;
    }
  }

  modules[size - 8][8] = 1;
  reserved[size - 8][8] = 1;

  for (let i = 0; i < 9; i += 1) {
    if (i < size) reserved[8][i] = 1;
    if (i < size) reserved[i][8] = 1;
  }
  for (let i = 0; i < 8; i += 1) {
    reserved[8][size - 1 - i] = 1;
    reserved[size - 1 - i][8] = 1;
  }

  return { modules, reserved };
}

function formatBitsForMask(mask) {
  const data = mask; // ECC M = 00 -> (00 << 3) | mask
  let rem = data << 10;
  for (let i = 14; i >= 10; i -= 1) {
    if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function applyFormatInfo(modules, mask) {
  const size = modules.length;
  const bits = formatBitsForMask(mask);
  const bitAt = (indexFromLsb) => (((bits >> indexFromLsb) & 1) ? 1 : -1);

  // Salinan 1 (pojok kiri atas: bit 14 di (8,0) sampai bit 0 di (0,8))
  for (let i = 0; i <= 5; i += 1) {
    modules[8][i] = bitAt(14 - i);
  }
  modules[8][7] = bitAt(8);
  modules[8][8] = bitAt(7);
  modules[7][8] = bitAt(6);
  for (let i = 0; i <= 5; i += 1) {
    modules[5 - i][8] = bitAt(5 - i);
  }

  // Salinan 2 (bawah kiri: bit 14..8, kanan atas: bit 7..0)
  for (let i = 0; i <= 6; i += 1) {
    modules[size - 1 - i][8] = bitAt(14 - i);
  }
  for (let i = 0; i <= 7; i += 1) {
    modules[8][size - 8 + i] = bitAt(7 - i);
  }
}

const MASK_FNS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function placeDataBits(baseModules, reserved, stream, maskIndex) {
  const size = baseModules.length;
  const modules = baseModules.map((row) => Int8Array.from(row));
  const maskFn = MASK_FNS[maskIndex];
  let bitIdx = 0;
  const totalBits = stream.length * 8;

  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1;
    const upward = ((size - 1 - col) >> 1) % 2 === 0;
    for (let step = 0; step < size; step += 1) {
      const row = upward ? size - 1 - step : step;
      for (const c of [col, col - 1]) {
        if (reserved[row][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (stream[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
          bitIdx += 1;
        }
        if (maskFn(row, c)) bit ^= 1;
        modules[row][c] = bit ? 1 : -1;
      }
    }
  }

  applyFormatInfo(modules, maskIndex);
  return modules;
}

function penaltyScore(modules) {
  const size = modules.length;
  let score = 0;

  for (let r = 0; r < size; r += 1) {
    let runColor = modules[r][0];
    let runLen = 1;
    for (let c = 1; c < size; c += 1) {
      if (modules[r][c] === runColor) {
        runLen += 1;
      } else {
        if (runLen >= 5) score += runLen - 2;
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += runLen - 2;
  }

  for (let c = 0; c < size; c += 1) {
    let runColor = modules[0][c];
    let runLen = 1;
    for (let r = 1; r < size; r += 1) {
      if (modules[r][c] === runColor) {
        runLen += 1;
      } else {
        if (runLen >= 5) score += runLen - 2;
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += runLen - 2;
  }

  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const sum = modules[r][c] + modules[r][c + 1] + modules[r + 1][c] + modules[r + 1][c + 1];
      if (Math.abs(sum) === 4) score += 3;
    }
  }

  return score;
}

export function generateQrMatrix(text) {
  const { spec, codewords } = encodeBytePayload(text);
  const stream = buildCodewordStream(spec, codewords);
  const { modules: base, reserved } = buildBaseMatrix(spec);

  let bestMatrix = null;
  let bestScore = Infinity;

  for (let mask = 0; mask < 8; mask += 1) {
    const candidate = placeDataBits(base, reserved, stream, mask);
    const score = penaltyScore(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestMatrix = candidate;
    }
  }

  return Array.from(bestMatrix, (row) => Array.from(row, (cell) => cell === 1));
}

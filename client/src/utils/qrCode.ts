export interface QrMatrixResult {
  version: number;
  size: number;
  modules: boolean[][];
  payload: string;
}

interface QrVersionSpec {
  version: number;
  size: number;
  dataCodewords: number;
  eccCodewords: number;
  maxBytePayload: number;
  alignmentCenters: number[];
}

// ISO/IEC 18004 Versions 1-4, Error Correction Level L (single Reed-Solomon block)
const VERSION_SPECS: readonly QrVersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 19, eccCodewords: 7, maxBytePayload: 17, alignmentCenters: [] },
  {
    version: 2,
    size: 25,
    dataCodewords: 34,
    eccCodewords: 10,
    maxBytePayload: 32,
    alignmentCenters: [6, 18],
  },
  {
    version: 3,
    size: 29,
    dataCodewords: 55,
    eccCodewords: 15,
    maxBytePayload: 53,
    alignmentCenters: [6, 22],
  },
  {
    version: 4,
    size: 33,
    dataCodewords: 80,
    eccCodewords: 20,
    maxBytePayload: 78,
    alignmentCenters: [6, 26],
  },
];

const BOOKING_ID_PATTERN = /^[A-Za-z0-9_-]{3,64}$/;
const GF_EXP = new Uint8Array(255);
const GF_LOG = new Uint8Array(256);

(() => {
  let value = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = value;
    GF_LOG[value] = i;
    value <<= 1;
    if (value & 0x100) {
      value ^= 0x11d;
    }
  }
})();

export function gfMultiply(a: number, b: number): number {
  if (a === 0 || b === 0) {
    return 0;
  }
  return GF_EXP[(GF_LOG[a]! + GF_LOG[b]!) % 255]!;
}

export function buildRsGeneratorPoly(eccCount: number): number[] {
  let poly = [1];
  for (let i = 0; i < eccCount; i++) {
    const root = GF_EXP[i]!;
    const next = new Array<number>(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j]! ^= poly[j]!;
      next[j + 1]! ^= gfMultiply(poly[j]!, root);
    }
    poly = next;
  }
  return poly;
}

export function computeRsEcc(data: number[], eccCount: number): number[] {
  const generator = buildRsGeneratorPoly(eccCount);
  const buffer = [...data, ...new Array<number>(eccCount).fill(0)];

  for (let i = 0; i < data.length; i++) {
    const factor = buffer[i]!;
    if (factor === 0) {
      continue;
    }
    for (let j = 0; j < generator.length; j++) {
      buffer[i + j]! ^= gfMultiply(generator[j]!, factor);
    }
  }

  return buffer.slice(data.length);
}

/**
 * Computes the 15-bit BCH format integer for Error Correction Level L (`01`)
 * and mask pattern `0..7` per ISO/IEC 18004 Section 6.9.
 */
export function computeFormatBitsLevelL(maskPattern: number): number {
  const rawFive = (0b01 << 3) | (maskPattern & 0b111);
  let rem = rawFive << 10;
  const poly = 0x537;

  for (let bit = 14; bit >= 10; bit--) {
    if ((rem >> bit) & 1) {
      rem ^= poly << (bit - 10);
    }
  }

  return ((rawFive << 10) | rem) ^ 0x5412;
}

function encodeDataCodewords(bytes: Uint8Array, dataCodewords: number): number[] {
  const bits: number[] = [];
  const pushBits = (val: number, bitCount: number) => {
    for (let i = bitCount - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };

  // Byte mode indicator (0100) + 8-bit length (valid for Versions 1..9)
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const byte of bytes) {
    pushBits(byte, 8);
  }

  const maxBits = dataCodewords * 8;
  const terminatorLen = Math.min(4, maxBits - bits.length);
  pushBits(0, terminatorLen);

  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) {
      byte = (byte << 1) | (bits[i + j] ?? 0);
    }
    codewords.push(byte);
  }

  let padToggle = true;
  while (codewords.length < dataCodewords) {
    codewords.push(padToggle ? 0xec : 0x11);
    padToggle = !padToggle;
  }

  return codewords;
}

function createBaseMatrix(spec: QrVersionSpec): {
  modules: boolean[][];
  isFunction: boolean[][];
} {
  const { size, alignmentCenters } = spec;
  const modules = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const isFunction = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));

  const setFunctionModule = (row: number, col: number, dark: boolean) => {
    modules[row]![col] = dark;
    isFunction[row]![col] = true;
  };

  const drawFinderWithSeparator = (topRow: number, leftCol: number) => {
    for (let dy = -1; dy <= 7; dy++) {
      for (let dx = -1; dx <= 7; dx++) {
        const r = topRow + dy;
        const c = leftCol + dx;
        if (r < 0 || r >= size || c < 0 || c >= size) {
          continue;
        }
        const dist = Math.max(Math.abs(dy - 3), Math.abs(dx - 3));
        const dark = dist !== 2 && dist !== 4;
        setFunctionModule(r, c, dark);
      }
    }
  };

  drawFinderWithSeparator(0, 0);
  drawFinderWithSeparator(0, size - 7);
  drawFinderWithSeparator(size - 7, 0);

  // Alignment patterns
  for (const centerRow of alignmentCenters) {
    for (const centerCol of alignmentCenters) {
      const overlapsTopLeft = centerRow <= 8 && centerCol <= 8;
      const overlapsTopRight = centerRow <= 8 && centerCol >= size - 8;
      const overlapsBottomLeft = centerRow >= size - 8 && centerCol <= 8;
      if (overlapsTopLeft || overlapsTopRight || overlapsBottomLeft) {
        continue;
      }

      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const dist = Math.max(Math.abs(dy), Math.abs(dx));
          setFunctionModule(centerRow + dy, centerCol + dx, dist !== 1);
        }
      }
    }
  }

  // Timing strips
  for (let i = 8; i < size - 8; i++) {
    const dark = i % 2 === 0;
    setFunctionModule(6, i, dark);
    setFunctionModule(i, 6, dark);
  }

  // Always-dark module next to bottom-left finder
  setFunctionModule(size - 8, 8, true);

  // Reserve format information cells before data placement
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      isFunction[8]![i] = true;
      isFunction[i]![8] = true;
    }
  }
  for (let i = 0; i < 8; i++) {
    isFunction[8]![size - 1 - i] = true;
    if (i < 7) {
      isFunction[size - 1 - i]![8] = true;
    }
  }

  return { modules, isFunction };
}

function placeDataBits(
  modules: boolean[][],
  isFunction: boolean[][],
  allCodewords: number[],
): void {
  const size = modules.length;
  const totalBits = allCodewords.length * 8;
  let bitIndex = 0;
  let upward = true;

  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) {
      rightCol = 5;
    }

    for (let step = 0; step < size; step++) {
      const row = upward ? size - 1 - step : step;
      for (let offset = 0; offset < 2; offset++) {
        const col = rightCol - offset;
        if (isFunction[row]![col]) {
          continue;
        }
        let bit = false;
        if (bitIndex < totalBits) {
          const cw = allCodewords[bitIndex >> 3]!;
          bit = ((cw >> (7 - (bitIndex & 7))) & 1) === 1;
          bitIndex++;
        }
        modules[row]![col] = bit;
      }
    }
    upward = !upward;
  }
}

function shouldFlipMask(maskPattern: number, row: number, col: number): boolean {
  switch (maskPattern) {
    case 0:
      return (row + col) % 2 === 0;
    case 1:
      return row % 2 === 0;
    case 2:
      return col % 3 === 0;
    case 3:
      return (row + col) % 3 === 0;
    case 4:
      return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5:
      return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6:
      return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    case 7:
    default:
      return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
  }
}

function applyMaskAndFormat(
  baseModules: boolean[][],
  isFunction: boolean[][],
  maskPattern: number,
): boolean[][] {
  const size = baseModules.length;
  const result = baseModules.map((row, r) =>
    row.map((val, c) => (isFunction[r]![c] ? val : val !== shouldFlipMask(maskPattern, r, c))),
  );

  const formatBits = computeFormatBitsLevelL(maskPattern);
  const bitAt = (idx: number) => ((formatBits >> idx) & 1) === 1;

  // Copy 1 (around top-left finder)
  for (let i = 0; i <= 5; i++) {
    result[8]![i] = bitAt(14 - i);
  }
  result[8]![7] = bitAt(8);
  result[8]![8] = bitAt(7);
  result[7]![8] = bitAt(6);
  for (let i = 0; i <= 5; i++) {
    result[5 - i]![8] = bitAt(5 - i);
  }

  // Copy 2 (split between bottom-left and top-right)
  for (let i = 0; i < 7; i++) {
    result[size - 1 - i]![8] = bitAt(14 - i);
  }
  for (let i = 0; i < 8; i++) {
    result[8]![size - 8 + i] = bitAt(7 - i);
  }

  return result;
}

function computePenaltyScore(matrix: boolean[][]): number {
  const size = matrix.length;
  let score = 0;

  // N1: 5+ adjacent same-color modules in rows and columns
  for (let r = 0; r < size; r++) {
    let runColor = matrix[r]![0]!;
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (matrix[r]![c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) {
          score += 3 + (runLen - 5);
        }
        runColor = matrix[r]![c]!;
        runLen = 1;
      }
    }
    if (runLen >= 5) {
      score += 3 + (runLen - 5);
    }
  }

  for (let c = 0; c < size; c++) {
    let runColor = matrix[0]![c]!;
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (matrix[r]![c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) {
          score += 3 + (runLen - 5);
        }
        runColor = matrix[r]![c]!;
        runLen = 1;
      }
    }
    if (runLen >= 5) {
      score += 3 + (runLen - 5);
    }
  }

  // N2: 2x2 uniform blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const color = matrix[r]![c];
      if (
        matrix[r]![c + 1] === color &&
        matrix[r + 1]![c] === color &&
        matrix[r + 1]![c + 1] === color
      ) {
        score += 3;
      }
    }
  }

  // N4: dark ratio deviation from 50%
  let darkCount = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r]![c]) {
        darkCount++;
      }
    }
  }
  const percent = (darkCount * 100) / (size * size);
  const k = Math.floor(Math.abs(percent - 50) / 5);
  score += k * 10;

  return score;
}

export function encodeQrMatrix(payload: string): QrMatrixResult | null {
  const trimmed = payload.trim();
  if (!trimmed) {
    return null;
  }

  const bytes = new TextEncoder().encode(trimmed);
  const spec = VERSION_SPECS.find((candidate) => bytes.length <= candidate.maxBytePayload);
  if (!spec) {
    return null;
  }

  const data = encodeDataCodewords(bytes, spec.dataCodewords);
  const ecc = computeRsEcc(data, spec.eccCodewords);
  const allCodewords = [...data, ...ecc];

  const { modules, isFunction } = createBaseMatrix(spec);
  placeDataBits(modules, isFunction, allCodewords);

  let bestMatrix: boolean[][] | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (let mask = 0; mask < 8; mask++) {
    const masked = applyMaskAndFormat(modules, isFunction, mask);
    const penalty = computePenaltyScore(masked);
    if (penalty < bestScore) {
      bestScore = penalty;
      bestMatrix = masked;
    }
  }

  if (!bestMatrix) {
    return null;
  }

  return {
    version: spec.version,
    size: spec.size,
    modules: bestMatrix,
    payload: trimmed,
  };
}

export function isValidBookingReference(bookingId: string | undefined | null): bookingId is string {
  if (typeof bookingId !== 'string') {
    return false;
  }
  return BOOKING_ID_PATTERN.test(bookingId.trim());
}

export function buildVerifiedBookingQr(bookingId: string | undefined | null): QrMatrixResult | null {
  if (!isValidBookingReference(bookingId)) {
    return null;
  }
  const normalizedId = bookingId.trim();
  return encodeQrMatrix(`stagepass:booking:${normalizedId}`);
}

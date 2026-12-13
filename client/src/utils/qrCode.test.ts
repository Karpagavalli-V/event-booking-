import { describe, expect, it } from 'vitest';
import {
  buildVerifiedBookingQr,
  computeFormatBitsLevelL,
  computeRsEcc,
  encodeQrMatrix,
  gfMultiply,
  isValidBookingReference,
} from './qrCode';

function evaluateGfPoly(coeffs: number[], x: number): number {
  let acc = 0;
  for (const coeff of coeffs) {
    acc = gfMultiply(acc, x) ^ coeff;
  }
  return acc;
}

describe('qrCode ISO/IEC 18004 encoder and validator', () => {
  it('produces valid ISO 18004 BCH(15,5) format bits for ECC level L', () => {
    // Reference ISO/IEC 18004 Table C.1 Level L + Mask 0 => 111011111000100 (0x77C4)
    expect(computeFormatBitsLevelL(0)).toBe(0x77c4);
    expect(computeFormatBitsLevelL(1)).toBe(0x72f3);
  });

  it('produces Reed-Solomon ECC bytes whose GF(256) syndromes are zero at all generator roots', () => {
    const sampleData = Array.from({ length: 34 }, (_, idx) => (idx * 17 + 5) & 0xff);
    const eccCount = 10;
    const ecc = computeRsEcc(sampleData, eccCount);
    const codeword = [...sampleData, ...ecc];

    let root = 1;
    for (let k = 0; k < eccCount; k++) {
      expect(evaluateGfPoly(codeword, root)).toBe(0);
      root = gfMultiply(root, 2);
    }
  });

  it('encodes finder patterns, timing strips, dark module, and alignment patterns accurately', () => {
    // Fits Version 2 (25x25, 18..32 bytes)
    const v2 = encodeQrMatrix('stagepass:booking:bkg-990123');
    expect(v2).not.toBeNull();
    expect(v2!.version).toBe(2);
    expect(v2!.size).toBe(25);

    const m = v2!.modules;
    // Top-left finder center (3,3) dark, inner ring light, outer border dark
    expect(m[3]![3]).toBe(true);
    expect(m[1]![1]).toBe(false);
    expect(m[0]![0]).toBe(true);
    // Separator cell outside top-left finder
    expect(m[7]![0]).toBe(false);
    // Always-dark module at row size - 8, col 8
    expect(m[25 - 8]![8]).toBe(true);
    // Alignment center for Version 2 at (18, 18): dark center, light ring, dark outer
    expect(m[18]![18]).toBe(true);
    expect(m[17]![18]).toBe(false);
    expect(m[16]![16]).toBe(true);
    // Timing strip alternating at row 6
    expect(m[6]![8]).toBe(true);
    expect(m[6]![9]).toBe(false);
  });

  it('validates booking references strictly and rejects empty, unsafe, or oversized payloads without fabricating QR matrices', () => {
    expect(isValidBookingReference('676a9b2c1d2e3f4a5b6c7d8e')).toBe(true);
    expect(isValidBookingReference('bkg-99')).toBe(true);
    expect(isValidBookingReference('')).toBe(false);
    expect(isValidBookingReference('  ')).toBe(false);
    expect(isValidBookingReference('ab')).toBe(false);
    expect(isValidBookingReference('invalid spaces!')).toBe(false);

    expect(buildVerifiedBookingQr(null)).toBeNull();
    expect(buildVerifiedBookingQr('')).toBeNull();
    expect(buildVerifiedBookingQr('javascript:alert(1)')).toBeNull();

    const realId = '676a9b2c1d2e3f4a5b6c7d8e';
    const verified = buildVerifiedBookingQr(realId);
    expect(verified).not.toBeNull();
    expect(verified!.payload).toBe(`stagepass:booking:${realId}`);
    expect(verified!.version).toBe(3);

    expect(encodeQrMatrix('')).toBeNull();
    expect(encodeQrMatrix('X'.repeat(120))).toBeNull();
  });

  it('decodes full ISO/IEC 18004 format bits, zigzag bitstream, and RS codewords round-trip across Versions 1-4', () => {
    const versionConfigs = [
      { version: 1, dataCount: 19, eccCount: 7, align: [] as number[], payload: 'SP:bkg-1' },
      { version: 2, dataCount: 34, eccCount: 10, align: [6, 18], payload: 'stagepass:booking:bkg-2233' },
      {
        version: 3,
        dataCount: 55,
        eccCount: 15,
        align: [6, 22],
        payload: 'stagepass:booking:676a9b2c1d2e3f4a5b6c7d8e',
      },
      {
        version: 4,
        dataCount: 80,
        eccCount: 20,
        align: [6, 26],
        payload: 'stagepass:booking:676a9b2c1d2e3f4a5b6c7d8e-verified-pass-check-01',
      },
    ];

    const flipMask = (mask: number, r: number, c: number) => {
      switch (mask) {
        case 0:
          return (r + c) % 2 === 0;
        case 1:
          return r % 2 === 0;
        case 2:
          return c % 3 === 0;
        case 3:
          return (r + c) % 3 === 0;
        case 4:
          return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
        case 5:
          return ((r * c) % 2) + ((r * c) % 3) === 0;
        case 6:
          return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
        default:
          return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      }
    };

    for (const cfg of versionConfigs) {
      const qr = encodeQrMatrix(cfg.payload);
      expect(qr).not.toBeNull();
      expect(qr!.version).toBe(cfg.version);

      const m = qr!.modules;
      const size = qr!.size;

      // Read both format copies
      let fmt1 = 0;
      for (let i = 0; i <= 5; i++) fmt1 = (fmt1 << 1) | (m[8]![i] ? 1 : 0);
      fmt1 = (fmt1 << 1) | (m[8]![7] ? 1 : 0);
      fmt1 = (fmt1 << 1) | (m[8]![8] ? 1 : 0);
      fmt1 = (fmt1 << 1) | (m[7]![8] ? 1 : 0);
      for (let i = 5; i >= 0; i--) fmt1 = (fmt1 << 1) | (m[i]![8] ? 1 : 0);

      let fmt2 = 0;
      for (let i = 0; i < 7; i++) fmt2 = (fmt2 << 1) | (m[size - 1 - i]![8] ? 1 : 0);
      for (let i = 0; i < 8; i++) fmt2 = (fmt2 << 1) | (m[8]![size - 8 + i] ? 1 : 0);

      expect(fmt1).toBe(fmt2);
      const unmaskedFmt = fmt1 ^ 0x5412;
      expect((unmaskedFmt >> 13) & 0b11).toBe(0b01); // ECC Level L
      const maskPattern = (unmaskedFmt >> 10) & 0b111;

      const isFunc = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
      const markRect = (r0: number, c0: number, h: number, w: number) => {
        for (let r = Math.max(0, r0); r < Math.min(size, r0 + h); r++) {
          for (let c = Math.max(0, c0); c < Math.min(size, c0 + w); c++) {
            isFunc[r]![c] = true;
          }
        }
      };
      markRect(0, 0, 9, 9);
      markRect(0, size - 8, 9, 8);
      markRect(size - 8, 0, 8, 9);
      for (let i = 8; i < size - 8; i++) {
        isFunc[6]![i] = true;
        isFunc[i]![6] = true;
      }
      for (const r of cfg.align) {
        for (const c of cfg.align) {
          if ((r <= 8 && c <= 8) || (r <= 8 && c >= size - 8) || (r >= size - 8 && c <= 8)) {
            continue;
          }
          markRect(r - 2, c - 2, 5, 5);
        }
      }

      const bits: number[] = [];
      let upward = true;
      for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
        if (rightCol === 6) rightCol = 5;
        for (let step = 0; step < size; step++) {
          const row = upward ? size - 1 - step : step;
          for (let offset = 0; offset < 2; offset++) {
            const col = rightCol - offset;
            if (!isFunc[row]![col]) {
              const bit = m[row]![col]! !== flipMask(maskPattern, row, col);
              bits.push(bit ? 1 : 0);
            }
          }
        }
        upward = !upward;
      }

      const totalCodewords = cfg.dataCount + cfg.eccCount;
      const codewords: number[] = [];
      for (let i = 0; i < totalCodewords; i++) {
        let cw = 0;
        for (let b = 0; b < 8; b++) cw = (cw << 1) | bits[i * 8 + b]!;
        codewords.push(cw);
      }

      // Check Reed-Solomon zero syndrome across all generator roots
      let root = 1;
      for (let k = 0; k < cfg.eccCount; k++) {
        expect(evaluateGfPoly(codewords, root)).toBe(0);
        root = gfMultiply(root, 2);
      }

      const dataBits = bits.slice(0, cfg.dataCount * 8);
      const readVal = (start: number, len: number) =>
        dataBits.slice(start, start + len).reduce((acc, bit) => (acc << 1) | bit, 0);

      expect(readVal(0, 4)).toBe(0b0100); // Byte mode
      const byteLen = readVal(4, 8);
      const decodedBytes = Uint8Array.from({ length: byteLen }, (_, i) =>
        readVal(12 + i * 8, 8),
      );
      expect(new TextDecoder().decode(decodedBytes)).toBe(cfg.payload);
    }
  });
});

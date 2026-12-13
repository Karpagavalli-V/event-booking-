import { useMemo } from 'react';
import { buildVerifiedBookingQr } from '../../utils/qrCode';

interface TicketQrCodeProps {
  bookingId: string | null | undefined;
  sizePx?: number;
}

/**
 * Renders a scannable ISO/IEC 18004 QR SVG ONLY when `bookingId` passes
 * strict booking-reference validation and QR encoding succeeds.
 */
export function TicketQrCode({ bookingId, sizePx = 112 }: TicketQrCodeProps) {
  const qrResult = useMemo(() => buildVerifiedBookingQr(bookingId), [bookingId]);

  if (!qrResult) {
    return null;
  }

  // ISO/IEC 18004 Section 6.3.10 requires a 4-module quiet zone on all edges.
  const quietZone = 4;
  const viewBoxSize = qrResult.size + quietZone * 2;

  return (
    <div className="inline-flex max-w-full shrink-0 flex-col items-center rounded-xl border border-white/15 bg-white p-2 shadow-lg">
      <svg
        role="img"
        aria-label={`Verified QR pass for booking ${bookingId?.trim()}`}
        width={sizePx}
        height={sizePx}
        viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
        shapeRendering="crispEdges"
        className="block h-auto max-w-full"
      >
        <rect width={viewBoxSize} height={viewBoxSize} fill="#ffffff" />
        {qrResult.modules.map((row, r) =>
          row.map((isDark, c) =>
            isDark ? (
              <rect
                key={`${r}-${c}`}
                x={c + quietZone}
                y={r + quietZone}
                width={1}
                height={1}
                fill="#09090d"
              />
            ) : null,
          ),
        )}
      </svg>
    </div>
  );
}

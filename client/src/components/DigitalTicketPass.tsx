import { formatDateTime, formatInr, formatVenueWithCity } from '../utils/format';
import { MOTION_VARIANTS } from '../utils/motion';
import { isValidBookingReference } from '../utils/qrCode';
import { Badge } from './ui/Badge';
import { CalendarIcon, CheckCircleIcon, MapPinIcon, TicketIcon } from './ui/Icons';
import { TicketQrCode } from './ui/TicketQrCode';

export interface DigitalTicketDetails {
  bookingId?: string;
  eventName: string;
  eventCode: string;
  venue: string;
  city?: string;
  dateTime: string;
  tickets: number;
  totalPrice: number;
  status?: 'confirmed' | 'cancelled';
}

interface DigitalTicketPassProps {
  ticket: DigitalTicketDetails;
}

export function DigitalTicketPass({ ticket }: DigitalTicketPassProps) {
  const hasVerifiedReference = isValidBookingReference(ticket.bookingId);
  const statusLabel = ticket.status === 'cancelled' ? 'cancelled' : 'confirmed';

  return (
    <section
      aria-label={`Digital Ticket Pass for ${ticket.eventName}`}
      data-testid="digital-ticket-pass"
      className={`${MOTION_VARIANTS.ticketReveal} overflow-hidden rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-[#111c19] via-[#13141c] to-[#19121b] shadow-2xl shadow-black/50`}
    >
      {/* Top ticket header bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/35 px-4 py-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
            <TicketIcon className="h-3.5 w-3.5" />
          </span>
          <span className="truncate text-[11px] font-bold uppercase tracking-widest text-emerald-300">
            StagePass Digital Pass
          </span>
        </div>

        <Badge
          variant={statusLabel === 'confirmed' ? 'success' : 'neutral'}
          className="shrink-0 capitalize"
        >
          <CheckCircleIcon className="h-3 w-3" />
          {statusLabel}
        </Badge>
      </div>

      {/* Main two-compartment ticket body: left event/booking details + right dedicated QR stub */}
      <div
        className={`grid grid-cols-1 ${
          hasVerifiedReference ? 'sm:grid-cols-[minmax(0,1fr)_184px]' : ''
        }`}
      >
        <div
          data-testid="digital-ticket-details"
          className="min-w-0 space-y-3.5 p-4 sm:p-5"
        >
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
              {ticket.eventCode}
            </p>
            <h4 className="mt-1 break-words text-lg font-extrabold leading-snug tracking-tight text-white">
              {ticket.eventName}
            </h4>
          </div>

          <dl className="space-y-1.5 text-xs text-zinc-300">
            <div className="flex items-start gap-2">
              <CalendarIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
              <div className="min-w-0">
                <dt className="sr-only">Date and Time</dt>
                <dd className="break-words font-medium text-white">
                  {formatDateTime(ticket.dateTime)}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <MapPinIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              <div className="min-w-0">
                <dt className="sr-only">Venue</dt>
                <dd className="break-words font-medium text-zinc-200">
                  {formatVenueWithCity(ticket.venue, ticket.city)}
                </dd>
              </div>
            </div>
          </dl>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-white/10 pt-3 text-xs">
            <div className="min-w-0">
              <dt className="font-medium text-zinc-400">Tickets</dt>
              <dd className="mt-0.5 text-base font-extrabold tabular-nums text-white">
                {ticket.tickets}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="font-medium text-zinc-400">Total Paid</dt>
              <dd className="mt-0.5 text-base font-extrabold tabular-nums text-emerald-300">
                {formatInr(ticket.totalPrice)}
              </dd>
            </div>
            <div className="col-span-2 min-w-0 border-t border-white/5 pt-2">
              <dt className="font-medium text-zinc-400">Booking Reference</dt>
              <dd className="mt-0.5 break-all font-mono text-xs font-semibold leading-relaxed tracking-wide text-zinc-100">
                {hasVerifiedReference
                  ? ticket.bookingId
                  : 'Verified in My Bookings history'}
              </dd>
            </div>
          </dl>
        </div>

        {hasVerifiedReference ? (
          <div
            data-testid="digital-ticket-qr-stub"
            className="relative flex flex-col items-center justify-center border-t border-dashed border-white/20 bg-black/30 p-4 sm:border-l sm:border-t-0 sm:p-5"
          >
            {/* Ticket stub edge punch notches (mobile horizontal / desktop vertical) */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -left-2 -top-2 h-4 w-4 rounded-full bg-[#121218] sm:-left-2 sm:-top-2"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-2 -top-2 h-4 w-4 rounded-full bg-[#121218] sm:hidden"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-2 -left-2 hidden h-4 w-4 rounded-full bg-[#121218] sm:block"
            />

            <TicketQrCode bookingId={ticket.bookingId} sizePx={108} />
            <p className="mt-2.5 text-center font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
              Verified Entry QR
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}

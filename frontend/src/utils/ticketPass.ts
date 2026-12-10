import { Booking } from '../types';
import { formatEventDateTime } from './recommendations';

interface TicketPassParams {
  booking: Booking;
  eventName: string;
  eventCode: string;
  venue: string;
  dateTime: string;
  seats: string[];
  holderName: string;
}

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generates and downloads a self-contained printable StagePass HTML ticket pass.
 */
export function downloadTicketPass(params: TicketPassParams): void {
  const { booking, eventName, eventCode, venue, dateTime, seats, holderName } = params;
  const seatLabel = seats.length > 0 ? seats.join(', ') : `${booking.tickets} General Admission`;
  const formattedDate = formatEventDateTime(dateTime);
  const bookingCode = `BK-${String(booking.id).padStart(4, '0')}`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>StagePass Ticket ${bookingCode}</title>
  <style>
    body { margin: 0; padding: 40px; background: #08080A; color: #F4F4F5; font-family: system-ui, -apple-system, sans-serif; display: flex; justify-content: center; }
    .ticket { width: 540px; border: 1px solid rgba(212,255,51,0.45); border-radius: 24px; background: #111116; padding: 32px; box-shadow: 0 24px 80px rgba(0,0,0,0.8); }
    .top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    .brand { font-family: monospace; font-weight: 700; letter-spacing: 0.2em; color: #D4FF33; font-size: 14px; }
    .badge { font-family: monospace; font-size: 11px; padding: 6px 12px; border-radius: 999px; background: rgba(16,185,129,0.15); color: #34d399; border: 1px solid rgba(16,185,129,0.35); }
    h1 { margin: 0 0 6px 0; font-size: 28px; }
    .meta { color: #a1a1aa; font-size: 14px; margin-bottom: 24px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; padding: 16px; border-radius: 16px; background: #08080A; border: 1px solid rgba(255,255,255,0.1); margin-bottom: 24px; }
    .lbl { font-family: monospace; font-size: 10px; color: #71717a; display: block; margin-bottom: 4px; }
    .val { font-family: monospace; font-size: 14px; font-weight: 700; color: #fff; }
    .accent { color: #D4FF33; }
    .footer { border-top: 1px dashed rgba(255,255,255,0.2); padding-top: 20px; display: flex; justify-content: space-between; align-items: center; font-family: monospace; font-size: 12px; color: #a1a1aa; }
  </style>
</head>
<body>
  <div class="ticket">
    <div class="top">
      <span class="brand">STAGEPASS // ADMIT ${booking.tickets}</span>
      <span class="badge">${booking.status.toUpperCase()}</span>
    </div>
    <div style="font-family:monospace;font-size:11px;color:#9B7BFF;margin-bottom:6px;">${eventCode}</div>
    <h1>${eventName}</h1>
    <div class="meta">${venue} • ${formattedDate}</div>
    <div class="grid">
      <div><span class="lbl">HOLDER</span><span class="val">${holderName}</span></div>
      <div><span class="lbl">SEATS</span><span class="val accent">${seatLabel}</span></div>
      <div><span class="lbl">TOTAL PAID</span><span class="val">$${booking.totalPrice.toFixed(2)}</span></div>
    </div>
    <div class="footer">
      <span>BOOKING #${bookingCode}</span>
      <span>SHOW AT ARENA GATE</span>
    </div>
  </div>
</body>
</html>`;

  triggerDownload(`StagePass-${bookingCode}.html`, html, 'text/html;charset=utf-8');
}

/**
 * Generates and downloads an .ics calendar event reminder.
 */
export function downloadCalendarReminder(params: {
  bookingId: number;
  eventName: string;
  venue: string;
  dateTime: string;
  seats: string[];
}): void {
  const start = new Date(params.dateTime);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const toIcsDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const seatsNote = params.seats.length > 0 ? `Seats: ${params.seats.join(', ')}` : 'Confirmed pass';

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//StagePass//Event Ticketing//EN',
    'BEGIN:VEVENT',
    `UID:stagepass-booking-${params.bookingId}@stagepass.app`,
    `DTSTAMP:${toIcsDate(new Date())}`,
    `DTSTART:${toIcsDate(start)}`,
    `DTEND:${toIcsDate(end)}`,
    `SUMMARY:${params.eventName}`,
    `LOCATION:${params.venue}`,
    `DESCRIPTION:StagePass Booking #${params.bookingId} (${seatsNote})`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  triggerDownload(`StagePass-Event-${params.bookingId}.ics`, ics, 'text/calendar;charset=utf-8');
}

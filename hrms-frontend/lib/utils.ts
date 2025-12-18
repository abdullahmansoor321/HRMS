import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Parses a date string from the database (which are in PKT UTC+5)
 * and returns a Date object with the correct absolute UTC time.
 */
export function parsePKT(dateStr: string | null | undefined): Date {
  if (!dateStr) return new Date();
  
  // If it already has a timezone or is ISO format with Z, let the browser handle it
  if (dateStr.includes('Z') || dateStr.includes('+')) {
    return new Date(dateStr);
  }
  
  // Backend often sends "YYYY-MM-DD HH:mm:ss" or "YYYY-MM-DDTHH:mm:ss"
  // We append +05:00 to ensure it's parsed as Pakistan time
  const isoStr = dateStr.replace(' ', 'T');
  
  // Check if it's just a date "YYYY-MM-DD"
  if (isoStr.length === 10) {
    return new Date(`${isoStr}T00:00:00+05:00`);
  }
  
  return new Date(`${isoStr}+05:00`);
}

/**
 * Converts any date to a Date object where the local time components match Pakistan Time (PKT).
 * Use this ONLY for display purposes (e.g. with format()).
 */
export function toPKT(date: Date | string | null | undefined): Date {
  if (!date) return new Date();
  const d = typeof date === 'string' ? parsePKT(date) : date;
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Karachi',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });

    const parts = formatter.formatToParts(d);
    const getPart = (type: string) => parts.find(p => p.type === type)?.value;

    return new Date(
      parseInt(getPart('year')!),
      parseInt(getPart('month')!) - 1,
      parseInt(getPart('day')!),
      parseInt(getPart('hour')!),
      parseInt(getPart('minute')!),
      parseInt(getPart('second')!)
    );
  } catch (e) {
    console.error('Error converting to PKT:', e);
    return d;
  }
}

/**
 * Returns the current time in Pakistan (PKT) as a "fake local" Date object.
 */
export function getPKTNow(): Date {
  return toPKT(new Date());
}

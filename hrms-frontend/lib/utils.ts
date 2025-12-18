import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Parses a date string from the backend (which are in PKT UTC+5)
 * and returns a Date object with the correct UTC time.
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
 * Returns the current time in Pakistan (PKT)
 * This returns a Date object where the "local" time components match PKT.
 * WARNING: Only use this for DISPLAY purposes (e.g. with format()).
 * For calculations (differences), use new Date() and parsePKT().
 */
export function getPKTNow(): Date {
  const now = new Date();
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
    
    const parts = formatter.formatToParts(now);
    const p: Record<string, string> = {};
    parts.forEach(part => p[part.type] = part.value);
    
    // Handle potential "24" hour from some browsers
    const hour = p.hour === '24' ? '00' : p.hour;
    
    const isoStr = `${p.year}-${p.month}-${p.day}T${hour}:${p.minute}:${p.second}`;
    return new Date(isoStr);
  } catch (e) {
    console.error("Error getting PKT time:", e);
    return new Date();
  }
}

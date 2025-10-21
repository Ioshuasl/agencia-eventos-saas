import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const parseApiNumberToNull = (val: string | number | null | undefined): number | null => {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number' && !isNaN(val)) return val;
  if (typeof val === 'string' && val.trim() === "") return null;
  
  const num = parseFloat(String(val));
  return isNaN(num) ? null : num;
};

export const parseApiNumber = (val: string | number | null | undefined, fallback: number = 0): number => {
  const num = parseApiNumberToNull(val);
  return num === null ? fallback : num;
};

export const formatNumberToString = (val: number | null | undefined): string | null => {
  if (val === null || val === undefined) return null;
  return String(val);
};

export const dateToDateTimeLocalString = (date: Date | string | null | undefined): string => {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";

  return d.toISOString().substring(0, 16);
};

export const safeStringToDate = (dateString: string | null | undefined): Date | undefined => {
  if (!dateString) return undefined;
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      const dateWithTime = new Date(`${dateString}T00:00:00`);
      if (isNaN(dateWithTime.getTime())) return undefined;
      return dateWithTime;
    }
    return date;
  } catch (e) {
    return undefined;
  }
};

export const dateToYyyyMmDd = (date: Date | null | undefined): string | null => {
  if (!date || !(date instanceof Date) || isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
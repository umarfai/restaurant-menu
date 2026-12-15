import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const priceNumber = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });

/** Единый формат цены на всём сайте: целые тенге, "12 900 ₸". */
export function formatPrice(price: number | string): string {
  return `${priceNumber.format(Math.round(Number(price) || 0))}\u00a0₸`;
}

export function debounce<T extends (...args: Parameters<T>) => void>(
  fn: T,
  delay: number,
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn(...args), delay);
  };
}

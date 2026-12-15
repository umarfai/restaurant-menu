/** 10 цифр номера без кода страны (+7) */
function localDigits(value: string): string {
  let digits = value.replace(/\D/g, "");
  // Код страны: «+7…», «8…» или 11 цифр с ведущей 7
  if (value.trim().startsWith("+7") || digits.startsWith("8") || digits.length > 10) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

/** Маска ввода: +7 (701) 123-45-67. Разделитель добавляется только перед следующей цифрой. */
export function formatPhone(value: string): string {
  const d = localDigits(value);
  if (!d) return "";
  let out = `+7 (${d.slice(0, 3)}`;
  if (d.length > 3) out += `) ${d.slice(3, 6)}`;
  if (d.length > 6) out += `-${d.slice(6, 8)}`;
  if (d.length > 8) out += `-${d.slice(8, 10)}`;
  return out;
}

/** Формат для БД: +77011234567 (или "", если номер неполный) */
export function normalizePhone(value: string): string {
  const d = localDigits(value);
  return d.length === 10 ? `+7${d}` : "";
}

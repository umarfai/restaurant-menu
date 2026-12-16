import { z } from "zod";

/** Поля соцсетей в website_settings.site_settings (UX-5) */
export type SocialSettings = {
  whatsapp: string;
  telegram: string;
  instagram: string;
};

/** Убрать пробелы, скобки и дефисы: «+7 (701) 123-45-67» → «+77011234567» */
export function normalizeWhatsapp(value: string): string {
  return value.replace(/[\s()-]/g, "");
}

/** Убрать «@» в начале имени */
export function normalizeUsername(value: string): string {
  return value.trim().replace(/^@/, "");
}

// Пустая строка — поле не заполнено, иконка в подвале скрыта
export const socialSchema = z.object({
  whatsapp: z.string().regex(/^(\+7\d{10})?$/, "Номер в формате +7XXXXXXXXXX"),
  telegram: z
    .string()
    .regex(/^([A-Za-z0-9_]{5,32})?$/, "Имя без @: латиница, цифры, _ (5–32 символа)"),
  instagram: z
    .string()
    .regex(/^([A-Za-z0-9._]{1,30})?$/, "Имя без @: латиница, цифры, точка, _ (до 30)"),
});

export type SocialLink = { key: keyof SocialSettings; label: string; href: string };

/** Привести поля к виду для проверки и хранения */
export function normalizeSocial(settings: Partial<SocialSettings>): SocialSettings {
  return {
    whatsapp: normalizeWhatsapp(settings.whatsapp ?? ""),
    telegram: normalizeUsername(settings.telegram ?? ""),
    instagram: normalizeUsername(settings.instagram ?? ""),
  };
}

/** Ссылки для подвала: только заполненные и корректные поля */
export function buildSocialLinks(settings: Partial<SocialSettings>): SocialLink[] {
  const normalized = normalizeSocial(settings);
  const valid: Partial<SocialSettings> = {};
  for (const key of ["whatsapp", "telegram", "instagram"] as const) {
    if (socialSchema.shape[key].safeParse(normalized[key]).success) valid[key] = normalized[key];
  }
  return toLinks(valid);
}

function toLinks(s: Partial<SocialSettings>): SocialLink[] {
  const links: SocialLink[] = [];
  if (s.whatsapp) {
    links.push({
      key: "whatsapp",
      label: "Написать в WhatsApp",
      href: `https://wa.me/${s.whatsapp.slice(1)}`,
    });
  }
  if (s.telegram) {
    links.push({
      key: "telegram",
      label: "Написать в Telegram",
      href: `https://t.me/${s.telegram}`,
    });
  }
  if (s.instagram) {
    links.push({
      key: "instagram",
      label: "Мы в Instagram",
      href: `https://instagram.com/${s.instagram}`,
    });
  }
  return links;
}

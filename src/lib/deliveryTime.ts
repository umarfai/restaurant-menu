/** Время работы доставки (часы) и шаг слотов (минуты) */
const OPEN_HOUR = 10;
const CLOSE_HOUR = 23;
const STEP_MIN = 30;
/** Минимум от текущего момента до доставки ко времени */
const LEAD_MIN = 60;

export interface DeliverySlot {
  value: string; // ISO-время
  label: string; // «Сегодня, 19:30»
}

function dayLabel(date: Date, now: Date): string {
  const days = Math.round(
    (new Date(date).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86_400_000,
  );
  return days === 0 ? "Сегодня" : "Завтра";
}

/** Слоты доставки ко времени на ближайшие сутки (в часы работы) */
export function getDeliverySlots(now = new Date()): DeliverySlot[] {
  const start = new Date(now.getTime() + LEAD_MIN * 60_000);
  start.setSeconds(0, 0);
  start.setMinutes(Math.ceil(start.getMinutes() / STEP_MIN) * STEP_MIN);

  const end = now.getTime() + 24 * 60 * 60_000;
  const slots: DeliverySlot[] = [];
  for (let t = start.getTime(); t <= end; t += STEP_MIN * 60_000) {
    const d = new Date(t);
    const h = d.getHours();
    if (h < OPEN_HOUR || h >= CLOSE_HOUR) continue;
    const time = d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
    slots.push({ value: d.toISOString(), label: `${dayLabel(d, now)}, ${time}` });
  }
  return slots;
}

/** Подпись времени доставки в заказе */
export function formatDeliveryTime(value: string | null | undefined): string {
  if (!value) return "Как можно скорее";
  return `Ко времени: ${new Date(value).toLocaleString("ru-RU", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

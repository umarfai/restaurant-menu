// Единые тексты ошибок для всего приложения

export const ERROR_TEXT = {
  load: "Не удалось загрузить данные",
  loadHint: "Проверьте подключение к интернету и попробуйте ещё раз.",
  save: "Не удалось сохранить",
  delete: "Не удалось удалить",
  action: "Что-то пошло не так",
} as const;

/** Понятное сообщение из любой ошибки (Error, ошибка Supabase, строка) */
export function getErrorMessage(err: unknown): string {
  if (!err) return ERROR_TEXT.action;
  if (typeof err === "string") return err;
  if (typeof err === "object" && "message" in err && typeof err.message === "string") {
    const msg = err.message;
    if (/failed to fetch|network/i.test(msg)) return ERROR_TEXT.loadHint;
    if (/invalid login credentials/i.test(msg)) return "Неверный email или пароль.";
    if (/already registered/i.test(msg)) return "Пользователь с таким email уже есть.";
    if (/row-level security|permission denied/i.test(msg)) return "Недостаточно прав для действия.";
    return msg;
  }
  return ERROR_TEXT.action;
}

const SETTINGS_CACHE_PREFIX = "exovault_settings_v1_";

export function readCachedSettings(uid) {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(`${SETTINGS_CACHE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedSettings(uid, settings) {
  if (!uid || !settings) return;
  try {
    localStorage.setItem(
      `${SETTINGS_CACHE_PREFIX}${uid}`,
      JSON.stringify({
        settingsDocId: settings.settingsDocId ?? null,
        monthlyBudget: Number(settings.monthlyBudget || 0),
        categoryBudgets: settings.categoryBudgets || {},
        currency: settings.currency || "₹",
        alertThreshold: Number(settings.alertThreshold || 80),
        categories: Array.isArray(settings.categories) ? settings.categories : null,
      })
    );
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearCachedSettings(uid) {
  if (!uid) return;
  try {
    localStorage.removeItem(`${SETTINGS_CACHE_PREFIX}${uid}`);
  } catch {
    // Ignore storage errors
  }
}

export const settingsKey = 'my-lam.tour.settings';
export const durations = [4, 7, 12];
const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
export const defaults = { motion: true, pins: true, seconds: 7, saveData: Boolean(connection?.saveData) };

export function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(settingsKey) ?? '{}');
    return {
      motion: saved.motion !== false,
      saveData: typeof saved.saveData === 'boolean' ? saved.saveData : defaults.saveData,
      pins: saved.pins !== false,
      seconds: durations.includes(saved.seconds) ? Number(saved.seconds) : defaults.seconds,
    };
  } catch {
    return defaults;
  }
}

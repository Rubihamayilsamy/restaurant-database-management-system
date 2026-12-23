import { RestaurantDatabase } from '../types/restaurant';
import { createSampleDatabase } from '../data/sampleData';

export const STORAGE_KEY = 'restaurant_db_ms_v1';

export function loadDatabase(): RestaurantDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const sample = createSampleDatabase();
      saveDatabase(sample);
      return sample;
    }
    const parsed = JSON.parse(raw) as Partial<RestaurantDatabase>;
    const fallback = createSampleDatabase();
    return {
      foods: Array.isArray(parsed.foods) ? parsed.foods : fallback.foods,
      customers: Array.isArray(parsed.customers) ? parsed.customers : fallback.customers,
      tables: Array.isArray(parsed.tables) ? parsed.tables : fallback.tables,
      orders: Array.isArray(parsed.orders) ? parsed.orders : fallback.orders,
      settings: parsed.settings ? { ...fallback.settings, ...parsed.settings } : fallback.settings,
    };
  } catch {
    const sample = createSampleDatabase();
    saveDatabase(sample);
    return sample;
  }
}

export function saveDatabase(db: RestaurantDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetToSampleDatabase(): RestaurantDatabase {
  const sample = createSampleDatabase();
  saveDatabase(sample);
  return sample;
}

export function clearAllDatabase(): RestaurantDatabase {
  const current = loadDatabase();
  const empty: RestaurantDatabase = {
    foods: [],
    customers: [],
    tables: [],
    orders: [],
    settings: current.settings,
  };
  saveDatabase(empty);
  return empty;
}

export function generateNextId(prefix: string, existingIds: string[], padLength = 3): string {
  let maxNum = 0;
  for (const id of existingIds) {
    const match = id.match(/(\d+)$/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(padLength, '0')}`;
}

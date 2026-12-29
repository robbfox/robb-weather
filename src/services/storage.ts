import { ForecastPayload, SavedLocation, UserPreferences } from '../types/weather';

const LOCATIONS_KEY = 'homecast_saved_locations_v1';
const ACTIVE_LOCATION_KEY = 'homecast_active_location_v1';
const PREFERENCES_KEY = 'homecast_preferences_v1';
const FORECAST_CACHE_PREFIX = 'homecast_forecast_cache_v1_';

export const DEFAULT_LOCATION: SavedLocation = {
  id: 'default-london',
  name: 'London',
  region: 'Greater London',
  country: 'United Kingdom',
  latitude: 51.5074,
  longitude: -0.1278,
  timezone: 'Europe/London',
  isHome: true,
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  tempUnit: 'c',
  windUnit: 'mph',
  precipUnit: 'mm',
  timeFormat: '24h',
  theme: 'light',
  model: 'weathernext3',
};

export function loadSavedLocations(): SavedLocation[] {
  try {
    const raw = localStorage.getItem(LOCATIONS_KEY);
    if (!raw) return [DEFAULT_LOCATION];
    const parsed = JSON.parse(raw) as SavedLocation[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [DEFAULT_LOCATION];
}

export function saveSavedLocations(locations: SavedLocation[]): void {
  try {
    localStorage.setItem(LOCATIONS_KEY, JSON.stringify(locations));
  } catch {
    // ignore storage errors
  }
}

export function loadActiveLocationId(locations: SavedLocation[]): string {
  try {
    const raw = localStorage.getItem(ACTIVE_LOCATION_KEY);
    if (raw && locations.some((l) => l.id === raw)) {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  const home = locations.find((l) => l.isHome);
  return home?.id ?? locations[0]?.id ?? DEFAULT_LOCATION.id;
}

export function saveActiveLocationId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_LOCATION_KEY, id);
  } catch {
    // ignore storage errors
  }
}

export function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFERENCES_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

export function saveCachedForecast(locationId: string, payload: ForecastPayload): void {
  try {
    localStorage.setItem(
      `${FORECAST_CACHE_PREFIX}${locationId}`,
      JSON.stringify(payload)
    );
  } catch {
    // ignore quota errors
  }
}

export function loadCachedForecast(locationId: string): ForecastPayload | null {
  try {
    const raw = localStorage.getItem(`${FORECAST_CACHE_PREFIX}${locationId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ForecastPayload;
    if (parsed && Array.isArray(parsed.hourly) && Array.isArray(parsed.daily)) {
      return parsed;
    }
  } catch {
    // ignore corrupt cache
  }
  return null;
}

export function removeCachedForecast(locationId: string): void {
  try {
    localStorage.removeItem(`${FORECAST_CACHE_PREFIX}${locationId}`);
  } catch {
    // ignore storage errors
  }
}

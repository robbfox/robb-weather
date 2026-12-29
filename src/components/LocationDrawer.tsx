import { useEffect, useState } from 'react';
import { LocateFixed, Moon, Search, Star, Sun, Trash2, X } from 'lucide-react';
import {
  GeocodingResult,
  SavedLocation,
  UserPreferences,
} from '../types/weather';
import { reverseGeocodeLocation, searchLocations } from '../services/weatherApi';
import { formatCoordinates } from '../utils/formatters';
import { PWAInstallButton } from './PWAInstallButton';

interface LocationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  savedLocations: SavedLocation[];
  activeLocationId: string;
  preferences: UserPreferences;
  onSelectLocation: (loc: SavedLocation) => void;
  onSaveAsHome: (loc: SavedLocation) => void;
  onRemoveLocation: (id: string) => void;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
}

export function LocationDrawer({
  isOpen,
  onClose,
  savedLocations,
  activeLocationId,
  preferences,
  onSelectLocation,
  onSaveAsHome,
  onRemoveLocation,
  onUpdatePreferences,
}: LocationDrawerProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodingResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);
      try {
        const res = await searchLocations(trimmed);
        setResults(res);
      } catch {
        setSearchError('Could not search locations right now.');
      } finally {
        setIsSearching(false);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const handleUseCurrentLocation = () => {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported in this browser.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const loc = await reverseGeocodeLocation(
            pos.coords.latitude,
            pos.coords.longitude
          );
          onSaveAsHome({ ...loc, isHome: true });
          setQuery('');
          setResults([]);
          onClose();
        } catch {
          setGeoError('Unable to determine your city name.');
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError('Location permission denied. Search for your city above instead.');
        } else {
          setGeoError('Could not read your device location. Try searching by name.');
        }
      },
      { timeout: 10000 }
    );
  };

  const handlePickResult = (r: GeocodingResult, setAsHome: boolean) => {
    const loc: SavedLocation = {
      id: `city-${r.id}`,
      name: r.name,
      region: r.admin1,
      country: r.country,
      latitude: r.latitude,
      longitude: r.longitude,
      timezone: r.timezone || 'auto',
      isHome: setAsHome,
    };
    if (setAsHome) {
      onSaveAsHome(loc);
    } else {
      onSelectLocation(loc);
    }
    setQuery('');
    setResults([]);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Manage home location and preferences"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close panel"
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px] cursor-pointer"
      />

      {/* Slide-over drawer */}
      <div className="relative z-10 w-full max-w-md bg-white dark:bg-[#0F172A] h-full border-l border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden shadow-2xl safe-pt">
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
              Home & preferences
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Saved privately in your browser
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto subtle-scroll px-6 py-5 space-y-7 safe-pb">
          {/* Search location */}
          <div>
            <label
              htmlFor="location-search"
              className="block text-sm font-medium text-slate-900 dark:text-slate-100 mb-2"
            >
              Find your home location
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="location-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search city, town, or postcode area..."
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={isLocating}
              className="mt-2.5 inline-flex items-center gap-2 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer disabled:opacity-60"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              <span>{isLocating ? 'Detecting location...' : 'Use my current device location as Home'}</span>
            </button>

            {geoError && (
              <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{geoError}</p>
            )}
            {searchError && (
              <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{searchError}</p>
            )}

            {isSearching && (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Searching...</p>
            )}

            {results.length > 0 && (
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {results.map((r) => (
                  <li
                    key={r.id}
                    className="px-3.5 py-2.5 bg-white dark:bg-slate-900/60 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => handlePickResult(r, false)}
                      className="text-left min-w-0 flex-1 cursor-pointer group"
                    >
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-sky-600 dark:group-hover:text-sky-400 truncate">
                        {r.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {[r.admin1, r.country].filter(Boolean).join(', ')}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePickResult(r, true)}
                      className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-900 hover:text-white dark:hover:bg-sky-500 dark:hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Set Home
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Saved Locations */}
          <div>
            <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2.5">
              Saved locations
            </h3>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {savedLocations.map((loc) => {
                const isActive = loc.id === activeLocationId;
                return (
                  <li
                    key={loc.id}
                    className={`px-3.5 py-3 flex items-center justify-between gap-3 ${
                      isActive ? 'bg-sky-50/70 dark:bg-sky-950/30' : 'bg-white dark:bg-slate-900/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectLocation(loc);
                        onClose();
                      }}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {loc.name}
                        {loc.isHome && (
                          <span className="ml-2 text-xs font-normal text-sky-700 dark:text-sky-400">
                            Home
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                        {[loc.region, loc.country].filter(Boolean).join(', ') ||
                          formatCoordinates(loc.latitude, loc.longitude)}
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      {!loc.isHome && (
                        <button
                          type="button"
                          onClick={() => onSaveAsHome({ ...loc, isHome: true })}
                          title="Set as home location"
                          aria-label={`Set ${loc.name} as home`}
                          className="p-2 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Star className="w-4 h-4" />
                        </button>
                      )}
                      {savedLocations.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveLocation(loc.id)}
                          title="Remove location"
                          aria-label={`Remove ${loc.name}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Display Preferences */}
          <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Units & appearance
            </h3>

            <PreferenceRow
              label="Temperature"
              options={[
                { value: 'c', label: '°C' },
                { value: 'f', label: '°F' },
              ]}
              active={preferences.tempUnit}
              onChange={(v) => onUpdatePreferences({ tempUnit: v as 'c' | 'f' })}
            />

            <PreferenceRow
              label="Wind speed"
              options={[
                { value: 'mph', label: 'mph' },
                { value: 'kmh', label: 'km/h' },
              ]}
              active={preferences.windUnit}
              onChange={(v) => onUpdatePreferences({ windUnit: v as 'mph' | 'kmh' })}
            />

            <PreferenceRow
              label="Precipitation"
              options={[
                { value: 'mm', label: 'mm' },
                { value: 'in', label: 'in' },
              ]}
              active={preferences.precipUnit}
              onChange={(v) => onUpdatePreferences({ precipUnit: v as 'mm' | 'in' })}
            />

            <PreferenceRow
              label="Clock format"
              options={[
                { value: '24h', label: '24-hour' },
                { value: '12h', label: '12-hour' },
              ]}
              active={preferences.timeFormat}
              onChange={(v) => onUpdatePreferences({ timeFormat: v as '24h' | '12h' })}
            />

            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-slate-600 dark:text-slate-300">Theme</span>
              <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onUpdatePreferences({ theme: 'light' })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    preferences.theme === 'light'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => onUpdatePreferences({ theme: 'dark' })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    preferences.theme === 'dark'
                      ? 'bg-slate-800 text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  Dark
                </button>
              </div>
            </div>
          </div>

          <PWAInstallButton />
        </div>
      </div>
    </div>
  );
}

function PreferenceRow({
  label,
  options,
  active,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  active: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm text-slate-600 dark:text-slate-300">{label}</span>
      <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              active === opt.value
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

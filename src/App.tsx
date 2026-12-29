import { useCallback, useEffect, useMemo, useState } from 'react';
import { DaySummaryStrip } from './components/DaySummaryStrip';
import { HeroCurrent } from './components/HeroCurrent';
import { HourlyChart } from './components/HourlyChart';
import { HourlyTimeline } from './components/HourlyTimeline';
import { LocationDrawer } from './components/LocationDrawer';
import { SmartWindows } from './components/SmartWindows';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_LOCATION,
  loadActiveLocationId,
  loadCachedForecast,
  loadPreferences,
  loadSavedLocations,
  removeCachedForecast,
  saveActiveLocationId,
  saveCachedForecast,
  savePreferences,
  saveSavedLocations,
} from './services/storage';
import { deriveDailyForModel, fetchForecast } from './services/weatherApi';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  ForecastPayload,
  SavedLocation,
  UserPreferences,
  WeatherModel,
} from './types/weather';
import { computeSmartWindows, formatIsoTime } from './utils/formatters';

function formatLastUpdated(iso: string, timeFormat: '24h' | '12h'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'recently';
  const day = date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
  const time = date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: timeFormat === '12h',
  });
  return `${day} at ${time}`;
}

export default function App() {
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>(() =>
    loadSavedLocations()
  );
  const [activeLocationId, setActiveLocationId] = useState<string>(() =>
    loadActiveLocationId(loadSavedLocations())
  );
  const [preferences, setPreferences] = useState<UserPreferences>(() =>
    loadPreferences()
  );

  const isOnline = useOnlineStatus();
  const [forecast, setForecast] = useState<ForecastPayload | null>(() =>
    loadCachedForecast(
      loadActiveLocationId(loadSavedLocations())
    )
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isUsingCachedData, setIsUsingCachedData] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedDayView, setSelectedDayView] = useState<number | 'all'>(0);
  const [selectedHourIso, setSelectedHourIso] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const activeLocation = useMemo(
    () =>
      savedLocations.find((l) => l.id === activeLocationId) ??
      savedLocations[0] ??
      DEFAULT_LOCATION,
    [savedLocations, activeLocationId]
  );

  // Sync dark mode class and dynamic iOS/browser theme-color meta tag
  useEffect(() => {
    const root = document.documentElement;
    const isDark = preferences.theme === 'dark';
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaNodes = document.querySelectorAll('meta[name="theme-color"]');
    metaNodes.forEach((node) => {
      node.setAttribute('content', isDark ? '#0B1220' : '#F4F6F9');
    });
  }, [preferences.theme]);

  const loadWeather = useCallback(
    async (loc: SavedLocation, isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      // Always try fetching fresh live forecast data first when online
      try {
        const data = await fetchForecast(loc);
        setForecast(data);
        saveCachedForecast(loc.id, data);
        setIsUsingCachedData(false);
        setSelectedHourIso(null);
      } catch (err) {
        // Only fall back to cached data if the network request fails
        const cached = loadCachedForecast(loc.id);
        if (cached) {
          setForecast(cached);
          setIsUsingCachedData(true);
          setError(null);
        } else {
          setIsUsingCachedData(false);
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load weather forecast right now.'
          );
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    loadWeather(activeLocation);
  }, [activeLocation.latitude, activeLocation.longitude, activeLocation.id, loadWeather]);

  // Automatically fetch fresh data when connectivity returns
  useEffect(() => {
    if (isOnline && isUsingCachedData) {
      loadWeather(activeLocation, true);
    }
  }, [isOnline, isUsingCachedData, activeLocation, loadWeather]);

  const handleUpdatePreferences = (patch: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      return next;
    });
  };

  const handleChangeModel = (model: WeatherModel) => {
    handleUpdatePreferences({ model });
  };

  const handleSelectLocation = (loc: SavedLocation) => {
    setSavedLocations((prev) => {
      if (prev.some((p) => p.id === loc.id)) return prev;
      const next = [loc, ...prev];
      saveSavedLocations(next);
      return next;
    });
    setActiveLocationId(loc.id);
    saveActiveLocationId(loc.id);
  };

  const handleSaveAsHome = (loc: SavedLocation) => {
    const homeLoc: SavedLocation = { ...loc, isHome: true };
    setSavedLocations((prev) => {
      const filtered = prev
        .filter((p) => p.id !== loc.id)
        .map((p) => ({ ...p, isHome: false }));
      const next = [homeLoc, ...filtered];
      saveSavedLocations(next);
      return next;
    });
    setActiveLocationId(homeLoc.id);
    saveActiveLocationId(homeLoc.id);
  };

  const handleRemoveLocation = (id: string) => {
    setSavedLocations((prev) => {
      const remaining = prev.filter((p) => p.id !== id);
      if (remaining.length === 0) return prev;
      if (!remaining.some((r) => r.isHome)) {
        remaining[0] = { ...remaining[0], isHome: true };
      }
      saveSavedLocations(remaining);
      removeCachedForecast(id);
      if (activeLocationId === id) {
        setActiveLocationId(remaining[0].id);
        saveActiveLocationId(remaining[0].id);
      }
      return remaining;
    });
  };

  // Derive active model view seamlessly without re-fetching
  const activeViewData = useMemo(() => {
    if (!forecast) return null;
    return deriveDailyForModel(forecast, preferences.model);
  }, [forecast, preferences.model]);

  const currentHour = useMemo(() => {
    if (!forecast || !activeViewData) return null;
    return (
      activeViewData.hourly.find((h) => h.time === forecast.currentLocalIso) ??
      activeViewData.hourly[0] ??
      null
    );
  }, [forecast, activeViewData]);

  const focusedHours = useMemo(() => {
    if (!activeViewData) return [];
    if (selectedDayView === 'all') return activeViewData.hourly;
    return activeViewData.daily[selectedDayView]?.hours ?? activeViewData.hourly.slice(0, 24);
  }, [activeViewData, selectedDayView]);

  const smartInsights = useMemo(() => {
    if (!forecast || !activeViewData) return [];
    const baseHours =
      selectedDayView === 0
        ? activeViewData.daily[0]?.hours.filter((h) => h.time >= forecast.currentLocalIso) ?? []
        : focusedHours;
    const pool = baseHours.length >= 4 ? baseHours : focusedHours;
    return computeSmartWindows(
      pool,
      preferences.tempUnit,
      preferences.windUnit,
      preferences.precipUnit,
      preferences.timeFormat
    );
  }, [forecast, activeViewData, selectedDayView, focusedHours, preferences]);

  const periodLabel = useMemo(() => {
    if (!activeViewData) return '';
    if (selectedDayView === 'all') return 'Across the next 72 hours';
    const d = activeViewData.daily[selectedDayView];
    if (!d) return '';
    return selectedDayView === 0 ? `Remaining hours · ${d.shortDate}` : `${d.label} · ${d.shortDate}`;
  }, [activeViewData, selectedDayView]);

  const hasCustomHome = savedLocations.some((l) => l.isHome && l.id !== DEFAULT_LOCATION.id);

  return (
    <div id="top" className="min-h-dvh w-full max-w-full overflow-x-clip flex flex-col bg-[#F4F6F9] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100">
      <TopBar
        onOpenLocations={() => setIsDrawerOpen(true)}
        hasCustomHome={hasCustomHome}
      />

      <main className="flex-1 max-w-6xl w-full min-w-0 mx-auto safe-px py-6 sm:py-8 space-y-6">
        {isLoading && !forecast ? (
          <LoadingSkeleton />
        ) : error && !forecast ? (
          <div className="bg-white dark:bg-[#121B2E] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
            <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-50">
              Could not load your forecast
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
              {error}
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => loadWeather(activeLocation)}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 cursor-pointer"
              >
                Try again
              </button>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Change location
              </button>
            </div>
          </div>
        ) : forecast && activeViewData && currentHour ? (
          <>
            {(isUsingCachedData || !isOnline) && (
              <div
                role="status"
                className="px-4 py-3 text-sm rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2"
              >
                <span>
                  {!isOnline ? 'You are offline — showing saved forecast' : 'Network unavailable — showing saved forecast'}
                  <span aria-hidden="true" className="mx-1.5 opacity-60">·</span>
                  <span className="tabular-nums font-medium">
                    Last updated {formatLastUpdated(forecast.fetchedAt, preferences.timeFormat)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => loadWeather(activeLocation, true)}
                  disabled={isRefreshing}
                  className="text-xs font-semibold underline underline-offset-2 hover:opacity-80 cursor-pointer disabled:opacity-50"
                >
                  {isRefreshing ? 'Retrying...' : 'Retry now'}
                </button>
              </div>
            )}

            {error && !isUsingCachedData && (
              <div className="px-4 py-3 text-sm rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200">
                {error} Showing your last loaded forecast.
              </div>
            )}

            {/* Quick saved locations switcher (only shown when user has multiple saved places) */}
            {savedLocations.length > 1 && (
              <div className="flex items-center gap-2 w-full max-w-full min-w-0 overflow-x-auto overscroll-x-contain subtle-scroll pb-1">
                {savedLocations.map((loc) => {
                  const active = loc.id === activeLocationId;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => handleSelectLocation(loc)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-sky-500 dark:text-slate-950 dark:border-sky-500'
                          : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900 dark:bg-[#121B2E] dark:text-slate-300 dark:border-slate-800 dark:hover:text-white'
                      }`}
                    >
                      {loc.name}
                      {loc.isHome ? ' · Home' : ''}
                    </button>
                  );
                })}
              </div>
            )}

            <HeroCurrent
              forecast={{ ...forecast, location: activeLocation }}
              currentHour={currentHour}
              todaySummary={activeViewData.daily[0]}
              preferences={preferences}
              isRefreshing={isRefreshing}
              onRefresh={() => loadWeather(activeLocation, true)}
              onOpenLocations={() => setIsDrawerOpen(true)}
            />

            <SmartWindows insights={smartInsights} periodLabel={periodLabel} />

            <DaySummaryStrip
              days={activeViewData.daily}
              selectedView={selectedDayView}
              onSelectView={(v) => {
                setSelectedDayView(v);
                setSelectedHourIso(null);
              }}
              preferences={preferences}
            />

            <HourlyChart
              hours={focusedHours}
              currentLocalIso={forecast.currentLocalIso}
              weathernextAvailable={forecast.weathernextAvailable}
              isAllThreeDays={selectedDayView === 'all'}
              preferences={preferences}
              selectedHourIso={selectedHourIso}
              onSelectHour={(iso) => setSelectedHourIso(iso)}
              onChangeModel={handleChangeModel}
            />

            <HourlyTimeline
              hours={focusedHours}
              currentLocalIso={forecast.currentLocalIso}
              isAllThreeDays={selectedDayView === 'all'}
              weathernextAvailable={forecast.weathernextAvailable}
              preferences={preferences}
              selectedHourIso={selectedHourIso}
              onSelectHour={setSelectedHourIso}
            />
          </>
        ) : null}
      </main>

      <footer className="border-t border-slate-200/80 dark:border-slate-800/80 mt-8">
        <div className="max-w-6xl mx-auto safe-px pt-5 safe-pb flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <p>
            Forecast data:{' '}
            <a
              href="https://open-meteo.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Open-Meteo
            </a>{' '}
            (Google DeepMind WeatherNext 3 ensemble mean &amp; standard high-resolution models)
          </p>
          {forecast && (
            <p className="tabular-nums">
              {isUsingCachedData
                ? `Cached · Last updated ${formatLastUpdated(forecast.fetchedAt, preferences.timeFormat)}`
                : `Updated ${formatIsoTime(forecast.currentLocalIso, preferences.timeFormat)} ${forecast.timezoneAbbreviation}`}
            </p>
          )}
        </div>
      </footer>

      <LocationDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        savedLocations={savedLocations}
        activeLocationId={activeLocationId}
        preferences={preferences}
        onSelectLocation={handleSelectLocation}
        onSaveAsHome={handleSaveAsHome}
        onRemoveLocation={handleRemoveLocation}
        onUpdatePreferences={handleUpdatePreferences}
      />
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading weather forecast">
      <div className="h-[340px] rounded-2xl bg-slate-200/80 dark:bg-slate-800/60" />
      <div className="h-28 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-36 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50" />
        <div className="h-36 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50" />
        <div className="h-36 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50" />
      </div>
      <div className="h-72 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50" />
    </div>
  );
}

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  DailySummary,
  ForecastPayload,
  HourlyPoint,
  UserPreferences,
} from '../types/weather';
import { getBackdropImage, getWeatherInfo } from '../utils/weatherCodes';
import {
  buildForecastSummary,
  formatCoordinates,
  formatIsoTime,
  formatTemp,
  formatTempWithUnit,
  formatWind,
  windCompass,
} from '../utils/formatters';
import { WeatherIcon } from './WeatherIcon';

interface HeroCurrentProps {
  forecast: ForecastPayload;
  currentHour: HourlyPoint;
  todaySummary: DailySummary;
  preferences: UserPreferences;
  isRefreshing: boolean;
  onRefresh: () => void;
  onOpenLocations: () => void;
}

export function HeroCurrent({
  forecast,
  currentHour,
  todaySummary,
  preferences,
  isRefreshing,
  onRefresh,
  onOpenLocations,
}: HeroCurrentProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const weatherInfo = getWeatherInfo(currentHour.weatherCode, currentHour.isDay);
  const backdrop = getBackdropImage(currentHour.weatherCode, currentHour.isDay);

  const next24Hours = (() => {
    const startIdx = forecast.hourly.findIndex((h) => h.time === currentHour.time);
    if (startIdx >= 0) return forecast.hourly.slice(startIdx, startIdx + 24);
    return forecast.hourly.slice(0, 24);
  })();

  const summaryProse = buildForecastSummary(
    next24Hours,
    preferences.tempUnit,
    preferences.precipUnit
  );

  const modelLabel =
    preferences.model === 'weathernext3' && forecast.weathernextAvailable
      ? 'Google WeatherNext 3'
      : 'Standard Forecast';

  const currentLocationLabel = [
    forecast.location.name,
    forecast.location.region,
    forecast.location.country,
  ]
    .filter(Boolean)
    .slice(0, 2)
    .join(', ');

  return (
    <section
      id="overview"
      className="relative w-full max-w-full min-w-0 overflow-hidden rounded-2xl min-h-[340px] flex flex-col justify-between text-white border border-slate-900/10 dark:border-slate-700/60"
      style={{ background: backdrop.fallbackGradient }}
    >
      {/* Dynamic atmospheric photography */}
      {!imgFailed && (
        <img
          key={backdrop.url}
          src={backdrop.url}
          alt={`${weatherInfo.label} sky over ${forecast.location.name}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500"
        />
      )}

      {/* Measured contrast scrim ensuring >= 4.5:1 text legibility across all sky brightnesses */}
      <div
        className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/45"
        aria-hidden="true"
      />

      {/* Top row: location identity & subtle metadata line */}
      <div className="relative z-10 px-6 sm:px-8 pt-6 sm:pt-8 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap text-sm text-white/85">
            <button
              type="button"
              onClick={onOpenLocations}
              className="font-semibold text-white hover:underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded"
            >
              {currentLocationLabel}
            </button>
            <span aria-hidden="true" className="text-white/45">
              ·
            </span>
            <span className="tabular-nums">
              {formatIsoTime(forecast.currentLocalIso, preferences.timeFormat)}{' '}
              {forecast.timezoneAbbreviation}
            </span>
            <span aria-hidden="true" className="text-white/45 hidden sm:inline">
              ·
            </span>
            <span className="hidden sm:inline text-white/75 tabular-nums">
              {formatCoordinates(forecast.location.latitude, forecast.location.longitude)}
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-white/75">
            {forecast.location.isHome ? 'Home location' : 'Saved location'}
            <span aria-hidden="true" className="mx-1.5 text-white/40">
              ·
            </span>
            <span>{modelLabel}</span>
            {preferences.model === 'weathernext3' &&
              forecast.weathernextAvailable &&
              currentHour.tempP10 !== null &&
              currentHour.tempP90 !== null && (
                <>
                  <span aria-hidden="true" className="mx-1.5 text-white/40">
                    ·
                  </span>
                  <span className="tabular-nums">
                    Range {formatTemp(currentHour.tempP10, preferences.tempUnit)}–
                    {formatTemp(currentHour.tempP90, preferences.tempUnit)} (p10–p90)
                  </span>
                </>
              )}
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-white/90 hover:text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg backdrop-blur-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          aria-label="Refresh forecast"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>{isRefreshing ? 'Updating' : 'Refresh'}</span>
        </button>
      </div>

      {/* Main focal anchor: giant temperature & plain-English outlook */}
      <div className="relative z-10 px-5 sm:px-8 py-7 sm:py-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6 min-w-0">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3 min-w-0">
          <span className="font-display text-6xl sm:text-8xl font-semibold tracking-tight leading-none tabular-nums shrink-0">
            {formatTemp(currentHour.temperature, preferences.tempUnit)}
            <span className="text-2xl sm:text-4xl font-medium text-white/75 align-top ml-0.5">
              {preferences.tempUnit.toUpperCase()}
            </span>
          </span>
          <div className="pb-1 sm:pb-2 min-w-0">
            <div className="flex items-center gap-2 text-lg sm:text-xl font-medium text-white">
              <WeatherIcon code={currentHour.weatherCode} isDay={currentHour.isDay} className="w-6 h-6 text-sky-200" />
              <span>{weatherInfo.label}</span>
            </div>
            <p className="mt-1 text-sm text-white/80 tabular-nums">
              Feels like {formatTempWithUnit(currentHour.apparentTemperature, preferences.tempUnit)}
              <span aria-hidden="true" className="mx-1.5 text-white/40">
                ·
              </span>
              H {formatTemp(todaySummary.tempMax, preferences.tempUnit)} / L{' '}
              {formatTemp(todaySummary.tempMin, preferences.tempUnit)}
            </p>
          </div>
        </div>

        <p className="max-w-md text-sm sm:text-[15px] leading-relaxed text-white/85">
          {summaryProse}
        </p>
      </div>

      {/* Bottom hairline metric strip (no nested cards) */}
      <div className="relative z-10 border-t border-white/15 bg-slate-950/30 backdrop-blur-sm px-6 sm:px-8 py-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-6 gap-y-3">
        <div>
          <p className="text-xs text-white/65">Wind</p>
          <p className="mt-0.5 text-sm font-medium text-white font-mono-num">
            {formatWind(currentHour.windSpeed, preferences.windUnit)}{' '}
            <span className="text-white/70 font-sans text-xs">{windCompass(currentHour.windDirection)}</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-white/65">Humidity</p>
          <p className="mt-0.5 text-sm font-medium text-white font-mono-num">{currentHour.humidity}%</p>
        </div>
        <div>
          <p className="text-xs text-white/65">Rain chance</p>
          <p className="mt-0.5 text-sm font-medium text-white font-mono-num">
            {currentHour.precipitationProbability !== null
              ? `${currentHour.precipitationProbability}%`
              : '—'}
          </p>
        </div>
        <div>
          <p className="text-xs text-white/65">Pressure</p>
          <p className="mt-0.5 text-sm font-medium text-white font-mono-num">
            {Math.round(currentHour.pressureMsl)} hPa
          </p>
        </div>
        <div>
          <p className="text-xs text-white/65">Sunrise</p>
          <p className="mt-0.5 text-sm font-medium text-white font-mono-num">
            {formatIsoTime(todaySummary.sunrise, preferences.timeFormat)}
          </p>
        </div>
        <div>
          <p className="text-xs text-white/65">Sunset</p>
          <p className="mt-0.5 text-sm font-medium text-white font-mono-num">
            {formatIsoTime(todaySummary.sunset, preferences.timeFormat)}
          </p>
        </div>
      </div>
    </section>
  );
}

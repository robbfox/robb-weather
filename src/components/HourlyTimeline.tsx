import { Fragment, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Navigation2 } from 'lucide-react';
import { HourlyPoint, UserPreferences } from '../types/weather';
import {
  formatHourLabel,
  formatPrecip,
  formatTemp,
  formatTempWithUnit,
  formatWind,
  getUvLabel,
  getVisibilityLabel,
  windCompass,
} from '../utils/formatters';
import { getWeatherInfo } from '../utils/weatherCodes';
import { WeatherIcon, getWeatherIconColor } from './WeatherIcon';

type HourFilter = 'all' | 'daytime' | 'rain' | 'calm';

interface HourlyTimelineProps {
  hours: HourlyPoint[];
  currentLocalIso: string;
  isAllThreeDays: boolean;
  weathernextAvailable: boolean;
  preferences: UserPreferences;
  selectedHourIso: string | null;
  onSelectHour: (iso: string | null) => void;
}

export function HourlyTimeline({
  hours,
  currentLocalIso,
  isAllThreeDays,
  weathernextAvailable,
  preferences,
  selectedHourIso,
  onSelectHour,
}: HourlyTimelineProps) {
  const [filter, setFilter] = useState<HourFilter>('all');

  const showSpread =
    preferences.model === 'weathernext3' &&
    weathernextAvailable &&
    hours.some((h) => h.tempP10 !== null && h.tempP90 !== null);

  const filteredHours = useMemo(() => {
    switch (filter) {
      case 'daytime':
        return hours.filter((h) => h.isDay);
      case 'rain':
        return hours.filter((h) => h.precipitation >= 0.05 || (h.precipitationProbability ?? 0) >= 35);
      case 'calm':
        return hours.filter((h) => h.precipitation < 0.05 && h.windSpeed < 22);
      default:
        return hours;
    }
  }, [hours, filter]);

  const { minTemp, spanTemp } = useMemo(() => {
    if (hours.length === 0) return { minTemp: 0, spanTemp: 1 };
    const temps = hours.map((h) => h.temperature);
    const min = Math.min(...temps);
    const max = Math.max(...temps);
    return { minTemp: min, spanTemp: Math.max(1, max - min) };
  }, [hours]);

  const formatDayHeader = (dateKey: string) => {
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return dt.toLocaleDateString('en-GB', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
  };

  const renderDetailGrid = (h: HourlyPoint) => (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-4 sm:gap-x-6 gap-y-3 text-xs">
        <div>
          <p className="text-slate-500 dark:text-slate-400">Feels like</p>
          <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100 font-mono-num">
            {formatTempWithUnit(h.apparentTemperature, preferences.tempUnit, 1)}
          </p>
        </div>
        <div>
          <p className="text-slate-500 dark:text-slate-400">Dew point</p>
          <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100 font-mono-num">
            {formatTempWithUnit(h.dewPoint, preferences.tempUnit, 1)}
          </p>
        </div>
        <div>
          <p className="text-slate-500 dark:text-slate-400">Wind gusts</p>
          <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100 font-mono-num">
            {h.windGusts !== null ? formatWind(h.windGusts, preferences.windUnit) : '—'}
          </p>
        </div>
        <div>
          <p className="text-slate-500 dark:text-slate-400">Cloud cover</p>
          <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100 font-mono-num">
            {h.cloudCover}%
          </p>
        </div>
        <div>
          <p className="text-slate-500 dark:text-slate-400">Pressure</p>
          <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100 font-mono-num">
            {Math.round(h.pressureMsl)} hPa
          </p>
        </div>
        <div>
          <p className="text-slate-500 dark:text-slate-400">UV · Visibility</p>
          <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100 font-mono-num">
            {h.uvIndex !== null ? `${h.uvIndex.toFixed(1)} ${getUvLabel(h.uvIndex)}` : '—'} ·{' '}
            {getVisibilityLabel(h.visibility)}
          </p>
        </div>
      </div>
      {h.weatherNextTemperature !== null && (
        <p className="mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          Model comparison: WeatherNext 3{' '}
          <strong className="text-slate-700 dark:text-slate-200">
            {formatTempWithUnit(h.weatherNextTemperature, preferences.tempUnit, 1)}
          </strong>
          {h.tempP10 !== null && h.tempP90 !== null && (
            <>
              {' '}
              (p10–p90: {formatTempWithUnit(h.tempP10, preferences.tempUnit, 1)} to{' '}
              {formatTempWithUnit(h.tempP90, preferences.tempUnit, 1)})
            </>
          )}
          {' · '}Standard model{' '}
          <strong className="text-slate-700 dark:text-slate-200">
            {formatTempWithUnit(h.standardTemperature, preferences.tempUnit, 1)}
          </strong>
        </p>
      )}
    </>
  );

  return (
    <section
      id="hourly"
      className="scroll-mt-24 w-full max-w-full min-w-0 bg-white dark:bg-[#121B2E] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden"
    >
      {/* Header & interactive filter bar */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
            Hour-by-hour forecast
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tap any hour for pressure, dew point, gusts, visibility, and model spread
          </p>
        </div>

        {/* Filter bar: 2x2 or full-width compact row on mobile, inline on tablet+ */}
        <div className="grid grid-cols-4 sm:inline-flex items-center p-1 gap-0.5 rounded-lg bg-slate-100 dark:bg-slate-900/80 border border-slate-200/60 dark:border-slate-800 w-full sm:w-auto min-w-0">
          {(
            [
              ['all', 'All'],
              ['daytime', 'Daylight'],
              ['rain', 'Rain'],
              ['calm', 'Dry'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-1.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                filter === key
                  ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Empty filter result */}
      {filteredHours.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            No hours match this filter
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Try switching back to All to inspect the full forecast window.
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="mt-4 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 cursor-pointer"
          >
            Show all hours
          </button>
        </div>
      ) : (
        <>
          {/* Mobile native stacked layout (fits 100% width with ZERO horizontal scroll on iPhone) */}
          <ul className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/70 w-full max-w-full">
            {filteredHours.map((h, i) => {
              const isExpanded = selectedHourIso === h.time;
              const isCurrent = h.time === currentLocalIso;
              const prev = filteredHours[i - 1];
              const showDayHeader = isAllThreeDays && (!prev || prev.dateKey !== h.dateKey);
              const info = getWeatherInfo(h.weatherCode, h.isDay);

              return (
                <Fragment key={h.time}>
                  {showDayHeader && (
                    <li className="bg-slate-50 dark:bg-slate-900/60 py-2 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {formatDayHeader(h.dateKey)}
                    </li>
                  )}
                  <li className="w-full max-w-full">
                    <button
                      type="button"
                      onClick={() => onSelectHour(isExpanded ? null : h.time)}
                      className={`w-full text-left px-4 py-3 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isExpanded
                          ? 'bg-sky-50/70 dark:bg-sky-950/30'
                          : isCurrent
                          ? 'bg-amber-50/50 dark:bg-amber-950/20'
                          : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      {/* Left: Time + icon + short label */}
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-12 shrink-0">
                          <span className="font-mono-num text-sm font-medium text-slate-900 dark:text-slate-100 block leading-tight">
                            {formatHourLabel(h.hour, preferences.timeFormat)}
                          </span>
                          {isCurrent && (
                            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                              Now
                            </span>
                          )}
                        </div>
                        <WeatherIcon
                          code={h.weatherCode}
                          isDay={h.isDay}
                          className={`w-5 h-5 shrink-0 ${getWeatherIconColor(h.weatherCode, h.isDay)}`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                            {info.shortLabel}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num truncate">
                            <span
                              className={
                                (h.precipitationProbability ?? 0) >= 40 || h.precipitation >= 0.2
                                  ? 'text-sky-700 dark:text-sky-400 font-medium'
                                  : ''
                              }
                            >
                              {h.precipitationProbability !== null ? `${h.precipitationProbability}%` : '—'}
                            </span>
                            {h.precipitation > 0.01 ? ` · ${formatPrecip(h.precipitation, preferences.precipUnit)}` : ''}
                            {' · '}
                            {formatWind(h.windSpeed, preferences.windUnit)} {windCompass(h.windDirection)}
                          </p>
                        </div>
                      </div>

                      {/* Right: Temp + spread + chevron */}
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <span className="font-mono-num text-sm font-semibold text-slate-900 dark:text-slate-50 block leading-tight">
                            {formatTemp(h.temperature, preferences.tempUnit)}
                          </span>
                          {showSpread && h.tempP10 !== null && h.tempP90 !== null && (
                            <span className="font-mono-num text-[10px] text-slate-400 dark:text-slate-500 block leading-tight">
                              {formatTemp(h.tempP10, preferences.tempUnit)}–{formatTemp(h.tempP90, preferences.tempUnit)}
                            </span>
                          )}
                        </div>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-4 py-3.5 bg-slate-50/90 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800/70">
                        {renderDetailGrid(h)}
                      </div>
                    )}
                  </li>
                </Fragment>
              );
            })}
          </ul>

          {/* Tablet/Desktop full-column table */}
          <div className="hidden md:block w-full max-w-full min-w-0 overflow-x-auto overscroll-x-contain subtle-scroll">
            <table className="w-full text-sm border-collapse min-w-[680px]">
              <thead>
                <tr className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40">
                  <th className="py-2.5 pl-6 pr-3 w-28">Time</th>
                  <th className="py-2.5 px-3">Condition</th>
                  <th className="py-2.5 px-3 w-44">Temperature</th>
                  {showSpread && <th className="py-2.5 px-3 w-28">p10–p90</th>}
                  <th className="py-2.5 px-3 w-32">Rain</th>
                  <th className="py-2.5 px-3 w-36">Wind</th>
                  <th className="py-2.5 px-3 w-20 text-right">Humidity</th>
                  <th className="py-2.5 pl-3 pr-6 w-12 text-right">
                    <span className="sr-only">Expand</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {filteredHours.map((h, i) => {
                  const isExpanded = selectedHourIso === h.time;
                  const isCurrent = h.time === currentLocalIso;
                  const prev = filteredHours[i - 1];
                  const showDayHeader = isAllThreeDays && (!prev || prev.dateKey !== h.dateKey);
                  const info = getWeatherInfo(h.weatherCode, h.isDay);
                  const tempBarLeft = ((h.temperature - minTemp) / spanTemp) * 100;

                  return (
                    <Fragment key={h.time}>
                      {showDayHeader && (
                        <tr className="bg-slate-50 dark:bg-slate-900/60">
                          <td
                            colSpan={showSpread ? 8 : 7}
                            className="py-2 px-6 text-xs font-semibold text-slate-600 dark:text-slate-300"
                          >
                            {formatDayHeader(h.dateKey)}
                          </td>
                        </tr>
                      )}
                      <tr
                        onClick={() => onSelectHour(isExpanded ? null : h.time)}
                        className={`group cursor-pointer transition-colors ${
                          isExpanded
                            ? 'bg-sky-50/70 dark:bg-sky-950/30'
                            : isCurrent
                            ? 'bg-amber-50/50 dark:bg-amber-950/20 hover:bg-amber-50/80 dark:hover:bg-amber-950/30'
                            : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-3 pl-6 pr-3 font-mono-num whitespace-nowrap">
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {formatHourLabel(h.hour, preferences.timeFormat)}
                          </span>
                          {isCurrent && (
                            <span className="ml-2 text-xs text-amber-700 dark:text-amber-400 font-sans font-medium">
                              Now
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-200">
                            <WeatherIcon
                              code={h.weatherCode}
                              isDay={h.isDay}
                              className={`w-4 h-4 shrink-0 ${getWeatherIconColor(h.weatherCode, h.isDay)}`}
                            />
                            <span>{info.shortLabel}</span>
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-50 w-9">
                              {formatTemp(h.temperature, preferences.tempUnit)}
                            </span>
                            <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 relative">
                              <span
                                className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-sky-500 dark:bg-sky-400 ring-2 ring-white dark:ring-[#121B2E]"
                                style={{ left: `calc(${tempBarLeft}% - 5px)` }}
                              />
                            </div>
                          </div>
                        </td>

                        {showSpread && (
                          <td className="py-3 px-3 font-mono-num text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {h.tempP10 !== null && h.tempP90 !== null
                              ? `${formatTemp(h.tempP10, preferences.tempUnit)}–${formatTemp(h.tempP90, preferences.tempUnit)}`
                              : '—'}
                          </td>
                        )}

                        <td className="py-3 px-3 font-mono-num whitespace-nowrap">
                          <span
                            className={
                              (h.precipitationProbability ?? 0) >= 40 || h.precipitation >= 0.2
                                ? 'text-sky-700 dark:text-sky-400 font-medium'
                                : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            {h.precipitationProbability !== null ? `${h.precipitationProbability}%` : '—'}
                          </span>
                          {h.precipitation > 0.01 && (
                            <span className="ml-1.5 text-xs text-slate-500 dark:text-slate-400">
                              · {formatPrecip(h.precipitation, preferences.precipUnit)}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3 font-mono-num text-slate-700 dark:text-slate-200 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            <Navigation2
                              className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0"
                              style={{ transform: `rotate(${(h.windDirection + 180) % 360}deg)` }}
                              aria-hidden="true"
                            />
                            <span>{formatWind(h.windSpeed, preferences.windUnit)}</span>
                            <span className="text-xs text-slate-400 dark:text-slate-500 font-sans">
                              {windCompass(h.windDirection)}
                            </span>
                          </span>
                        </td>

                        <td className="py-3 px-3 font-mono-num text-right text-slate-600 dark:text-slate-300">
                          {h.humidity}%
                        </td>

                        <td className="py-3 pl-3 pr-6 text-right">
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 inline text-sky-600 dark:text-sky-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 inline text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200" />
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/90 dark:bg-slate-900/50">
                          <td colSpan={showSpread ? 8 : 7} className="px-6 py-4">
                            {renderDetailGrid(h)}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

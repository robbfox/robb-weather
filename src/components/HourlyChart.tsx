import { useMemo, useRef, useState } from 'react';
import { HourlyPoint, UserPreferences, WeatherModel } from '../types/weather';
import {
  convertPrecip,
  convertTemp,
  convertWind,
  formatHourLabel,
  formatPrecip,
  formatTempWithUnit,
  formatWind,
  windCompass,
} from '../utils/formatters';
import { getWeatherInfo } from '../utils/weatherCodes';
import { WeatherIcon, getWeatherIconColor } from './WeatherIcon';

type ChartMetric = 'temp' | 'rain' | 'wind' | 'sky';

interface HourlyChartProps {
  hours: HourlyPoint[];
  currentLocalIso: string;
  weathernextAvailable: boolean;
  isAllThreeDays: boolean;
  preferences: UserPreferences;
  selectedHourIso: string | null;
  onSelectHour: (iso: string) => void;
  onChangeModel: (model: WeatherModel) => void;
}

const CHART_WIDTH = 920;
const CHART_HEIGHT = 250;
const PAD_LEFT = 48;
const PAD_RIGHT = 24;
const PAD_TOP = 26;
const PAD_BOTTOM = 40;

const INNER_W = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
const INNER_H = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function HourlyChart({
  hours,
  currentLocalIso,
  weathernextAvailable,
  isAllThreeDays,
  preferences,
  selectedHourIso,
  onSelectHour,
  onChangeModel,
}: HourlyChartProps) {
  const [metric, setMetric] = useState<ChartMetric>('temp');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const showEnsembleBand =
    metric === 'temp' &&
    preferences.model === 'weathernext3' &&
    weathernextAvailable &&
    hours.some((h) => h.tempP10 !== null && h.tempP90 !== null);

  const activeIdx = useMemo(() => {
    if (hoverIdx !== null && hours[hoverIdx]) return hoverIdx;
    if (selectedHourIso) {
      const idx = hours.findIndex((h) => h.time === selectedHourIso);
      if (idx >= 0) return idx;
    }
    const curIdx = hours.findIndex((h) => h.time === currentLocalIso);
    return curIdx >= 0 ? curIdx : 0;
  }, [hoverIdx, selectedHourIso, currentLocalIso, hours]);

  const xForIndex = (i: number) =>
    hours.length <= 1 ? PAD_LEFT + INNER_W / 2 : PAD_LEFT + (i / (hours.length - 1)) * INNER_W;

  // Compute y scale per metric
  const scales = useMemo(() => {
    if (hours.length === 0) {
      return { min: 0, max: 10, ticks: [0, 5, 10], unitSuffix: '' };
    }
    if (metric === 'temp') {
      const values: number[] = [];
      for (const h of hours) {
        values.push(convertTemp(h.temperature, preferences.tempUnit));
        if (showEnsembleBand && h.tempP10 !== null && h.tempP90 !== null) {
          values.push(convertTemp(h.tempP10, preferences.tempUnit));
          values.push(convertTemp(h.tempP90, preferences.tempUnit));
        }
      }
      const rawMin = Math.min(...values);
      const rawMax = Math.max(...values);
      const min = Math.floor(rawMin - 1.5);
      const max = Math.ceil(rawMax + 1.5);
      const span = Math.max(4, max - min);
      const step = Math.max(1, Math.round(span / 4));
      const ticks: number[] = [];
      for (let v = min; v <= max; v += step) ticks.push(v);
      return { min, max, ticks, unitSuffix: '°' };
    }
    if (metric === 'rain') {
      const maxPrecip = Math.max(
        preferences.precipUnit === 'in' ? 0.1 : 2,
        ...hours.map((h) => convertPrecip(h.precipitation, preferences.precipUnit))
      );
      return {
        min: 0,
        max: 100,
        maxPrecip: maxPrecip * 1.25,
        ticks: [0, 25, 50, 75, 100],
        unitSuffix: '%',
      };
    }
    if (metric === 'wind') {
      const vals = hours.flatMap((h) => [
        convertWind(h.windSpeed, preferences.windUnit),
        h.windGusts !== null ? convertWind(h.windGusts, preferences.windUnit) : 0,
      ]);
      const rawMax = Math.max(15, Math.ceil(Math.max(...vals) * 1.15 / 5) * 5);
      return {
        min: 0,
        max: rawMax,
        ticks: [0, Math.round(rawMax / 3), Math.round((rawMax * 2) / 3), rawMax],
        unitSuffix: '',
      };
    }
    return { min: 0, max: 100, ticks: [0, 25, 50, 75, 100], unitSuffix: '%' };
  }, [hours, metric, preferences.tempUnit, preferences.windUnit, preferences.precipUnit, showEnsembleBand]);

  const yForValue = (val: number) => {
    const ratio = (val - scales.min) / Math.max(0.0001, scales.max - scales.min);
    return PAD_TOP + INNER_H - ratio * INNER_H;
  };

  // Build SVG paths
  const primaryPoints = useMemo(() => {
    return hours.map((h, i) => {
      let val = 0;
      if (metric === 'temp') val = convertTemp(h.temperature, preferences.tempUnit);
      else if (metric === 'rain') val = h.precipitationProbability ?? 0;
      else if (metric === 'wind') val = convertWind(h.windSpeed, preferences.windUnit);
      else val = h.cloudCover;
      return { x: xForIndex(i), y: yForValue(val) };
    });
  }, [hours, metric, preferences.tempUnit, preferences.windUnit, scales]);

  const primaryPath = useMemo(() => buildSmoothPath(primaryPoints), [primaryPoints]);

  const areaPath = useMemo(() => {
    if (primaryPoints.length === 0) return '';
    const baseline = PAD_TOP + INNER_H;
    const first = primaryPoints[0];
    const last = primaryPoints[primaryPoints.length - 1];
    return `${primaryPath} L ${last.x.toFixed(1)} ${baseline.toFixed(1)} L ${first.x.toFixed(1)} ${baseline.toFixed(1)} Z`;
  }, [primaryPath, primaryPoints]);

  // Ensemble uncertainty band (WeatherNext 3 p10–p90)
  const bandPath = useMemo(() => {
    if (!showEnsembleBand || hours.length < 2) return '';
    const upper = hours.map((h, i) => ({
      x: xForIndex(i),
      y: yForValue(convertTemp(h.tempP90 ?? h.temperature, preferences.tempUnit)),
    }));
    const lower = [...hours].reverse().map((h, revI) => {
      const origI = hours.length - 1 - revI;
      return {
        x: xForIndex(origI),
        y: yForValue(convertTemp(h.tempP10 ?? h.temperature, preferences.tempUnit)),
      };
    });
    const topStr = buildSmoothPath(upper);
    const botStr = lower
      .map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    return `${topStr} ${botStr} Z`;
  }, [showEnsembleBand, hours, preferences.tempUnit, scales]);

  // Secondary curve (Wind gusts or UV index scaled to 0-100)
  const secondaryPath = useMemo(() => {
    if (metric === 'wind') {
      const pts = hours
        .filter((h) => h.windGusts !== null)
        .map((h) => {
          const idx = hours.indexOf(h);
          return { x: xForIndex(idx), y: yForValue(convertWind(h.windGusts ?? h.windSpeed, preferences.windUnit)) };
        });
      return pts.length > 1 ? buildSmoothPath(pts) : '';
    }
    if (metric === 'sky') {
      const pts = hours.map((h, i) => ({
        x: xForIndex(i),
        y: yForValue(Math.min(100, (h.uvIndex ?? 0) * 10)),
      }));
      return pts.length > 1 ? buildSmoothPath(pts) : '';
    }
    return '';
  }, [metric, hours, preferences.windUnit, scales]);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg || hours.length === 0) return;
    const rect = svg.getBoundingClientRect();
    const xRatio = (e.clientX - rect.left) / rect.width;
    const viewX = xRatio * CHART_WIDTH;
    const clamped = Math.max(0, Math.min(1, (viewX - PAD_LEFT) / INNER_W));
    const idx = Math.round(clamped * (hours.length - 1));
    setHoverIdx(idx);
  };

  const handlePointerClick = () => {
    if (hoverIdx !== null && hours[hoverIdx]) {
      onSelectHour(hours[hoverIdx].time);
    }
  };

  const dayDividers = useMemo(() => {
    if (!isAllThreeDays) return [];
    const list: { index: number; label: string }[] = [];
    for (let i = 1; i < hours.length; i++) {
      if (hours[i].dateKey !== hours[i - 1].dateKey) {
        const [y, m, d] = hours[i].dateKey.split('-').map(Number);
        const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
        list.push({
          index: i,
          label: dt.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }),
        });
      }
    }
    return list;
  }, [hours, isAllThreeDays]);

  const activeHour = hours[activeIdx];
  const currentIdx = hours.findIndex((h) => h.time === currentLocalIso);
  const strokeColor =
    metric === 'temp'
      ? '#0284C7'
      : metric === 'rain'
      ? '#2563EB'
      : metric === 'wind'
      ? '#0D9488'
      : '#64748B';

  const labelStep = isAllThreeDays ? 6 : 3;

  return (
    <section
      id="chart"
      className="scroll-mt-24 w-full max-w-full min-w-0 overflow-x-clip bg-white dark:bg-[#121B2E] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-6"
    >
      {/* Toolbar: Title + Metric Tabs + Model Switch */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
            {isAllThreeDays ? '72-hour forecast curve' : '24-hour forecast curve'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {metric === 'temp' && showEnsembleBand
              ? 'Line shows WeatherNext 3 ensemble mean; shaded band shows p10–p90 spread.'
              : metric === 'temp'
              ? 'Hourly temperature progression across the selected window.'
              : metric === 'rain'
              ? 'Bars show precipitation volume; line tracks probability of rain.'
              : metric === 'wind'
              ? 'Solid line shows sustained wind; dashed line shows peak gusts.'
              : 'Shaded curve shows cloud cover %; amber line shows UV index (×10 scale).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full lg:w-auto min-w-0 max-w-full">
          {/* Metric selector */}
          <div className="max-w-full overflow-x-auto subtle-scroll rounded-lg bg-slate-100 dark:bg-slate-900/80 border border-slate-200/60 dark:border-slate-800">
            <div className="inline-flex items-center p-1 min-w-max">
              {(
                [
                  ['temp', 'Temperature'],
                  ['rain', 'Rain'],
                  ['wind', 'Wind'],
                  ['sky', 'Cloud & UV'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMetric(key)}
                  className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                    metric === key
                      ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Model toggle */}
          {weathernextAvailable && (
            <div
              className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900/80 border border-slate-200/60 dark:border-slate-800"
              role="group"
              aria-label="Forecast model"
            >
              <button
                type="button"
                onClick={() => onChangeModel('weathernext3')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  preferences.model === 'weathernext3'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                WeatherNext 3
              </button>
              <button
                type="button"
                onClick={() => onChangeModel('standard')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  preferences.model === 'standard'
                    ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Standard
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Live readout bar synced to hovered/selected hour */}
      {activeHour && (
        <div className="pt-4 pb-2 flex flex-wrap items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-50">
              {formatHourLabel(activeHour.hour, preferences.timeFormat)}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {activeHour.dateKey.slice(5)}
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
              <WeatherIcon
                code={activeHour.weatherCode}
                isDay={activeHour.isDay}
                className={`w-4 h-4 ${getWeatherIconColor(activeHour.weatherCode, activeHour.isDay)}`}
              />
              {getWeatherInfo(activeHour.weatherCode, activeHour.isDay).label}
            </span>
          </div>

          <div className="flex items-center gap-4 flex-wrap text-xs sm:text-sm font-mono-num text-slate-700 dark:text-slate-200">
            <span>
              <span className="text-slate-400 dark:text-slate-500 font-sans mr-1">Temp</span>
              <strong>{formatTempWithUnit(activeHour.temperature, preferences.tempUnit)}</strong>
              {showEnsembleBand && activeHour.tempP10 !== null && activeHour.tempP90 !== null && (
                <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">
                  ({formatTempWithUnit(activeHour.tempP10, preferences.tempUnit)}–
                  {formatTempWithUnit(activeHour.tempP90, preferences.tempUnit)})
                </span>
              )}
            </span>
            <span>
              <span className="text-slate-400 dark:text-slate-500 font-sans mr-1">Rain</span>
              {activeHour.precipitationProbability !== null ? `${activeHour.precipitationProbability}%` : '—'} ·{' '}
              {formatPrecip(activeHour.precipitation, preferences.precipUnit)}
            </span>
            <span>
              <span className="text-slate-400 dark:text-slate-500 font-sans mr-1">Wind</span>
              {formatWind(activeHour.windSpeed, preferences.windUnit)}{' '}
              {windCompass(activeHour.windDirection)}
            </span>
          </div>
        </div>
      )}

      {/* Interactive SVG Chart */}
      <div className="w-full max-w-full min-w-0 overflow-x-auto overscroll-x-contain subtle-scroll [-webkit-overflow-scrolling:touch]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="w-full min-w-[580px] h-auto select-none cursor-crosshair"
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHoverIdx(null)}
          onClick={handlePointerClick}
          role="img"
          aria-label="Interactive hourly weather chart"
        >
          <defs>
            <linearGradient id="primaryAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.18" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines & Y ticks */}
          {scales.ticks.map((tick) => {
            const y = yForValue(tick);
            return (
              <g key={tick}>
                <line
                  x1={PAD_LEFT}
                  x2={CHART_WIDTH - PAD_RIGHT}
                  y1={y}
                  y2={y}
                  className="stroke-slate-100 dark:stroke-slate-800/90"
                  strokeWidth="1"
                />
                <text
                  x={PAD_LEFT - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[11px] font-mono"
                >
                  {tick}
                  {scales.unitSuffix}
                </text>
              </g>
            );
          })}

          {/* Day dividers when viewing all 72 hours */}
          {dayDividers.map((div) => {
            const x = xForIndex(div.index);
            return (
              <g key={div.label}>
                <line
                  x1={x}
                  x2={x}
                  y1={PAD_TOP - 8}
                  y2={PAD_TOP + INNER_H}
                  className="stroke-slate-300 dark:stroke-slate-700"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <text
                  x={x + 6}
                  y={PAD_TOP - 10}
                  className="fill-slate-500 dark:fill-slate-400 text-[10px] font-medium"
                >
                  {div.label}
                </text>
              </g>
            );
          })}

          {/* Precipitation bars underneath line when in rain metric */}
          {metric === 'rain' &&
            hours.map((h, i) => {
              const mmVal = convertPrecip(h.precipitation, preferences.precipUnit);
              if (mmVal <= 0) return null;
              const maxP = (scales as { maxPrecip?: number }).maxPrecip ?? 2;
              const barH = Math.max(4, Math.min(INNER_H, (mmVal / maxP) * INNER_H));
              const x = xForIndex(i);
              const bw = Math.max(3, INNER_W / hours.length - 3);
              return (
                <rect
                  key={h.time}
                  x={x - bw / 2}
                  y={PAD_TOP + INNER_H - barH}
                  width={bw}
                  height={barH}
                  rx="2"
                  className="fill-sky-500/45 dark:fill-sky-400/45"
                />
              );
            })}

          {/* Ensemble uncertainty band (p10-p90) */}
          {showEnsembleBand && bandPath && (
            <path d={bandPath} className="fill-sky-500/15 dark:fill-sky-400/20" />
          )}

          {/* Area fill (non-rain or sky) */}
          {metric !== 'rain' && (
            <path d={areaPath} fill="url(#primaryAreaGrad)" />
          )}

          {/* Secondary dashed line (Wind gusts / UV) */}
          {secondaryPath && (
            <path
              d={secondaryPath}
              fill="none"
              stroke={metric === 'sky' ? '#D97706' : '#0F766E'}
              strokeWidth={1.75}
              strokeDasharray="4 4"
            />
          )}

          {/* Primary curve */}
          <path
            d={primaryPath}
            fill="none"
            stroke={strokeColor}
            strokeWidth={2.5}
            strokeLinecap="round"
          />

          {/* Current hour subtle marker */}
          {currentIdx >= 0 && (
            <line
              x1={xForIndex(currentIdx)}
              x2={xForIndex(currentIdx)}
              y1={PAD_TOP}
              y2={PAD_TOP + INNER_H}
              className="stroke-amber-500/60"
              strokeDasharray="2 3"
              strokeWidth="1.25"
            />
          )}

          {/* Active hover / selected crosshair & dot */}
          {activeHour && primaryPoints[activeIdx] && (
            <g>
              <line
                x1={primaryPoints[activeIdx].x}
                x2={primaryPoints[activeIdx].x}
                y1={PAD_TOP}
                y2={PAD_TOP + INNER_H}
                stroke={strokeColor}
                strokeOpacity="0.45"
                strokeWidth="1.25"
              />
              <circle
                cx={primaryPoints[activeIdx].x}
                cy={primaryPoints[activeIdx].y}
                r="5"
                fill={strokeColor}
                className="stroke-white dark:stroke-[#121B2E]"
                strokeWidth="2.5"
              />
            </g>
          )}

          {/* X-axis hour ticks */}
          {hours.map((h, i) => {
            if (i % labelStep !== 0 && i !== hours.length - 1) return null;
            const x = xForIndex(i);
            return (
              <text
                key={h.time}
                x={x}
                y={CHART_HEIGHT - 12}
                textAnchor="middle"
                className="fill-slate-400 dark:fill-slate-500 text-[11px] font-mono"
              >
                {formatHourLabel(h.hour, preferences.timeFormat)}
              </text>
            );
          })}
        </svg>
      </div>
    </section>
  );
}

import { DailySummary, UserPreferences } from '../types/weather';
import { formatPrecip, formatTemp, formatWind } from '../utils/formatters';
import { getWeatherInfo } from '../utils/weatherCodes';
import { WeatherIcon, getWeatherIconColor } from './WeatherIcon';

interface DaySummaryStripProps {
  days: DailySummary[];
  selectedView: number | 'all';
  onSelectView: (view: number | 'all') => void;
  preferences: UserPreferences;
}

export function DaySummaryStrip({
  days,
  selectedView,
  onSelectView,
  preferences,
}: DaySummaryStripProps) {
  const allTemps = days.flatMap((d) => [d.tempMin, d.tempMax]);
  const globalMin = allTemps.length ? Math.min(...allTemps) : 0;
  const globalMax = allTemps.length ? Math.max(...allTemps) : 10;
  const rangeSpan = Math.max(1, globalMax - globalMin);

  return (
    <section id="days" className="scroll-mt-24 w-full max-w-full min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
            Next three days
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Select a day to focus its 24-hour curve and hourly breakdown
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelectView(selectedView === 'all' ? 0 : 'all')}
          className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            selectedView === 'all'
              ? 'bg-slate-900 text-white border-slate-900 dark:bg-sky-500 dark:text-slate-950 dark:border-sky-500'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-[#121B2E] dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800/80'
          }`}
        >
          {selectedView === 'all' ? 'Viewing all 72 hours' : 'Compare all 72 hours'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {days.map((day, index) => {
          const isSelected = selectedView === index;
          const info = getWeatherInfo(day.weatherCode, true);
          const barLeft = ((day.tempMin - globalMin) / rangeSpan) * 100;
          const barWidth = Math.max(8, ((day.tempMax - day.tempMin) / rangeSpan) * 100);

          return (
            <button
              key={day.dateKey}
              type="button"
              onClick={() => onSelectView(index)}
              aria-pressed={isSelected}
              className={`text-left rounded-2xl p-5 border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                isSelected
                  ? 'bg-white dark:bg-[#121B2E] border-sky-600 dark:border-sky-400 shadow-sm'
                  : 'bg-white/80 dark:bg-[#121B2E]/70 border-slate-200/90 dark:border-slate-800 hover:bg-white dark:hover:bg-[#121B2E] hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-semibold text-slate-900 dark:text-slate-50">
                      {day.label}
                    </span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                      ·
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                      {day.shortDate}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {info.label}
                  </p>
                </div>
                <WeatherIcon
                  code={day.weatherCode}
                  isDay={true}
                  className={`w-6 h-6 shrink-0 ${getWeatherIconColor(day.weatherCode, true)}`}
                />
              </div>

              {/* Temperature range bar relative to 3-day span */}
              <div className="mt-4 flex items-center gap-3">
                <span className="text-sm font-medium text-slate-500 dark:text-slate-400 font-mono-num w-9">
                  {formatTemp(day.tempMin, preferences.tempUnit)}
                </span>
                <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
                  <div
                    className={`absolute top-0 bottom-0 rounded-full ${
                      isSelected
                        ? 'bg-gradient-to-r from-sky-500 to-amber-500'
                        : 'bg-gradient-to-r from-sky-400/80 to-amber-400/80'
                    }`}
                    style={{ left: `${barLeft}%`, width: `${barWidth}%` }}
                  />
                </div>
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-50 font-mono-num w-9 text-right">
                  {formatTemp(day.tempMax, preferences.tempUnit)}
                </span>
              </div>

              {/* Quiet inline metadata footer */}
              <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span>
                  Rain {day.precipProbMax}% · {formatPrecip(day.precipTotal, preferences.precipUnit)}
                </span>
                <span>Wind to {formatWind(day.windMax, preferences.windUnit)}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

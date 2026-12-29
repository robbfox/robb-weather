import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';
import { getWeatherInfo } from '../utils/weatherCodes';

interface WeatherIconProps {
  code: number;
  isDay?: boolean;
  className?: string;
  strokeWidth?: number;
}

export function WeatherIcon({ code, isDay = true, className = 'w-5 h-5', strokeWidth = 1.75 }: WeatherIconProps) {
  const { icon } = getWeatherInfo(code, isDay);

  switch (icon) {
    case 'sun':
      return <Sun className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'moon':
      return <Moon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'cloud-sun':
      return <CloudSun className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'cloud-moon':
      return <CloudMoon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'cloud':
      return <Cloud className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'fog':
      return <CloudFog className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'drizzle':
      return <CloudDrizzle className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'rain':
    case 'heavy-rain':
      return <CloudRain className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'snow':
      return <CloudSnow className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'thunder':
      return <CloudLightning className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    default:
      return <CloudSun className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
  }
}

export function getWeatherIconColor(code: number, isDay = true): string {
  const { icon } = getWeatherInfo(code, isDay);
  switch (icon) {
    case 'sun':
      return 'text-amber-500 dark:text-amber-400';
    case 'moon':
      return 'text-indigo-400 dark:text-indigo-300';
    case 'cloud-sun':
      return 'text-amber-500/90 dark:text-amber-300';
    case 'cloud-moon':
      return 'text-slate-400 dark:text-indigo-300';
    case 'drizzle':
    case 'rain':
    case 'heavy-rain':
      return 'text-sky-600 dark:text-sky-400';
    case 'snow':
      return 'text-cyan-600 dark:text-cyan-300';
    case 'thunder':
      return 'text-indigo-600 dark:text-indigo-400';
    default:
      return 'text-slate-500 dark:text-slate-400';
  }
}

import React from 'react';
import { Sun, Cloud, CloudRain, CloudLightning, Snowflake, Wind, Droplets, AlertTriangle, Sparkles } from 'lucide-react';

function WeatherIcon({ condition, size = 8 }) {
  const cls = `w-${size} h-${size}`;
  switch (condition) {
    case 'Clear':        return <Sun className={`${cls} text-yellow-500`} />;
    case 'Clouds':       return <Cloud className={`${cls} text-gray-400`} />;
    case 'Rain':         return <CloudRain className={`${cls} text-blue-500`} />;
    case 'Thunderstorm': return <CloudLightning className={`${cls} text-purple-500`} />;
    case 'Snow':         return <Snowflake className={`${cls} text-blue-300`} />;
    default:             return <Wind className={`${cls} text-gray-400`} />;
  }
}

export default function WeatherCard({ weatherData }) {
  if (!weatherData) {
    return (
      <div className="bg-gray-50 rounded-xl p-6 text-center text-gray-500 border border-gray-200">
        <Cloud className="w-10 h-10 mx-auto mb-2 text-gray-300" />
        <p className="text-sm font-medium">No weather data recorded</p>
      </div>
    );
  }

  const {
    temperature, condition, description, humidity,
    windSpeed, rainProbability, uvIndex, source, city,
    date, isUnavailable, forecastType, forecastNote
  } = weatherData;

  return (
    <div className="bg-gradient-to-br from-blue-50 via-indigo-50 to-white rounded-xl p-6 border border-blue-100 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <WeatherIcon condition={condition} size={10} />
            <span className="text-3xl font-extrabold text-gray-900">{temperature}°C</span>
          </div>
          <p className="text-sm font-semibold text-gray-700 capitalize">{description || condition}</p>
          <p className="text-xs text-gray-400 mt-0.5 font-medium">
            📍 {city} · 📅 {date && new Date(date).toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric' })}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
            source === 'openweathermap'
              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
              : 'bg-indigo-100 text-indigo-800 border-indigo-200'
          }`}>
            {source === 'openweathermap' ? '🌐 Live API' : '⚡ Weather Engine'}
          </span>
          {forecastType && (
            <span className="text-[11px] text-gray-500 bg-white/80 px-2 py-0.5 rounded border border-gray-200 font-medium">
              {forecastType}
            </span>
          )}
        </div>
      </div>

      {/* Forecast Unavailable Warning / Qualified Fallback Banner */}
      {isUnavailable && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-900">Forecast Data Range Notice</p>
            <p className="text-amber-800 mt-0.5">
              {forecastNote || 'Direct forecast data is unavailable for dates beyond the standard forecast window. Qualified seasonal climate averages are provided.'}
            </p>
          </div>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-3">
        {humidity !== undefined && (
          <div className="flex items-center gap-2.5 bg-white/80 rounded-lg p-3 border border-gray-100 shadow-2xs">
            <Droplets className="w-4 h-4 text-blue-500 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500 font-medium">Humidity</p>
              <p className="text-sm font-bold text-gray-800">{humidity}%</p>
            </div>
          </div>
        )}
        {windSpeed !== undefined && (
          <div className="flex items-center gap-2.5 bg-white/80 rounded-lg p-3 border border-gray-100 shadow-2xs">
            <Wind className="w-4 h-4 text-cyan-500 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500 font-medium">Wind Speed</p>
              <p className="text-sm font-bold text-gray-800">{windSpeed} km/h</p>
            </div>
          </div>
        )}
        {rainProbability !== undefined && (
          <div className="flex items-center gap-2.5 bg-white/80 rounded-lg p-3 border border-gray-100 shadow-2xs">
            <CloudRain className="w-4 h-4 text-indigo-500 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500 font-medium">Rain Probability</p>
              <p className="text-sm font-bold text-gray-800">{rainProbability}%</p>
            </div>
          </div>
        )}
        {uvIndex !== undefined && (
          <div className="flex items-center gap-2.5 bg-white/80 rounded-lg p-3 border border-gray-100 shadow-2xs">
            <Sun className="w-4 h-4 text-orange-400 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500 font-medium">UV Index</p>
              <p className="text-sm font-bold text-gray-800">
                {uvIndex} <span className="text-xs font-normal text-gray-500">{uvIndex >= 8 ? '(Very High)' : uvIndex >= 5 ? '(Moderate)' : '(Low)'}</span>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

'use strict';

/**
 * Generates ONE meaningful recommendation string based on
 * weather conditions, trip type, and available weather data.
 *
 * For dates beyond the available forecast range, clearly indicates
 * that forecast data is unavailable and provides an appropriately qualified fallback.
 *
 * @param {object} weatherData - Result from weatherService.getWeather()
 * @param {string} tripType    - 'Vacation' | 'Business' | 'Adventure'
 * @returns {string} One meaningful recommendation string
 */
function generateRecommendation(weatherData, tripType) {
  if (!weatherData) {
    return 'Weather data unavailable — please check local forecasts before travelling.';
  }

  const { condition, temperature, uvIndex, rainProbability, isUnavailable } = weatherData;

  // Determine base recommendation string according to assessment business rules
  let baseRecommendation = '';

  // Rule 1: Adventure trip with rain
  if ((condition === 'Rain' || condition === 'Thunderstorm' || (rainProbability && rainProbability >= 65)) && tripType === 'Adventure') {
    baseRecommendation = 'Rain is expected — check outdoor activity safety and consider rescheduling adventure activities.';
  }
  // Rule 2: Rainy weather
  else if (condition === 'Rain' || condition === 'Thunderstorm' || (rainProbability && rainProbability >= 60)) {
    baseRecommendation = 'High chance of rain — carry an umbrella and plan indoor activities.';
  }
  // Rule 3: Hot weather
  else if (temperature > 32) {
    baseRecommendation = 'Hot temperatures expected — stay hydrated and avoid long outdoor walks.';
  }
  // Rule 4: High UV
  else if (uvIndex >= 8) {
    baseRecommendation = 'High UV levels expected — use sunscreen and avoid prolonged sun exposure.';
  }
  // Rule 5: Sunny weather on vacation
  else if ((condition === 'Clear' || condition === 'Sunny') && tripType === 'Vacation') {
    baseRecommendation = 'Expect sunny skies — perfect for outdoor sightseeing!';
  }
  // Rule 6: Snow weather
  else if (condition === 'Snow') {
    baseRecommendation = 'Snow expected — dress warmly and check for travel disruptions.';
  }
  // Rule 7: Moderate default
  else {
    baseRecommendation = 'Weather conditions are moderate — enjoy your trip!';
  }

  // For dates beyond the available forecast range, qualify the recommendation
  if (isUnavailable) {
    return `Forecast data unavailable beyond forecast range (seasonal climate averages used): ${baseRecommendation} Please verify live forecasts closer to your departure date.`;
  }

  return baseRecommendation;
}

module.exports = { generateRecommendation };

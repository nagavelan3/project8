'use strict';

const { Router } = require('express');
const { getWeather } = require('../services/weatherService');
const { generateRecommendation } = require('../services/recommendationEngine');

const router = Router();

// ─── GET /api/weather/:city ───────────────────────────────────────────────────
router.get('/:city', async (req, res, next) => {
  try {
    const { city } = req.params;
    const { date, tripType } = req.query;
    const travelDate = date || new Date().toISOString().split('T')[0];

    const weatherData = await getWeather(city, travelDate);
    const recommendation = tripType ? generateRecommendation(weatherData, tripType) : null;

    res.json({
      success: true,
      data: { ...weatherData, recommendation },
      message: 'Weather data retrieved.'
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

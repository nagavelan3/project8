@echo off
echo ==============================================================
echo  Starting Weather-Based Travel Recommendation Service...
echo ==============================================================
echo.
echo [1/2] Launching Backend Server on port 5000...
start "Backend - Weather Travel Service (Port 5000)" cmd /k "cd /d %~dp0backend && npm start"

echo [2/2] Launching Frontend Vite App on port 5173...
start "Frontend - Weather Travel Service (Port 5173)" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ==============================================================
echo  Both servers are starting!
echo  Backend:  http://localhost:5000/api
echo  Frontend: http://localhost:5173
echo ==============================================================
echo.
pause

# Weather-Based Travel Recommendation Service

A complete, functional, professional enterprise web application for the **Weather-Based Travel Recommendation Service**, built to fulfill all technical and workflow requirements.

---

## 🌟 Executive Overview

The application empowers enterprise users to request weather-intelligent travel itineraries. It automatically queries destination climate data (making exactly one API call), evaluates condition-specific recommendations, pauses/resumes SLA timers according to managerial budget approval rules, assigns support fulfillment groups by trip type, and orchestrates task fulfillment to automated closure with transactional email notifications.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite |
| **Styling** | Tailwind CSS (Enterprise Design System) |
| **Backend** | Node.js & Express.js |
| **Database** | In-Memory Structured Mock Database with live SLA state tracking |
| **API Integration** | OpenWeatherMap API + Deterministic Mock Weather Engine (No API key required) |
| **HTTP Client** | Axios with request/response interceptors & role headers |
| **Icons** | Lucide React |

---

## 🚀 Quick Start Guide

### 1. Automated Start (One Click)

- **Windows Batch**: Double-click `start.bat` in the project root.
- **PowerShell**: Run `./start.ps1` from the project root.

### 2. Manual Start

#### Start Backend:
```bash
cd backend
npm install
npm start
# Server listens on http://localhost:5000
```

#### Start Frontend:
```bash
cd frontend
npm install
npm run dev
# Vite client runs on http://localhost:5173
```

Visit **[http://localhost:5173](http://localhost:5173)** in your browser.

---

## 👥 Demo Accounts & Role-Based Access

Click the quick-login buttons on the login page or enter the credentials below:

| Account Name | Email | Password | Role | Permissions & Access |
|---|---|---|---|---|
| **Alice Johnson** | `alice@demo.com` | `demo123` | **Requester** | Create new travel requests, view personal requests, track SLA and fulfillment |
| **Bob Manager** | `bob@demo.com` | `demo123` | **Manager** | Review pending high-budget requests, approve, reject, leave comments |
| **Carol Support** | `carol@demo.com` | `demo123` | **Support** | Complete the 3 fulfillment tasks in the Travel Desk Support Group |

---

## 📋 Comprehensive Feature Checklist

### 1. Service Selection & Dynamic Form Rules
- **Dashboard Service Card**: Users can click the prominent **"Weather-Based Travel Recommendation"** card on the dashboard.
- **Progressive Disclosure**:
  1. Initially, *only* the **Destination City** field is visible with autocomplete suggestions for 20+ global cities.
  2. If Destination City is empty, all other fields remain completely hidden.
  3. Once entered, the remaining fields (*Travel Date*, *Trip Type*, *Budget Range*, *Special Needs?*) dynamically reveal.
  4. If **Special Needs?** is toggled to **Yes**, the **Notes** textarea dynamically displays and is mandatory.
  5. If toggled to **No**, the Notes field is hidden and reset.

### 2. Business Validation Rules
- **Past Date**: Prevents submission and displays:
  > *"Travel Date cannot be in the past."*
- **Beyond 12 Months**: Prevents submission and displays:
  > *"Travel Date must be within the next 12 months."*
- **Form Submission Guard**: Form submission is blocked while validation errors persist.

### 3. Weather API Integration (Single Call)
- Exactly **ONE** weather API call is made per submission (`getWeather(city, date)`).
- Extracts and presents all 6 core metrics:
  - Temperature (°C)
  - Weather condition & description
  - Rain probability (%)
  - UV index
  - Humidity (%)
  - Wind speed (km/h)
- **Forecast Window Intelligence**:
  - Near-term / today: Uses current weather.
  - 1–14 days: Uses forecast data.
  - Beyond 14 days: Clearly flags forecast data as unavailable and provides an appropriately qualified seasonal fallback recommendation.
- Supports live OpenWeatherMap when `OPENWEATHERMAP_API_KEY` is added to `backend/.env`. Defaults to built-in mock weather engine requiring no external configuration.

### 4. Weather Recommendation Engine
Generates ONE meaningful recommendation string based on conditions and trip type:
- **Adventure trip with rain**: *"Rain is expected — check outdoor activity safety and consider rescheduling adventure activities."*
- **Rainy weather**: *"High chance of rain — carry an umbrella and plan indoor activities."*
- **Hot weather (>32°C)**: *"Hot temperatures expected — stay hydrated and avoid long outdoor walks."*
- **High UV (≥8)**: *"High UV levels expected — use sunscreen and avoid prolonged sun exposure."*
- **Sunny vacation**: *"Expect sunny skies — perfect for outdoor sightseeing!"*
- **Snow**: *"Snow expected — dress warmly and check for travel disruptions."*
- The recommendation is permanently attached to the request details as a system comment.

### 5. Workflow Automation & Approval Rules
- **High Budget**: Automatically set to `PendingApproval`. SLA timer is paused. Dispatches approval request notification to Manager Bob.
- **Low / Medium Budget**: Skips manager approval, immediately auto-approves, starts SLA timer, assigns group, and spawns fulfillment tasks.
- **Rejection Process**:
  - Changes status immediately to `Closed`.
  - Sets approval status to `Rejected`.
  - Halts all workflow activities (no fulfillment tasks created).
  - Sends email notification to requester with exact text:
    > *"Your travel recommendation request has been rejected."*

### 6. SLA Timer Handling
- **High Budget**: Paused while awaiting approval (`isPaused: true`). Elapsed time during pause is 0s.
- **Post-Approval**: SLA resumes automatically and tracks live active fulfillment seconds.
- **Low/Medium Budget**: SLA starts immediately upon submission.
- **On Request Closure**: SLA timer stops and freezes at final duration.
- Live elapsed time is displayed in the request details with millisecond precision.

### 7. Post-Approval Group Assignment
Automatically assigns the request based on Trip Type:
- **Vacation** → `Leisure Travel Team`
- **Business** → `Corporate Travel Desk`
- **Adventure** → `Adventure Travel Support`

### 8. Automatic Fulfillment Tasks
Immediately after approval, creates exactly these 3 tasks assigned to **Travel Desk Support Group**:
1. *Check weather conditions for requested travel date.*
2. *Generate travel recommendation.*
3. *Share recommendation with requester.*
Authorized users can mark tasks completed in the **Task Management** page or **Request Details** page.

### 9. Automatic Request Closure
When all three fulfillment tasks are completed:
- Status automatically transitions to `Closed`.
- Completion status becomes `Completed`.
- Sends transactional email to requester with exact text:
  > *"Your travel recommendation has been generated successfully. Have a safe trip!"*

### 10. Notification Center
Audit trail of mock email notifications displaying:
- Manager approval requests
- Rejection notices
- Completion notices
- Direct links back to associated requests

---

## 🧪 Automated Test Scenarios

Run the automated backend test suite:

```bash
cd backend
node test-scenarios.js
```

### Verified Test Cases:
1. **Empty Destination**: Form hides secondary fields until city is provided.
2. **Destination Entered**: Secondary fields smoothly reveal.
3. **Special Needs = Yes**: Notes field appears and is validated.
4. **Special Needs = No**: Notes field is hidden and cleared.
5. **Past Date**: Verified validation error string.
6. **Date > 12 Months**: Verified validation error string.
7. **High Budget**: Manager approval required, SLA paused, manager notified.
8. **Low/Medium Budget**: Approval skipped, auto-approved, SLA active.
9. **Manager Approves**: Group assigned by trip type, 3 tasks created, SLA resumed.
10. **Manager Rejects**: Request closed, rejection email sent with exact required text, tasks skipped.
11. **All 3 Tasks Complete**: Request automatically closed, closure email sent with exact required text.
12. **Weather API**: Exactly one call per submission, extracts all 6 metrics.

---

## 📂 Project Architecture

```
travel-weather-app/
├── start.bat                   # 1-click Windows runner
├── start.ps1                   # 1-click PowerShell runner
├── package.json                # Root project configuration
├── README.md                   # This documentation
├── backend/
│   ├── server.js               # Express application entrypoint
│   ├── test-scenarios.js       # Automated test suite (8/8 scenarios)
│   ├── package.json
│   └── src/
│       ├── config/database.js  # In-memory mock database config
│       ├── data/
│       │   ├── mockDatabase.js # DB store & SLA timer engine
│       │   └── demoData.js     # Demo accounts & seed requests
│       ├── models/
│       │   ├── TravelRequest.js# Request entity with comments & SLA
│       │   ├── Task.js         # Fulfillment task entity
│       │   └── Notification.js # Email notification entity
│       ├── routes/
│       │   ├── requestRoutes.js
│       │   ├── approvalRoutes.js
│       │   ├── taskRoutes.js
│       │   ├── notificationRoutes.js
│       │   ├── weatherRoutes.js
│       │   └── authRoutes.js
│       ├── services/
│       │   ├── weatherService.js       # Single-call weather engine
│       │   ├── recommendationEngine.js # Condition & trip type engine
│       │   ├── workflowService.js      # SLA, routing & task orchestration
│       │   └── emailService.js         # Transactional notification dispatcher
│       └── middleware/
│           ├── auth.js         # Role & user context reader
│           └── errorHandler.js # Global error handler
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js          # Vite config with API proxy
    ├── tailwind.config.js
    └── src/
        ├── App.jsx             # Route definitions & role guards
        ├── api/                # Axios API modules
        ├── context/            # AuthContext & AppContext (toasts)
        ├── components/
        │   ├── layout/         # Sidebar, Header, Layout
        │   ├── common/         # Badge, Card, Modal, ToastContainer
        │   └── weather/        # WeatherCard with forecast notices
        └── pages/
            ├── LoginPage.jsx
            ├── DashboardPage.jsx
            ├── CreateRequestPage.jsx
            ├── RequestDetailsPage.jsx
            ├── ApprovalDashboardPage.jsx
            ├── TaskManagementPage.jsx
            └── NotificationCenterPage.jsx
```

---

## 📡 REST API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Authenticate user & return role session |
| `GET` | `/api/users` | List demo users |
| `GET` | `/api/stats` | Aggregated dashboard KPI counters |
| `GET` | `/api/requests` | List requests (with search, budget, status, tripType filters) |
| `POST` | `/api/requests` | Create request (triggers weather call & workflow) |
| `GET` | `/api/requests/:id` | Get detailed request with tasks, notifications & SLA |
| `POST` | `/api/requests/:id/comments` | Post a comment or update on request |
| `PUT` | `/api/requests/:id/approve` | Manager approval (resumes SLA & creates 3 tasks) |
| `PUT` | `/api/requests/:id/reject` | Manager rejection (closes request & notifies user) |
| `GET` | `/api/approvals/pending` | List requests awaiting manager approval |
| `GET` | `/api/tasks` | List fulfillment tasks |
| `PUT` | `/api/tasks/:id/complete` | Complete a task (checks 3-task auto-closure) |
| `GET` | `/api/notifications` | Audit trail of transactional email notifications |
| `GET` | `/api/weather/:city` | Direct weather inspection endpoint |
| `GET` | `/api/health` | Backend healthcheck |

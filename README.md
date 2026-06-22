# GYM - Offline-First Personal Fitness & Nutrition Tracker PWA

**GYM** is a high-performance, offline-first Progressive Web Application (PWA) designed to track workouts, manage nutrition macros, schedule fitness routines, and monitor weight changes with premium aesthetics and native mobile experiences.

## 🚀 Key Features

*   **🏋️ Multiple Workout Program Manager**: Create, switch, duplicate (clone), and customize multiple workout programs day-by-day.
*   **⏱️ Background Rest Timer**: Native background Rest Timer notification support utilizing both browser local triggers and secure remote **Web Push API (RFC 8291 / RFC 8292)** to wake your device even when the app is closed.
*   **🍎 Food & Nutrition Tracker**: Monitor daily calories, protein, carbs, and fats. Features a reusable **Custom Foods Library** to quickly log frequent meals.
*   **📅 Weekly Schedule & Alerts**: Set your workout days and receive automatic reminders the night before.
*   **📊 Interactive Progress Charts**: Visual body weight tracking curves and monthly gym attendance heatmap calendars.
*   **💾 Local Backup & Restore**: Export all app data, logs, history, and routines into a single `.json` backup file or restore them instantly.
*   **⚡ Performance Mode**: Diagnostics toggle to disable intensive graphic blur filters on older or warm-running devices.

---

## 🛠️ Local Development Setup

To run this project locally, follow these steps:

### 1. Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed (v18+ recommended).

### 2. Installation
Clone the repository and install the dependencies:
```bash
# Clone repository
git clone <your-repo-url>
cd gym-app

# Install dependencies
npm install
```

### 3. Generate VAPID Keys (for Web Push notifications)
Web Push notifications require a VAPID public/private key pair. You can generate them by running:
```bash
npx web-push generate-vapid-keys
```

1. Copy the generated **Public Key** and paste it into the `VAPID_PUBLIC_KEY` constant inside `src/App.jsx`.
2. Create a `.env` file in the root of the project and add:
   ```env
   VAPID_PUBLIC_KEY=YOUR_GENERATED_PUBLIC_KEY
   VAPID_PRIVATE_KEY=YOUR_GENERATED_PRIVATE_KEY
   VAPID_SUBJECT=mailto:your-email@example.com
   ```

### 4. Running the App
Run the Vite development server:
```bash
npm run dev
```
Open your browser and navigate to the local address (typically `http://localhost:5173`).

---

## 📦 Netlify Deployment

This project is configured for serverless hosting on Netlify:

1. Build the production build locally:
   ```bash
   npm run build
   ```
2. Deploy using Netlify CLI:
   ```bash
   npx netlify deploy --prod --dir=dist
   ```
3. Import your VAPID keys into your live Netlify site's environment variables:
   ```bash
   npx netlify env:import .env
   # Deploy again to bind the new environment variables
   npx netlify deploy --prod --dir=dist
   ```

---

## 📂 Project Structure

```
├── .env.local (ignored)        # Secure VAPID credentials
├── netlify.toml                # Netlify build and functions routing configuration
├── netlify/
│   └── functions/
│       └── schedule-push-background.js # Serverless background push scheduler
├── public/
│   ├── manifest.json           # PWA standalone application manifest
│   ├── sw.js                   # Service Worker (Offline caching, Push listeners)
│   └── icon-192.png / icon-512.png # Application branding assets
├── src/
│   ├── main.jsx                # Application root mounting & service worker registration
│   ├── App.jsx                 # Core routing, state management, and push subscriptions
│   ├── App.css / index.css     # CSS variable tokens and layout styling
│   └── components/
│       ├── Dashboard.jsx       # Daily overview, scheduled days, and workout trigger
│       ├── WorkoutTracker.jsx  # Active workout session, set logger, and rest triggers
│       ├── NutritionTracker.jsx# Daily macros logger, custom food library
│       ├── ProgressProfile.jsx # Weight tracker charts, calendar, settings, backups
│       ├── Onboarding.jsx      # Initial setup wizard for new users
│       └── RoutineEditor.jsx   # Drag-and-drop-ready routine customizable builder
```

## 📄 License
This project is open-source and free to customize. Enjoy your training!

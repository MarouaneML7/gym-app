import React, { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard.jsx';
import WorkoutTracker from './components/WorkoutTracker.jsx';
import NutritionTracker from './components/NutritionTracker.jsx';
import ProgressProfile from './components/ProgressProfile.jsx';
import Onboarding from './components/Onboarding.jsx';

// Default Program Template (The Return to Iron routine)
const DEFAULT_ROUTINE = {
  name: "Return to Iron",
  workouts: [
    {
      key: "A",
      name: "Workout A",
      focus: "Quads, Chest, Back, Shoulders, Biceps",
      exercises: [
        { name: 'Goblet Squat (or Leg Press)', sets: 3, repsRange: '8-10', focus: 'Quads/Glutes', defaultReps: 8 },
        { name: 'DB Bench Press', sets: 3, repsRange: '8-10', focus: 'Chest/Triceps', defaultReps: 8 },
        { name: 'Seated Cable Row', sets: 3, repsRange: '8-10', focus: 'Mid-Back/Biceps', defaultReps: 8 },
        { name: 'DB Lateral Raises', sets: 3, repsRange: '12-15', focus: 'Shoulders', defaultReps: 12 },
        { name: 'Bicep Curls', sets: 3, repsRange: '10-12', focus: 'Arms', defaultReps: 10 }
      ]
    },
    {
      key: "B",
      name: "Workout B",
      focus: "Hamstrings, Shoulders, Lats, Triceps, Calves",
      exercises: [
        { name: 'Romanian Deadlift', sets: 3, repsRange: '8-10', focus: 'Hamstrings/Glutes', defaultReps: 8 },
        { name: 'DB Overhead Press', sets: 3, repsRange: '8-10', focus: 'Shoulders', defaultReps: 8 },
        { name: 'Lat Pulldown', sets: 3, repsRange: '8-10', focus: 'Lats', defaultReps: 8 },
        { name: 'Tricep Pushdowns', sets: 3, repsRange: '10-12', focus: 'Arms', defaultReps: 10 },
        { name: 'Calf Raises', sets: 3, repsRange: '12-15', focus: 'Calves', defaultReps: 12 }
      ]
    }
  ]
};

// Dynamic Mifflin-St Jeor calorie & macro target calculator with gender parameters
export function calculateTargets(weight, height, age, activityLevel, gender) {
  const genderAdjustment = gender === 'female' ? -161 : 5;
  const bmr = 10 * weight + 6.25 * height - 5 * age + genderAdjustment;
  
  let multiplier = 1.2; // sedentary
  if (activityLevel === 'light') multiplier = 1.375;
  else if (activityLevel === 'moderate') multiplier = 1.55;
  else if (activityLevel === 'active') multiplier = 1.725;
  else if (activityLevel === 'very_active') multiplier = 1.9;
  
  const calories = Math.round(bmr * multiplier);
  const protein = Math.round(2 * weight);
  const fatCalories = calories * 0.248;
  const fats = Math.round(fatCalories / 9);
  const carbCalories = calories - (protein * 4) - (fats * 9);
  const carbs = Math.round(carbCalories / 4);

  return { calories, protein, carbs, fats };
}

// Play notification sound using browser Web Audio API (100% offline-compatible)
const playBeep = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    
    const playTone = (freq, duration, delay) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
      
      gainNode.gain.setValueAtTime(0.08, ctx.currentTime + delay);
      gainNode.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + delay + duration);
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + duration);
    };

    playTone(880, 0.12, 0);
    playTone(1100, 0.15, 0.15);
  } catch (e) {
    console.warn('Audio play blocked or unsupported:', e);
  }
};

const VAPID_PUBLIC_KEY = 'BPztczUWUvsiU9XlpK1N3OUKgaZ_NiGw-lEIm7un25cc0FN5V0D7K3iJa4KuKKzZ55YxSUxAfbJEbfRBMthxtYk';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

const registerPushSubscription = async (registration) => {
  try {
    if (!('pushManager' in registration)) {
      console.warn("Push notifications not supported on this browser.");
      return null;
    }

    let subscription = await registration.pushManager.getSubscription();
    
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
      });
      console.log("Successfully subscribed to Web Push:", subscription);
    }
    
    return subscription;
  } catch (e) {
    console.error("Failed to subscribe to Web Push:", e);
    return null;
  }
};

export default function App() {
  const [activeTab, setActiveTab] = useState(() => {
    const saved = localStorage.getItem('roi_active_tab');
    return saved || 'dashboard';
  });
  
  // Onboarding completed flag state
  const [onboarded, setOnboarded] = useState(() => {
    const saved = localStorage.getItem('roi_onboarded');
    return saved ? JSON.parse(saved) : false;
  });

  const [pushSubscription, setPushSubscription] = useState(null);

  useEffect(() => {
    if ('serviceWorker' in navigator && 'Notification' in window) {
      navigator.serviceWorker.ready.then((registration) => {
        if (Notification.permission === 'granted') {
          registerPushSubscription(registration).then(sub => {
            setPushSubscription(sub);
          });
        }
      });
    }
  }, []);

  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showiOSGuide, setShowiOSGuide] = useState(false);

  useEffect(() => {
    const checkStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    setIsStandalone(checkStandalone);

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const [profile, setProfile] = useState(() => {
    const saved = localStorage.getItem('roi_profile');
    return saved ? JSON.parse(saved) : {
      age: 22,
      height: 188,
      weight: 88,
      activityLevel: 'light',
      gender: 'male'
    };
  });

  // Saved gym routines list
  const [routines, setRoutines] = useState(() => {
    const savedList = localStorage.getItem('roi_routines');
    if (savedList) {
      return JSON.parse(savedList);
    }
    const savedActive = localStorage.getItem('roi_routine_template');
    if (savedActive) {
      try {
        const parsed = JSON.parse(savedActive);
        if (!parsed.id) parsed.id = 'default';
        return [parsed];
      } catch (e) {}
    }
    return [{ ...DEFAULT_ROUTINE, id: 'default' }];
  });

  // Currently active gym routine template ID
  const [activeRoutineId, setActiveRoutineId] = useState(() => {
    const saved = localStorage.getItem('roi_active_routine_id');
    if (saved) return saved;
    return routines[0]?.id || 'default';
  });

  // Calculate active routine template
  const routine = routines.find(r => r.id === activeRoutineId) || routines[0] || { ...DEFAULT_ROUTINE, id: 'default' };

  const [performanceMode, setPerformanceMode] = useState(() => {
    const saved = localStorage.getItem('roi_performance_mode');
    return saved ? JSON.parse(saved) : false;
  });

  const [workoutHistory, setWorkoutHistory] = useState(() => {
    const saved = localStorage.getItem('roi_history');
    return saved ? JSON.parse(saved) : [];
  });

  const [dailyLogs, setDailyLogs] = useState(() => {
    const saved = localStorage.getItem('roi_daily_logs');
    return saved ? JSON.parse(saved) : {};
  });

  const [activeWorkout, setActiveWorkout] = useState(() => {
    const saved = localStorage.getItem('roi_active_workout');
    return saved ? JSON.parse(saved) : null;
  });

  const [weightHistory, setWeightHistory] = useState(() => {
    const saved = localStorage.getItem('roi_weight_history');
    const todayKey = new Date().toISOString().split('T')[0];
    return saved ? JSON.parse(saved) : [{ date: todayKey, weight: profile.weight }];
  });

  const [customFoods, setCustomFoods] = useState(() => {
    const saved = localStorage.getItem('roi_custom_foods');
    return saved ? JSON.parse(saved) : [];
  });

  const [gymDays, setGymDays] = useState(() => {
    const saved = localStorage.getItem('roi_gym_days');
    return saved ? JSON.parse(saved) : ['Monday', 'Wednesday', 'Friday'];
  });

  const [restTimer, setRestTimer] = useState({
    secondsRemaining: 0,
    isActive: false,
    durationMax: 60,
    endTime: null
  });

  const targets = calculateTargets(profile.weight, profile.height, profile.age, profile.activityLevel, profile.gender);

  // Sync state values to localStorage
  useEffect(() => {
    localStorage.setItem('roi_onboarded', JSON.stringify(onboarded));
  }, [onboarded]);

  useEffect(() => {
    localStorage.setItem('roi_active_tab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    localStorage.setItem('roi_profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('roi_routine_template', JSON.stringify(routine));
  }, [routine]);

  useEffect(() => {
    localStorage.setItem('roi_routines', JSON.stringify(routines));
  }, [routines]);

  useEffect(() => {
    localStorage.setItem('roi_active_routine_id', activeRoutineId);
  }, [activeRoutineId]);

  useEffect(() => {
    localStorage.setItem('roi_performance_mode', JSON.stringify(performanceMode));
  }, [performanceMode]);

  useEffect(() => {
    localStorage.setItem('roi_history', JSON.stringify(workoutHistory));
  }, [workoutHistory]);

  useEffect(() => {
    localStorage.setItem('roi_daily_logs', JSON.stringify(dailyLogs));
  }, [dailyLogs]);

  useEffect(() => {
    localStorage.setItem('roi_active_workout', JSON.stringify(activeWorkout));
  }, [activeWorkout]);

  useEffect(() => {
    localStorage.setItem('roi_weight_history', JSON.stringify(weightHistory));
  }, [weightHistory]);

  useEffect(() => {
    localStorage.setItem('roi_custom_foods', JSON.stringify(customFoods));
  }, [customFoods]);

  useEffect(() => {
    localStorage.setItem('roi_gym_days', JSON.stringify(gymDays));
  }, [gymDays]);

  const requestNotificationPermission = () => {
    if ('Notification' in window) {
      Notification.requestPermission().then((permission) => {
        console.log('Browser notification permission status:', permission);
        if (permission === 'granted' && 'serviceWorker' in navigator) {
          navigator.serviceWorker.ready.then((registration) => {
            registerPushSubscription(registration).then(sub => {
              setPushSubscription(sub);
            });
          });
        }
      });
    }
  };

  // Rest timer countdown hook (timestamp-based to survive background throttling)
  useEffect(() => {
    let interval = null;
    if (restTimer.isActive && restTimer.endTime) {
      interval = setInterval(() => {
        const now = Date.now();
        const remaining = Math.max(0, Math.ceil((restTimer.endTime - now) / 1000));

        if (remaining <= 0) {
          clearInterval(interval);
          playBeep();

          // Standard background Rest alert fallback (if showTrigger is unsupported / iOS)
          const hasTriggerSupport = 'showTrigger' in (window.Notification?.prototype || {});
          if (!hasTriggerSupport && 'Notification' in window && Notification.permission === 'granted' && document.visibilityState === 'hidden') {
            navigator.serviceWorker.ready.then((registration) => {
              registration.showNotification("Rest Time is Over!", {
                body: "Time for your next set. Let's push it!",
                icon: "/icon-192.png",
                vibrate: [200, 100, 200],
                tag: "rest-timer"
              });
            });
          }

          setRestTimer({
            secondsRemaining: 0,
            isActive: false,
            durationMax: 60,
            endTime: null
          });
        } else {
          setRestTimer((prev) => ({
            ...prev,
            secondsRemaining: remaining
          }));
        }
      }, 500); // Check twice a second to be highly responsive
    }
    return () => clearInterval(interval);
  }, [restTimer.isActive, restTimer.endTime]);

  // Handle visibility changes to instantly sync timers when returning to the app
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && restTimer.isActive && restTimer.endTime) {
        const now = Date.now();
        const remaining = Math.max(0, Math.ceil((restTimer.endTime - now) / 1000));
        if (remaining <= 0) {
          playBeep();
          setRestTimer({
            secondsRemaining: 0,
            isActive: false,
            durationMax: 60,
            endTime: null
          });
        } else {
          setRestTimer((prev) => ({
            ...prev,
            secondsRemaining: remaining
          }));
        }
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [restTimer.isActive, restTimer.endTime]);

  // Offline reminders triggers
  const scheduleOfflineReminders = () => {
    if (!('Notification' in window) || Notification.permission !== 'granted' || !('serviceWorker' in navigator)) {
      return;
    }

    navigator.serviceWorker.ready.then((registration) => {
      if (!('showTrigger' in window.Notification?.prototype || {})) {
        return;
      }

      registration.getNotifications().then((notifications) => {
        notifications.forEach((notif) => {
          if (notif.tag === 'daily-food-reminder' || notif.tag === 'gym-session-reminder') {
            notif.close();
          }
        });
      });

      const now = new Date();

      // 1. Food log reminder
      const foodTime = new Date();
      foodTime.setHours(20, 0, 0, 0);
      if (now > foodTime) {
        foodTime.setDate(foodTime.getDate() + 1);
      }

      try {
        registration.showNotification("Track Your Nutrition!", {
          body: "Log today's final protein and calories budget to stay on track.",
          icon: "/icon-192.png",
          tag: "daily-food-reminder",
          showTrigger: new window.TimestampTrigger(foodTime.getTime())
        });
      } catch (e) {}

      // 2. Gym day reminder
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const tomorrowDayName = days[tomorrow.getDay()];

      if (gymDays.includes(tomorrowDayName)) {
        const gymTime = new Date();
        gymTime.setHours(20, 0, 0, 0);
        if (now > gymTime) {
          gymTime.setDate(gymTime.getDate() + 1);
        }

        try {
          registration.showNotification("Gym Session Scheduled Tomorrow!", {
            body: `Tomorrow (${tomorrowDayName}) is a gym day. Fuel up and pack your bag tonight!`,
            icon: "/icon-192.png",
            tag: "gym-session-reminder",
            showTrigger: new window.TimestampTrigger(gymTime.getTime())
          });
        } catch (e) {}
      }
    });
  };

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        scheduleOfflineReminders();
      } catch (err) {}
    }
  }, [gymDays, onboarded]);

  // Screen Wake Lock API to prevent device from sleeping during workouts/timers
  useEffect(() => {
    let wakeLock = null;
    
    const requestLock = async () => {
      try {
        if ('wakeLock' in navigator) {
          wakeLock = await navigator.wakeLock.request('screen');
        }
      } catch (err) {
        console.warn('Screen Wake Lock request failed:', err);
      }
    };

    const releaseLock = async () => {
      if (wakeLock !== null) {
        try {
          await wakeLock.release();
        } catch(e){}
        wakeLock = null;
      }
    };

    const shouldLock = activeWorkout !== null || restTimer.isActive;
    if (shouldLock) {
      requestLock();
    } else {
      releaseLock();
    }

    // Handle visibility change to re-acquire wake lock if returning to app
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && shouldLock) {
        requestLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      releaseLock();
    };
  }, [activeWorkout, restTimer.isActive]);

  const updateProfile = (newProfile) => {
    setProfile(newProfile);
    setWeightHistory(prev => {
      if (prev.length === 0 || (prev.length === 1 && prev[0].weight === 88)) {
        return [{ date: new Date().toISOString().split('T')[0], weight: newProfile.weight }];
      }
      return prev;
    });
  };

  const logWeight = (weightVal) => {
    const todayKey = new Date().toISOString().split('T')[0];
    setProfile((prev) => ({ ...prev, weight: weightVal }));
    setWeightHistory((prev) => {
      const updated = [...prev];
      const existingIndex = updated.findIndex(w => w.date === todayKey);
      if (existingIndex !== -1) {
        updated[existingIndex].weight = weightVal;
      } else {
        updated.push({ date: todayKey, weight: weightVal });
      }
      return updated.sort((a, b) => new Date(a.date) - new Date(b.date));
    });
  };

  const updateGymDays = (newDays) => {
    setGymDays(newDays);
  };

  const addCustomFood = (foodItem) => {
    setCustomFoods((prev) => [foodItem, ...prev]);
  };

  const deleteCustomFood = (id) => {
    setCustomFoods((prev) => prev.filter(f => f.id !== id));
  };

  const updateRoutine = (updated) => {
    setRoutines(prev => prev.map(r => r.id === updated.id ? updated : r));
  };

  const createNewRoutine = (name = "My New Program") => {
    const newRoutine = {
      id: Date.now().toString(),
      name: name,
      workouts: [
        { key: "A", name: "Workout A", focus: "Full Body", exercises: [] }
      ]
    };
    setRoutines(prev => [...prev, newRoutine]);
    setActiveRoutineId(newRoutine.id);
  };

  const duplicateRoutine = (id) => {
    const target = routines.find(r => r.id === id);
    if (!target) return;
    const duplicated = JSON.parse(JSON.stringify(target));
    duplicated.id = Date.now().toString();
    duplicated.name = `${duplicated.name} (Copy)`;
    setRoutines(prev => [...prev, duplicated]);
    setActiveRoutineId(duplicated.id);
  };

  const deleteRoutine = (id) => {
    if (routines.length <= 1) {
      alert("You must keep at least one workout program!");
      return;
    }
    const confirmed = window.confirm("Are you sure you want to delete this program? This cannot be undone.");
    if (!confirmed) return;

    setRoutines(prev => {
      const filtered = prev.filter(r => r.id !== id);
      if (activeRoutineId === id) {
        setActiveRoutineId(filtered[0].id);
      }
      return filtered;
    });
  };

  const switchRoutine = (id) => {
    setActiveRoutineId(id);
  };

  const addFoodLog = (foodItem) => {
    const todayKey = new Date().toISOString().split('T')[0];
    setDailyLogs((prev) => {
      const updated = { ...prev };
      if (!updated[todayKey]) {
        updated[todayKey] = { calories: 0, protein: 0, carbs: 0, fats: 0, foods: [] };
      }
      const dayLog = { ...updated[todayKey] };
      dayLog.calories += foodItem.calories;
      dayLog.protein += foodItem.protein;
      dayLog.carbs += foodItem.carbs;
      dayLog.fats += foodItem.fats;
      dayLog.foods = [foodItem, ...dayLog.foods];
      updated[todayKey] = dayLog;
      return updated;
    });
  };

  const deleteFoodLog = (id, calories, protein, carbs, fats) => {
    const todayKey = new Date().toISOString().split('T')[0];
    setDailyLogs((prev) => {
      const updated = { ...prev };
      if (!updated[todayKey]) return prev;
      const dayLog = { ...updated[todayKey] };
      dayLog.calories = Math.max(0, dayLog.calories - calories);
      dayLog.protein = Math.max(0, dayLog.protein - protein);
      dayLog.carbs = Math.max(0, dayLog.carbs - carbs);
      dayLog.fats = Math.max(0, dayLog.fats - fats);
      dayLog.foods = dayLog.foods.filter(f => f.id !== id);
      updated[todayKey] = dayLog;
      return updated;
    });
  };

  const startWorkout = (workoutType) => {
    requestNotificationPermission();
    const newSession = {
      workoutType,
      startTime: Date.now(),
      loggedExercises: null
    };
    setActiveWorkout(newSession);
    setActiveTab('workout');
  };

  const cancelWorkout = () => {
    if (window.confirm('Discard current active workout session? Details will not be saved.')) {
      setActiveWorkout(null);
    }
  };

  const finishWorkout = (durationSeconds, loggedExercises) => {
    const newHistoryEntry = {
      date: new Date().toISOString(),
      workoutType: activeWorkout.workoutType,
      durationMinutes: durationSeconds / 60,
      exercisesLogged: loggedExercises
    };
    setWorkoutHistory((prev) => [newHistoryEntry, ...prev]);
    setActiveWorkout(null);
    setActiveTab('dashboard');
    alert(`Workout Acknowledged! Completed in ${Math.round(durationSeconds / 60)} minutes.`);
  };

  const triggerRestTimer = (seconds) => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const t = new AudioContext();
      t.close();
    } catch(e){}

    const targetEndTime = Date.now() + seconds * 1000;

    setRestTimer({
      secondsRemaining: seconds,
      isActive: true,
      durationMax: seconds,
      endTime: targetEndTime
    });

    // Write to Service Worker Active Timer Cache immediately (so push handler is synchronized)
    if ('caches' in window) {
      try {
        const data = new Response(JSON.stringify({ active: true, endTime: targetEndTime }));
        caches.open('active-timer').then(cache => cache.put('/status', data));
      } catch (e) {}
    }

    // Schedule background Web Push notification using Netlify background function
    if (pushSubscription) {
      const payload = {
        title: "Rest Time is Over!",
        body: "Time for your next set. Let's push it!",
        tag: "rest-timer",
        endTime: targetEndTime
      };

      fetch('/.netlify/functions/schedule-push-background', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          subscription: pushSubscription,
          delay: seconds,
          payload
        })
      }).then(res => {
        console.log("[WebPush] Scheduled rest timer push notification response:", res.status);
      }).catch(err => {
        console.warn("[WebPush] Failed to contact background schedule-push function:", err);
      });
    }

    // Keep the local triggers and Service Worker timeouts as fallback/offline redundancies
    if ('Notification' in window && Notification.permission === 'granted' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then((registration) => {
        // Clear any previous timer notification triggers
        registration.getNotifications().then((notifications) => {
          notifications.forEach((notif) => {
            if (notif.tag === 'rest-timer') {
              notif.close();
            }
          });
        });

        // Register future notification
        const hasTriggerSupport = ('showTrigger' in (window.Notification?.prototype || {})) && (typeof window.TimestampTrigger !== 'undefined');
        if (hasTriggerSupport) {
          try {
            registration.showNotification("Rest Time is Over!", {
              body: "Time for your next set. Let's push it!",
              icon: "/icon-192.png",
              vibrate: [200, 100, 200],
              tag: "rest-timer",
              showTrigger: new window.TimestampTrigger(targetEndTime)
            });
          } catch (e) {
            console.warn("Could not schedule rest timer trigger:", e);
          }
        } else {
          // Fallback: Send message to Service Worker to schedule via event.waitUntil
          if (navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({
              type: 'START_REST_TIMER',
              endTime: targetEndTime
            });
          }
        }
      });
    }
  };

  const cancelRestTimer = () => {
    setRestTimer({
      secondsRemaining: 0,
      isActive: false,
      durationMax: 60,
      endTime: null
    });

    // Update Cache to inactive immediately so any in-flight background Push triggers are ignored
    if ('caches' in window) {
      try {
        const data = new Response(JSON.stringify({ active: false, endTime: null }));
        caches.open('active-timer').then(cache => cache.put('/status', data));
      } catch (e) {}
    }

    // Clear any active rest-timer notifications/triggers in the service worker
    if ('Notification' in window && 'serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then((registration) => {
        registration.getNotifications().then((notifications) => {
          notifications.forEach((notif) => {
            if (notif.tag === 'rest-timer') {
              notif.close();
            }
          });
        });

        // Cancel background timer in service worker
        if (navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({
            type: 'CANCEL_REST_TIMER'
          });
        }
      });
    }
  };

  const resetAllData = () => {
    localStorage.clear();
    setProfile({ age: 22, height: 188, weight: 88, activityLevel: 'light', gender: 'male' });
    setRoutines([{ ...DEFAULT_ROUTINE, id: 'default' }]);
    setActiveRoutineId('default');
    setPerformanceMode(false);
    setWorkoutHistory([]);
    setDailyLogs({});
    setWeightHistory([{ date: new Date().toISOString().split('T')[0], weight: 88 }]);
    setCustomFoods([]);
    setGymDays(['Monday', 'Wednesday', 'Friday']);
    setOnboarded(false); // Enable onboarding on reset
    cancelRestTimer();
    setActiveTab('dashboard');
  };

  const importData = (data) => {
    setProfile(data.profile || { age: 22, height: 188, weight: 88, activityLevel: 'light', gender: 'male' });
    setDailyLogs(data.dailyLogs || {});
    setWorkoutHistory(data.workoutHistory || []);
    
    // Import routines
    if (data.routines && Array.isArray(data.routines)) {
      setRoutines(data.routines);
      setActiveRoutineId(data.activeRoutineId || data.routines[0].id);
    } else if (data.routine) {
      const importedRoutine = data.routine;
      if (!importedRoutine.id) importedRoutine.id = 'default';
      setRoutines([importedRoutine]);
      setActiveRoutineId(importedRoutine.id);
    } else {
      setRoutines([{ ...DEFAULT_ROUTINE, id: 'default' }]);
      setActiveRoutineId('default');
    }

    setPerformanceMode(data.performanceMode || false);
    setWeightHistory(data.weightHistory || [{ date: new Date().toISOString().split('T')[0], weight: data.profile?.weight || 88 }]);
    setCustomFoods(data.customFoods || []);
    setGymDays(data.gymDays || ['Monday', 'Wednesday', 'Friday']);
    setOnboarded(data.onboarded !== undefined ? data.onboarded : true);
    setActiveWorkout(null);
  };

  const handleOnboardingComplete = (data) => {
    setProfile(data.profile);
    setGymDays(data.gymDays);
    
    // Initialise weight history logs
    const todayKey = new Date().toISOString().split('T')[0];
    setWeightHistory([{ date: todayKey, weight: data.profile.weight }]);
    
    const selectedProgram = { ...data.routine, id: Date.now().toString() };
    setRoutines([selectedProgram]);
    setActiveRoutineId(selectedProgram.id);

    setOnboarded(true);
    setActiveTab('dashboard');
  };

  const handleInstallClick = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choiceResult) => {
        if (choiceResult.outcome === 'accepted') {
          setDeferredPrompt(null);
        }
      });
    } else {
      setShowiOSGuide(true);
    }
  };

  const formatTimerVal = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // INTERCEPT & RENDER ONBOARDING SCREEN IF NOT COMPLETED
  if (!onboarded) {
    return <Onboarding onComplete={handleOnboardingComplete} />;
  }

  return (
    <div className={`app-container ${performanceMode ? 'perf-mode' : ''}`}>
      
      {/* Header */}
      <header className="app-header">
        <div className="logo-wrapper">
          <svg className="logo-icon" viewBox="0 0 24 24">
            <path d="M20.57 14.86L22 13.43l-1.43-1.43 1.43-1.43-1.43-1.43 1.43-1.43-1.43-1.43 1.43-1.43-1.43-1.43L19.14 7l-1.43 1.43-1.43-1.43-1.43 1.43-1.43-1.43L12 8.43 10.57 7 9.14 8.43 7.71 7 6.29 8.43 4.86 7 3.43 8.43l1.43 1.43-1.43 1.43 1.43 1.43-1.43 1.43 1.43 1.43-1.43 1.43L4.86 17l1.43-1.43 1.43 1.43 1.43-1.43 1.43 1.43 1.43-1.43L12 15.57l1.43 1.43 1.43-1.43 1.43 1.43 1.43-1.43 1.43 1.43-1.43-1.43-1.43-1.43zM9 12a3 3 0 1 1 3 3 3 3 0 0 1-3-3z"/>
          </svg>
          <span className="app-title">GYM</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="header-status" style={{ background: performanceMode ? 'var(--success-light)' : 'var(--accent-light)', color: performanceMode ? 'var(--success)' : 'var(--accent)' }}>
            {performanceMode ? '⚡ Fast' : 'Offline'}
          </span>
        </div>
      </header>

      {/* Main Tab Content */}
      <main className="app-content">
        
        {/* PWA Install Banner */}
        {!isStandalone && (
          <div className="install-banner">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
              <div className="install-icon-wrapper">
                <svg style={{ width: '20px', height: '20px', fill: 'var(--accent)' }} viewBox="0 0 24 24">
                  <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/>
                </svg>
              </div>
              <div style={{ flex: 1 }}>
                <h5 style={{ fontSize: '0.8rem', fontWeight: '800', color: '#ffffff', margin: 0 }}>Install GYM App</h5>
                <p style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', margin: 0 }}>Add to Home Screen for offline access & rest timers.</p>
              </div>
            </div>
            <button className="btn btn-accent-light" onClick={handleInstallClick} style={{ padding: '6px 12px', fontSize: '0.72rem', width: 'auto', flexShrink: 0, boxShadow: 'none' }}>
              Get App
            </button>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <Dashboard 
            profile={profile} 
            targets={targets} 
            dailyLogs={dailyLogs} 
            startWorkout={startWorkout}
            workoutHistory={workoutHistory}
            setActiveTab={setActiveTab}
            routine={routine}
            gymDays={gymDays}
          />
        )}
        
        {activeTab === 'workout' && (
          <WorkoutTracker 
            activeWorkout={activeWorkout}
            startWorkout={startWorkout}
            cancelWorkout={cancelWorkout}
            finishWorkout={finishWorkout}
            triggerRestTimer={triggerRestTimer}
            workoutHistory={workoutHistory}
            routine={routine}
          />
        )}

        {activeTab === 'nutrition' && (
          <NutritionTracker 
            dailyLogs={dailyLogs}
            targets={targets}
            addFoodLog={addFoodLog}
            deleteFoodLog={deleteFoodLog}
            customFoods={customFoods}
            addCustomFood={addCustomFood}
            deleteCustomFood={deleteCustomFood}
          />
        )}

        {activeTab === 'stats' && (
          <ProgressProfile 
            profile={profile}
            targets={targets}
            updateProfile={updateProfile}
            resetAllData={resetAllData}
            importData={importData}
            dailyLogs={dailyLogs}
            workoutHistory={workoutHistory}
            routine={routine}
            updateRoutine={updateRoutine}
            performanceMode={performanceMode}
            setPerformanceMode={setPerformanceMode}
            weightHistory={weightHistory}
            logWeight={logWeight}
            customFoods={customFoods}
            gymDays={gymDays}
            updateGymDays={updateGymDays}
            routines={routines}
            activeRoutineId={activeRoutineId}
            switchRoutine={switchRoutine}
            createNewRoutine={createNewRoutine}
            duplicateRoutine={duplicateRoutine}
            deleteRoutine={deleteRoutine}
          />
        )}
      </main>

      {/* Rest Timer Overlay */}
      {restTimer.isActive && (
        <div className="timer-overlay">
          <svg style={{ width: '18px', height: '18px', fill: 'var(--accent)' }} viewBox="0 0 24 24" className="pulse-glow">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.5-13H11v6l5.2 3.15.8-.13-4.5-2.7V7z"/>
          </svg>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Rest Timer</span>
            <span className="timer-count">{formatTimerVal(restTimer.secondsRemaining)}</span>
          </div>
          <button className="timer-close" onClick={cancelRestTimer}>
            ×
          </button>
        </div>
      )}

      {/* Tab Navigation Footer */}
      <nav className="app-nav">
        <button className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
          <svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
          Dashboard
        </button>

        <button className={`nav-item ${activeTab === 'workout' ? 'active' : ''}`} onClick={() => setActiveTab('workout')}>
          <svg viewBox="0 0 24 24"><path d="M20.57 14.86L22 13.43l-1.43-1.43 1.43-1.43-1.43-1.43 1.43-1.43-1.43-1.43 1.43-1.43-1.43-1.43L19.14 7l-1.43 1.43-1.43-1.43-1.43 1.43-1.43-1.43L12 8.43 10.57 7 9.14 8.43 7.71 7 6.29 8.43 4.86 7 3.43 8.43l1.43 1.43-1.43 1.43 1.43 1.43-1.43 1.43 1.43 1.43-1.43 1.43L4.86 17l1.43-1.43 1.43 1.43 1.43-1.43 1.43 1.43 1.43-1.43L12 15.57l1.43 1.43 1.43-1.43 1.43 1.43 1.43-1.43 1.43 1.43-1.43-1.43-1.43-1.43zM9 12a3 3 0 1 1 3 3 3 3 0 0 1-3-3z"/></svg>
          Workout {activeWorkout && <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent)', display: 'inline-block', marginLeft: '3px' }} />}
        </button>

        <button className={`nav-item ${activeTab === 'nutrition' ? 'active' : ''}`} onClick={() => setActiveTab('nutrition')}>
          <svg viewBox="0 0 24 24"><path d="M12 3c-4.97 0-9 4.03-9 9 0 2.12.74 4.07 1.97 5.61L4.35 19.4c-.39.39-.39 1.04 0 1.42.39.39 1.04.39 1.42 0l1.79-1.79C9.09 19.64 10.5 20 12 20c4.97 0 9-4.03 9-9 0-4.97-4.03-9-9-9zm0 15c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6z"/></svg>
          Fuel
        </button>

        <button className={`nav-item ${activeTab === 'stats' ? 'active' : ''}`} onClick={() => setActiveTab('stats')}>
          <svg viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
          Profile
        </button>
      </nav>

      {/* iOS/Browser Custom Installation Guide Modal */}
      {showiOSGuide && (
        <div className="modal-overlay" onClick={() => setShowiOSGuide(false)}>
          <div className="modal-content card" onClick={(e) => e.stopPropagation()} style={{ border: '1px solid var(--accent)', background: '#0a0f1d', padding: '20px' }}>
            <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '1.2rem', fontWeight: '800', marginBottom: '14px', color: '#ffffff', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg style={{ width: '24px', height: '24px', fill: 'var(--accent)' }} viewBox="0 0 24 24">
                <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/>
              </svg>
              How to Install GYM
            </h4>
            
            {/iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                <p>To install **GYM** on your iPhone/iPad:</p>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <span className="step-num">1</span>
                  <p>Tap the **Share** button in Safari (the box icon with an upward arrow at the bottom of the screen).</p>
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <span className="step-num">2</span>
                  <p>Scroll down the list and select **"Add to Home Screen"**.</p>
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <span className="step-num">3</span>
                  <p>Tap **"Add"** in the top-right corner. The app will install on your home screen!</p>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                <p>To install **GYM** on your browser:</p>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <span className="step-num">1</span>
                  <p>Tap your browser's menu button (usually three vertical dots in the top-right corner).</p>
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <span className="step-num">2</span>
                  <p>Select **"Install App"** or **"Add to Home Screen"**.</p>
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <span className="step-num">3</span>
                  <p>Confirm the prompt to install **GYM** directly onto your device.</p>
                </div>
              </div>
            )}

            <button className="btn" onClick={() => setShowiOSGuide(false)} style={{ marginTop: '20px', padding: '10px', fontSize: '0.85rem' }}>
              Got It
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

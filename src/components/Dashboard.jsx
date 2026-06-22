import React from 'react';

// Reusable Circular Progress Ring Component
const ProgressRing = ({ value, target, unit, label, color, ringColor }) => {
  const radius = 45;
  const stroke = 8;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const percentage = Math.min(100, Math.max(0, target > 0 ? (value / target) * 100 : 0));
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="progress-ring-container card" style={{ flex: 1, margin: '0 8px', display: 'flex', flexDirection: 'column', padding: '16px 8px', alignItems: 'center' }}>
      <svg height={radius * 2} width={radius * 2} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          stroke={ringColor || 'rgba(255, 255, 255, 0.05)'}
          fill="transparent"
          strokeWidth={stroke}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
        <circle
          stroke={color || 'var(--accent)'}
          fill="transparent"
          strokeWidth={stroke}
          strokeDasharray={circumference + ' ' + circumference}
          style={{ strokeDashoffset, strokeLinecap: 'round', transition: 'stroke-dashoffset 0.35s' }}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: '10px' }}>
        <span style={{ fontSize: '1.1rem', fontWeight: '800', fontFamily: 'var(--font-title)' }}>
          {value} <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)' }}>/ {target}</span>
        </span>
        <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '2px' }}>
          {label} ({unit})
        </span>
      </div>
    </div>
  );
};

export default function Dashboard({ 
  profile, 
  targets, 
  dailyLogs, 
  startWorkout, 
  workoutHistory, 
  setActiveTab, 
  routine,
  gymDays 
}) {
  const todayKey = new Date().toISOString().split('T')[0];
  const todayLog = dailyLogs[todayKey] || { calories: 0, protein: 0, carbs: 0, fats: 0 };

  // Calculate next workout based on rotation sequence in the active routine
  const getNextWorkout = () => {
    if (!routine.workouts || routine.workouts.length === 0) return null;
    if (workoutHistory.length === 0) return routine.workouts[0].key;
    
    const lastSession = workoutHistory[0]; // history is sorted desc
    const lastIndex = routine.workouts.findIndex(w => w.key === lastSession.workoutType);
    
    if (lastIndex === -1 || lastIndex === routine.workouts.length - 1) {
      return routine.workouts[0].key; // Wrap around to first day
    }
    return routine.workouts[lastIndex + 1].key; // Next day in sequence
  };

  const nextWorkout = getNextWorkout();
  const nextWorkoutTemplate = nextWorkout ? routine.workouts.find(w => w.key === nextWorkout) : null;

  // Make list of exercises for the preview card
  const getExercisesSummary = () => {
    if (!nextWorkoutTemplate || !nextWorkoutTemplate.exercises || nextWorkoutTemplate.exercises.length === 0) {
      return 'No exercises added yet. Customise this program in Settings!';
    }
    return nextWorkoutTemplate.exercises.map(ex => {
      return ex.name.split(' (')[0];
    }).join(', ');
  };

  // Check if tomorrow is a scheduled gym day
  const isGymDayTomorrow = () => {
    if (!gymDays || gymDays.length === 0) return false;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const tomorrowDayName = days[tomorrow.getDay()];
    return gymDays.includes(tomorrowDayName);
  };

  const gymTomorrow = isGymDayTomorrow();

  // Calculate this week's workout count
  const getWorkoutsThisWeek = () => {
    const now = new Date();
    const oneJan = new Date(now.getFullYear(), 0, 1);
    const numberOfDays = Math.floor((now - oneJan) / (24 * 60 * 60 * 1000));
    const currentWeekNumber = Math.ceil((now.getDay() + 1 + numberOfDays) / 7);
    
    return workoutHistory.filter(w => {
      const workoutDate = new Date(w.date);
      const wOneJan = new Date(workoutDate.getFullYear(), 0, 1);
      const wNumDays = Math.floor((workoutDate - wOneJan) / (24 * 60 * 60 * 1000));
      const wWeekNumber = Math.ceil((workoutDate.getDay() + 1 + wNumDays) / 7);
      return wWeekNumber === currentWeekNumber && workoutDate.getFullYear() === now.getFullYear();
    });
  };

  const thisWeeksWorkouts = getWorkoutsThisWeek();

  // Create list of active schedule days for checker card
  const getScheduleSummaryText = () => {
    if (!gymDays || gymDays.length === 0) {
      return 'No days scheduled. Choose your training days in settings!';
    }
    const shortNames = gymDays.map(d => d.slice(0, 3));
    return `Scheduled days: ${shortNames.join(', ')}`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      
      {/* Welcome Banner */}
      <div style={{ marginBottom: '12px' }}>
        <p style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Welcome Back</p>
        <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '1.6rem', fontWeight: '800', letterSpacing: '-0.02em', marginTop: '-2px' }}>
          {routine.name || 'Return to Iron'}
        </h2>
      </div>

      {/* Progress Rings row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', margin: '0 -8px', marginBottom: '16px' }}>
        <ProgressRing
          value={todayLog.calories}
          target={targets.calories}
          unit="kcal"
          label="Calories"
          color="var(--accent)"
          ringColor="rgba(255, 94, 58, 0.05)"
        />
        <ProgressRing
          value={todayLog.protein}
          target={targets.protein}
          unit="g"
          label="Protein"
          color="var(--blue)"
          ringColor="rgba(59, 130, 246, 0.05)"
        />
      </div>

      {/* Gym Day Tomorrow Alert Banner */}
      {gymTomorrow && nextWorkoutTemplate && (
        <div className="card" style={{ background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.25)', padding: '12px 14px', display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <svg style={{ width: '22px', height: '22px', fill: 'var(--blue)', flexShrink: 0 }} viewBox="0 0 24 24">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
          </svg>
          <div>
            <span style={{ fontSize: '0.65rem', color: 'var(--blue)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Schedule Alert</span>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-primary)', fontWeight: '600', lineHeight: '1.3' }}>
              Gym session scheduled for tomorrow! Time to train **Workout {nextWorkout}**.
            </p>
          </div>
        </div>
      )}

      {/* Next Workout Card */}
      {nextWorkoutTemplate ? (
        <div className="card" style={{ borderLeft: '4px solid var(--accent)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <div>
              <span className="badge">Next Session</span>
              <h3 style={{ fontFamily: 'var(--font-title)', fontSize: '1.3rem', fontWeight: '800', marginTop: '4px' }}>
                {nextWorkoutTemplate.name}
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                {getExercisesSummary()}
              </p>
            </div>
            <svg style={{ width: '28px', height: '28px', fill: 'var(--accent)' }} viewBox="0 0 24 24">
              <path d="M20.57 14.86L22 13.43l-1.43-1.43 1.43-1.43-1.43-1.43 1.43-1.43-1.43-1.43 1.43-1.43-1.43-1.43L19.14 7l-1.43 1.43-1.43-1.43-1.43 1.43-1.43-1.43L12 8.43 10.57 7 9.14 8.43 7.71 7 6.29 8.43 4.86 7 3.43 8.43l1.43 1.43-1.43 1.43 1.43 1.43-1.43 1.43 1.43 1.43-1.43 1.43L4.86 17l1.43-1.43 1.43 1.43 1.43-1.43 1.43 1.43 1.43-1.43L12 15.57l1.43 1.43 1.43-1.43 1.43 1.43 1.43-1.43 1.43 1.43-1.43-1.43-1.43-1.43zM9 12a3 3 0 1 1 3 3 3 3 0 0 1-3-3z"/>
            </svg>
          </div>
          
          <button className="btn" onClick={() => startWorkout(nextWorkout)}>
            Start Workout Now
          </button>
        </div>
      ) : (
        <div className="card" style={{ borderLeft: '4px solid var(--accent)', textAlign: 'center', padding: '20px' }}>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
            No workouts configured in your routine template.
          </p>
          <button className="btn" onClick={() => setActiveTab('stats')}>
            Go to Settings & Add Workouts
          </button>
        </div>
      )}

      {/* Weekly Schedule Checker */}
      <div className="card">
        <h4 className="card-title">
          <svg viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm-5-7h-3v3h3v-3zm0 4h-3v3h3v-3z"/></svg>
          This Week Consistency
        </h4>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
          {getScheduleSummaryText()}
        </p>
        
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'space-between' }}>
          {[1, 2, 3].map((dayNum) => {
            const completed = thisWeeksWorkouts.length >= dayNum;
            const workout = thisWeeksWorkouts[dayNum - 1];
            return (
              <div 
                key={dayNum} 
                style={{ 
                  flex: 1, 
                  background: completed ? 'var(--success-light)' : 'rgba(255,255,255,0.02)', 
                  border: `1px solid ${completed ? 'var(--success)' : 'var(--card-border)'}`, 
                  borderRadius: '10px', 
                  padding: '10px', 
                  textAlign: 'center', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <span style={{ fontSize: '0.7rem', color: completed ? 'var(--success)' : 'var(--text-secondary)', fontWeight: '700', textTransform: 'uppercase' }}>
                  Session {dayNum}
                </span>
                
                {completed ? (
                  <>
                    <span style={{ color: 'var(--success)', fontWeight: '800', fontSize: '1.1rem' }}>✓</span>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)' }}>
                      Workout {workout.workoutType}
                    </span>
                  </>
                ) : (
                  <>
                    <span style={{ color: 'var(--text-muted)', fontWeight: '800', fontSize: '1.1rem' }}>○</span>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Pending</span>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Tips / Callout */}
      <div className="card" style={{ background: 'rgba(255, 94, 58, 0.03)', border: '1px dashed var(--accent)' }}>
        <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
          <svg style={{ width: '18px', height: '18px', fill: 'var(--accent)' }} viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
          The Golden Rule for Training
        </h4>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
          Do not go to failure on your first week. Pick weights where you feel you could perform 2-3 more reps easily. Rest at least 60-90s between sets.
        </p>
      </div>

    </div>
  );
}

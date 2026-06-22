import React, { useState, useEffect } from 'react';

export default function WorkoutTracker({ 
  activeWorkout, 
  startWorkout, 
  cancelWorkout, 
  finishWorkout, 
  triggerRestTimer,
  workoutHistory,
  routine
}) {
  const [workoutData, setWorkoutData] = useState(null);
  const [sessionTime, setSessionTime] = useState(0);

  // Active workout stopwatch timer
  useEffect(() => {
    let interval;
    if (activeWorkout && activeWorkout.startTime) {
      interval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - activeWorkout.startTime) / 1000);
        setSessionTime(elapsed);
      }, 1000);
      return () => clearInterval(interval);
    } else {
      setSessionTime(0);
    }
  }, [activeWorkout]);

  // Initialize active workout exercise structures from current routine template
  useEffect(() => {
    if (activeWorkout) {
      if (activeWorkout.loggedExercises) {
        setWorkoutData(activeWorkout.loggedExercises);
      } else {
        const initialLogs = {};
        const template = routine.workouts.find(w => w.key === activeWorkout.workoutType);
        if (template) {
          template.exercises.forEach(ex => {
            initialLogs[ex.name] = Array.from({ length: ex.sets }, (_, i) => ({
              setNum: i + 1,
              weight: 20, // Default starting weight (kg)
              reps: ex.defaultReps || 8,
              completed: false
            }));
          });
        }
        setWorkoutData(initialLogs);
        activeWorkout.loggedExercises = initialLogs;
      }
    } else {
      setWorkoutData(null);
    }
  }, [activeWorkout, routine]);

  const handleSetChange = (exerciseName, setIndex, field, value) => {
    const updated = { ...workoutData };
    updated[exerciseName][setIndex][field] = value;
    
    // Trigger the Rest Timer if set completed is checked true
    if (field === 'completed' && value === true) {
      // Shorter rest for isolation lifts (lateral raises/curls/triceps/calves), longer for compound lifts
      const lowerName = exerciseName.toLowerCase();
      const isIsolation = lowerName.includes('lateral') || lowerName.includes('curl') || lowerName.includes('pushdown') || lowerName.includes('calf') || lowerName.includes('raise');
      const timerSec = isIsolation ? 60 : 90;
      triggerRestTimer(timerSec);
    }
    
    setWorkoutData(updated);
    activeWorkout.loggedExercises = updated;
  };

  const formatTimer = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // 1. ACTIVE WORKOUT SESSION SCREEN
  if (activeWorkout && workoutData) {
    const template = routine.workouts.find(w => w.key === activeWorkout.workoutType);
    if (!template) return <div>Workout template not found.</div>;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        
        {/* Session Status Header */}
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid var(--accent)', padding: '12px 16px', margin: '0' }}>
          <div>
            <span className="badge">Active Session</span>
            <h3 style={{ fontFamily: 'var(--font-title)', fontSize: '1.2rem', fontWeight: '800' }}>{template.name}</h3>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '600' }}>Duration</span>
            <h3 style={{ fontFamily: 'var(--font-title)', fontSize: '1.4rem', fontWeight: '800', color: 'var(--accent)' }}>{formatTimer(sessionTime)}</h3>
          </div>
        </div>

        {/* Exercises Lists */}
        {template.exercises.map((ex) => (
          <div key={ex.name} className="card" style={{ padding: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '6px' }}>
              <div>
                <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '1.05rem', fontWeight: '700' }}>{ex.name}</h4>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Focus: {ex.focus}</p>
              </div>
              <span className="badge badge-blue">{ex.sets} Sets x {ex.repsRange}</span>
            </div>

            {/* Sets Rows */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: '700', textTransform: 'uppercase', padding: '0 4px' }}>
                <span style={{ width: '20%' }}>Set</span>
                <span style={{ width: '35%', textAlign: 'center' }}>Weight (kg)</span>
                <span style={{ width: '30%', textAlign: 'center' }}>Reps</span>
                <span style={{ width: '15%', textAlign: 'right' }}>Done</span>
              </div>
              
              {workoutData[ex.name]?.map((set, idx) => (
                <div 
                  key={idx} 
                  style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    background: set.completed ? 'rgba(16, 185, 129, 0.05)' : 'rgba(255,255,255,0.01)',
                    border: `1px solid ${set.completed ? 'rgba(16, 185, 129, 0.2)' : 'var(--card-border)'}`,
                    borderRadius: '8px',
                    padding: '8px 10px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span style={{ width: '20%', fontWeight: '700', fontSize: '0.9rem', color: set.completed ? 'var(--success)' : 'var(--text-primary)' }}>
                    {set.setNum}
                  </span>
                  
                  <div style={{ width: '35%', display: 'flex', justifyContent: 'center' }}>
                    <input
                      type="number"
                      value={set.weight}
                      disabled={set.completed}
                      onChange={(e) => handleSetChange(ex.name, idx, 'weight', parseFloat(e.target.value) || 0)}
                      style={{ 
                        width: '65px', 
                        padding: '4px', 
                        background: 'rgba(0,0,0,0.3)', 
                        border: '1px solid rgba(255,255,255,0.08)', 
                        borderRadius: '4px',
                        color: 'white',
                        textAlign: 'center',
                        fontSize: '0.85rem'
                      }}
                    />
                  </div>

                  <div style={{ width: '30%', display: 'flex', justifyContent: 'center' }}>
                    <input
                      type="number"
                      value={set.reps}
                      disabled={set.completed}
                      onChange={(e) => handleSetChange(ex.name, idx, 'reps', parseInt(e.target.value) || 0)}
                      style={{ 
                        width: '55px', 
                        padding: '4px', 
                        background: 'rgba(0,0,0,0.3)', 
                        border: '1px solid rgba(255,255,255,0.08)', 
                        borderRadius: '4px',
                        color: 'white',
                        textAlign: 'center',
                        fontSize: '0.85rem'
                      }}
                    />
                  </div>

                  <div style={{ width: '15%', display: 'flex', justifyContent: 'flex-end' }}>
                    <input
                      type="checkbox"
                      className="workout-checkbox"
                      checked={set.completed}
                      onChange={(e) => handleSetChange(ex.name, idx, 'completed', e.target.checked)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* Action Controls */}
        <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
          <button className="btn btn-secondary" style={{ flex: 1 }} onClick={cancelWorkout}>
            Cancel
          </button>
          <button className="btn" style={{ flex: 2 }} onClick={() => finishWorkout(sessionTime, workoutData)}>
            Finish Workout
          </button>
        </div>

      </div>
    );
  }

  // 2. SELECTION SCREEN (NO WORKOUT ACTIVE)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      <div>
        <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '1.5rem', fontWeight: '800', letterSpacing: '-0.02em' }}>Workout Routines</h2>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Select a workout to log your weights and progress.</p>
      </div>

      {/* Routine Cards dynamically loaded */}
      {routine.workouts.map((w) => {
        return (
          <div key={w.key} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div>
                <h3 style={{ fontFamily: 'var(--font-title)', fontSize: '1.25rem', fontWeight: '800' }}>{w.name}</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Focus: {w.focus}</p>
              </div>
              <span className="badge">Workout {w.key}</span>
            </div>

            {/* Exercises Brief List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '16px' }}>
              {w.exercises.map((ex, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', borderBottom: '1px solid rgba(255,255,255,0.02)', paddingBottom: '4px' }}>
                  <span style={{ color: 'var(--text-primary)', fontWeight: '500' }}>{ex.name}</span>
                  <span style={{ color: 'var(--accent)', fontWeight: '600' }}>{ex.sets}x{ex.repsRange}</span>
                </div>
              ))}
              {w.exercises.length === 0 && (
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>No exercises defined. Customise this routine in settings!</p>
              )}
            </div>

            <button className="btn" onClick={() => startWorkout(w.key)} disabled={w.exercises.length === 0}>
              Start {w.name}
            </button>
          </div>
        );
      })}

      {/* Workout History Log */}
      <div className="card">
        <h4 className="card-title">
          <svg viewBox="0 0 24 24"><path d="M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z"/></svg>
          Workout History
        </h4>
        
        {workoutHistory.length === 0 ? (
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center', padding: '16px 0' }}>
            No workouts logged yet. Start your first session above!
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {workoutHistory.map((item, idx) => (
              <div 
                key={idx} 
                style={{ 
                  background: 'rgba(255,255,255,0.02)', 
                  border: '1px solid var(--card-border)', 
                  borderRadius: '10px', 
                  padding: '10px 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <h5 style={{ fontFamily: 'var(--font-title)', fontSize: '0.95rem', fontWeight: '700' }}>
                    Workout {item.workoutType}
                  </h5>
                  <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                    {new Date(item.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                  </p>
                </div>
                
                <div style={{ textAlign: 'right' }}>
                  <span className="badge badge-success" style={{ fontSize: '0.65rem' }}>Completed</span>
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    {Math.round(item.durationMinutes)} mins
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}

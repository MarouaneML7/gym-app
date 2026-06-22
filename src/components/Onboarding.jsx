import React, { useState } from 'react';

// Default starter program templates
const RETURN_TO_IRON_TEMPLATE = {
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

const EMPTY_ROUTINE_TEMPLATE = {
  name: "My Custom Program",
  workouts: [
    { key: "A", name: "Workout A", focus: "Full Body", exercises: [] }
  ]
};

export default function Onboarding({ onComplete }) {
  const [step, setStep] = useState(1);
  
  // Wizard States
  const [profileForm, setProfileForm] = useState({
    gender: '',
    weight: '',
    height: '',
    age: '',
    activityLevel: ''
  });
  
  const [selectedDays, setSelectedDays] = useState([]);
  const [programChoice, setProgramChoice] = useState('return_to_iron');

  const handleNext = () => setStep(step + 1);
  const handleBack = () => setStep(step - 1);

  const handleDayToggle = (day) => {
    if (selectedDays.includes(day)) {
      setSelectedDays(selectedDays.filter(d => d !== day));
    } else {
      setSelectedDays([...selectedDays, day]);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const finalProfile = {
      gender: profileForm.gender,
      weight: parseFloat(profileForm.weight) || 80,
      height: parseFloat(profileForm.height) || 180,
      age: parseInt(profileForm.age) || 25,
      activityLevel: profileForm.activityLevel
    };

    const finalRoutine = programChoice === 'return_to_iron' 
      ? RETURN_TO_IRON_TEMPLATE 
      : EMPTY_ROUTINE_TEMPLATE;

    onComplete({
      profile: finalProfile,
      gymDays: selectedDays,
      routine: finalRoutine
    });
  };

  return (
    <div className="app-container" style={{ padding: '24px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      
      {/* Intro Header */}
      <div style={{ textAlign: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '1.9rem', fontWeight: '800', background: 'var(--accent-grad)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-0.02em', textTransform: 'uppercase' }}>
          Setup Your Program
        </h2>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
          Step {step} of 3: {step === 1 ? 'Body Parameters' : step === 2 ? 'Training Days' : 'Workout Program'}
        </p>
      </div>

      {/* Progress Line */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', justifyContent: 'center' }}>
        {[1, 2, 3].map(s => (
          <div 
            key={s} 
            style={{ 
              height: '4px', 
              width: '40px', 
              background: s <= step ? 'var(--accent-grad)' : 'rgba(255,255,255,0.06)',
              borderRadius: '2px',
              transition: 'background 0.3s ease'
            }} 
          />
        ))}
      </div>

      {/* ================= STEP 1: STATS ================= */}
      {step === 1 && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '14px', animation: 'slideIn 0.3s ease' }}>
          <div>
            <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '1.15rem', fontWeight: '800' }}>Body Statistics</h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Used to calculate daily calories (Mifflin-St Jeor formula) and protein split targets.
            </p>
          </div>

          <div className="input-group">
            <label className="input-label">Gender</label>
            <select 
              className="form-select" 
              value={profileForm.gender}
              onChange={e => setProfileForm({ ...profileForm, gender: e.target.value })}
            >
              <option value="" disabled>Select Gender...</option>
              <option value="male">Male (BMR adjustment: +5)</option>
              <option value="female">Female (BMR adjustment: -161)</option>
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="input-group">
              <label className="input-label">Weight (kg)</label>
              <input 
                type="number" 
                className="form-input" 
                value={profileForm.weight} 
                required
                placeholder="e.g. 80"
                onChange={e => setProfileForm({ ...profileForm, weight: e.target.value })} 
              />
            </div>
            <div className="input-group">
              <label className="input-label">Height (cm)</label>
              <input 
                type="number" 
                className="form-input" 
                value={profileForm.height} 
                required
                placeholder="e.g. 180"
                onChange={e => setProfileForm({ ...profileForm, height: e.target.value })} 
              />
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Age (years)</label>
            <input 
              type="number" 
              className="form-input" 
              value={profileForm.age} 
              required
              placeholder="e.g. 25"
              onChange={e => setProfileForm({ ...profileForm, age: e.target.value })} 
            />
          </div>

          <div className="input-group">
            <label className="input-label">Weekly Activity Level</label>
            <select 
              className="form-select" 
              value={profileForm.activityLevel}
              onChange={e => setProfileForm({ ...profileForm, activityLevel: e.target.value })}
            >
              <option value="" disabled>Select Activity Level...</option>
              <option value="sedentary">Sedentary (No formal exercise)</option>
              <option value="light">Lightly Active (Gym 1-3 days/week)</option>
              <option value="moderate">Moderately Active (Gym 3-5 days/week)</option>
              <option value="active">Very Active (Gym 6-7 days/week)</option>
            </select>
          </div>

          <button className="btn" onClick={handleNext} disabled={!profileForm.weight || !profileForm.height || !profileForm.age || !profileForm.gender || !profileForm.activityLevel} style={{ marginTop: '10px' }}>
            Next: Choose Schedule
          </button>
        </div>
      )}

      {/* ================= STEP 2: SCHEDULE ================= */}
      {step === 2 && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '14px', animation: 'slideIn 0.3s ease' }}>
          <div>
            <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '1.15rem', fontWeight: '800' }}>Training Days Schedule</h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Choose which days of the week you plan to go to the gym. We'll warn you the night before!
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', margin: '8px 0' }}>
            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => {
              const isSelected = selectedDays.includes(day);
              return (
                <div 
                  key={day} 
                  onClick={() => handleDayToggle(day)}
                  style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '8px', 
                    padding: '10px 12px',
                    border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--card-border)'}`,
                    background: isSelected ? 'var(--accent-light)' : 'rgba(255,255,255,0.01)',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <input 
                    type="checkbox" 
                    checked={isSelected}
                    readOnly
                    style={{ pointerEvents: 'none', accentColor: 'var(--accent)' }}
                  />
                  <span style={{ fontSize: '0.85rem', fontWeight: '600', color: isSelected ? '#ffffff' : 'var(--text-secondary)' }}>
                    {day}
                  </span>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <button className="btn btn-secondary" style={{ flex: 1 }} onClick={handleBack}>
              Back
            </button>
            <button className="btn" style={{ flex: 2 }} onClick={handleNext} disabled={selectedDays.length === 0}>
              Next: Select Program
            </button>
          </div>
        </div>
      )}

      {/* ================= STEP 3: TEMPLATE ================= */}
      {step === 3 && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '14px', animation: 'slideIn 0.3s ease' }}>
          <div>
            <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '1.15rem', fontWeight: '800' }}>Choose Starting Program</h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Select a starter routine template. You can customize the exercises day-by-day in Settings.
            </p>
          </div>

          {/* Option 1: Return to Iron */}
          <div 
            onClick={() => setProgramChoice('return_to_iron')}
            style={{
              padding: '14px',
              border: `1.5px solid ${programChoice === 'return_to_iron' ? 'var(--accent)' : 'var(--card-border)'}`,
              background: programChoice === 'return_to_iron' ? 'var(--accent-light)' : 'rgba(255,255,255,0.01)',
              borderRadius: '12px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              transition: 'all 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h5 style={{ fontSize: '0.95rem', fontWeight: '800', color: '#ffffff' }}>"Return to Iron" Program</h5>
              <span className="badge">3-Day Split</span>
            </div>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', lineHeight: '1.3' }}>
              The default rebuilding program. Workout A (Squat, Bench, Row, Lateral, Curls) & Workout B (RDL, Press, Pulldown, Tricep, Calves).
            </p>
          </div>

          {/* Option 2: Empty program */}
          <div 
            onClick={() => setProgramChoice('custom_empty')}
            style={{
              padding: '14px',
              border: `1.5px solid ${programChoice === 'custom_empty' ? 'var(--accent)' : 'var(--card-border)'}`,
              background: programChoice === 'custom_empty' ? 'var(--accent-light)' : 'rgba(255,255,255,0.01)',
              borderRadius: '12px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              transition: 'all 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h5 style={{ fontSize: '0.95rem', fontWeight: '800', color: '#ffffff' }}>Custom Empty Program</h5>
              <span className="badge badge-blue">Blank</span>
            </div>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', lineHeight: '1.3' }}>
              Create your own workout split from scratch. We will initialize a blank day, and you can build your routine.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <button className="btn btn-secondary" style={{ flex: 1 }} onClick={handleBack}>
              Back
            </button>
            <button className="btn" style={{ flex: 2 }} onClick={handleSubmit}>
              Launch My Program!
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

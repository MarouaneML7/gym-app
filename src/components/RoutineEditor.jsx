import React, { useState } from 'react';

export default function RoutineEditor({ routine, updateRoutine, onClose }) {
  const [editedRoutine, setEditedRoutine] = useState(JSON.parse(JSON.stringify(routine)));
  const [newWorkoutKey, setNewWorkoutKey] = useState('');
  const [newWorkoutName, setNewWorkoutName] = useState('');
  const [newWorkoutFocus, setNewWorkoutFocus] = useState('');

  // Save the entire routine template
  const handleSave = () => {
    updateRoutine(editedRoutine);
    alert('Routine saved successfully!');
    onClose();
  };

  // Edit workout header info
  const handleWorkoutHeaderChange = (wIndex, field, value) => {
    const updated = { ...editedRoutine };
    updated.workouts[wIndex][field] = value;
    setEditedRoutine(updated);
  };

  // Add a new exercise to a workout day
  const handleAddExercise = (wIndex, newEx) => {
    if (!newEx.name) return;
    const updated = { ...editedRoutine };
    updated.workouts[wIndex].exercises.push({
      name: newEx.name,
      sets: parseInt(newEx.sets) || 3,
      repsRange: newEx.repsRange || '8-10',
      focus: newEx.focus || 'General',
      defaultReps: parseInt(newEx.defaultReps) || 8
    });
    setEditedRoutine(updated);
  };

  // Delete an exercise from a workout day
  const handleDeleteExercise = (wIndex, exIndex) => {
    const updated = { ...editedRoutine };
    updated.workouts[wIndex].exercises.splice(exIndex, 1);
    setEditedRoutine(updated);
  };

  // Add a new workout day (e.g. Workout C)
  const handleAddWorkoutDay = (e) => {
    e.preventDefault();
    if (!newWorkoutKey || !newWorkoutName) return;

    // Check if key already exists
    const exists = editedRoutine.workouts.some(w => w.key.toUpperCase() === newWorkoutKey.toUpperCase());
    if (exists) {
      alert('A workout with that key already exists!');
      return;
    }

    const updated = { ...editedRoutine };
    updated.workouts.push({
      key: newWorkoutKey.toUpperCase(),
      name: newWorkoutName,
      focus: newWorkoutFocus || 'General',
      exercises: []
    });

    setEditedRoutine(updated);
    setNewWorkoutKey('');
    setNewWorkoutName('');
    setNewWorkoutFocus('');
  };

  // Delete a workout day
  const handleDeleteWorkoutDay = (wIndex) => {
    if (window.confirm(`Are you sure you want to delete this entire workout day (${editedRoutine.workouts[wIndex].name})?`)) {
      const updated = { ...editedRoutine };
      updated.workouts.splice(wIndex, 1);
      setEditedRoutine(updated);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      {/* Editor Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ fontFamily: 'var(--font-title)', fontSize: '1.25rem', fontWeight: '800' }}>Customize Workout Program</h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Modify the workouts and exercises in your routine template.</p>
        </div>
        <button className="badge" onClick={onClose} style={{ border: 'none', cursor: 'pointer' }}>
          Back
        </button>
      </div>

      {/* Routine Name Input */}
      <div className="card" style={{ padding: '14px' }}>
        <label className="input-label">Program Name</label>
        <input
          type="text"
          className="form-input"
          value={editedRoutine.name}
          onChange={(e) => setEditedRoutine({ ...editedRoutine, name: e.target.value })}
        />
      </div>

      {/* Workout Days List */}
      {editedRoutine.workouts.map((w, wIdx) => (
        <div key={w.key} className="card" style={{ borderLeft: '3px solid var(--blue)' }}>
          
          {/* Workout Header inputs */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginBottom: '12px' }}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span className="badge badge-blue" style={{ fontSize: '0.75rem' }}>Day {w.key}</span>
                <input
                  type="text"
                  className="form-input"
                  style={{ padding: '4px 8px', fontSize: '0.95rem', fontWeight: '700', fontFamily: 'var(--font-title)' }}
                  value={w.name}
                  onChange={(e) => handleWorkoutHeaderChange(wIdx, 'name', e.target.value)}
                />
              </div>
              <input
                type="text"
                className="form-input"
                style={{ padding: '4px 8px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}
                placeholder="Muscle group focus (e.g. Legs & Shoulders)"
                value={w.focus}
                onChange={(e) => handleWorkoutHeaderChange(wIdx, 'focus', e.target.value)}
              />
            </div>
            
            <button 
              className="btn btn-secondary" 
              onClick={() => handleDeleteWorkoutDay(wIdx)}
              style={{ padding: '6px 10px', fontSize: '0.75rem', color: '#ef4444', width: 'auto', flexShrink: 0 }}
            >
              Delete Day
            </button>
          </div>

          {/* Exercises in Workout */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
            <h5 style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Exercises</h5>
            
            {w.exercises.length === 0 ? (
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', italic: 'true' }}>No exercises added yet. Add one below.</p>
            ) : (
              w.exercises.map((ex, exIdx) => (
                <div 
                  key={exIdx} 
                  style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    background: 'rgba(0,0,0,0.15)',
                    border: '1px solid var(--card-border)',
                    borderRadius: '8px',
                    padding: '8px 10px'
                  }}
                >
                  <div>
                    <span style={{ fontSize: '0.85rem', fontWeight: '600' }}>{ex.name}</span>
                    <p style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>
                      Focus: {ex.focus} | Target: {ex.sets}x{ex.repsRange}
                    </p>
                  </div>
                  <button 
                    onClick={() => handleDeleteExercise(wIdx, exIdx)}
                    style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '1rem', fontWeight: '700', padding: '4px' }}
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Add Exercise form inside workout card */}
          <AddExerciseForm onAdd={(newEx) => handleAddExercise(wIdx, newEx)} />

        </div>
      ))}

      {/* Add new Workout Day Card */}
      <form onSubmit={handleAddWorkoutDay} className="card" style={{ border: '1px dashed var(--card-border)', background: 'rgba(255,255,255,0.01)' }}>
        <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '0.95rem', fontWeight: '700', marginBottom: '10px' }}>Add New Workout Day</h4>
        
        <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', gap: '10px' }}>
          <div className="input-group">
            <label className="input-label">Key (e.g. C)</label>
            <input 
              type="text" 
              maxLength="1"
              placeholder="C" 
              className="form-input" 
              value={newWorkoutKey} 
              required
              onChange={e => setNewWorkoutKey(e.target.value)} 
            />
          </div>
          <div className="input-group">
            <label className="input-label">Workout Title</label>
            <input 
              type="text" 
              placeholder="e.g. Workout C (Legs)" 
              className="form-input" 
              value={newWorkoutName} 
              required
              onChange={e => setNewWorkoutName(e.target.value)} 
            />
          </div>
        </div>

        <div className="input-group">
          <label className="input-label">Focus Area</label>
          <input 
            type="text" 
            placeholder="e.g. Quads, Hamstrings & Abs" 
            className="form-input" 
            value={newWorkoutFocus} 
            onChange={e => setNewWorkoutFocus(e.target.value)} 
          />
        </div>

        <button type="submit" className="btn btn-secondary" style={{ fontSize: '0.8rem', padding: '10px' }}>
          + Add Workout Day
        </button>
      </form>

      {/* Save Button */}
      <button className="btn" onClick={handleSave} style={{ padding: '14px' }}>
        Save & Apply Program
      </button>

    </div>
  );
}

// Sub-component form to add exercises inline
function AddExerciseForm({ onAdd }) {
  const [exName, setExName] = useState('');
  const [exSets, setExSets] = useState('3');
  const [exRepsRange, setExRepsRange] = useState('8-10');
  const [exFocus, setExFocus] = useState('');
  const [exDefaultReps, setExDefaultReps] = useState('8');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!exName) return;
    
    onAdd({
      name: exName,
      sets: exSets,
      repsRange: exRepsRange,
      focus: exFocus,
      defaultReps: exDefaultReps
    });

    // Reset fields
    setExName('');
    setExSets('3');
    setExRepsRange('8-10');
    setExFocus('');
    setExDefaultReps('8');
  };

  return (
    <form onSubmit={handleSubmit} style={{ background: 'rgba(255,255,255,0.02)', padding: '10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)' }}>
      <p style={{ fontSize: '0.72rem', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '8px' }}>Add Exercise</p>
      
      <div className="input-group" style={{ marginBottom: '6px' }}>
        <input 
          type="text" 
          placeholder="Exercise Name (e.g. Pull-ups)" 
          className="form-input" 
          style={{ padding: '6px 8px', fontSize: '0.8rem' }}
          value={exName}
          required
          onChange={e => setExName(e.target.value)}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr 1fr', gap: '6px' }}>
        <input 
          type="number" 
          placeholder="Sets (3)" 
          className="form-input" 
          style={{ padding: '6px 8px', fontSize: '0.8rem' }}
          value={exSets}
          onChange={e => setExSets(e.target.value)}
        />
        <input 
          type="text" 
          placeholder="Reps (8-10)" 
          className="form-input" 
          style={{ padding: '6px 8px', fontSize: '0.8rem' }}
          value={exRepsRange}
          onChange={e => setExRepsRange(e.target.value)}
        />
        <input 
          type="number" 
          placeholder="Def Reps (8)" 
          className="form-input" 
          style={{ padding: '6px 8px', fontSize: '0.8rem' }}
          value={exDefaultReps}
          onChange={e => setExDefaultReps(e.target.value)}
        />
      </div>

      <div className="input-group" style={{ marginTop: '6px', marginBottom: '8px' }}>
        <input 
          type="text" 
          placeholder="Muscle Focus (e.g. Lats)" 
          className="form-input" 
          style={{ padding: '6px 8px', fontSize: '0.8rem' }}
          value={exFocus}
          onChange={e => setExFocus(e.target.value)}
        />
      </div>

      <button type="submit" className="btn btn-accent-light" style={{ padding: '6px', fontSize: '0.72rem' }}>
        + Add Exercise
      </button>
    </form>
  );
}

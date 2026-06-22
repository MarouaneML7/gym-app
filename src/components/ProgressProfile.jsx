import React, { useState } from 'react';
import RoutineEditor from './RoutineEditor.jsx';

// Custom lightweight SVG Line Chart component (Zero Dependencies)
const WeightLineChart = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
        No weight history recorded yet.
      </div>
    );
  }

  // Slice the last 7 entries to keep the mobile chart clean and uncluttered
  const chartData = data.slice(-7);
  
  const width = 310;
  const height = 150;
  const paddingLeft = 32;
  const paddingRight = 12;
  const paddingTop = 15;
  const paddingBottom = 22;
  
  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  // Extract values
  const weights = chartData.map(d => d.weight);
  let minWeight = Math.min(...weights);
  let maxWeight = Math.max(...weights);
  
  // Pad the Y-axis extremes so the line doesn't hug the border
  if (minWeight === maxWeight) {
    minWeight -= 1;
    maxWeight += 1;
  } else {
    const range = maxWeight - minWeight;
    minWeight -= range * 0.15;
    maxWeight += range * 0.15;
  }

  // Calculate coordinates
  const points = chartData.map((d, i) => {
    const x = paddingLeft + (chartData.length > 1 ? (i / (chartData.length - 1)) * chartWidth : chartWidth / 2);
    const y = paddingTop + chartHeight - ((d.weight - minWeight) / (maxWeight - minWeight)) * chartHeight;
    return { x, y, weight: d.weight, date: d.date };
  });

  // Construct SVG Path line and area closed path
  let dLine = '';
  let dArea = '';

  if (points.length > 0) {
    dLine = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      dLine += ` L ${points[i].x} ${points[i].y}`;
    }
    
    // Close the area path to draw a gradient fill underneath the line
    dArea = `${dLine} L ${points[points.length - 1].x} ${paddingTop + chartHeight} L ${points[0].x} ${paddingTop + chartHeight} Z`;
  }

  // Format date key (YYYY-MM-DD -> MM/DD)
  const formatLabelDate = (dateStr) => {
    try {
      const parts = dateStr.split('-');
      if (parts.length >= 3) {
        return `${parts[1]}/${parts[2]}`; // MM/DD
      }
      return dateStr;
    } catch(e) {
      return dateStr;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '8px 0' }}>
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible' }}>
        <defs>
          {/* Glowing area gradient */}
          <linearGradient id="chartAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.00" />
          </linearGradient>
        </defs>

        {/* Horizontal Grid lines */}
        {[0, 0.5, 1].map((ratio, index) => {
          const y = paddingTop + ratio * chartHeight;
          const val = maxWeight - ratio * (maxWeight - minWeight);
          return (
            <g key={index}>
              <line 
                x1={paddingLeft} 
                y1={y} 
                x2={width - paddingRight} 
                y2={y} 
                stroke="rgba(255, 255, 255, 0.04)" 
                strokeWidth="1"
                strokeDasharray="3, 3"
              />
              <text 
                x={paddingLeft - 6} 
                y={y + 3} 
                fill="var(--text-secondary)" 
                fontSize="8" 
                textAnchor="end"
                fontWeight="500"
              >
                {val.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* Area Gradient Fill */}
        {points.length > 1 && <path d={dArea} fill="url(#chartAreaGrad)" />}

        {/* Chart Line */}
        {points.length > 1 && (
          <path 
            d={dLine} 
            fill="none" 
            stroke="var(--accent)" 
            strokeWidth="2.5" 
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ filter: 'drop-shadow(0px 2px 4px rgba(255, 94, 58, 0.35))' }}
          />
        )}

        {/* Data Markers & X-Axis Labels */}
        {points.map((pt, idx) => (
          <g key={idx}>
            {/* Draw active dots */}
            <circle 
              cx={pt.x} 
              cy={pt.y} 
              r="4" 
              fill="var(--bg-main)" 
              stroke="var(--accent)" 
              strokeWidth="2.5" 
            />
            {/* Floating weight label text above dot */}
            <text 
              x={pt.x} 
              y={pt.y - 8} 
              fill="var(--text-primary)" 
              fontSize="8.5" 
              fontWeight="700" 
              textAnchor="middle"
            >
              {pt.weight}
            </text>
            {/* Date label at x axis */}
            <text 
              x={pt.x} 
              y={height - 4} 
              fill="var(--text-secondary)" 
              fontSize="8" 
              fontWeight="600" 
              textAnchor="middle"
            >
              {formatLabelDate(pt.date)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

// Gym Attendance Monthly Calendar Component
const AttendanceCalendar = ({ workoutHistory }) => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0 = Jan, 11 = Dec
  
  const monthName = now.toLocaleString(undefined, { month: 'long', year: 'numeric' });

  // Get total days in month
  const totalDays = new Date(year, month + 1, 0).getDate();
  // Get starting day of week for the 1st (0 = Sunday, 1 = Monday, etc.)
  let startDayIndex = new Date(year, month, 1).getDay();
  // Convert starting day index: 0 (Sun) -> 6, 1 (Mon) -> 0, etc.
  startDayIndex = startDayIndex === 0 ? 6 : startDayIndex - 1;

  // Map completed workouts dates
  const workoutDaysSet = new Set(
    workoutHistory.map(w => {
      // Parse ISO string date YYYY-MM-DD
      return w.date.split('T')[0];
    })
  );

  // Compute number of sessions completed *this calendar month*
  const thisMonthKeyPrefix = `${year}-${(month + 1).toString().padStart(2, '0')}`;
  const sessionsThisMonth = Array.from(workoutDaysSet).filter(dStr => dStr.startsWith(thisMonthKeyPrefix)).length;

  // Days columns header
  const COLUMNS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  // Calendar cells generation
  const cells = [];
  
  // Padding cells
  for (let i = 0; i < startDayIndex; i++) {
    cells.push(<div key={`pad-${i}`} style={{ height: '30px' }} />);
  }

  // Calendar day cells
  for (let d = 1; d <= totalDays; d++) {
    const dayStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`;
    const workedOut = workoutDaysSet.has(dayStr);
    
    cells.push(
      <div 
        key={`day-${d}`} 
        style={{ 
          height: '32px', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          position: 'relative',
          fontSize: '0.8rem',
          fontWeight: workedOut ? '800' : '500',
          color: workedOut ? '#ffffff' : 'var(--text-secondary)',
          background: workedOut ? 'var(--accent-grad)' : 'rgba(255,255,255,0.01)',
          border: `1.5px solid ${workedOut ? 'transparent' : 'var(--card-border)'}`,
          borderRadius: '50%',
          boxShadow: workedOut ? '0 0 10px rgba(255, 94, 58, 0.4)' : 'none',
          transition: 'all 0.15s ease'
        }}
      >
        {d}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {/* Attendance Stats Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
        <div>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Month view</span>
          <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '1.05rem', fontWeight: '800' }}>{monthName}</h4>
        </div>
        
        <div style={{ textAlign: 'right' }}>
          <span className="badge badge-success" style={{ fontSize: '0.65rem', padding: '3px 8px' }}>
            {sessionsThisMonth} Sessions
          </span>
          <p style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Completed</p>
        </div>
      </div>

      {/* Calendar Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px', textAlign: 'center' }}>
        {/* Days Header Row */}
        {COLUMNS.map((col, idx) => (
          <span key={idx} style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: '800', padding: '2px 0' }}>
            {col}
          </span>
        ))}
        {/* Day Cells */}
        {cells}
      </div>
    </div>
  );
};

export default function ProgressProfile({ 
  profile, 
  targets, 
  updateProfile, 
  resetAllData, 
  importData, 
  dailyLogs, 
  workoutHistory,
  routine,
  updateRoutine,
  performanceMode,
  setPerformanceMode,
  weightHistory,
  logWeight,
  customFoods,
  gymDays,
  updateGymDays,
  routines,
  activeRoutineId,
  switchRoutine,
  createNewRoutine,
  duplicateRoutine,
  deleteRoutine
}) {
  const [activeSubTab, setActiveSubTab] = useState('progress'); // 'progress' or 'settings'
  const [editingStats, setEditingStats] = useState(false);
  const [showRoutineEditor, setShowRoutineEditor] = useState(false);
  const [formState, setFormState] = useState({ ...profile });
  const [weightInput, setWeightInput] = useState('');
  const [importText, setImportText] = useState('');

  const handleCreateNewProgram = () => {
    const name = prompt("Enter a name for your new workout program:", "My New Program");
    if (name && name.trim()) {
      createNewRoutine(name.trim());
      alert(`Created and activated program: "${name.trim()}"!`);
    }
  };

  const handleDuplicateProgram = () => {
    duplicateRoutine(activeRoutineId);
    alert("Program duplicated and activated successfully!");
  };

  const handleDeleteProgram = () => {
    deleteRoutine(activeRoutineId);
  };

  const handleWeightSubmit = (e) => {
    e.preventDefault();
    const val = parseFloat(weightInput);
    if (!val || val <= 0) return;
    
    logWeight(val);
    setWeightInput('');
    alert(`Logged ${val} kg for today. Calories recalculated!`);
  };

  const handleProfileSave = (e) => {
    e.preventDefault();
    updateProfile(formState);
    setEditingStats(false);
  };

  const handleReset = () => {
    if (window.confirm('Are you absolutely sure you want to delete all logs, history, and reset the app? This cannot be undone.')) {
      resetAllData();
    }
  };

  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({
      profile,
      dailyLogs,
      workoutHistory,
      routines,
      activeRoutineId,
      performanceMode,
      weightHistory,
      customFoods,
      gymDays
    }));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `return_to_iron_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImport = (e) => {
    const fileReader = new FileReader();
    const file = e.target.files[0];
    if (!file) return;

    fileReader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        importData(parsed);
        alert('Backup restored successfully!');
        window.location.reload();
      } catch (err) {
        alert('Failed to parse backup file.');
      }
    };
    fileReader.readAsText(file);
  };

  const handleCopyProgram = () => {
    const programStr = JSON.stringify(routine);
    navigator.clipboard.writeText(programStr)
      .then(() => alert('Program code copied to clipboard! Share it with anyone.'))
      .catch(() => alert('Failed to copy. Double-click the text-box to copy manually.'));
  };

  const handleImportProgram = (e) => {
    e.preventDefault();
    if (!importText.trim()) return;

    try {
      const parsed = JSON.parse(importText.trim());
      if (parsed.name && Array.isArray(parsed.workouts)) {
        updateRoutine(parsed);
        alert(`Successfully imported program: "${parsed.name}"!`);
        setImportText('');
      } else {
        alert('Invalid program structure.');
      }
    } catch (err) {
      alert('Failed to parse program code.');
    }
  };

  // Render Workout program customizer view
  if (showRoutineEditor) {
    return (
      <RoutineEditor 
        routine={routine} 
        updateRoutine={updateRoutine} 
        onClose={() => setShowRoutineEditor(false)} 
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      {/* Tab Navigation header */}
      <div style={{ display: 'flex', background: 'rgba(255,255,255,0.02)', padding: '4px', borderRadius: '12px', border: '1px solid var(--card-border)' }}>
        <button 
          onClick={() => setActiveSubTab('progress')}
          style={{
            flex: 1,
            background: activeSubTab === 'progress' ? 'var(--accent-grad)' : 'transparent',
            color: activeSubTab === 'progress' ? '#ffffff' : 'var(--text-secondary)',
            border: 'none',
            fontFamily: 'var(--font-title)',
            fontWeight: '700',
            fontSize: '0.85rem',
            padding: '10px',
            borderRadius: '8px',
            cursor: 'pointer',
            boxShadow: activeSubTab === 'progress' ? '0 2px 10px rgba(255, 94, 58, 0.25)' : 'none',
            transition: 'all 0.2s ease'
          }}
        >
          Progress & Analytics
        </button>
        <button 
          onClick={() => setActiveSubTab('settings')}
          style={{
            flex: 1,
            background: activeSubTab === 'settings' ? 'var(--accent-grad)' : 'transparent',
            color: activeSubTab === 'settings' ? '#ffffff' : 'var(--text-secondary)',
            border: 'none',
            fontFamily: 'var(--font-title)',
            fontWeight: '700',
            fontSize: '0.85rem',
            padding: '10px',
            borderRadius: '8px',
            cursor: 'pointer',
            boxShadow: activeSubTab === 'settings' ? '0 2px 10px rgba(255, 94, 58, 0.25)' : 'none',
            transition: 'all 0.2s ease'
          }}
        >
          App Settings
        </button>
      </div>

      {/* ==================== 1. PROGRESS VIEW ==================== */}
      {activeSubTab === 'progress' && (
        <>
          {/* Weight Tracking Console */}
          <div className="card">
            <h4 className="card-title">
              <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H7c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.04-.42 1.99-1.07 2.75z"/></svg>
              Body Weight Tracker
            </h4>
            
            {/* Weight Input */}
            <form onSubmit={handleWeightSubmit} style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
              <input 
                type="number" 
                step="0.1" 
                placeholder={`Current: ${profile.weight} kg`}
                className="form-input" 
                value={weightInput}
                onChange={e => setWeightInput(e.target.value)}
                required
                style={{ flex: 2, padding: '10px' }}
              />
              <button type="submit" className="btn" style={{ flex: 1, fontSize: '0.85rem', padding: '10px' }}>
                Log Weight
              </button>
            </form>

            {/* SVG Weight Line Chart */}
            <WeightLineChart data={weightHistory} />
          </div>

          {/* Attendance Heatmap */}
          <div className="card">
            <h4 className="card-title">
              <svg viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm-5-7h-3v3h3v-3zm0 4h-3v3h3v-3z"/></svg>
              Gym Attendance logs
            </h4>
            <AttendanceCalendar workoutHistory={workoutHistory} />
          </div>
        </>
      )}

      {/* ==================== 2. SETTINGS VIEW ==================== */}
      {activeSubTab === 'settings' && (
        <>
          {/* Profile Stats Card */}
          {!editingStats ? (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '8px' }}>
                <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '1.1rem', fontWeight: '700' }}>Body Statistics</h4>
                <button className="badge" onClick={() => { setFormState({ ...profile }); setEditingStats(true); }} style={{ cursor: 'pointer', border: 'none' }}>
                  Edit Stats
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--card-border)', padding: '10px', borderRadius: '10px' }}>
                  <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '600' }}>Weight</p>
                  <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '1.2rem', fontWeight: '800', color: 'var(--accent)' }}>{profile.weight} kg</h4>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--card-border)', padding: '10px', borderRadius: '10px' }}>
                  <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '600' }}>Height</p>
                  <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '1.2rem', fontWeight: '800' }}>{profile.height} cm</h4>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--card-border)', padding: '10px', borderRadius: '10px' }}>
                  <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '600' }}>Age</p>
                  <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '1.2rem', fontWeight: '800' }}>{profile.age} yrs</h4>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--card-border)', padding: '10px', borderRadius: '10px' }}>
                  <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '600' }}>Gender / Activity</p>
                  <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '0.85rem', fontWeight: '800', textTransform: 'capitalize' }}>
                    {profile.gender || 'male'} | {profile.activityLevel.replace('_', ' ')}
                  </h4>
                </div>
              </div>

              {/* Energy Info banner */}
              <div style={{ marginTop: '14px', background: 'rgba(255, 94, 58, 0.03)', border: '1px solid rgba(255, 94, 58, 0.15)', padding: '12px 14px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontSize: '0.65rem', color: 'var(--accent)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Daily Energy Goal</span>
                  <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '1.15rem', fontWeight: '800' }}>{targets.calories} kcal</h4>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: '800', color: 'var(--blue)' }}>{targets.protein}g</span>
                  <p style={{ fontSize: '0.65rem', color: 'var(--text-secondary)' }}>Protein Target</p>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleProfileSave} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '1.1rem', fontWeight: '700' }}>Edit Statistics</h4>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Mifflin-St Jeor</span>
              </div>

              <div className="input-group">
                <label className="input-label">Gender (for calories)</label>
                <select 
                  className="form-select" 
                  value={formState.gender || 'male'} 
                  onChange={e => setFormState({ ...formState, gender: e.target.value })}
                >
                  <option value="male">Male (BMR adjustment: +5)</option>
                  <option value="female">Female (BMR adjustment: -161)</option>
                </select>
              </div>

              <div className="input-group">
                <label className="input-label">Weight (kg)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={formState.weight} 
                  required
                  onChange={e => setFormState({ ...formState, weight: parseFloat(e.target.value) || 0 })} 
                />
              </div>

              <div className="input-group">
                <label className="input-label">Height (cm)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={formState.height} 
                  required
                  onChange={e => setFormState({ ...formState, height: parseFloat(e.target.value) || 0 })} 
                />
              </div>

              <div className="input-group">
                <label className="input-label">Age (years)</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={formState.age} 
                  required
                  onChange={e => setFormState({ ...formState, age: parseInt(e.target.value) || 0 })} 
                />
              </div>

              <div className="input-group">
                <label className="input-label">Activity Level</label>
                <select 
                  className="form-select" 
                  value={formState.activityLevel} 
                  onChange={e => setFormState({ ...formState, activityLevel: e.target.value })}
                >
                  <option value="sedentary">Sedentary (Little or no exercise)</option>
                  <option value="light">Lightly Active (Gym 1-3 days/week)</option>
                  <option value="moderate">Moderately Active (Gym 3-5 days/week)</option>
                  <option value="active">Very Active (Hard exercise 6-7 days/week)</option>
                  <option value="very_active">Athlete (Very intense activity daily)</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setEditingStats(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn" style={{ flex: 1 }}>
                  Save & Apply
                </button>
              </div>
            </form>
          )}

          {/* Routine Builder card */}
          <div className="card">
            <h4 className="card-title">
              <svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
              Workout Program Manager
            </h4>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '14px' }}>
              Manage multiple gym programs, switch between them, or create copies.
            </p>

            <div className="input-group" style={{ marginBottom: '14px' }}>
              <label className="input-label" style={{ fontSize: '0.7rem' }}>Active Workout Program</label>
              <select 
                className="form-select" 
                value={activeRoutineId} 
                onChange={(e) => switchRoutine(e.target.value)}
                style={{ cursor: 'pointer' }}
              >
                {routines.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.name || 'Unnamed Program'} ({r.workouts?.length || 0} Workout Days)
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={handleCreateNewProgram}
                style={{ fontSize: '0.78rem', padding: '10px 8px' }}
              >
                + New Blank
              </button>
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={handleDuplicateProgram}
                style={{ fontSize: '0.78rem', padding: '10px 8px' }}
              >
                📋 Duplicate
              </button>
            </div>

            {routines.length > 1 && (
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={handleDeleteProgram}
                style={{ 
                  fontSize: '0.78rem', 
                  padding: '10px 8px', 
                  marginBottom: '12px', 
                  color: '#ef4444', 
                  borderColor: 'rgba(239, 68, 68, 0.25)', 
                  background: 'rgba(239, 68, 68, 0.05)' 
                }}
              >
                🗑️ Delete Active Program
              </button>
            )}

            <button className="btn" onClick={() => setShowRoutineEditor(true)} style={{ marginBottom: '12px' }}>
              Customize Active Program
            </button>

            {/* Export program data */}
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.03)', paddingTop: '12px', marginTop: '6px' }}>
              <label className="input-label" style={{ fontSize: '0.7rem' }}>Program Code (Copy to Share)</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input 
                  type="text" 
                  readOnly 
                  value={JSON.stringify(routine)} 
                  onClick={(e) => e.target.select()}
                  style={{
                    flex: 1,
                    fontSize: '0.72rem',
                    border: '1px solid var(--card-border)',
                    background: 'rgba(0,0,0,0.3)',
                    padding: '6px 8px',
                    borderRadius: '8px',
                    color: 'var(--text-secondary)',
                    fontFamily: 'monospace',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                />
                <button className="btn btn-secondary" onClick={handleCopyProgram} style={{ width: 'auto', padding: '6px 12px', fontSize: '0.72rem' }}>
                  Copy
                </button>
              </div>
            </div>

            {/* Import program data */}
            <form onSubmit={handleImportProgram} style={{ marginTop: '10px' }}>
              <label className="input-label" style={{ fontSize: '0.7rem' }}>Paste Program Code to Import</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input 
                  type="text" 
                  placeholder="Paste JSON program code here..." 
                  value={importText} 
                  onChange={e => setImportText(e.target.value)}
                  style={{
                    flex: 1,
                    fontSize: '0.72rem',
                    border: '1px solid var(--card-border)',
                    background: 'rgba(0,0,0,0.1)',
                    padding: '6px 8px',
                    borderRadius: '8px',
                    color: 'var(--text-primary)'
                  }}
                />
                <button type="submit" className="btn btn-accent-light" style={{ width: 'auto', padding: '6px 12px', fontSize: '0.72rem' }}>
                  Import
                </button>
              </div>
            </form>
          </div>

          {/* Weekly Gym Schedule Checklist Card */}
          <div className="card">
            <h4 className="card-title">
              <svg viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm-5-7h-3v3h3v-3zm0 4h-3v3h3v-3z"/></svg>
              Weekly Gym Schedule
            </h4>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
              Select which days of the week you plan to work out. We will remind you the night before!
            </p>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => {
                const isSelected = gymDays.includes(day);
                return (
                  <div key={day} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px' }}>
                    <input 
                      type="checkbox" 
                      id={`gymDay-${day}`}
                      checked={isSelected}
                      onChange={() => {
                        let updatedDays;
                        if (isSelected) {
                          updatedDays = gymDays.filter(d => d !== day);
                        } else {
                          updatedDays = [...gymDays, day];
                        }
                        updateGymDays(updatedDays);
                      }}
                      style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--accent)' }}
                    />
                    <label htmlFor={`gymDay-${day}`} style={{ fontSize: '0.85rem', fontWeight: '500', color: 'var(--text-primary)', cursor: 'pointer' }}>
                      {day}
                    </label>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Performance Mode Diagnostics Card */}
          <div className="card">
            <h4 className="card-title">
              <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H7c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.04-.42 1.99-1.07 2.75z"/></svg>
              App Diagnostics
            </h4>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ flex: 1, marginRight: '10px' }}>
                <span style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-primary)' }}>Performance Mode</span>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', lineHeight: '1.3' }}>
                  Disables visual blur filters. Toggle this ON if your phone runs warm or feels laggy!
                </p>
              </div>
              <button 
                className={`btn ${performanceMode ? 'btn-accent-light' : 'btn-secondary'}`} 
                style={{ width: 'auto', padding: '10px 16px', fontSize: '0.8rem', flexShrink: 0 }}
                onClick={() => setPerformanceMode(!performanceMode)}
              >
                {performanceMode ? '⚡ Fast' : '🐢 Normal'}
              </button>
            </div>
          </div>

          {/* System Data backups operations */}
          <div className="card">
            <h4 className="card-title">
              <svg viewBox="0 0 24 24"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
              System Management
            </h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <button className="btn btn-secondary" onClick={handleExport} style={{ fontSize: '0.85rem', padding: '10px' }}>
                Export Full Backup (.json)
              </button>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label className="input-label" style={{ fontSize: '0.7rem' }}>Restore Full Backup</label>
                <input 
                  type="file" 
                  accept=".json" 
                  onChange={handleImport}
                  style={{
                    fontSize: '0.75rem',
                    border: '1px solid var(--card-border)',
                    background: 'rgba(0,0,0,0.2)',
                    padding: '6px',
                    borderRadius: '8px',
                    width: '100%',
                    color: 'var(--text-secondary)'
                  }}
                />
              </div>

              <button 
                className="btn" 
                onClick={handleReset} 
                style={{ 
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)', 
                  boxShadow: '0 4px 15px rgba(239, 68, 68, 0.25)', 
                  fontSize: '0.85rem',
                  padding: '10px',
                  marginTop: '8px'
                }}
              >
                Reset All Application Data
              </button>
            </div>
          </div>
        </>
      )}

    </div>
  );
}

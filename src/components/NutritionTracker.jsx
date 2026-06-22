import React, { useState } from 'react';

// Macro progress bar component
const MacroProgressBar = ({ label, value, target, color, unit }) => {
  const percentage = Math.min(100, Math.max(0, target > 0 ? (value / target) * 100 : 0));
  
  return (
    <div style={{ marginBottom: '14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: '600', marginBottom: '4px' }}>
        <span style={{ color: 'var(--text-primary)' }}>{label}</span>
        <span style={{ color: 'var(--text-secondary)' }}>
          {value}{unit} <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>/ {target}{unit} ({Math.round(percentage)}%)</span>
        </span>
      </div>
      <div style={{ height: '8px', background: 'rgba(255,255,255,0.03)', borderRadius: '4px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.02)' }}>
        <div 
          style={{ 
            height: '100%', 
            width: `${percentage}%`, 
            background: color || 'var(--accent)',
            borderRadius: '4px',
            transition: 'width 0.35s ease'
          }} 
        />
      </div>
    </div>
  );
};

export default function NutritionTracker({ 
  dailyLogs, 
  targets, 
  addFoodLog, 
  deleteFoodLog,
  customFoods,
  addCustomFood,
  deleteCustomFood
}) {
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [saveToLibrary, setSaveToLibrary] = useState(false);
  const [customFood, setCustomFood] = useState({
    name: '',
    calories: '',
    protein: '',
    carbs: '',
    fats: ''
  });

  const todayKey = new Date().toISOString().split('T')[0];
  const todayLog = dailyLogs[todayKey] || { calories: 0, protein: 0, carbs: 0, fats: 0, foods: [] };
  const foodsList = todayLog.foods || [];

  // Quick Add Presets (Hardcoded)
  const PRESETS = [
    { name: 'Whey Protein Shake', protein: 30, calories: 150, carbs: 3, fats: 2 },
    { name: 'Grilled Chicken Breast (150g)', protein: 45, calories: 220, carbs: 0, fats: 3 },
    { name: '3 Whole Eggs', protein: 18, calories: 215, carbs: 1, fats: 15 },
    { name: 'Greek Yogurt (200g)', protein: 20, calories: 120, carbs: 6, fats: 0 },
    { name: 'Canned Tuna (150g)', protein: 35, calories: 160, carbs: 0, fats: 1 },
    { name: 'Double Whey Shake', protein: 60, calories: 300, carbs: 6, fats: 4 }
  ];

  const handleQuickAdd = (preset) => {
    addFoodLog({
      id: Date.now().toString(),
      name: preset.name,
      calories: preset.calories,
      protein: preset.protein,
      carbs: preset.carbs,
      fats: preset.fats,
      time: new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    });
  };

  const handleLogLibraryFood = (food) => {
    addFoodLog({
      id: Date.now().toString(),
      name: food.name,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fats: food.fats,
      time: new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    });
    alert(`Logged "${food.name}" to today's diary!`);
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    if (!customFood.name || !customFood.calories) return;

    const caloriesVal = parseFloat(customFood.calories) || 0;
    const proteinVal = parseFloat(customFood.protein) || 0;
    const carbsVal = parseFloat(customFood.carbs) || 0;
    const fatsVal = parseFloat(customFood.fats) || 0;

    // 1. Log to active diary for today
    addFoodLog({
      id: Date.now().toString(),
      name: customFood.name,
      calories: caloriesVal,
      protein: proteinVal,
      carbs: carbsVal,
      fats: fatsVal,
      time: new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    });

    // 2. Save to reusable Library if checkbox was checked
    if (saveToLibrary) {
      addCustomFood({
        id: Date.now().toString() + '-lib',
        name: customFood.name,
        calories: caloriesVal,
        protein: proteinVal,
        carbs: carbsVal,
        fats: fatsVal
      });
      alert(`Saved "${customFood.name}" to your reusable Saved Foods!`);
    }

    // Reset Form
    setCustomFood({ name: '', calories: '', protein: '', carbs: '', fats: '' });
    setSaveToLibrary(false);
    setShowCustomForm(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      <div>
        <h2 style={{ fontFamily: 'var(--font-title)', fontSize: '1.5rem', fontWeight: '800', letterSpacing: '-0.02em' }}>Fuel & Nutrition</h2>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Track macros and protein targets to maximize muscle rebuilding.</p>
      </div>

      {/* Main Calorie Dashboard Card */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700', letterSpacing: '0.05em' }}>Calories Remaining</span>
            <h3 style={{ fontFamily: 'var(--font-title)', fontSize: '2.1rem', fontWeight: '800', color: 'var(--accent)', marginTop: '-4px' }}>
              {Math.max(0, targets.calories - todayLog.calories)} <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: '500' }}>kcal</span>
            </h3>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Logged today</span>
            <p style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-primary)' }}>
              {todayLog.calories} kcal
            </p>
          </div>
        </div>

        {/* Macro Progress Bars */}
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '16px', marginTop: '4px' }}>
          <MacroProgressBar 
            label="Calories Target" 
            value={todayLog.calories} 
            target={targets.calories} 
            color="var(--accent-grad)" 
            unit="kcal"
          />
          <MacroProgressBar 
            label="Protein Goal (Muscle)" 
            value={todayLog.protein} 
            target={targets.protein} 
            color="var(--blue)" 
            unit="g"
          />
          <MacroProgressBar 
            label="Carbohydrates (Energy)" 
            value={todayLog.carbs} 
            target={targets.carbs} 
            color="rgba(59, 130, 246, 0.4)" 
            unit="g"
          />
          <MacroProgressBar 
            label="Fats (Hormonal Health)" 
            value={todayLog.fats} 
            target={targets.fats} 
            color="var(--yellow)" 
            unit="g"
          />
        </div>
      </div>

      {/* Quick Add Presets Console */}
      <div className="card">
        <h4 className="card-title">
          <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/></svg>
          Quick Add Protein
        </h4>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
          Tap to instantly log common gym snacks and protein sources.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '10px' }}>
          {PRESETS.map((preset, idx) => (
            <button 
              key={idx} 
              className="btn btn-secondary" 
              onClick={() => handleQuickAdd(preset)}
              style={{ 
                padding: '8px 10px', 
                fontSize: '0.75rem', 
                textAlign: 'left',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: '2px',
                borderRadius: '10px'
              }}
            >
              <span style={{ fontWeight: '700', color: 'var(--text-primary)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', width: '100%' }}>
                {preset.name}
              </span>
              <span style={{ color: 'var(--blue)', fontWeight: '700' }}>
                +{preset.protein}g Protein <span style={{ color: 'var(--text-muted)', fontWeight: 'normal' }}>| {preset.calories}c</span>
              </span>
            </button>
          ))}
        </div>

        <button 
          className="btn btn-accent-light" 
          onClick={() => setShowCustomForm(!showCustomForm)}
          style={{ marginTop: '12px', fontSize: '0.8rem', padding: '10px' }}
        >
          {showCustomForm ? 'Close Custom Log' : 'Log Custom Meal'}
        </button>
      </div>

      {/* Custom Food Add Form with library checkbox */}
      {showCustomForm && (
        <form onSubmit={handleCustomSubmit} className="card" style={{ border: '1px solid rgba(255, 94, 58, 0.25)' }}>
          <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '1rem', fontWeight: '700', marginBottom: '10px' }}>Log Custom Meal</h4>
          
          <div className="input-group">
            <label className="input-label">Food / Meal Name</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="e.g. Chicken & Rice Bowl"
              value={customFood.name} 
              required
              onChange={e => setCustomFood({ ...customFood, name: e.target.value })} 
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div className="input-group">
              <label className="input-label">Calories (kcal)</label>
              <input 
                type="number" 
                className="form-input" 
                placeholder="450"
                value={customFood.calories} 
                required
                onChange={e => setCustomFood({ ...customFood, calories: e.target.value })} 
              />
            </div>
            <div className="input-group">
              <label className="input-label">Protein (g)</label>
              <input 
                type="number" 
                className="form-input" 
                placeholder="35"
                value={customFood.protein} 
                onChange={e => setCustomFood({ ...customFood, protein: e.target.value })} 
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div className="input-group">
              <label className="input-label">Carbs (g)</label>
              <input 
                type="number" 
                className="form-input" 
                placeholder="45"
                value={customFood.carbs} 
                onChange={e => setCustomFood({ ...customFood, carbs: e.target.value })} 
              />
            </div>
            <div className="input-group">
              <label className="input-label">Fats (g)</label>
              <input 
                type="number" 
                className="form-input" 
                placeholder="10"
                value={customFood.fats} 
                onChange={e => setCustomFood({ ...customFood, fats: e.target.value })} 
              />
            </div>
          </div>

          {/* Save to library checkbox */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '6px 0 12px 0' }}>
            <input 
              type="checkbox" 
              id="saveToLibraryCheckbox"
              checked={saveToLibrary}
              onChange={e => setSaveToLibrary(e.target.checked)}
              style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--accent)' }}
            />
            <label htmlFor="saveToLibraryCheckbox" style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-secondary)', cursor: 'pointer' }}>
              Save to My Saved Foods (reusable library)
            </label>
          </div>

          <button type="submit" className="btn" style={{ marginTop: '6px' }}>Add to Daily Log</button>
        </form>
      )}

      {/* Reusable Saved Foods Library */}
      <div className="card">
        <h4 className="card-title">
          <svg viewBox="0 0 24 24"><path d="M12 3c-4.97 0-9 4.03-9 9 0 2.12.74 4.07 1.97 5.61L4.35 19.4c-.39.39-.39 1.04 0 1.42.39.39 1.04.39 1.42 0l1.79-1.79C9.09 19.64 10.5 20 12 20c4.97 0 9-4.03 9-9 0-4.97-4.03-9-9-9zm0 15c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6z"/></svg>
          My Saved Foods Library
        </h4>
        
        {customFoods.length === 0 ? (
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'center', padding: '16px 0' }}>
            Your library is empty. Log a custom food above and check "Save to My Saved Foods" to reuse it.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {customFoods.map((food) => (
              <div 
                key={food.id}
                style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  background: 'rgba(255,255,255,0.01)',
                  border: '1px solid var(--card-border)',
                  borderRadius: '10px',
                  padding: '8px 12px'
                }}
              >
                <div style={{ flex: 1, minWidth: 0, marginRight: '8px' }}>
                  <h5 style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {food.name}
                  </h5>
                  <p style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>
                    {food.calories} kcal | <span style={{ color: 'var(--blue)', fontWeight: '600' }}>{food.protein}g P</span> | {food.carbs}g C | {food.fats}g F
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <button 
                    onClick={() => handleLogLibraryFood(food)}
                    className="btn btn-secondary"
                    style={{ width: 'auto', padding: '4px 10px', fontSize: '0.72rem', borderRadius: '6px', boxShadow: 'none' }}
                  >
                    + Log
                  </button>
                  
                  <button 
                    onClick={() => deleteCustomFood(food.id)}
                    style={{ 
                      background: 'transparent', 
                      border: 'none', 
                      color: 'rgba(255,255,255,0.25)', 
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      fontWeight: '800',
                      padding: '2px 6px'
                    }}
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Today's Food Diary List */}
      <div className="card">
        <h4 className="card-title">
          <svg viewBox="0 0 24 24"><path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H8V4h12v12z"/></svg>
          Today's Food Diary
        </h4>

        {foodsList.length === 0 ? (
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center', padding: '16px 0' }}>
            No food logged today. Start by adding a protein item!
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {foodsList.map((food) => (
              <div 
                key={food.id}
                style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  background: 'rgba(255,255,255,0.01)',
                  border: '1px solid var(--card-border)',
                  borderRadius: '10px',
                  padding: '8px 12px'
                }}
              >
                <div style={{ flex: 1, minWidth: 0, marginRight: '8px' }}>
                  <h5 style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {food.name}
                  </h5>
                  <p style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>
                    {food.time} | <span style={{ color: 'var(--blue)', fontWeight: '600' }}>{food.protein}g P</span> | {food.carbs}g C | {food.fats}g F
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                    {food.calories} kcal
                  </span>
                  
                  <button 
                    onClick={() => deleteFoodLog(food.id, food.calories, food.protein, food.carbs, food.fats)}
                    style={{ 
                      background: 'transparent', 
                      border: 'none', 
                      color: 'var(--accent-secondary)', 
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      fontWeight: '800',
                      padding: '2px 6px'
                    }}
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}

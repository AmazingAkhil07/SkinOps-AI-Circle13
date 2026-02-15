import React, { useState } from 'react';
import { X, Save, RotateCcw } from 'lucide-react';
import { UserProfile } from '../types.ts';

export const ProfileEditModal: React.FC<{
  profile: UserProfile;
  isOpen: boolean;
  onSave: (profile: UserProfile) => void;
  onCancel: () => void;
}> = ({ profile, isOpen, onSave, onCancel }) => {
  const [formData, setFormData] = useState<UserProfile>(profile);
  const [hasChanges, setHasChanges] = useState(false);

  const handleChange = (field: keyof UserProfile, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleSave = () => {
    onSave(formData);
    setHasChanges(false);
  };

  const handleCancel = () => {
    setFormData(profile);
    setHasChanges(false);
    onCancel();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-black/90 border border-tactical-accent/30 max-w-2xl w-full max-h-[90vh] overflow-y-auto custom-scrollbar">
        {/* HEADER */}
        <div className="sticky top-0 flex items-center justify-between border-b border-tactical-border/50 p-4 md:p-6 bg-black/60 backdrop-blur-sm">
          <div>
            <div className="text-[12px] md:text-[14px] font-black text-tactical-accent uppercase tracking-widest">
              PROFILE_EDITOR
            </div>
            <div className="text-[8px] text-tactical-dim uppercase font-mono mt-1">OPERATOR_PARAMETERS</div>
          </div>
          <button
            onClick={handleCancel}
            className="p-2 hover:bg-white/10 transition-colors rounded"
          >
            <X size={18} className="text-tactical-dim hover:text-white" />
          </button>
        </div>

        {/* FORM CONTENT */}
        <div className="p-4 md:p-6 space-y-6">
          {/* BASIC INFO */}
          <div className="space-y-4 border-b border-white/5 pb-6">
            <div className="text-[10px] font-black text-tactical-accent uppercase tracking-widest mb-4">
              BASIC_PARAMETERS
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-[8px] text-tactical-dim uppercase font-black tracking-widest block mb-2">
                  AGE
                </label>
                <input
                  type="number"
                  value={formData.age}
                  onChange={e => handleChange('age', parseInt(e.target.value))}
                  className="w-full bg-black/40 border border-tactical-border text-white px-3 py-2 text-[12px] focus:border-tactical-accent focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label className="text-[8px] text-tactical-dim uppercase font-black tracking-widest block mb-2">
                  SKIN_TYPE
                </label>
                <select
                  value={formData.skinType}
                  onChange={e => handleChange('skinType', e.target.value)}
                  className="w-full bg-black/40 border border-tactical-border text-white px-3 py-2 text-[12px] focus:border-tactical-accent focus:outline-none transition-colors"
                >
                  {['Oily', 'Dry', 'Combination', 'Sensitive', 'Normal'].map(st => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* ENVIRONMENT & EXPOSURE */}
          <div className="space-y-4 border-b border-white/5 pb-6">
            <div className="text-[10px] font-black text-tactical-accent uppercase tracking-widest mb-4">
              ENVIRONMENT_EXPOSURE
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-[8px] text-tactical-dim uppercase font-black tracking-widest block mb-2">
                  ENVIRONMENT
                </label>
                <select
                  value={formData.environment}
                  onChange={e => handleChange('environment', e.target.value)}
                  className="w-full bg-black/40 border border-tactical-border text-white px-3 py-2 text-[12px] focus:border-tactical-accent focus:outline-none transition-colors"
                >
                  {['Urban', 'Rural', 'Industrial'].map(env => (
                    <option key={env} value={env}>{env}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[8px] text-tactical-dim uppercase font-black tracking-widest block mb-2">
                  SUN_EXPOSURE
                </label>
                <select
                  value={formData.sunExposure || 'Moderate'}
                  onChange={e => handleChange('sunExposure', e.target.value)}
                  className="w-full bg-black/40 border border-tactical-border text-white px-3 py-2 text-[12px] focus:border-tactical-accent focus:outline-none transition-colors"
                >
                  {['Minimal', 'Moderate', 'High'].map(se => (
                    <option key={se} value={se}>{se}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* STRESS & SLEEP */}
          <div className="space-y-4 border-b border-white/5 pb-6">
            <div className="text-[10px] font-black text-tactical-accent uppercase tracking-widest mb-4">
              VITALS_WELLNESS
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-[8px] text-tactical-dim uppercase font-black tracking-widest block mb-2">
                  SLEEP_AVERAGE (hours)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={formData.sleepAvg}
                  onChange={e => handleChange('sleepAvg', parseFloat(e.target.value))}
                  className="w-full bg-black/40 border border-tactical-border text-white px-3 py-2 text-[12px] focus:border-tactical-accent focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label className="text-[8px] text-tactical-dim uppercase font-black tracking-widest block mb-2">
                  SLEEP_SCORE (0-100)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.sleepScore || 50}
                  onChange={e => handleChange('sleepScore', parseInt(e.target.value))}
                  className="w-full bg-black/40 border border-tactical-border text-white px-3 py-2 text-[12px] focus:border-tactical-accent focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label className="text-[8px] text-tactical-dim uppercase font-black tracking-widest block mb-2">
                  STRESS_LEVEL
                </label>
                <select
                  value={formData.stressLevel}
                  onChange={e => handleChange('stressLevel', e.target.value)}
                  className="w-full bg-black/40 border border-tactical-border text-white px-3 py-2 text-[12px] focus:border-tactical-accent focus:outline-none transition-colors"
                >
                  {['Low', 'Moderate', 'High'].map(sl => (
                    <option key={sl} value={sl}>{sl}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[8px] text-tactical-dim uppercase font-black tracking-widest block mb-2">
                  STRESS_SCORE (0-100)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.stressScore || 50}
                  onChange={e => handleChange('stressScore', parseInt(e.target.value))}
                  className="w-full bg-black/40 border border-tactical-border text-white px-3 py-2 text-[12px] focus:border-tactical-accent focus:outline-none transition-colors"
                />
              </div>
            </div>
          </div>

          {/* SWEAT & SHAVING */}
          <div className="space-y-4 border-b border-white/5 pb-6">
            <div className="text-[10px] font-black text-tactical-accent uppercase tracking-widest mb-4">
              DERMAL_FACTORS
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-[8px] text-tactical-dim uppercase font-black tracking-widest block mb-2">
                  SWEAT_LEVEL
                </label>
                <select
                  value={formData.sweatLevel || 'Moderate'}
                  onChange={e => handleChange('sweatLevel', e.target.value)}
                  className="w-full bg-black/40 border border-tactical-border text-white px-3 py-2 text-[12px] focus:border-tactical-accent focus:outline-none transition-colors"
                >
                  {['Low', 'Moderate', 'High'].map(sl => (
                    <option key={sl} value={sl}>{sl}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[8px] text-tactical-dim uppercase font-black tracking-widest block mb-2">
                  SHAVING_FREQUENCY
                </label>
                <select
                  value={formData.shavingFrequency || 'Alternate'}
                  onChange={e => handleChange('shavingFrequency', e.target.value)}
                  className="w-full bg-black/40 border border-tactical-border text-white px-3 py-2 text-[12px] focus:border-tactical-accent focus:outline-none transition-colors"
                >
                  {['Daily', 'Alternate', 'Weekly', 'None'].map(sf => (
                    <option key={sf} value={sf}>{sf}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* SENSITIVITY & TRIGGERS */}
          <div className="space-y-4 border-b border-white/5 pb-6">
            <div className="text-[10px] font-black text-tactical-accent uppercase tracking-widest mb-4">
              SENSITIVITY_FLAGS
            </div>
            <div>
              <label className="flex items-center gap-3 cursor-pointer p-3 bg-black/40 border border-tactical-border hover:border-tactical-accent/50 transition-colors">
                <input
                  type="checkbox"
                  checked={formData.sensitivityFlag || false}
                  onChange={e => handleChange('sensitivityFlag', e.target.checked)}
                  className="w-4 h-4 cursor-pointer accent-tactical-accent"
                />
                <span className="text-[10px] text-white uppercase font-black tracking-widest">
                  SENSITIVITY_FLAG
                </span>
              </label>
            </div>
            <div>
              <label className="text-[8px] text-tactical-dim uppercase font-black tracking-widest block mb-2">
                KNOWN_TRIGGERS (comma separated)
              </label>
              <input
                type="text"
                value={formData.knownTriggers?.join(', ') || ''}
                onChange={e => handleChange('knownTriggers', e.target.value.split(',').map(s => s.trim()).filter(s => s))}
                placeholder="e.g., Fragrances, Alcohol, Sulfates"
                className="w-full bg-black/40 border border-tactical-border text-white px-3 py-2 text-[12px] focus:border-tactical-accent focus:outline-none transition-colors"
              />
            </div>
          </div>

          {/* ADDITIONAL HEALTH */}
          <div className="space-y-4">
            <div className="text-[10px] font-black text-tactical-accent uppercase tracking-widest mb-4">
              HEALTH_CONTEXT
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-[8px] text-tactical-dim uppercase font-black tracking-widest block mb-2">
                  WATER_INTAKE (liters/day)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={formData.waterIntakeLiters}
                  onChange={e => handleChange('waterIntakeLiters', parseFloat(e.target.value))}
                  className="w-full bg-black/40 border border-tactical-border text-white px-3 py-2 text-[12px] focus:border-tactical-accent focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label className="text-[8px] text-tactical-dim uppercase font-black tracking-widest block mb-2">
                  MEDICAL_HISTORY (comma separated)
                </label>
                <input
                  type="text"
                  value={formData.medicalHistory?.join(', ') || ''}
                  onChange={e => handleChange('medicalHistory', e.target.value.split(',').map(s => s.trim()).filter(s => s))}
                  placeholder="e.g., Eczema, Diabetes, Thyroid"
                  className="w-full bg-black/40 border border-tactical-border text-white px-3 py-2 text-[12px] focus:border-tactical-accent focus:outline-none transition-colors"
                />
              </div>
            </div>
            <div className="mt-4">
              <label className="text-[8px] text-tactical-dim uppercase font-black tracking-widest block mb-2">
                ALLERGIES_LOG (comma separated)
              </label>
              <input
                type="text"
                value={formData.allergies?.join(', ') || ''}
                onChange={e => handleChange('allergies', e.target.value.split(',').map(s => s.trim()).filter(s => s))}
                placeholder="e.g., Peanuts, Nickel, Latex"
                className="w-full bg-black/40 border border-tactical-border text-white px-3 py-2 text-[12px] focus:border-tactical-accent focus:outline-none transition-colors"
              />
            </div>
          </div>
        </div>

        {/* FOOTER - ACTIONS */}
        <div className="sticky bottom-0 border-t border-tactical-border/50 p-4 md:p-6 bg-black/60 backdrop-blur-sm flex gap-4 justify-end">
          <button
            onClick={handleCancel}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/20 text-white hover:bg-white/10 transition-colors text-[10px] font-black uppercase tracking-widest"
          >
            <RotateCcw size={14} /> CANCEL
          </button>
          <button
            onClick={handleSave}
            disabled={!hasChanges}
            className={`flex items-center gap-2 px-4 py-2 font-black uppercase tracking-widest text-[10px] transition-colors ${
              hasChanges
                ? 'bg-tactical-accent text-black border border-tactical-accent hover:bg-tactical-accent/80 cursor-pointer'
                : 'bg-tactical-accent/30 text-tactical-accent/60 border border-tactical-accent/20 cursor-not-allowed'
            }`}
          >
            <Save size={14} /> SAVE_PROFILE
          </button>
        </div>
      </div>
    </div>
  );
};

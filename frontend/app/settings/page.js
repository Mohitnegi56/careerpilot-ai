'use client';

import { useState, useEffect } from 'react';
import ApiService from '../../services/api';

export default function SettingsPage() {
  const [role, setRole] = useState('');
  const [location, setLocation] = useState('');
  const [salary, setSalary] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const data = await ApiService.getMe();
      setRole(data.preferred_role || '');
      setLocation(data.preferred_location || '');
      setSalary(data.preferred_salary || '');
    } catch (err) {
      setError('Failed to load active preferences.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    setError('');
    
    try {
      await ApiService.updatePreferences(role, location, salary);
      setSuccess(true);
      // Automatically fade out success message
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err.message || 'Failed to update preferences.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '800px', margin: '0 auto' }}>
      
      <div>
        <h1 style={{ fontSize: '32px', marginBottom: '8px' }}>⚙️ Career Settings</h1>
        <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '15px' }}>
          Configure your preferred role targets. The AI agents use these configurations to parse resumes and tailor mock interviews.
        </p>
      </div>

      {loading ? (
        <p style={{ color: 'hsl(var(--text-muted))' }}>Loading user settings...</p>
      ) : (
        <div className="glass-card-elevated fade-in" style={{ padding: '40px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <h2 style={{ fontSize: '20px' }}>Target Career Profile</h2>
          
          {success && (
            <div style={{
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: '#10b981',
              borderRadius: '8px',
              padding: '12px',
              fontSize: '14px',
              fontWeight: 500
            }}>
              ✓ Preferences successfully saved and synchronized!
            </div>
          )}

          {error && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#ef4444',
              borderRadius: '8px',
              padding: '12px',
              fontSize: '14px',
              fontWeight: 500
            }}>
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label style={{ fontSize: '13px', color: 'hsl(var(--text-secondary))', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                Preferred Job Title
              </label>
              <input 
                type="text" 
                className="form-input" 
                required 
                value={role} 
                onChange={(e) => setRole(e.target.value)} 
                placeholder="e.g. Machine Learning Engineer" 
              />
            </div>

            <div>
              <label style={{ fontSize: '13px', color: 'hsl(var(--text-secondary))', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                Preferred Location
              </label>
              <input 
                type="text" 
                className="form-input" 
                required 
                value={location} 
                onChange={(e) => setLocation(e.target.value)} 
                placeholder="e.g. Remote, Bangalore, San Francisco" 
              />
            </div>

            <div>
              <label style={{ fontSize: '13px', color: 'hsl(var(--text-secondary))', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                Expected Annual Salary
              </label>
              <input 
                type="text" 
                className="form-input" 
                required 
                value={salary} 
                onChange={(e) => setSalary(e.target.value)} 
                placeholder="e.g. 12 LPA, $100,000/year" 
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving} style={{ marginTop: '8px', width: 'fit-content' }}>
              {saving ? 'Saving...' : 'Save Configuration'}
            </button>
          </form>
        </div>
      )}

    </div>
  );
}

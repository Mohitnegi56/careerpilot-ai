'use client';

import { useState, useEffect } from 'react';
import ApiService from '../../services/api';

export default function GitHubPortfolio() {
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState('');

  // Load cache on init
  useEffect(() => {
    const cached = sessionStorage.getItem('cp_github_analysis');
    if (cached) {
      try {
        setAnalysis(JSON.parse(cached));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!username.trim()) return;

    setLoading(true);
    setError('');
    setAnalysis(null);

    try {
      const result = await ApiService.analyzeGithub(username);
      setAnalysis(result);
      sessionStorage.setItem('cp_github_analysis', JSON.stringify(result));
    } catch (err) {
      setError(err.message || 'Failed to analyze GitHub profile.');
    } finally {
      setLoading(false);
    }
  };

  const getLanguageColor = (lang) => {
    const colors = {
      'Python': '#3572A5',
      'JavaScript': '#f1e05a',
      'TypeScript': '#3178c6',
      'HTML': '#e34c26',
      'CSS': '#563d7c',
    };
    return colors[lang] || '#855bf2';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '1050px', margin: '0 auto' }}>
      
      <div>
        <h1 style={{ fontSize: '32px', marginBottom: '8px' }}>🐙 GitHub Portfolio Auditor</h1>
        <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '15px' }}>
          Evaluate your open-source profile, README documentations, and code health metrics to impress tech recruiters.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: analysis ? '1fr 1.5fr' : '1fr', gap: '32px', alignItems: 'start' }}>
        
        {/* Form Input Card */}
        <div className="glass-card-elevated fade-in" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h2 style={{ fontSize: '20px' }}>Audit Profile</h2>
          <form onSubmit={handleAnalyze} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', color: 'hsl(var(--text-secondary))', fontWeight: 600, display: 'block', marginBottom: '6px' }}>GitHub Username</label>
              <input 
                type="text" 
                className="form-input" 
                required 
                value={username} 
                onChange={(e) => setUsername(e.target.value)} 
                placeholder="e.g. octave-developer" 
                disabled={loading}
              />
            </div>
            
            <button type="submit" className="btn btn-primary" disabled={loading || !username.trim()}>
              {loading ? 'Analyzing Repositories...' : 'Run Audit ⚙️'}
            </button>
          </form>

          {error && (
            <div style={{ color: '#ef4444', fontSize: '14px', fontWeight: 500 }}>
              ⚠️ {error}
            </div>
          )}

          {analysis && (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px 0',
              borderTop: '1px solid var(--border-light)',
              marginTop: '12px'
            }}>
              <span style={{ fontSize: '13px', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>Portfolio Grade</span>
              <div style={{
                width: '120px',
                height: '120px',
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(133, 91, 242, 0.1) 0%, rgba(0, 242, 254, 0.1) 100%)',
                border: '4px solid hsl(var(--secondary))',
                boxShadow: '0 0 20px rgba(0, 242, 254, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '32px',
                fontWeight: 800,
                color: 'white',
                fontFamily: 'var(--font-display)'
              }}>
                {analysis?.profile_score || 0}%
              </div>
              <span style={{ fontSize: '14px', color: 'hsl(var(--text-secondary))', marginTop: '12px', textAlign: 'center' }}>
                {(analysis?.profile_score || 0) >= 80 ? '🚀 Highly Competitive Profile' : '📈 Upgrades Needed'}
              </span>
            </div>
          )}
        </div>

        {/* Results Panel */}
        {analysis && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }} className="fade-in">
            
            {/* Languages & Commit Activity */}
            <div className="glass-card" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <h3 style={{ fontSize: '18px' }}>Metrics Overview</h3>
              
              {/* Language Distribution */}
              <div>
                <span style={{ fontSize: '13px', color: 'hsl(var(--text-muted))', fontWeight: 600, display: 'block', marginBottom: '8px' }}>Top Programming Languages</span>
                <div style={{ height: '16px', display: 'flex', borderRadius: '8px', overflow: 'hidden', background: 'rgba(255, 255, 255, 0.05)', marginBottom: '12px' }}>
                  {Object.entries(analysis?.language_distribution || {}).map(([lang, pct], idx) => (
                    <div 
                      key={idx} 
                      style={{ 
                        width: `${pct}%`, 
                        backgroundColor: getLanguageColor(lang), 
                        height: '100%' 
                      }} 
                      title={`${lang}: ${pct}%`}
                    />
                  ))}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
                  {Object.entries(analysis?.language_distribution || {}).map(([lang, pct], idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: getLanguageColor(lang) }} />
                      <span style={{ color: 'hsl(var(--text-primary))', fontWeight: 600 }}>{lang}</span>
                      <span style={{ color: 'hsl(var(--text-secondary))' }}>{pct}%</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Commit activity bar chart */}
              <div>
                <span style={{ fontSize: '13px', color: 'hsl(var(--text-muted))', fontWeight: 600, display: 'block', marginBottom: '16px' }}>Weekly Commits History (Last 12 Weeks)</span>
                <div style={{
                  display: 'flex',
                  alignItems: 'end',
                  justifyContent: 'space-between',
                  height: '100px',
                  borderBottom: '1px solid var(--border-light)',
                  paddingBottom: '8px',
                  gap: '8px'
                }}>
                  {(analysis?.commit_activity || []).map((count, idx) => {
                    const pct = Math.min((count / 15) * 100, 100);
                    return (
                      <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                        <span style={{ fontSize: '10px', color: 'hsl(var(--text-muted))' }}>{count}</span>
                        <div style={{
                          width: '100%',
                          height: `${pct}px`,
                          background: 'linear-gradient(to top, rgba(133, 91, 242, 0.4) 0%, hsl(var(--secondary)) 100%)',
                          borderRadius: '3px 3px 0 0',
                          transition: 'height 0.3s ease'
                        }} />
                        <span style={{ fontSize: '9px', color: 'hsl(var(--text-muted))', marginTop: '4px' }}>W{idx+1}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Repositories Reviews */}
            <div className="glass-card" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <h3 style={{ fontSize: '18px' }}>Repository Quality Audits</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {(analysis?.repositories || []).map((repo, idx) => (
                  <div key={idx} style={{
                    padding: '20px',
                    background: 'rgba(255, 255, 255, 0.02)',
                    borderRadius: '12px',
                    border: '1px solid var(--border-light)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '16px', fontWeight: 700, color: 'white' }}>📁 {repo.name}</span>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <span style={{ fontSize: '12px', color: 'hsl(var(--text-muted))' }}>⭐ {repo.stars} stars</span>
                        <span className={`badge ${repo.readme_grade === 'A' ? 'badge-success' : repo.readme_grade === 'B' ? 'badge-info' : 'badge-warning'}`} style={{ fontSize: '11px', padding: '2px 8px' }}>
                          README: {repo.readme_grade}
                        </span>
                      </div>
                    </div>

                    <p style={{ fontSize: '14px', color: 'hsl(var(--text-secondary))', lineHeight: 1.5 }}>
                      {repo.feedback}
                    </p>

                    {/* Explainable AI */}
                    <div style={{
                      padding: '12px 16px',
                      background: 'rgba(133, 91, 242, 0.05)',
                      borderRadius: '8px',
                      borderLeft: '3px solid hsl(var(--primary))',
                      fontSize: '13px',
                      color: 'hsl(var(--text-muted))',
                      lineHeight: 1.4
                    }}>
                      <strong style={{ color: 'hsl(var(--primary))' }}>💡 Why this suggestion? </strong>
                      {repo.why_suggestion}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recommendations */}
            <div className="glass-card" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <h3 style={{ fontSize: '18px' }}>Recommended Upgrades</h3>
              <ul style={{ display: 'flex', flexDirection: 'column', gap: '16px', listStyle: 'none', paddingLeft: 0 }}>
                {(analysis?.overall_recommendations || []).map((rec, idx) => (
                  <li key={idx} style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    paddingLeft: '16px',
                    borderLeft: '2px solid rgba(255, 255, 255, 0.1)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ color: 'hsl(var(--secondary))', fontWeight: 800 }}>✓</span>
                      <span style={{ fontSize: '14px', fontWeight: 600, color: 'white' }}>{rec.text}</span>
                    </div>
                    <div style={{ fontSize: '12px', color: 'hsl(var(--text-muted))', paddingLeft: '16px' }}>
                      <strong style={{ color: 'hsl(var(--text-secondary))' }}>Rationale:</strong> {rec.why_suggestion}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}

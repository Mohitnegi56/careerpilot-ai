'use client';

import { useState, useEffect } from 'react';
import ApiService from '../../services/api';

export default function AnalyticsDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const response = await ApiService.getAnalytics();
      setData(response);
    } catch (err) {
      setError(err.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  };

  const getMetricColor = (val) => {
    if (val >= 80) return '#10b981';
    if (val >= 60) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '1000px', margin: '0 auto' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '32px', marginBottom: '8px' }}>📊 Career Analytics</h1>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '15px' }}>
            Comprehensive overview of your hiring probability, preparation confidence, and technical skill gaps.
          </p>
        </div>
        <button 
          onClick={() => window.print()}
          className="btn btn-secondary"
          style={{ height: 'fit-content' }}
        >
          Download Career Report PDF 📄
        </button>
      </div>

      {loading ? (
        <p style={{ color: 'hsl(var(--text-muted))' }}>Compiling career statistics...</p>
      ) : error ? (
        <div style={{ color: '#ef4444' }}>⚠️ {error}</div>
      ) : !data || data.ats_score === 0 ? (
        <div className="glass-card" style={{ padding: '32px', textAlign: 'center' }}>
          <p style={{ color: 'hsl(var(--text-secondary))' }}>
            No analytics data compiled. Please upload your resume first to seed your profile!
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {/* Main Hero readiness score dial */}
          <div className="glass-card-elevated fade-in" style={{
            padding: '40px',
            display: 'grid',
            gridTemplateColumns: '1.2fr 1fr',
            gap: '32px',
            alignItems: 'center',
            backgroundImage: 'linear-gradient(135deg, rgba(0, 242, 254, 0.1) 0%, rgba(133, 91, 242, 0.1) 100%)',
            border: '1px solid var(--border-glass)',
            boxShadow: '0 0 40px rgba(133, 91, 242, 0.1)'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <span className="badge badge-success">Active Assessment</span>
              <h2 style={{ fontSize: '28px', color: 'white' }}>Career Readiness Score</h2>
              <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '14px', lineHeight: 1.5 }}>
                Your overall readiness score is a weighted index calculated from your resume ATS keyword coverage, job suitability rankings, and mock interview performance.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'hsl(var(--text-muted))' }}>Target Role:</span>
                <span style={{ fontSize: '16px', fontWeight: 700, color: 'hsl(var(--secondary))' }}>
                  {data.preferred_role} ({data.preferred_location})
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={{
                width: '180px',
                height: '180px',
                borderRadius: '50%',
                background: `conic-gradient(hsl(var(--secondary)) ${data.career_readiness}%, rgba(255, 255, 255, 0.05) ${data.career_readiness}% 100%)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 30px rgba(0, 242, 254, 0.15)',
                padding: '8px'
              }}>
                <div style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '50%',
                  background: 'hsl(var(--bg-surface))',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px'
                }}>
                  <span style={{ fontSize: '42px', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'white' }}>
                    {data.career_readiness}%
                  </span>
                  <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'hsl(var(--text-muted))', letterSpacing: '0.05em', fontWeight: 700 }}>
                    Readiness
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Metric list cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
            
            {/* Detailed metric breakdowns */}
            <div className="glass-card fade-in" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <h3 style={{ fontSize: '18px', borderBottom: '1px solid var(--border-light)', paddingBottom: '12px' }}>
                Key Performance Indicators
              </h3>
              
              {/* ATS Score */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                  <span style={{ fontWeight: 600 }}>Resume ATS Keyword Match</span>
                  <span style={{ color: getMetricColor(data.ats_score), fontWeight: 700 }}>{data.ats_score}%</span>
                </div>
                <div style={{ height: '8px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: `${data.ats_score}%`, height: '100%', background: getMetricColor(data.ats_score), borderRadius: '4px' }} />
                </div>
              </div>

              {/* Skill Match */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                  <span style={{ fontWeight: 600 }}>Core Technical Skill Alignment</span>
                  <span style={{ color: getMetricColor(data.skill_match), fontWeight: 700 }}>{data.skill_match}%</span>
                </div>
                <div style={{ height: '8px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: `${data.skill_match}%`, height: '100%', background: getMetricColor(data.skill_match), borderRadius: '4px' }} />
                </div>
              </div>

              {/* Interview Confidence */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                  <span style={{ fontWeight: 600 }}>Mock Interview Score</span>
                  <span style={{ color: getMetricColor(data.interview_confidence), fontWeight: 700 }}>{data.interview_confidence}%</span>
                </div>
                <div style={{ height: '8px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: `${data.interview_confidence}%`, height: '100%', background: getMetricColor(data.interview_confidence), borderRadius: '4px' }} />
                </div>
              </div>
            </div>

            {/* Probability indicator & Gaps */}
            <div className="glass-card fade-in" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <h3 style={{ fontSize: '18px', borderBottom: '1px solid var(--border-light)', paddingBottom: '12px' }}>
                Hiring Probability
              </h3>

              <div style={{ textAlign: 'center', margin: '8px 0' }}>
                <div style={{
                  fontSize: '48px',
                  fontWeight: 800,
                  fontFamily: 'var(--font-display)',
                  color: 'hsl(var(--primary))'
                }}>
                  {data.probability_of_selection}%
                </div>
                <span style={{ fontSize: '12px', color: 'hsl(var(--text-muted))' }}>Estimated Probability of Selection</span>
              </div>

              <div>
                <h4 style={{ fontSize: '13px', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>
                  Top Missing Skills
                </h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {data.missing_skills && data.missing_skills.length > 0 ? (
                    data.missing_skills.map((skill, idx) => (
                      <span className="badge badge-warning" key={idx}>
                        ⚠️ {skill}
                      </span>
                    ))
                  ) : (
                    <span className="badge badge-success">✓ Profile Fully Upskilled</span>
                  )}
                </div>
              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}

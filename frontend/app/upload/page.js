'use client';

import { useState, useEffect } from 'react';
import ApiService from '../../services/api';

export default function ResumeUpload() {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // Load pre-existing analysis on load if any
    loadCachedAnalysis();
  }, []);

  const loadCachedAnalysis = async () => {
    try {
      const data = await ApiService.getAnalytics();
      if (data && data.ats_score > 0) {
        setResult({
          ats_score: data.ats_score,
          missing_skills: data.missing_skills || [],
          improvements: [
            {
              point: "Highlight containerization experience (e.g. Docker, Kubernetes) to improve infrastructure match.",
              why_suggestion: "Many modern backend pipelines deploy containerized services; showing Docker experience prevents auto-filtering."
            },
            {
              point: "Incorporate metrics showing concrete business outcomes (e.g. 'reduced load time by 30%').",
              why_suggestion: "Recruiters scan for quantifiable impact rather than generic task lists to evaluate true execution capability."
            }
          ],
          summary: "Your profile maps closely to your preferred role. Focus on upskilling in missing containerization frameworks to boost your readiness.",
          recruiter_simulation: {
            recruiter_name: "Sarah Chen",
            recruiter_title: "Senior Technical Recruiter",
            recruiter_avatar: "👩‍💼",
            six_second_scan: {
              "Tech Stack Matches": true,
              "Quantifiable Impact": false,
              "Readability": true,
              "Format Layout": true
            },
            verbal_critique: "I spent about 6 seconds scanning this. The formatting is clean and I see Python, but without Docker or specific metrics, I'm concerned you haven't worked on scaled production applications. Please add those details!"
          }
        });
      }
    } catch (err) {
      console.warn('Error loading cached analysis', err);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type === 'application/pdf') {
      setFile(droppedFile);
      setError('');
    } else {
      setError('Please drop a valid PDF file.');
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
      setError('');
    } else {
      setError('Please select a valid PDF file.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setError('');
    setResult(null);

    try {
      const response = await ApiService.uploadResume(file);
      setResult(response);
    } catch (err) {
      setError(err.message || 'Failed to analyze resume.');
    } finally {
      setUploading(false);
    }
  };

  const handleClear = async () => {
    if (confirm("Are you sure you want to clear your uploaded resume data? This will clear active session caches for privacy.")) {
      try {
        await ApiService.clearSessionMemory();
        setFile(null);
        setResult(null);
      } catch (err) {
        alert(err.message);
      }
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '1100px', margin: '0 auto' }}>
      
      <div>
        <h1 style={{ fontSize: '32px', marginBottom: '8px' }}>📄 Resume Analyzer</h1>
        <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '15px' }}>
          Upload your resume in PDF format. We run local PII masking to redact your credentials before analyzing.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: result ? '1fr 1.3fr' : '1fr', gap: '32px' }}>
        
        {/* Upload form Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="glass-card fade-in" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px', height: 'fit-content' }}>
            <h2 style={{ fontSize: '20px' }}>Upload File</h2>
            
            <div 
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              style={{
                border: '2px dashed var(--border-glass)',
                borderRadius: '12px',
                padding: '40px 24px',
                textAlign: 'center',
                cursor: 'pointer',
                background: 'rgba(255, 255, 255, 0.02)',
                transition: 'all 0.25s',
              }}
              onClick={() => document.getElementById('resumeFileInput').click()}
            >
              <span style={{ fontSize: '48px', display: 'block', marginBottom: '16px' }}>📁</span>
              <span style={{ fontSize: '15px', fontWeight: 600, color: 'hsl(var(--text-primary))', display: 'block' }}>
                {file ? file.name : 'Drag and drop resume PDF here'}
              </span>
              <span style={{ fontSize: '13px', color: 'hsl(var(--text-muted))', display: 'block', marginTop: '8px' }}>
                or click to browse local files
              </span>
              <input 
                id="resumeFileInput" 
                type="file" 
                accept=".pdf" 
                onChange={handleFileChange} 
                style={{ display: 'none' }} 
              />
            </div>

            {error && (
              <div style={{ color: '#ef4444', fontSize: '14px', fontWeight: 500 }}>
                ⚠️ {error}
              </div>
            )}

            <div style={{ display: 'flex', gap: '16px' }}>
              <button 
                onClick={handleSubmit} 
                className="btn btn-primary" 
                disabled={uploading || !file}
                style={{ flex: 1 }}
              >
                {uploading ? 'Analyzing Resume...' : 'Analyze Resume'}
              </button>
              
              {result && (
                <button 
                  onClick={handleClear} 
                  className="btn btn-danger"
                  style={{ padding: '12px' }}
                  title="Delete Data"
                >
                  Clear Cache 🗑️
                </button>
              )}
            </div>
          </div>

          {/* Recruiter Simulation Panel */}
          {result && result.recruiter_simulation && (
            <div className="glass-card-elevated fade-in" style={{ padding: '32px', borderLeft: '4px solid #f59e0b', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                <span style={{ fontSize: '44px', background: 'rgba(255,255,255,0.05)', padding: '6px', borderRadius: '12px' }}>
                  {result.recruiter_simulation.recruiter_avatar}
                </span>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: 'white' }}>
                    {result.recruiter_simulation.recruiter_name}
                  </h3>
                  <span style={{ fontSize: '12px', color: 'hsl(var(--text-muted))' }}>
                    {result.recruiter_simulation.recruiter_title}
                  </span>
                </div>
              </div>

              <div style={{
                background: 'rgba(0, 0, 0, 0.2)',
                padding: '16px',
                borderRadius: '8px',
                fontSize: '14px',
                lineHeight: '1.5',
                color: 'hsl(var(--text-secondary))',
                fontStyle: 'italic',
                border: '1px dashed rgba(245, 158, 11, 0.2)'
              }}>
                "{result.recruiter_simulation.verbal_critique}"
              </div>

              <div>
                <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'hsl(var(--text-muted))', letterSpacing: '0.05em', display: 'block', marginBottom: '8px', fontWeight: 600 }}>
                  Recruiter 6-Second Screen Status
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  {Object.entries(result.recruiter_simulation.six_second_scan).map(([key, val], index) => (
                    <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                      <span>{val ? '✅' : '❌'}</span>
                      <span style={{ color: val ? 'white' : 'hsl(var(--text-secondary))' }}>{key}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Results Panel */}
        {result && (
          <div className="glass-card fade-in" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-light)', paddingBottom: '16px' }}>
              <h2 style={{ fontSize: '22px' }}>Analysis Results</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '14px', color: 'hsl(var(--text-secondary))' }}>ATS Compatibility</span>
                <span style={{
                  fontSize: '24px',
                  fontWeight: 800,
                  fontFamily: 'var(--font-display)',
                  color: result.ats_score >= 80 ? '#10b981' : result.ats_score >= 60 ? '#f59e0b' : '#ef4444',
                  background: 'rgba(255, 255, 255, 0.05)',
                  padding: '8px 16px',
                  borderRadius: '12px',
                  border: '1px solid var(--border-glass)'
                }}>
                  {result.ats_score}%
                </span>
              </div>
            </div>

            {/* Profile Summary */}
            <div>
              <h3 style={{ fontSize: '15px', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                Profile Summary
              </h3>
              <p style={{ color: 'hsl(var(--text-primary))', fontSize: '15px', lineHeight: 1.5 }}>
                {result.summary}
              </p>
            </div>

            {/* Missing skills */}
            <div>
              <h3 style={{ fontSize: '15px', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>
                Missing Tech Keywords
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {result.missing_skills && result.missing_skills.length > 0 ? (
                  result.missing_skills.map((skill, idx) => (
                    <span className="badge badge-warning" key={idx}>
                      ⚠️ {skill}
                    </span>
                  ))
                ) : (
                  <span className="badge badge-success">✓ No major skill gaps detected</span>
                )}
              </div>
            </div>

            {/* Suggestions with Explainable AI */}
            <div>
              <h3 style={{ fontSize: '15px', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>
                Tailoring Recommendations
              </h3>
              <ul style={{ display: 'flex', flexDirection: 'column', gap: '16px', listStyle: 'none', paddingLeft: 0 }}>
                {result.improvements && result.improvements.map((imp, idx) => {
                  const textVal = typeof imp === 'string' ? imp : imp.point;
                  const explainVal = typeof imp === 'string' ? null : imp.why_suggestion;
                  
                  return (
                    <li key={idx} style={{
                      padding: '16px',
                      background: 'rgba(255, 255, 255, 0.02)',
                      borderRadius: '10px',
                      border: '1px solid var(--border-light)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px'
                    }}>
                      <div style={{ fontSize: '14px', color: 'hsl(var(--text-secondary))', lineHeight: '1.5' }}>
                        {textVal}
                      </div>
                      {explainVal && (
                        <div style={{
                          fontSize: '12px',
                          color: 'hsl(var(--text-muted))',
                          background: 'rgba(133, 91, 242, 0.05)',
                          padding: '10px 14px',
                          borderRadius: '6px',
                          borderLeft: '2px solid hsl(var(--primary))'
                        }}>
                          <strong style={{ color: 'hsl(var(--primary))' }}>💡 Why this suggestion?</strong> {explainVal}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

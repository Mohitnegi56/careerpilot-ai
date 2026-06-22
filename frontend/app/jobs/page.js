'use client';

import { useState, useEffect } from 'react';
import ApiService from '../../services/api';

export default function JobDashboard() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [letterLoading, setLetterLoading] = useState(false);
  const [coverLetter, setCoverLetter] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const data = await ApiService.getMatchedJobs();
      setJobs(data);
    } catch (err) {
      setError(err.message || 'Failed to fetch job matches.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateLetter = async (job) => {
    setSelectedJob(job);
    setLetterLoading(true);
    setCoverLetter(null);
    try {
      const description = `This is a job for a ${job.title} at ${job.company}. Requires strong alignment with relevant career skills.`;
      const response = await ApiService.generateCoverLetter(job.title, job.company, description);
      setCoverLetter(response.cover_letter);
    } catch (err) {
      alert('Failed to generate cover letter: ' + err.message);
    } finally {
      setLetterLoading(false);
    }
  };

  const closeLetterModal = () => {
    setCoverLetter(null);
    setSelectedJob(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '1000px', margin: '0 auto' }}>
      
      <div>
        <h1 style={{ fontSize: '32px', marginBottom: '8px' }}>💼 Semantic Job Matches</h1>
        <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '15px' }}>
          Explore open roles matched against your skills and ranked based on embedding similarity and resume score.
        </p>
      </div>

      {loading ? (
        <p style={{ color: 'hsl(var(--text-muted))' }}>Searching matching jobs...</p>
      ) : error ? (
        <div style={{ color: '#ef4444' }}>⚠️ {error}</div>
      ) : jobs.length === 0 ? (
        <div className="glass-card" style={{ padding: '32px', textAlign: 'center' }}>
          <p style={{ color: 'hsl(var(--text-secondary))' }}>
            No jobs matched. Try running the **Planner Agent** first or updating your Settings.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {jobs.map((job) => (
            <div key={job.id} className="glass-card fade-in" style={{
              padding: '28px',
              display: 'grid',
              gridTemplateColumns: '1fr auto',
              alignItems: 'center',
              gap: '24px'
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <h2 style={{ fontSize: '20px' }}>{job.title}</h2>
                  <span className="badge badge-primary">{job.company}</span>
                  <span className="badge badge-info">{job.location}</span>
                  <span className="badge badge-success">{job.salary}</span>
                </div>
                
                <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '14px', lineHeight: 1.5 }}>
                  <strong>Fit Assessment:</strong> {job.fit_reason}
                </p>

                {job.why_reason && (
                  <div style={{
                    fontSize: '12px',
                    color: 'hsl(var(--text-muted))',
                    background: 'rgba(133, 91, 242, 0.05)',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    borderLeft: '2px solid hsl(var(--primary))',
                    marginTop: '6px'
                  }}>
                    <strong style={{ color: 'hsl(var(--primary))' }}>💡 Why this suggestion?</strong> {job.why_reason}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                  <span style={{ fontSize: '12px', color: 'hsl(var(--text-muted))' }}>Match Index</span>
                  <span style={{
                    fontSize: '28px',
                    fontWeight: 800,
                    color: 'hsl(var(--secondary))',
                    fontFamily: 'var(--font-display)'
                  }}>
                    {job.match_percentage}%
                  </span>
                </div>
                
                <button 
                  onClick={() => handleGenerateLetter(job)}
                  className="btn btn-secondary"
                  style={{ fontSize: '13px', padding: '8px 16px' }}
                >
                  Draft Cover Letter ✉️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cover Letter Modal */}
      {(selectedJob || letterLoading || coverLetter) && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: 'rgba(5, 7, 13, 0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '24px'
        }}>
          <div className="glass-card-elevated fade-in" style={{
            width: '100%',
            maxWidth: '650px',
            maxHeight: '85vh',
            display: 'flex',
            flexDirection: 'column',
            padding: '32px',
            gap: '20px',
            overflow: 'hidden'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '16px' }}>
              <h2 style={{ fontSize: '20px' }}>
                Cover Letter: {selectedJob?.title}
              </h2>
              <button 
                onClick={closeLetterModal}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'white',
                  fontSize: '24px',
                  cursor: 'pointer'
                }}
              >
                ×
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', paddingRight: '8px' }}>
              {letterLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '200px', gap: '16px' }}>
                  <span style={{ fontSize: '32px', animation: 'spin-slow 2s linear infinite' }}>⚙️</span>
                  <p style={{ color: 'hsl(var(--text-secondary))' }}>Drafting customized cover letter via Job Agent...</p>
                </div>
              ) : (
                <pre style={{
                  whiteSpace: 'pre-wrap',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '14px',
                  lineHeight: '1.6',
                  color: 'hsl(var(--text-secondary))',
                  background: 'rgba(0, 0, 0, 0.2)',
                  padding: '20px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-light)'
                }}>
                  {coverLetter}
                </pre>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(coverLetter);
                  alert('Cover letter copied to clipboard!');
                }}
                className="btn btn-primary"
                disabled={!coverLetter}
              >
                Copy Letter 📋
              </button>
              <button onClick={closeLetterModal} className="btn btn-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

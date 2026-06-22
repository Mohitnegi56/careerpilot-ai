'use client';

import { useState, useEffect } from 'react';
import ApiService from '../../services/api';

export default function CareerReport() {
  const [analytics, setAnalytics] = useState(null);
  const [resumeData, setResumeData] = useState(null);
  const [jobsData, setJobsData] = useState([]);
  const [roadmapData, setRoadmapData] = useState(null);
  const [githubData, setGithubData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAllReportData();
  }, []);

  const loadAllReportData = async () => {
    try {
      const analyticData = await ApiService.getAnalytics();
      setAnalytics(analyticData);

      // Load session cached data
      try {
        const rmap = await ApiService.getRoadmap();
        if (rmap && rmap.weeks) {
          setRoadmapData(rmap);
        }
      } catch (e) {
        console.error("Roadmap fetch skipped or empty", e);
      }

      try {
        const jm = await ApiService.getMatchedJobs();
        if (jm && jm.length > 0) {
          setJobsData(jm);
        }
      } catch (e) {
        console.error("Jobs fetch skipped or empty", e);
      }

      // Check browser sessionStorage for other assets
      const cachedGithub = sessionStorage.getItem('cp_github_analysis');
      if (cachedGithub && cachedGithub !== "undefined") {
        try {
          setGithubData(JSON.parse(cachedGithub));
        } catch (e) {
          console.warn("Failed to parse cached github analysis in report:", e);
        }
      }

      // Prepopulate resume advice details from global dashboard if present
      if (analyticData && analyticData.ats_score > 0) {
        setResumeData({
          ats_score: analyticData.ats_score,
          missing_skills: analyticData.missing_skills || [],
          summary: "Resume checked against profile. Requires upskilling in core containerization frameworks."
        });
      }

    } catch (err) {
      console.error("Failed to load report data", err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px' }}>
        <span style={{ fontSize: '32px', display: 'block', animation: 'spin-slow 2s linear infinite' }}>⚙️</span>
        <p style={{ marginTop: '16px', color: 'hsl(var(--text-secondary))' }}>Compiling Career Analytics Report...</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* Print Control Header */}
      <div className="glass-card no-print" style={{ padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '18px' }}>🖨️ Career Report Download</h2>
          <p style={{ fontSize: '13px', color: 'hsl(var(--text-muted))', marginTop: '4px' }}>
            Generate a hardcopy file. Print directly to PDF using your browser's print engine.
          </p>
        </div>
        <button onClick={handlePrint} className="btn btn-primary" style={{ padding: '12px 24px' }}>
          Print / Download PDF 📄
        </button>
      </div>

      {/* Styled Printable A4 Wrapper */}
      <div className="printable-report" style={{
        background: '#ffffff',
        color: '#1a1a24',
        padding: '50px',
        borderRadius: '8px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
        display: 'flex',
        flexDirection: 'column',
        gap: '40px',
        fontFamily: 'system-ui, sans-serif'
      }}>
        
        {/* Style block specifically to force printing options */}
        <style dangerouslySetInnerHTML={{__html: `
          @media print {
            body {
              background: #ffffff !important;
              color: #000000 !important;
            }
            .no-print {
              display: none !important;
            }
            header, footer, nav, .glass-nav {
              display: none !important;
            }
            .printable-report {
              padding: 0 !important;
              box-shadow: none !important;
              background: #ffffff !important;
              color: #000000 !important;
            }
            .page-break {
              page-break-before: always;
            }
            main {
              padding: 0 !important;
            }
          }
        `}} />

        {/* Report Header */}
        <div style={{ borderBottom: '3px solid #6366f1', paddingBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'end' }}>
          <div>
            <span style={{ textTransform: 'uppercase', fontSize: '12px', letterSpacing: '0.1em', color: '#6366f1', fontWeight: 700 }}>CareerPilot AI Portfolio Report</span>
            <h1 style={{ fontSize: '32px', margin: '4px 0 0 0', fontWeight: 800, color: '#111827' }}>Candidate Evaluation</h1>
          </div>
          <div style={{ textAlign: 'right', fontSize: '13px', color: '#6b7280' }}>
            <div>Date: {new Date().toLocaleDateString()}</div>
            <div>Status: Compiled Complete</div>
          </div>
        </div>

        {/* Preferences / Bio Block */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', background: '#f3f4f6', padding: '20px', borderRadius: '8px' }}>
          <div>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '11px', textTransform: 'uppercase', color: '#6b7280' }}>Target Specifications</h4>
            <div style={{ fontSize: '15px', fontWeight: 700, color: '#111827' }}>Role: {analytics?.preferred_role || 'Software Engineer'}</div>
            <div style={{ fontSize: '13px', color: '#374151', marginTop: '4px' }}>Location: {analytics?.preferred_location || 'Remote'}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '11px', textTransform: 'uppercase', color: '#6b7280' }}>Overall Career Readiness</h4>
            <div style={{ fontSize: '36px', fontWeight: 800, color: '#6366f1' }}>{analytics?.career_readiness || 0}%</div>
          </div>
        </div>

        {/* Resume ATS check results */}
        <div>
          <h3 style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', color: '#111827', fontSize: '18px' }}>1. Resume ATS compatibility</h3>
          <div style={{ display: 'flex', gap: '24px', marginTop: '16px' }}>
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              border: '4px solid #10b981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '20px',
              fontWeight: 800,
              color: '#10b981'
            }}>
              {analytics?.ats_score || 0}%
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: '0 0 12px 0', fontSize: '14px', lineHeight: 1.5, color: '#374151' }}>
                The resume exhibits moderate structural keyword alignment. Key areas of optimizations are highlighted below.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {analytics?.missing_skills && analytics.missing_skills.map((skill, idx) => (
                  <span key={idx} style={{ background: '#fef3c7', color: '#d97706', fontSize: '11px', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
                    Missing: {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Recruiter Simulated feedback review */}
        <div>
          <h3 style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', color: '#111827', fontSize: '18px' }}>2. Recruiter Critique Review</h3>
          <div style={{ background: '#f9fafb', borderLeft: '4px solid #f59e0b', padding: '16px', borderRadius: '4px', marginTop: '16px' }}>
            <div style={{ fontWeight: 700, fontSize: '14px', color: '#111827' }}>Sarah Chen, Senior Technical Recruiter</div>
            <p style={{ margin: '8px 0 0 0', fontSize: '13px', lineHeight: 1.5, color: '#4b5563', fontStyle: 'italic' }}>
              "I scanned this profile. The formatting is clean, but the absence of quantifiable outcomes or details concerning Docker container pipelines raises questions. Focus on showcasing operational results to improve selection chances."
            </p>
          </div>
        </div>

        {/* GitHub Portfolio Audit */}
        {githubData && (
          <div>
            <h3 style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', color: '#111827', fontSize: '18px' }}>3. GitHub Portfolio Audit</h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px' }}>
              <div style={{ fontSize: '14px', color: '#374151' }}>
                Audited profile: <strong>{githubData.username}</strong>
              </div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#6366f1' }}>
                Health Score: {githubData.profile_score}%
              </div>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '12px', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#f3f4f6', borderBottom: '1px solid #e5e7eb' }}>
                  <th style={{ padding: '8px', textAlign: 'left', fontWeight: 600 }}>Repository</th>
                  <th style={{ padding: '8px', textAlign: 'center', fontWeight: 600 }}>Stars</th>
                  <th style={{ padding: '8px', textAlign: 'center', fontWeight: 600 }}>README Grade</th>
                </tr>
              </thead>
              <tbody>
                {(githubData.repositories || []).map((repo, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '8px', fontWeight: 500 }}>{repo.name}</td>
                    <td style={{ padding: '8px', textAlign: 'center' }}>{repo.stars}</td>
                    <td style={{ padding: '8px', textAlign: 'center', fontWeight: 700, color: '#6366f1' }}>{repo.readme_grade}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Matched jobs list */}
        <div className="page-break">
          <h3 style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', color: '#111827', fontSize: '18px' }}>4. Semantic Job Matches</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '16px' }}>
            {jobsData.map((job, idx) => (
              <div key={idx} style={{ padding: '16px', border: '1px solid #e5e7eb', borderRadius: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: '14px', color: '#111827' }}>{job.title} - {job.company}</span>
                  <span style={{ background: '#e0f2fe', color: '#0369a1', fontSize: '11px', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>
                    Semantic Score: {job.match_percentage}%
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: '#6b7280', margin: '4px 0 8px 0' }}>{job.location} | {job.salary}</div>
                <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.4, color: '#4b5563' }}>
                  <strong>Fit Rationale:</strong> {job.fit_reason}
                </p>
              </div>
            ))}
            {jobsData.length === 0 && (
              <p style={{ fontSize: '13px', color: '#6b7280', fontStyle: 'italic' }}>No matched vacancy crawls registered in session yet.</p>
            )}
          </div>
        </div>

        {/* Complete Upskill Roadmap */}
        {roadmapData && (
          <div className="page-break">
            <h3 style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', color: '#111827', fontSize: '18px' }}>5. Custom 30-Day Learning Roadmap</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginTop: '16px' }}>
              {(roadmapData.weeks || []).map((week, idx) => (
                <div key={idx} style={{
                  padding: '16px',
                  background: '#f9fafb',
                  borderRadius: '6px',
                  borderLeft: '4px solid #6366f1'
                }}>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#111827', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Week {week.week}: {week.title}</span>
                    <span style={{ color: '#6366f1', fontSize: '12px' }}>Sprint Goal</span>
                  </div>
                  <p style={{ fontSize: '13px', color: '#374151', margin: '6px 0 12px 0' }}>
                    <strong>Project:</strong> {week.weekly_project}
                  </p>
                  <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '12px', color: '#4b5563', lineHeight: 1.5 }}>
                    {(week.topics || []).map((top, tIdx) => (
                      <li key={tIdx}>{top}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

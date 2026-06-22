'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import ApiService from '../services/api';

export default function Dashboard() {
  const [query, setQuery] = useState('');
  const [running, setRunning] = useState(false);
  const [planResult, setPlanResult] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Live SSE stream states
  const [activeAgent, setActiveAgent] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [visualMessages, setVisualMessages] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const data = await ApiService.getAnalytics();
      setAnalytics(data);
    } catch (err) {
      console.warn('Error fetching analytics', err);
    } finally {
      setLoading(false);
    }
  };

  const runStandardPlanning = async (queryText) => {
    try {
      const result = await ApiService.runCoordinator(queryText);
      setPlanResult(result);
      await fetchDashboardData();
    } catch (err) {
      alert(err.message || 'Workflow execution failed');
    } finally {
      setRunning(false);
    }
  };

  const handleStartPlanning = (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setRunning(true);
    setPlanResult(null);
    setError('');
    setTimeline([]);
    setVisualMessages([]);
    setActiveAgent('planner');

    const streamUrl = ApiService.getStreamUrl(query);
    const eventSource = new EventSource(streamUrl);

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'status') {
          setActiveAgent(data.agent);
          setTimeline(prev => [
            ...prev,
            { type: 'status', agent: data.agent, message: data.message, time: new Date().toLocaleTimeString() }
          ]);
        } else if (data.type === 'communication') {
          setVisualMessages(prev => [...prev, { from: data.from, to: data.to, message: data.message }]);
          setTimeline(prev => [
            ...prev,
            { type: 'comm', from: data.from, to: data.to, message: data.message, time: new Date().toLocaleTimeString() }
          ]);
        } else if (data.type === 'tool_call') {
          setTimeline(prev => [
            ...prev,
            { type: 'tool', agent: data.agent, tool: data.tool, args: data.args, time: new Date().toLocaleTimeString() }
          ]);
        } else if (data.type === 'complete') {
          setPlanResult(data.results);
          setRunning(false);
          setActiveAgent(null);
          eventSource.close();
          fetchDashboardData();
        }
      } catch (err) {
        console.error('Error parsing SSE event data:', err);
      }
    };

    eventSource.onerror = (err) => {
      console.error('EventSource connection error:', err);
      eventSource.close();
      // Fallback to standard POST request if SSE fails
      runStandardPlanning(query);
    };
  };

  const agentsList = [
    { id: 'planner', name: 'Planner Agent', icon: '🤖', desc: 'Orchestrates targets' },
    { id: 'resume', name: 'Resume Agent', icon: '📄', desc: 'ATS compatibility checks' },
    { id: 'job', name: 'Job Agent', icon: '💼', desc: 'Semantic opportunities match' },
    { id: 'learning', name: 'Learning Agent', icon: '🧭', desc: 'UPSkill roadmaps build' },
    { id: 'interview', name: 'Interview Agent', icon: '🎯', desc: 'Emotion-aware mock prep' }
  ];

  const renderDashboardStats = () => {
    if (!analytics || analytics.ats_score === 0) {
      return (
        <div className="glass-card" style={{ padding: '32px', textAlign: 'center', gridColumn: 'span 4' }}>
          <p style={{ color: 'hsl(var(--text-secondary))', marginBottom: '16px' }}>
            No resume uploaded yet. Get started by uploading your resume for analysis!
          </p>
          <Link href="/upload" className="btn btn-primary">
            📁 Upload Resume
          </Link>
        </div>
      );
    }

    const statCards = [
      { name: 'Career Readiness', val: `${analytics.career_readiness}%`, desc: 'Average skill and interview preparation score', link: '/analytics', icon: '⚡' },
      { name: 'Resume ATS Score', val: `${analytics.ats_score}%`, desc: 'ATS alignment with target career profile', link: '/upload', icon: '📄' },
      { name: 'Job Match Score', val: `${analytics.skill_match}%`, desc: 'Semantic match against available listings', link: '/jobs', icon: '💼' },
      { name: 'Probability of Selection', val: `${analytics.probability_of_selection}%`, desc: 'Calculated hiring probability', link: '/analytics', icon: '🎯' },
    ];

    return (
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '24px',
        width: '100%',
        margin: '24px 0'
      }}>
        {statCards.map((c, idx) => (
          <Link href={c.link} key={idx} className="glass-card fade-in" style={{
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'hsl(var(--text-secondary))', fontSize: '14px', fontWeight: 600 }}>{c.name}</span>
              <span style={{ fontSize: '20px' }}>{c.icon}</span>
            </div>
            <div style={{ fontSize: '36px', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'hsl(var(--secondary))' }}>
              {c.val}
            </div>
            <div style={{ fontSize: '12px', color: 'hsl(var(--text-muted))', lineHeight: '1.4' }}>
              {c.desc}
            </div>
          </Link>
        ))}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '1200px', margin: '0 auto' }}>
      
      {/* Hero Welcome banner */}
      <div className="glass-card-elevated fade-in" style={{
        padding: '40px',
        backgroundImage: 'linear-gradient(135deg, rgba(133, 91, 242, 0.15) 0%, rgba(0, 242, 254, 0.05) 100%)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '700px' }}>
          <span className="badge badge-primary" style={{ width: 'fit-content' }}>Agentic AI Platform</span>
          <h1 style={{ fontSize: '40px', lineHeight: 1.1 }}>
            Find Your Career Path with <span style={{ color: 'hsl(var(--secondary))' }}>CareerPilot AI</span>
          </h1>
          <p style={{ color: 'hsl(var(--text-secondary))', lineHeight: 1.6, fontSize: '15px' }}>
            Our multi-agent system orchestrates tailored resume reviews, checks ATS keywords, matches you semantically with active roles, formats custom 30-day study roadmaps, and conducts mock interviews to ready you for selection.
          </p>
        </div>
        <div style={{
          position: 'absolute',
          right: '-40px',
          bottom: '-40px',
          fontSize: '180px',
          opacity: 0.1,
          pointerEvents: 'none'
        }} className="spin-slow">
          🧭
        </div>
      </div>

      {/* Planner Query Input */}
      <div className="glass-card fade-in" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div>
          <h2 style={{ fontSize: '20px', marginBottom: '8px' }}>🤖 Ask the Planner Agent</h2>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '14px' }}>
            Tell us your career goal (e.g. "Help me get a Machine Learning Internship" or "I want to become a Next.js Developer").
          </p>
        </div>
        
        <form onSubmit={handleStartPlanning} style={{ display: 'flex', gap: '16px' }}>
          <input
            type="text"
            className="form-input"
            required
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='e.g., Help me get a Machine Learning Internship'
            disabled={running}
            style={{ fontSize: '16px', padding: '16px' }}
          />
          <button type="submit" className="btn btn-primary" disabled={running} style={{ minWidth: '180px' }}>
            {running ? 'Executing Workflow...' : 'Execute Agents ⚙️'}
          </button>
        </form>
      </div>

      {/* Live multi-agent canvas and activity visualization */}
      {running && (
        <div className="glass-card fade-in" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '32px' }}>
          <div style={{ textAlign: 'center' }}>
            <h3 style={{ fontSize: '20px', marginBottom: '4px' }}>📡 Live Multi-Agent Simulation Canvas</h3>
            <p style={{ color: 'hsl(var(--text-muted))', fontSize: '13px' }}>Real-time communication and Model Context Protocol tool execution streams.</p>
          </div>

          {/* Activity timeline bar */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'rgba(255,255,255,0.02)',
            padding: '16px 24px',
            borderRadius: '12px',
            border: '1px solid var(--border-light)',
            position: 'relative'
          }}>
            {agentsList.map((agent, index) => {
              const isActive = activeAgent === agent.id;
              const isPast = agentsList.findIndex(a => a.id === activeAgent) > index || activeAgent === null;
              
              return (
                <div key={agent.id} style={{ display: 'flex', alignItems: 'center', flex: index < agentsList.length - 1 ? 1 : 'none' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', position: 'relative', zIndex: 2 }}>
                    <div style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      background: isActive ? 'hsl(var(--secondary))' : isPast ? 'hsl(var(--primary))' : 'rgba(255,255,255,0.05)',
                      border: '2px solid ' + (isActive ? 'white' : 'var(--border-glass)'),
                      boxShadow: isActive ? '0 0 15px hsl(var(--secondary))' : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '18px',
                      transition: 'all 0.3s ease'
                    }}>
                      {agent.icon}
                    </div>
                    <span style={{ fontSize: '11px', fontWeight: 600, color: isActive ? 'white' : 'hsl(var(--text-muted))' }}>
                      {agent.name.split(' ')[0]}
                    </span>
                  </div>
                  {index < agentsList.length - 1 && (
                    <div style={{
                      flex: 1,
                      height: '2px',
                      background: isPast ? 'hsl(var(--primary))' : 'rgba(255,255,255,0.08)',
                      margin: '0 8px',
                      transform: 'translateY(-10px)',
                      transition: 'background 0.3s ease'
                    }} />
                  )}
                </div>
              );
            })}
          </div>

          {/* Visual Canvas Diagram */}
          <div style={{
            height: '220px',
            border: '1px solid var(--border-light)',
            borderRadius: '12px',
            background: 'rgba(0, 0, 0, 0.2)',
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            {/* Center Node (Planner) */}
            <div style={{
              position: 'absolute',
              top: '20px',
              padding: '12px 24px',
              background: activeAgent === 'planner' ? 'hsl(var(--secondary))' : 'rgba(133, 91, 242, 0.15)',
              borderRadius: '24px',
              border: '2px solid ' + (activeAgent === 'planner' ? 'white' : 'hsl(var(--primary))'),
              boxShadow: activeAgent === 'planner' ? '0 0 20px hsl(var(--secondary))' : 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              zIndex: 5
            }}>
              <span>🤖</span> <strong>Planner Agent</strong>
            </div>

            {/* Sub Nodes */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-around',
              width: '100%',
              marginTop: '80px',
              padding: '0 20px'
            }}>
              {agentsList.slice(1).map((agent) => {
                const isActive = activeAgent === agent.id;
                return (
                  <div key={agent.id} style={{
                    padding: '12px 18px',
                    background: isActive ? 'hsl(var(--secondary))' : 'rgba(255,255,255,0.03)',
                    borderRadius: '16px',
                    border: '1px solid ' + (isActive ? 'white' : 'var(--border-glass)'),
                    boxShadow: isActive ? '0 0 15px hsl(var(--secondary))' : 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    minWidth: '150px',
                    textAlign: 'center',
                    transition: 'all 0.3s'
                  }}>
                    <span style={{ fontSize: '20px' }}>{agent.icon}</span>
                    <span style={{ fontSize: '13px', fontWeight: 600 }}>{agent.name}</span>
                    <span style={{ fontSize: '10px', color: 'hsl(var(--text-muted))' }}>{agent.desc}</span>
                  </div>
                );
              })}
            </div>

            {/* SSE Message Flights Overlay */}
            {visualMessages.length > 0 && (
              <div style={{
                position: 'absolute',
                bottom: '12px',
                left: '12px',
                right: '12px',
                background: 'rgba(11, 15, 25, 0.85)',
                padding: '8px 16px',
                borderRadius: '8px',
                border: '1px solid rgba(0, 242, 254, 0.2)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                animation: 'pulse-glow 1.5s infinite'
              }}>
                <span style={{ color: 'hsl(var(--secondary))', fontWeight: 700 }}>
                  ✉️ {visualMessages[visualMessages.length - 1].from} ➔ {visualMessages[visualMessages.length - 1].to}:
                </span>
                <span style={{ color: 'hsl(var(--text-secondary))', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {visualMessages[visualMessages.length - 1].message}
                </span>
              </div>
            )}
          </div>

          {/* SSE Live Log terminal */}
          <div style={{
            background: '#040711',
            borderRadius: '8px',
            padding: '16px',
            height: '180px',
            overflowY: 'auto',
            fontFamily: 'monospace',
            fontSize: '12px',
            border: '1px solid rgba(255,255,255,0.05)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            textAlign: 'left'
          }}>
            {timeline.map((item, idx) => {
              if (item.type === 'status') {
                return (
                  <div key={idx} style={{ color: '#38bdf8' }}>
                    [{item.time}] STATUS ({item.agent}): {item.message}
                  </div>
                );
              } else if (item.type === 'comm') {
                return (
                  <div key={idx} style={{ color: '#a78bfa' }}>
                    [{item.time}] COMM: {item.from} ➔ {item.to}: "{item.message}"
                  </div>
                );
              } else {
                return (
                  <div key={idx} style={{ color: '#eab308' }}>
                    [{item.time}] TOOL CALL: {item.agent} invoked MCP tool "{item.tool}" with args: {JSON.stringify(item.args)}
                  </div>
                );
              }
            })}
          </div>
        </div>
      )}

      {/* Planner plan results */}
      {planResult && (
        <div className="glass-card fade-in" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px', borderLeft: '4px solid hsl(var(--primary))' }}>
          <div>
            <h2 style={{ fontSize: '22px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>📋</span> Planner Agent Strategy
            </h2>
            <p style={{ color: 'hsl(var(--text-muted))', fontSize: '12px', marginTop: '4px' }}>
              Intent detected: **{planResult.query}**
            </p>
          </div>
          
          <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-light)' }}>
            <p style={{ color: 'hsl(var(--text-primary))', lineHeight: '1.6', fontSize: '15px' }}>
              {planResult.planner_response}
            </p>
          </div>

          <div>
            <h3 style={{ fontSize: '14px', color: 'hsl(var(--text-secondary))', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>
              Assigned Tasks
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
              {planResult.resume_analysis && (
                <Link href="/upload" className="glass-card" style={{ padding: '16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <span style={{ fontSize: '24px' }}>📄</span>
                  <div>
                    <h4 style={{ fontSize: '14px' }}>Resume Tailoring</h4>
                    <span style={{ fontSize: '11px', color: 'hsl(var(--secondary))', fontWeight: 600 }}>ATS Score: {planResult.resume_analysis.ats_score}%</span>
                  </div>
                </Link>
              )}
              {planResult.jobs_matched && planResult.jobs_matched.length > 0 && (
                <Link href="/jobs" className="glass-card" style={{ padding: '16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <span style={{ fontSize: '24px' }}>💼</span>
                  <div>
                    <h4 style={{ fontSize: '14px' }}>Job Search Matches</h4>
                    <span style={{ fontSize: '11px', color: 'hsl(var(--secondary))', fontWeight: 600 }}>{planResult.jobs_matched.length} Ranks Matched</span>
                  </div>
                </Link>
              )}
              {planResult.learning_roadmap && (
                <Link href="/roadmap" className="glass-card" style={{ padding: '16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <span style={{ fontSize: '24px' }}>🧭</span>
                  <div>
                    <h4 style={{ fontSize: '14px' }}>UPSkill Roadmap</h4>
                    <span style={{ fontSize: '11px', color: 'hsl(var(--secondary))', fontWeight: 600 }}>30-Day Plan Ready</span>
                  </div>
                </Link>
              )}
              {planResult.interview_questions && planResult.interview_questions.length > 0 && (
                <Link href="/interview" className="glass-card" style={{ padding: '16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <span style={{ fontSize: '24px' }}>🎯</span>
                  <div>
                    <h4 style={{ fontSize: '14px' }}>Mock Interview</h4>
                    <span style={{ fontSize: '11px', color: 'hsl(var(--secondary))', fontWeight: 600 }}>{planResult.interview_questions.length} Practice Qs</span>
                  </div>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Stat Tiles grid */}
      <div>
        <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>📊 Career Status Dashboard</h2>
        {loading ? (
          <p style={{ color: 'hsl(var(--text-muted))' }}>Loading stats...</p>
        ) : (
          renderDashboardStats()
        )}
      </div>
    </div>
  );
}

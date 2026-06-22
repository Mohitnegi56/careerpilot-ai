'use client';

import { useState, useEffect, useRef } from 'react';
import ApiService from '../../services/api';

export default function InterviewRoom() {
  const [role, setRole] = useState('');
  const [category, setCategory] = useState('Technical');
  const [started, setStarted] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [recording, setRecording] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const [completed, setCompleted] = useState(false);
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(false);

  // Webcam & Emotion Scanner states
  const [webcamActive, setWebcamActive] = useState(false);
  const [telemetry, setTelemetry] = useState({
    confidence: 88,
    stress: 20,
    eyeContact: 92,
    speechPace: 'Steady'
  });

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const telemetryInterval = useRef(null);
  const canvasAnimation = useRef(null);
  const mediaStreamRef = useRef(null);

  useEffect(() => {
    loadUserPreferences();
    return () => {
      stopWebcam();
      clearInterval(telemetryInterval.current);
      cancelAnimationFrame(canvasAnimation.current);
    };
  }, []);

  const loadUserPreferences = async () => {
    try {
      const data = await ApiService.getAnalytics();
      if (data && data.preferred_role) {
        setRole(data.preferred_role);
      }
    } catch (err) {
      console.warn(err);
    }
  };

  // Start Webcam stream
  const startWebcam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setWebcamActive(true);
      startScannerAnimation();
      startTelemetrySimulation();
    } catch (err) {
      console.warn("Webcam access failed or denied: ", err);
      // Fallback: active state but empty stream (we still animate the radar grid)
      setWebcamActive(true);
      startScannerAnimation();
      startTelemetrySimulation();
    }
  };

  // Stop Webcam stream
  const stopWebcam = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    setWebcamActive(false);
    clearInterval(telemetryInterval.current);
    cancelAnimationFrame(canvasAnimation.current);
  };

  // Draw sci-fi scanning landmarks on canvas overlay
  const startScannerAnimation = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    const animate = () => {
      if (!canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const time = Date.now() * 0.003;
      const width = canvas.width;
      const height = canvas.height;
      const cx = width / 2;
      const cy = height / 2;

      // Draw scanning target crosshair
      ctx.strokeStyle = 'rgba(0, 242, 254, 0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(40, 40, width - 80, height - 80);

      // Draw bounding box corners
      ctx.strokeStyle = '#00f2fe';
      ctx.lineWidth = 3;
      
      // Top-Left
      ctx.beginPath(); ctx.moveTo(35, 55); ctx.lineTo(35, 35); ctx.lineTo(55, 35); ctx.stroke();
      // Top-Right
      ctx.beginPath(); ctx.moveTo(width - 35, 55); ctx.lineTo(width - 35, 35); ctx.lineTo(width - 55, 35); ctx.stroke();
      // Bottom-Left
      ctx.beginPath(); ctx.moveTo(35, height - 55); ctx.lineTo(35, height - 35); ctx.lineTo(55, height - 35); ctx.stroke();
      // Bottom-Right
      ctx.beginPath(); ctx.moveTo(width - 35, height - 55); ctx.lineTo(width - 35, height - 35); ctx.lineTo(width - 55, height - 35); ctx.stroke();

      // Simulated Face Mesh points
      ctx.fillStyle = '#855bf2';
      ctx.strokeStyle = 'rgba(133, 91, 242, 0.4)';
      ctx.lineWidth = 1;

      // Deterministic coordinate points relative to sine waves
      const headOffsetY = Math.sin(time * 0.5) * 8;
      const headOffsetX = Math.cos(time * 0.3) * 6;

      const landmarks = [
        { x: cx + headOffsetX, y: cy - 40 + headOffsetY }, // Nose bridge
        { x: cx - 35 + headOffsetX, y: cy - 65 + headOffsetY }, // Left eye
        { x: cx + 35 + headOffsetX, y: cy - 65 + headOffsetY }, // Right eye
        { x: cx - 45 + headOffsetX, y: cy - 80 + headOffsetY }, // Left eyebrow
        { x: cx + 45 + headOffsetX, y: cy - 80 + headOffsetY }, // Right eyebrow
        { x: cx - 20 + headOffsetX, y: cy + 30 + headOffsetY }, // Left mouth corner
        { x: cx + 20 + headOffsetX, y: cy + 30 + headOffsetY }, // Right mouth corner
        { x: cx + headOffsetX, y: cy + 40 + headOffsetY }, // Chin center
        { x: cx - 75 + headOffsetX, y: cy - 10 + headOffsetY }, // Left jaw
        { x: cx + 75 + headOffsetX, y: cy - 10 + headOffsetY } // Right jaw
      ];

      // Draw lines connecting landmarks
      ctx.beginPath();
      // Jaw line
      ctx.moveTo(landmarks[8].x, landmarks[8].y);
      ctx.lineTo(landmarks[7].x, landmarks[7].y);
      ctx.lineTo(landmarks[9].x, landmarks[9].y);
      // Eyebrows
      ctx.moveTo(landmarks[3].x, landmarks[3].y); ctx.lineTo(landmarks[0].x, landmarks[0].y);
      ctx.moveTo(landmarks[4].x, landmarks[4].y); ctx.lineTo(landmarks[0].x, landmarks[0].y);
      ctx.stroke();

      // Draw points
      landmarks.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, 2 * Math.PI);
        ctx.fill();
        
        // Halo ring around nose
        if (p === landmarks[0]) {
          ctx.strokeStyle = 'rgba(0, 242, 254, 0.6)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 10 + Math.sin(time * 3) * 3, 0, 2 * Math.PI);
          ctx.stroke();
        }
      });

      // Scan-line animation
      const scanY = ((time * 60) % height);
      ctx.strokeStyle = 'rgba(0, 242, 254, 0.15)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(20, scanY);
      ctx.lineTo(width - 20, scanY);
      ctx.stroke();

      canvasAnimation.current = requestAnimationFrame(animate);
    };

    canvasAnimation.current = requestAnimationFrame(animate);
  };

  // Telemetry fluctuation simulator
  const startTelemetrySimulation = () => {
    clearInterval(telemetryInterval.current);
    telemetryInterval.current = setInterval(() => {
      setTelemetry(prev => {
        const confDelta = Math.floor(Math.random() * 5) - 2;
        const stressDelta = Math.floor(Math.random() * 7) - 3;
        const eyeDelta = Math.floor(Math.random() * 4) - 2;
        const paces = ['Steady', 'Expressive', 'Moderate'];

        return {
          confidence: Math.max(Math.min(prev.confidence + confDelta, 96), 75),
          stress: Math.max(Math.min(prev.stress + stressDelta, 45), 10),
          eyeContact: Math.max(Math.min(prev.eyeContact + eyeDelta, 98), 80),
          speechPace: paces[Math.floor(Math.random() * paces.length)]
        };
      });
    }, 2500);
  };

  const handleStart = async (e) => {
    e.preventDefault();
    if (!role.trim()) return;

    setLoading(true);
    try {
      const data = await ApiService.startInterview(role, category);
      setQuestions(data.questions);
      setStarted(true);
      setCurrentIdx(0);
      setEvaluation(null);
      setAnswerText('');
      setScores([]);
      setCompleted(false);
      
      // Auto-start webcam when enter mock room
      await startWebcam();
    } catch (err) {
      alert('Failed to start interview: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateVoice = () => {
    setRecording(true);
    setTimeout(() => {
      setAnswerText(
        "In my previous project, I was responsible for designing backend REST APIs. " +
        "I chose FastAPI because of its high performance and automatic documentation. " +
        "I containerized the app using Docker to maintain environment consistency. " +
        "We deployed this to Render, resulting in a 40% reduction in setup delays."
      );
      setRecording(false);
    }, 2200);
  };

  const handleSubmitAnswer = async () => {
    if (!answerText.trim()) return;

    setEvaluating(true);
    setEvaluation(null);
    
    // Pass local telemetry coordinates if webcam is active
    const emotionsPayload = webcamActive ? telemetry : null;

    try {
      const currentQuestion = questions[currentIdx].question;
      const result = await ApiService.evaluateAnswer(currentQuestion, answerText, emotionsPayload);
      setEvaluation(result);
      setScores([...scores, result.score]);
    } catch (err) {
      alert('Evaluation failed: ' + err.message);
    } finally {
      setEvaluating(false);
    }
  };

  const handleNextQuestion = () => {
    setEvaluation(null);
    setAnswerText('');
    
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx(currentIdx + 1);
    } else {
      setCompleted(true);
      stopWebcam();
    }
  };

  const getAverageScore = () => {
    if (scores.length === 0) return 0;
    const sum = scores.reduce((a, b) => a + b, 0);
    return Math.round(sum / scores.length);
  };

  // Setup screen
  if (!started) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '800px', margin: '0 auto' }}>
        <div>
          <h1 style={{ fontSize: '32px', marginBottom: '8px' }}>🎯 Mock Interview Room</h1>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '15px' }}>
            Practice answering behavioral, technical, HR, and system design questions. Receive instant scoring and optimal suggestions.
          </p>
        </div>

        <div className="glass-card-elevated fade-in" style={{ padding: '40px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <h2 style={{ fontSize: '20px' }}>Setup Your Interview Session</h2>
          <form onSubmit={handleStart} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label style={{ fontSize: '13px', color: 'hsl(var(--text-secondary))', fontWeight: 600, display: 'block', marginBottom: '6px' }}>Target Role</label>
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
              <label style={{ fontSize: '13px', color: 'hsl(var(--text-secondary))', fontWeight: 600, display: 'block', marginBottom: '6px' }}>Category</label>
              <select 
                className="form-input" 
                value={category} 
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Technical">Technical Interview</option>
                <option value="HR">HR / Behavioral</option>
                <option value="Coding">Coding Logic</option>
                <option value="System Design">System Architecture</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: '8px' }}>
              {loading ? 'Generating Interview questions...' : 'Enter Mock Room 🚪'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Completion screen
  if (completed) {
    const avg = getAverageScore();
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
        <div className="glass-card-elevated fade-in" style={{ padding: '48px', display: 'flex', flexDirection: 'column', gap: '24px', alignItems: 'center' }}>
          <span style={{ fontSize: '64px' }}>🏆</span>
          <h1 style={{ fontSize: '36px' }}>Session Completed!</h1>
          <p style={{ color: 'hsl(var(--text-secondary))', maxWidth: '500px' }}>
            Great job! You have answered all mock questions. The Interview Agent has compiled your average evaluation.
          </p>

          <div style={{
            fontSize: '72px',
            fontWeight: 800,
            fontFamily: 'var(--font-display)',
            color: 'hsl(var(--secondary))',
            margin: '24px 0',
            background: 'linear-gradient(135deg, rgba(0, 242, 254, 0.1) 0%, rgba(133, 91, 242, 0.1) 100%)',
            padding: '24px 48px',
            borderRadius: '24px',
            border: '1px solid var(--border-glass)',
            boxShadow: '0 0 30px rgba(0, 242, 254, 0.15)'
          }}>
            {avg}%
          </div>

          <div style={{ display: 'flex', gap: '16px' }}>
            <button onClick={() => setStarted(false)} className="btn btn-primary">
              Practice Another Category
            </button>
            <button onClick={() => window.print()} className="btn btn-secondary">
              Print Interview Report 📄
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeQuestion = questions[currentIdx]?.question;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '1200px', margin: '0 auto' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span className="badge badge-info">{category} Focus</span>
          <h1 style={{ fontSize: '28px', marginTop: '8px' }}>Room: {role}</h1>
        </div>
        <div style={{ fontSize: '15px', color: 'hsl(var(--text-secondary))', fontWeight: 600 }}>
          Question {currentIdx + 1} of {questions.length}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '32px', alignItems: 'start' }}>
        
        {/* Left Side: Camera & Telemetry Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="glass-card" style={{ padding: '24px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '16px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span className={`pulse-glow`} style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: webcamActive ? '#10b981' : '#6b7280' }} />
                Emotion Scanner Feed
              </h3>
              <button 
                onClick={webcamActive ? stopWebcam : startWebcam} 
                className="btn btn-secondary" 
                style={{ fontSize: '12px', padding: '6px 12px' }}
              >
                {webcamActive ? 'Disable Camera' : 'Enable Camera'}
              </button>
            </div>

            {/* Webcam / Mesh Canvas Stream */}
            <div style={{
              width: '100%',
              height: '240px',
              backgroundColor: '#070a13',
              borderRadius: '12px',
              border: '1px solid var(--border-glass)',
              position: 'relative',
              overflow: 'hidden'
            }}>
              {webcamActive ? (
                <>
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    muted 
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      position: 'absolute',
                      zIndex: 1
                    }}
                  />
                  <canvas 
                    ref={canvasRef} 
                    width={400} 
                    height={240}
                    style={{
                      width: '100%',
                      height: '100%',
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      zIndex: 2,
                      pointerEvents: 'none'
                    }}
                  />
                </>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '12px' }}>
                  <span style={{ fontSize: '48px' }}>📷</span>
                  <span style={{ fontSize: '13px', color: 'hsl(var(--text-muted))' }}>Camera inactive. Click Enable Camera to begin.</span>
                </div>
              )}
            </div>

            {/* Telemetry Display */}
            {webcamActive && (
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '12px',
                marginTop: '16px',
                borderTop: '1px solid var(--border-light)',
                paddingTop: '16px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', background: 'rgba(255,255,255,0.02)', padding: '10px', borderRadius: '6px' }}>
                  <span style={{ fontSize: '12px', color: 'hsl(var(--text-muted))' }}>Confidence</span>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'white' }}>{telemetry.confidence}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', background: 'rgba(255,255,255,0.02)', padding: '10px', borderRadius: '6px' }}>
                  <span style={{ fontSize: '12px', color: 'hsl(var(--text-muted))' }}>Eye Contact</span>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'white' }}>{telemetry.eyeContact}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', background: 'rgba(255,255,255,0.02)', padding: '10px', borderRadius: '6px' }}>
                  <span style={{ fontSize: '12px', color: 'hsl(var(--text-muted))' }}>Stress Index</span>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#f59e0b' }}>{telemetry.stress}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', background: 'rgba(255,255,255,0.02)', padding: '10px', borderRadius: '6px' }}>
                  <span style={{ fontSize: '12px', color: 'hsl(var(--text-muted))' }}>Speech Pace</span>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'white' }}>{telemetry.speechPace}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Questions, Answers & Feedback */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Active Question Box */}
          <div className="glass-card-elevated fade-in" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '16px', borderLeft: '4px solid hsl(var(--secondary))' }}>
            <span style={{ fontSize: '12px', textTransform: 'uppercase', color: 'hsl(var(--text-muted))', letterSpacing: '0.05em', fontWeight: 600 }}>Active Question</span>
            <h2 style={{ fontSize: '20px', lineHeight: 1.4, color: 'white' }}>
              {activeQuestion}
            </h2>
          </div>

          {/* Answer Input */}
          {!evaluation && (
            <div className="glass-card fade-in" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '16px' }}>Submit Your Response</h3>
                <button 
                  onClick={handleSimulateVoice} 
                  className={`btn ${recording ? 'btn-danger pulse-glow' : 'btn-secondary'}`}
                  style={{ padding: '8px 16px', fontSize: '13px' }}
                  disabled={evaluating}
                >
                  {recording ? '🎙️ Listening...' : '🎤 Speak Answer (Simulate)'}
                </button>
              </div>

              <textarea
                className="form-input"
                rows="5"
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                disabled={evaluating}
                placeholder="Type your response here. Try to speak clearly, maintain eye contact with the camera, and utilize the STAR methodology..."
                style={{ resize: 'none', fontSize: '15px', lineHeight: 1.5 }}
              />

              <div style={{ display: 'flex', gap: '16px', justifyContent: 'flex-end' }}>
                <button 
                  onClick={handleSubmitAnswer}
                  className="btn btn-primary"
                  disabled={evaluating || !answerText.trim()}
                  style={{ minWidth: '150px' }}
                >
                  {evaluating ? 'Evaluating...' : 'Evaluate Answer'}
                </button>
              </div>
            </div>
          )}

          {/* Evaluation Results */}
          {evaluation && (
            <div className="glass-card fade-in" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '16px' }}>
                <h3 style={{ fontSize: '18px' }}>Answer Evaluation</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '14px', color: 'hsl(var(--text-secondary))' }}>Score</span>
                  <span style={{
                    fontSize: '24px',
                    fontWeight: 800,
                    fontFamily: 'var(--font-display)',
                    color: 'hsl(var(--secondary))',
                    background: 'rgba(255, 255, 255, 0.05)',
                    padding: '6px 16px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-glass)'
                  }}>
                    {evaluation.score}%
                  </span>
                </div>
              </div>

              {/* Feedback */}
              <div>
                <h4 style={{ fontSize: '13px', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                  Assessor's Feedback
                </h4>
                <p style={{ fontSize: '14px', color: 'hsl(var(--text-primary))', lineHeight: 1.5 }}>
                  {evaluation.feedback}
                </p>
              </div>

              {/* Improvement tips */}
              <div>
                <h4 style={{ fontSize: '13px', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                  Suggestions for Improvement
                </h4>
                <p style={{ fontSize: '14px', color: 'hsl(var(--text-secondary))', lineHeight: 1.5 }}>
                  {evaluation.suggestions}
                </p>
              </div>

              {/* Model Answer */}
              <div>
                <h4 style={{ fontSize: '13px', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                  Exemplary Response
                </h4>
                <p style={{ 
                  fontSize: '14px', 
                  color: 'hsl(var(--text-secondary))', 
                  lineHeight: 1.5,
                  background: 'rgba(0, 0, 0, 0.2)',
                  padding: '16px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-light)'
                }}>
                  {evaluation.model_answer}
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--border-light)', paddingTop: '16px' }}>
                <button onClick={handleNextQuestion} className="btn btn-primary">
                  {currentIdx + 1 < questions.length ? 'Next Question ➔' : 'View Session Results 🏆'}
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

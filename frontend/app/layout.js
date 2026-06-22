'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import './globals.css';
import ApiService from '../services/api';
import Navbar from '../components/Navbar';

export default function RootLayout({ children }) {
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('cp_token');
    if (token) {
      try {
        const profile = await ApiService.getMe();
        setUser(profile);
      } catch (err) {
        console.warn('Failed to load profile', err);
        localStorage.removeItem('cp_token');
      }
    }
    setLoading(false);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await ApiService.login(username, password);
      await checkAuth();
    } catch (err) {
      setError(err.message || 'Login failed');
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await ApiService.register(username, email, password, fullName);
      await ApiService.login(username, password);
      await checkAuth();
    } catch (err) {
      setError(err.message || 'Registration failed');
      setLoading(false);
    }
  };

  const handleLogout = () => {
    ApiService.logout();
    setUser(null);
  };

  // Render Login / Register Panel if not authenticated
  const renderAuthForm = () => {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: '24px',
        background: 'radial-gradient(circle at center, rgba(133, 91, 242, 0.1) 0%, #0b0f19 80%)'
      }}>
        <div className="glass-card-elevated fade-in" style={{
          width: '100%',
          maxWidth: '480px',
          padding: '40px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}>
          <div style={{ textAlign: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '48px' }}>🚀</span>
            <h1 style={{ fontSize: '32px', marginTop: '16px', marginBottom: '8px' }}>
              {isRegister ? 'Create Profile' : 'CareerPilot AI'}
            </h1>
            <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '14px' }}>
              {isRegister ? 'Start your automated AI career mapping' : 'Authenticate to access your workspace'}
            </p>
          </div>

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

          <form onSubmit={isRegister ? handleRegister : handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {isRegister && (
              <>
                <div>
                  <label style={{ fontSize: '13px', color: 'hsl(var(--text-secondary))', fontWeight: 600, display: 'block', marginBottom: '6px' }}>Full Name</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    required 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter full name" 
                  />
                </div>
                <div>
                  <label style={{ fontSize: '13px', color: 'hsl(var(--text-secondary))', fontWeight: 600, display: 'block', marginBottom: '6px' }}>Email Address</label>
                  <input 
                    type="email" 
                    className="form-input" 
                    required 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@domain.com" 
                  />
                </div>
              </>
            )}

            <div>
              <label style={{ fontSize: '13px', color: 'hsl(var(--text-secondary))', fontWeight: 600, display: 'block', marginBottom: '6px' }}>Username</label>
              <input 
                type="text" 
                className="form-input" 
                required 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="choose username" 
              />
            </div>

            <div>
              <label style={{ fontSize: '13px', color: 'hsl(var(--text-secondary))', fontWeight: 600, display: 'block', marginBottom: '6px' }}>Password</label>
              <input 
                type="password" 
                className="form-input" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••" 
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '14px', marginTop: '8px' }}>
              {isRegister ? 'Create Account' : 'Sign In to Dashboard'}
            </button>
          </form>

          <div style={{ textAlign: 'center', fontSize: '14px', color: 'hsl(var(--text-muted))' }}>
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button 
              onClick={() => {
                setIsRegister(!isRegister);
                setError('');
              }} 
              style={{
                background: 'none',
                border: 'none',
                color: 'hsl(var(--secondary))',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {isRegister ? 'Sign In' : 'Sign Up'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <html lang="en">
      <head>
        <title>CareerPilot AI - Your Smart AI Career Co-Pilot</title>
        <meta name="description" content="A multi-agent AI assistant for resume tailoring, semantic job search, mock interviews, and personalized roadmaps." />
      </head>
      <body>
        {loading ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100vh',
            gap: '16px'
          }}>
            <span style={{ fontSize: '48px', animation: 'spin-slow 2s linear infinite' }}>⚙️</span>
            <p style={{ color: 'hsl(var(--text-secondary))', fontWeight: 500 }}>Initializing Workspace...</p>
          </div>
        ) : !user ? (
          renderAuthForm()
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
            <Navbar user={user} onLogout={handleLogout} />
            <main key={pathname} className="page-transition" style={{ flex: 1, padding: '40px' }}>
              {children}
            </main>
          </div>
        )}
      </body>
    </html>
  );
}

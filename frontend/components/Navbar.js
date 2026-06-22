'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import ApiService from '../services/api';

export default function Navbar({ user, onLogout }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Dashboard', path: '/' },
    { name: 'Upload Resume', path: '/upload' },
    { name: 'GitHub Portfolio', path: '/github' },
    { name: 'Matched Jobs', path: '/jobs' },
    { name: 'Mock Interview', path: '/interview' },
    { name: 'Upskill Roadmap', path: '/roadmap' },
    { name: 'Career Report', path: '/report' },
    { name: 'Analytics', path: '/analytics' },
    { name: 'Settings', path: '/settings' },
  ];

  return (
    <header className={`glass-nav ${scrolled ? 'nav-scrolled' : ''}`} style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      padding: '16px 40px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      transition: 'all 0.3s ease',
      background: scrolled ? 'rgba(11, 15, 25, 0.85)' : 'rgba(11, 15, 25, 0.5)',
      borderBottom: '1px solid var(--border-glass)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontSize: '24px' }}>✈️</span>
        <span style={{
          fontFamily: 'var(--font-display)',
          fontSize: '22px',
          fontWeight: 800,
          background: 'linear-gradient(135deg, #a78bfa 0%, #06b6d4 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '-0.03em'
        }}>
          CareerPilot AI
        </span>
      </div>

      {user && (
        <nav style={{ display: 'flex', gap: '24px' }}>
          {navLinks.map((link) => {
            const isActive = pathname === link.path;
            return (
              <Link 
                key={link.path} 
                href={link.path}
                style={{
                  fontSize: '14px',
                  fontWeight: 600,
                  color: isActive ? 'hsl(var(--secondary))' : 'hsl(var(--text-secondary))',
                  transition: 'color 0.2s',
                  position: 'relative',
                  padding: '4px 0'
                }}
              >
                {link.name}
                {isActive && (
                  <span style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    width: '100%',
                    height: '2px',
                    backgroundColor: 'hsl(var(--secondary))',
                    borderRadius: '2px'
                  }} />
                )}
              </Link>
            );
          })}
        </nav>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {user ? (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <span style={{ fontSize: '14px', fontWeight: 600 }}>{user.full_name}</span>
              <span style={{ fontSize: '11px', color: 'hsl(var(--text-muted))' }}>{user.preferred_role || 'Candidate'}</span>
            </div>
            <button 
              onClick={onLogout}
              className="btn btn-secondary"
              style={{ padding: '8px 16px', fontSize: '13px' }}
            >
              Sign Out
            </button>
          </>
        ) : (
          <span style={{ fontSize: '14px', color: 'hsl(var(--text-muted))', fontWeight: 500 }}>
            Session Secure 🔒
          </span>
        )}
      </div>
    </header>
  );
}

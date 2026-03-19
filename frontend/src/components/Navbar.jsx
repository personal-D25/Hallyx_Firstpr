import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Hexagon } from 'lucide-react';
import { checkHealth } from '../api/axios';
import gsap from 'gsap';

const NAV_ITEMS = [
  { to: '/workflows', label: 'Workflows' },
  { to: '/audit',     label: 'Audit Log' },
];

const Navbar = () => {
  const location               = useLocation();
  const [connected, setConnected] = useState(null);
  const navRefs                = useRef([]);
  const indicatorRef           = useRef(null);

  // API health check every 30s
  useEffect(() => {
    let mounted = true;
    const check = async () => {
      const ok = await checkHealth();
      if (mounted) setConnected(ok);
    };
    check();
    const timer = setInterval(check, 30000);
    return () => { mounted = false; clearInterval(timer); };
  }, []);

  // Slide indicator to active nav link
  useEffect(() => {
    const activeIdx = NAV_ITEMS.findIndex((item) =>
      location.pathname.startsWith(item.to)
    );
    if (activeIdx === -1 || !navRefs.current[activeIdx] || !indicatorRef.current) return;

    const el   = navRefs.current[activeIdx];
    const rect = el.getBoundingClientRect();
    const containerRect = el.parentElement?.getBoundingClientRect();
    if (!containerRect) return;

    gsap.to(indicatorRef.current, {
      x:        rect.left - containerRect.left,
      width:    rect.width,
      duration: 0.35,
      ease:     'power2.out',
    });
  }, [location.pathname]);

  return (
    <header style={{
      position:        'fixed',
      top:             0,
      left:            0,
      right:           0,
      height:          64,
      zIndex:          100,
      background:      'rgba(6,8,17,0.88)',
      backdropFilter:  'blur(20px) saturate(180%)',
      WebkitBackdropFilter: 'blur(20px) saturate(180%)',
      borderBottom:    '1px solid rgba(255,255,255,0.07)',
      display:         'flex',
      alignItems:      'center',
      justifyContent:  'space-between',
      paddingLeft:     24,
      paddingRight:    24,
      boxShadow:       '0 4px 32px rgba(0,0,0,0.4)',
    }}>
      {/* Logo */}
      <NavLink
        to="/workflows"
        style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}
      >
        <div style={{
          background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
          borderRadius: 10,
          padding: '6px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 20px rgba(124,58,237,0.4)',
        }}>
          <Hexagon size={18} color="#fff" fill="rgba(255,255,255,0.1)" />
        </div>
          <span style={{
            fontWeight: 800,
            fontSize:   18,
            letterSpacing: '-0.3px',
            display: 'flex',
            alignItems: 'baseline',
            gap: 0,
          }}>
            <span style={{ color: '#fff' }}>Orkes</span>
            <span style={{
              background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}>tron</span>
          </span>
      </NavLink>

      {/* Nav Links */}
      <nav style={{ position: 'relative', display: 'flex', gap: 4 }}>
        {NAV_ITEMS.map((item, i) => {
          const isActive = location.pathname.startsWith(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              ref={(el) => { navRefs.current[i] = el; }}
              style={{
                textDecoration: 'none',
                padding:        '6px 16px',
                borderRadius:   8,
                fontSize:       14,
                fontWeight:     500,
                color:          isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                transition:     'color 0.2s',
                position:       'relative',
                zIndex:         1,
              }}
            >
              {item.label}
            </NavLink>
          );
        })}
        {/* Sliding indicator */}
        <div
          ref={indicatorRef}
          style={{
            position:     'absolute',
            bottom:       -2,
            left:         0,
            height:       2,
            background:   'linear-gradient(90deg, var(--violet), var(--cyan))',
            borderRadius: 2,
            boxShadow:    '0 0 12px rgba(124,58,237,0.6)',
            transition:   'none',
          }}
        />
      </nav>

      {/* Health indicator */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ position: 'relative', width: 8, height: 8 }}>
          <span style={{
            display:      'block',
            width:        8,
            height:       8,
            borderRadius: '50%',
            background:   connected === null ? '#6B7280' : connected ? '#10B981' : '#EF4444',
            boxShadow:    connected ? '0 0 8px rgba(16,185,129,0.6)' : connected === false ? '0 0 8px rgba(239,68,68,0.6)' : 'none',
            animation:    connected ? 'pulse-glow 2s ease-in-out infinite' : 'none',
          }} />
        </div>
        <span style={{
          fontSize: 12,
          color:    connected === null ? 'var(--text-muted)' : connected ? '#6EE7B7' : '#FCA5A5',
          fontWeight: 500,
        }}>
          {connected === null ? 'Checking...' : connected ? 'Connected' : 'Disconnected'}
        </span>
      </div>
    </header>
  );
};

export default Navbar;

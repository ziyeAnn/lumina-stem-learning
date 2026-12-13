import { useState } from 'react';
import PropTypes from 'prop-types';

import {
  studentLogin,
  studentRegister,
  teacherLogin,
  teacherRegister
} from '../../services/api';

import { LanguageToggle } from '../../i18n/index.jsx';


function AuthPage({ onAuthenticated }) {
  const [role, setRole] = useState('student');
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const changeRole = nextRole => {
    setRole(nextRole);
    setMode('login');
    setName('');
    setEmail('');
    setPassword('');
    setInviteCode('');
    setMessage('');
  };

  const handleSubmit = async event => {
    event.preventDefault();
    try {
      setLoading(true);
      setMessage('');
      let result;

      if (role === 'student' && mode === 'login') {
        result = await studentLogin({ email, password });
      } else if (role === 'student' && mode === 'register') {
        result = await studentRegister({ name, email, password });
      } else if (role === 'teacher' && mode === 'login') {
        result = await teacherLogin({ email, password });
      } else {
        result = await teacherRegister({
          name,
          email,
          password,
          invite_code: inviteCode
        });
      }

      await onAuthenticated(result);
    } catch (error) {
      console.error(error);
      setMessage(error.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const colors = {
    background: '#F4F6F9', surface: '#FFFFFF', border: '#E3E8EF',
    text: '#172033', secondary: '#667085', navy: '#243B53',
    indigo: '#5A67D8', indigoSoft: '#EEF0FF', danger: '#B42318',
    dangerSoft: '#FDECEC', muted: '#98A2B3'
  };

  const inputStyle = {
    width: '100%', padding: '12px 13px', borderRadius: '10px',
    border: `1px solid ${colors.border}`, boxSizing: 'border-box',
    fontSize: '14px', color: colors.text, backgroundColor: colors.surface
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: colors.background, display: 'grid', placeItems: 'center', padding: '28px' }}>
      <div style={{ width: '100%', maxWidth: '900px', display: 'grid', gridTemplateColumns: 'minmax(260px, 0.9fr) minmax(320px, 1.1fr)', backgroundColor: colors.surface, border: `1px solid ${colors.border}`, borderRadius: '20px', overflow: 'hidden', boxShadow: '0 18px 52px rgba(23, 32, 51, 0.10)' }}>
        <section style={{ padding: '38px', backgroundColor: colors.navy, color: '#FFFFFF' }}>
          <div style={{ fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.78, fontWeight: 700 }}>Agentic STEM Education</div>
          <h1 style={{ margin: '13px 0 12px', fontSize: '34px', lineHeight: 1.15 }}>Personalized Learning Platform</h1>
          <p style={{ margin: 0, lineHeight: 1.7, opacity: 0.82 }}>Student and instructor workspaces are separated so each role sees only the tools needed for learning and teaching.</p>

          <div style={{ marginTop: '32px', display: 'grid', gap: '12px' }}>
            {['student', 'teacher'].map(item => (
              <button
                key={item}
                type="button"
                onClick={() => changeRole(item)}
                style={{
                  padding: '14px', borderRadius: '12px',
                  border: '1px solid rgba(255,255,255,0.18)',
                  backgroundColor: role === item ? '#FFFFFF' : 'rgba(255,255,255,0.08)',
                  color: role === item ? colors.navy : '#FFFFFF',
                  textAlign: 'left', cursor: 'pointer', fontWeight: 750
                }}
              >
                {item === 'student' ? '🎓 Student' : '🧑‍🏫 Teacher'}
                <div style={{ marginTop: '5px', fontSize: '12px', fontWeight: 400, opacity: 0.78 }}>
                  {item === 'student' ? 'Assignments, tutor and progress' : 'Question bank, publishing and analytics'}
                </div>
              </button>
            ))}
          </div>
        </section>

        <section
          style={{
            padding: '38px',
            position: 'relative'
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '22px',
              right: '24px'
            }}
          >
            <LanguageToggle />
          </div>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '25px' }}>
            {['login', 'register'].map(item => (
              <button
                key={item}
                type="button"
                onClick={() => { setMode(item); setMessage(''); }}
                style={{
                  padding: '9px 14px', borderRadius: '9px', border: `1px solid ${colors.border}`,
                  backgroundColor: mode === item ? colors.indigoSoft : '#FFFFFF',
                  color: mode === item ? colors.indigo : colors.secondary,
                  fontWeight: 700, cursor: 'pointer'
                }}
              >
                {item === 'login' ? 'Login' : 'Register'}
              </button>
            ))}
          </div>

          <h2 style={{ margin: '0 0 6px', color: colors.text }}>{role === 'student' ? 'Student Access' : 'Teacher Access'}</h2>
          <p style={{ margin: '0 0 22px', color: colors.secondary, fontSize: '14px' }}>
            {role === 'student'
              ? (mode === 'login' ? 'Sign in with your student account.' : 'Create a student account.')
              : (mode === 'login' ? 'Sign in to the instructor workspace.' : 'Teacher registration requires an invite code.')}
          </p>

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
            {mode === 'register' && (
              <label>
                <div style={{ marginBottom: '6px', fontSize: '12px', fontWeight: 750, color: colors.secondary }}>Name</div>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name" autoComplete="name" required style={inputStyle} />
              </label>
            )}

            <label>
              <div style={{ marginBottom: '6px', fontSize: '12px', fontWeight: 750, color: colors.secondary }}>Email</div>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder={role === 'student' ? 'student@example.com' : 'teacher@example.edu'} autoComplete="username" required style={inputStyle} />
            </label>

            <label>
              <div style={{ marginBottom: '6px', fontSize: '12px', fontWeight: 750, color: colors.secondary }}>Password</div>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={role === 'teacher' ? 'At least 8 characters' : 'At least 6 characters'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required style={inputStyle} />
            </label>

            {role === 'teacher' && mode === 'register' && (
              <label>
                <div style={{ marginBottom: '6px', fontSize: '12px', fontWeight: 750, color: colors.secondary }}>Teacher Invite Code</div>
                <input value={inviteCode} onChange={e => setInviteCode(e.target.value)} placeholder="Enter teacher invite code" required style={inputStyle} />
              </label>
            )}

            {message && (
              <div style={{ padding: '11px 12px', borderRadius: '9px', backgroundColor: colors.dangerSoft, color: colors.danger, fontSize: '13px' }}>{message}</div>
            )}

            <button type="submit" disabled={loading} style={{ marginTop: '4px', padding: '12px', border: 'none', borderRadius: '10px', backgroundColor: loading ? colors.muted : colors.navy, color: '#FFFFFF', fontWeight: 750, cursor: loading ? 'not-allowed' : 'pointer' }}>
              {loading ? 'Please wait...' : (mode === 'login' ? 'Login →' : 'Create Account →')}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

AuthPage.propTypes = { onAuthenticated: PropTypes.func.isRequired };

export default AuthPage;

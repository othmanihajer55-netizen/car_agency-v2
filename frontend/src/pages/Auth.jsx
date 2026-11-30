import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

// Handles both sign-in and registration (mode = 'login' | 'register').
export default function Auth({ mode }) {
  const isLogin = mode === 'login';
  const { saveSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await api(isLogin ? '/auth/login' : '/auth/register', {
        method: 'POST',
        auth: false,
        body: isLogin ? { email: form.email, password: form.password } : form,
      });
      saveSession(data.token, data.user);
      const fallback = data.user.role === 'admin' ? '/admin' : '/';
      navigate(location.state?.from || fallback, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container auth-page">
      <form className="card auth-card" onSubmit={onSubmit}>
        <p className="eyebrow">{isLogin ? 'Welcome back' : 'Join Roadify'}</p>
        <h1>{isLogin ? 'Sign in' : 'Create account'}</h1>

        {!isLogin && (
          <label className="field">
            Full name
            <input name="name" value={form.name} onChange={onChange} required maxLength={80} />
          </label>
        )}
        <label className="field">
          Email
          <input type="email" name="email" value={form.email} onChange={onChange} required />
        </label>
        <label className="field">
          Password
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={onChange}
            required
            minLength={isLogin ? undefined : 8}
          />
        </label>

        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}
        </button>

        <p className="muted small center" style={{ marginTop: '1rem' }}>
          {isLogin ? (
            <>New here? <Link to="/register">Create an account</Link></>
          ) : (
            <>Already have an account? <Link to="/login">Sign in</Link></>
          )}
        </p>
      </form>
    </div>
  );
}

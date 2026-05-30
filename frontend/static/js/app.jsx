/* CertVerify Pro — React SPA Application
 * Complete single-page application with routing, auth, and all pages.
 * Uses React 18 + React Router 6 loaded from CDN via Babel standalone.
 */
const { useState, useEffect, useContext, createContext, useCallback, useRef, useMemo } = React;
const { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation, Link } = ReactRouterDOM;

// ============================================================================
//  API LAYER
// ============================================================================
const API_BASE = '/api';

const api = {
  _token: localStorage.getItem('access_token') || '',
  _refresh: localStorage.getItem('refresh_token') || '',

  setTokens(access, refresh) {
    this._token = access;
    this._refresh = refresh;
    localStorage.setItem('access_token', access);
    localStorage.setItem('refresh_token', refresh);
  },

  clearTokens() {
    this._token = '';
    this._refresh = '';
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  },

  async request(path, options = {}) {
    const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
    const headers = { ...(options.headers || {}) };
    if (this._token && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${this._token}`;
    }
    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(url, { ...options, headers });

    if (res.status === 401 && this._refresh && !path.includes('/refresh')) {
      const refreshed = await this.refreshToken();
      if (refreshed) {
        headers['Authorization'] = `Bearer ${this._token}`;
        return fetch(url, { ...options, headers });
      }
    }
    return res;
  },

  async refreshToken() {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: this._refresh }),
      });
      if (res.ok) {
        const data = await res.json();
        this.setTokens(data.access_token, data.refresh_token);
        return true;
      }
    } catch (e) { /* ignore */ }
    this.clearTokens();
    return false;
  },

  async get(path) { return this.request(path); },
  async post(path, body) {
    return this.request(path, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  },
  async put(path, body) {
    return this.request(path, { method: 'PUT', body: JSON.stringify(body) });
  },
  async del(path) { return this.request(path, { method: 'DELETE' }); },
};

// ============================================================================
//  CONTEXT PROVIDERS
// ============================================================================

// --- Toast Context ---
const ToastContext = createContext();

function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const addToast = useCallback((type, title, message = '') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, type, title, message }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4500);
  }, []);
  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);
  return React.createElement(ToastContext.Provider, { value: { addToast, toasts, removeToast } }, children);
}

function useToast() { return useContext(ToastContext); }

// --- Auth Context ---
const AuthContext = createContext();

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (api._token) {
      api.get('/auth/me').then(res => {
        if (res.ok) return res.json();
        api.clearTokens();
        return null;
      }).then(data => {
        if (data) setUser(data);
        setLoading(false);
      }).catch(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = useCallback((tokens) => {
    api.setTokens(tokens.access_token, tokens.refresh_token);
    setUser(tokens.user);
  }, []);

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout', { refresh_token: api._refresh }); } catch(e) {}
    api.clearTokens();
    setUser(null);
  }, []);

  const updateUser = useCallback((data) => setUser(prev => ({ ...prev, ...data })), []);

  return React.createElement(AuthContext.Provider, { value: { user, loading, login, logout, updateUser } }, children);
}

function useAuth() { return useContext(AuthContext); }

// --- Theme Context ---
const ThemeContext = createContext();

function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  }, []);

  return React.createElement(ThemeContext.Provider, { value: { theme, toggleTheme } }, children);
}

function useTheme() { return useContext(ThemeContext); }

// ============================================================================
//  REUSABLE COMPONENTS
// ============================================================================

function ToastContainer() {
  const { toasts, removeToast } = useToast();
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  return React.createElement('div', { className: 'toast-container' },
    toasts.map(t =>
      React.createElement('div', { key: t.id, className: `toast toast-${t.type}` },
        React.createElement('span', { className: 'toast-icon' }, icons[t.type] || 'ℹ️'),
        React.createElement('div', { className: 'toast-body' },
          React.createElement('div', { className: 'toast-title' }, t.title),
          t.message && React.createElement('div', { className: 'toast-message' }, t.message)
        ),
        React.createElement('button', { className: 'toast-close', onClick: () => removeToast(t.id) }, '×'),
        React.createElement('div', { className: 'toast-progress' })
      )
    )
  );
}

function Spinner({ size = 'default' }) {
  return React.createElement('div', { className: `spinner ${size === 'large' ? 'spinner-lg' : ''}` });
}

function LoadingSkeleton({ rows = 3, type = 'text' }) {
  const elements = [];
  for (let i = 0; i < rows; i++) {
    if (type === 'card') {
      elements.push(React.createElement('div', { key: i, className: 'skeleton skeleton-card' }));
    } else {
      elements.push(React.createElement('div', { key: i, className: `skeleton skeleton-text ${i === 0 ? 'short' : 'medium'}` }));
    }
  }
  return React.createElement('div', null, elements);
}

function EmptyState({ icon = '📭', title, message }) {
  return React.createElement('div', { className: 'empty-state' },
    React.createElement('div', { className: 'empty-state-icon' }, icon),
    React.createElement('div', { className: 'empty-state-title' }, title),
    message && React.createElement('div', { className: 'empty-state-text' }, message)
  );
}

function Sidebar({ collapsed, onToggle, onMobileClose }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { label: 'Dashboard', icon: '📊', path: '/dashboard' },
    { label: 'Upload Certificate', icon: '📤', path: '/upload' },
    { label: 'Verification History', icon: '📋', path: '/history' },
    { label: 'My Profile', icon: '👤', path: '/profile' },
  ];

  if (user?.role === 'admin') {
    navItems.push({ label: 'Admin Panel', icon: '⚙️', path: '/admin' });
  }

  const handleNav = (path) => {
    navigate(path);
    if (onMobileClose) onMobileClose();
  };

  const initials = user?.name ? user.name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase() : '?';

  return React.createElement('aside', { className: `sidebar ${collapsed ? 'collapsed' : ''}` },
    React.createElement('div', { className: 'sidebar-logo' },
      React.createElement('div', { className: 'sidebar-logo-icon' }, '🛡️'),
      React.createElement('div', { className: 'sidebar-logo-text' },
        React.createElement('h1', null, 'CertVerify Pro'),
        React.createElement('p', null, 'v2.0 Production')
      )
    ),
    React.createElement('nav', { className: 'sidebar-nav' },
      React.createElement('div', { className: 'sidebar-section-label' }, 'Main Menu'),
      navItems.map(item =>
        React.createElement('div', {
          key: item.path,
          className: `nav-item ${location.pathname === item.path ? 'active' : ''}`,
          onClick: () => handleNav(item.path),
        },
          React.createElement('span', { className: 'nav-item-icon' }, item.icon),
          React.createElement('span', null, item.label)
        )
      )
    ),
    React.createElement('div', { className: 'sidebar-footer' },
      React.createElement('div', { className: 'sidebar-user' },
        React.createElement('div', { className: 'sidebar-user-avatar' }, initials),
        React.createElement('div', { className: 'sidebar-user-info' },
          React.createElement('div', { className: 'name' }, user?.name || 'User'),
          React.createElement('div', { className: 'role' }, user?.role === 'admin' ? 'Administrator' : 'User')
        )
      ),
      React.createElement('button', { className: 'sidebar-toggle', onClick: onToggle },
        collapsed ? '→' : '←'
      )
    )
  );
}

function Topbar({ title, breadcrumbs = [], onMenuToggle }) {
  const { theme, toggleTheme } = useTheme();
  const { logout } = useAuth();

  return React.createElement('header', { className: 'topbar' },
    React.createElement('div', { className: 'topbar-left' },
      React.createElement('button', { className: 'btn btn-ghost btn-icon mobile-menu-btn', onClick: onMenuToggle, style: { display: 'none' } }, '☰'),
      React.createElement('nav', { className: 'topbar-breadcrumb' },
        React.createElement('span', null, '🏠'),
        breadcrumbs.map((bc, i) =>
          React.createElement(React.Fragment, { key: i },
            React.createElement('span', { className: 'separator' }, '/'),
            i === breadcrumbs.length - 1
              ? React.createElement('span', { className: 'current' }, bc)
              : React.createElement('span', null, bc)
          )
        )
      )
    ),
    React.createElement('div', { className: 'topbar-right' },
      React.createElement('button', {
        className: 'theme-toggle',
        onClick: toggleTheme,
        title: `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`
      }, theme === 'dark' ? '☀️' : '🌙'),
      React.createElement('button', { className: 'btn btn-outline btn-sm', onClick: logout }, '🚪 Logout')
    )
  );
}

function Layout({ children, title, breadcrumbs }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return React.createElement('div', { className: 'app-layout' },
    React.createElement('div', {
      className: `mobile-overlay ${mobileOpen ? 'active' : ''}`,
      onClick: () => setMobileOpen(false)
    }),
    React.createElement(Sidebar, {
      collapsed,
      onToggle: () => setCollapsed(!collapsed),
      onMobileClose: () => setMobileOpen(false)
    }),
    React.createElement('div', { className: `app-content ${collapsed ? 'sidebar-collapsed' : ''}` },
      React.createElement(Topbar, {
        title,
        breadcrumbs,
        onMenuToggle: () => setMobileOpen(!mobileOpen)
      }),
      React.createElement('main', { className: 'page-content' }, children)
    )
  );
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return React.createElement('div', { className: 'loading-overlay' },
    React.createElement(Spinner, { size: 'large' }),
    React.createElement('span', null, 'Loading...')
  );
  if (!user) return React.createElement(Navigate, { to: '/login', replace: true });
  return children;
}

function StatCard({ value, label, icon, gradient, delay = 0 }) {
  return React.createElement('div', {
    className: `stat-card animate-fade-in-up stagger-${delay}`,
    style: { background: gradient }
  },
    React.createElement('div', { className: 'stat-value' }, value),
    React.createElement('div', { className: 'stat-label' }, label),
    React.createElement('div', { className: 'stat-icon' }, icon)
  );
}

function Pagination({ page, pages, onPageChange }) {
  if (pages <= 1) return null;
  const buttons = [];
  buttons.push(React.createElement('button', { key: 'prev', disabled: page <= 1, onClick: () => onPageChange(page - 1) }, '‹'));
  for (let i = 1; i <= Math.min(pages, 7); i++) {
    buttons.push(React.createElement('button', { key: i, className: page === i ? 'active' : '', onClick: () => onPageChange(i) }, i));
  }
  buttons.push(React.createElement('button', { key: 'next', disabled: page >= pages, onClick: () => onPageChange(page + 1) }, '›'));
  return React.createElement('div', { className: 'pagination' }, buttons);
}

// ============================================================================
//  LOGIN PAGE
// ============================================================================

function LoginPage() {
  const [mode, setMode] = useState('login'); // login, signup, otp
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [institution, setInstitution] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const otpRefs = useRef([]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password, remember_me: rememberMe });
      const data = await res.json();
      if (res.ok) {
        login(data);
        addToast('success', 'Welcome back!', `Logged in as ${data.user.name}`);
        navigate('/dashboard');
      } else if (res.status === 403) {
        setError(data.detail);
        setMode('otp');
      } else {
        setError(data.detail || 'Login failed.');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    }
    setLoading(false);
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setLoading(true);
    try {
      const res = await api.post('/auth/signup', { email, name, password, institution });
      const data = await res.json();
      if (res.ok) {
        addToast('success', 'Account created!', 'Check your terminal/email for the OTP.');
        setMode('otp');
      } else {
        setError(data.detail || 'Signup failed.');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    }
    setLoading(false);
  };

  const handleOTPChange = (index, value) => {
    if (value.length > 1) value = value.slice(-1);
    if (value && !/^\d$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOTPKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOTP = async () => {
    const code = otp.join('');
    if (code.length !== 6) { setError('Please enter all 6 digits.'); return; }
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-otp', { email, otp: code });
      const data = await res.json();
      if (res.ok) {
        addToast('success', 'Email verified!', 'You can now log in.');
        setMode('login');
        setOtp(['', '', '', '', '', '']);
      } else {
        setError(data.detail || 'Invalid OTP.');
      }
    } catch (err) {
      setError('Network error.');
    }
    setLoading(false);
  };

  const handleResendOTP = async () => {
    setLoading(true);
    try {
      await api.post('/auth/send-otp', { email });
      addToast('info', 'OTP Sent', 'Check your terminal/email for the new code.');
    } catch(e) {}
    setLoading(false);
  };

  // OTP View
  if (mode === 'otp') {
    return React.createElement('div', { className: 'login-page' },
      React.createElement('div', { className: 'login-card' },
        React.createElement('div', { className: 'login-logo' },
          React.createElement('div', { className: 'login-logo-icon' }, '🔐'),
          React.createElement('h1', null, 'Verify Your Email'),
          React.createElement('p', null, `Enter the 6-digit code sent to ${email}`)
        ),
        React.createElement('div', { className: 'otp-inputs' },
          otp.map((digit, i) =>
            React.createElement('input', {
              key: i,
              ref: el => otpRefs.current[i] = el,
              className: 'otp-input',
              type: 'text',
              maxLength: 1,
              value: digit,
              onChange: e => handleOTPChange(i, e.target.value),
              onKeyDown: e => handleOTPKeyDown(i, e),
              autoFocus: i === 0,
            })
          )
        ),
        error && React.createElement('div', { className: 'form-error text-center mb-3' }, error),
        React.createElement('button', {
          className: 'btn btn-primary btn-full btn-lg',
          onClick: handleVerifyOTP,
          disabled: loading,
        }, loading ? React.createElement(Spinner) : 'Verify Code'),
        React.createElement('div', { className: 'text-center mt-4' },
          React.createElement('button', { className: 'btn btn-ghost btn-sm', onClick: handleResendOTP, disabled: loading }, 'Resend Code'),
          React.createElement('button', { className: 'btn btn-ghost btn-sm', onClick: () => { setMode('login'); setError(''); } }, 'Back to Login')
        )
      )
    );
  }

  // Signup View
  if (mode === 'signup') {
    return React.createElement('div', { className: 'login-page' },
      React.createElement('div', { className: 'login-card' },
        React.createElement('div', { className: 'login-logo' },
          React.createElement('div', { className: 'login-logo-icon' }, '🛡️'),
          React.createElement('h1', null, 'Create Account'),
          React.createElement('p', null, 'Join the certificate verification platform')
        ),
        React.createElement('form', { onSubmit: handleSignup },
          React.createElement('div', { className: 'form-group' },
            React.createElement('label', { className: 'form-label' }, 'Full Name'),
            React.createElement('input', { className: 'form-input', value: name, onChange: e => setName(e.target.value), placeholder: 'Enter your name', required: true })
          ),
          React.createElement('div', { className: 'form-group' },
            React.createElement('label', { className: 'form-label' }, 'Email Address'),
            React.createElement('input', { className: 'form-input', type: 'email', value: email, onChange: e => setEmail(e.target.value), placeholder: 'you@example.com', required: true })
          ),
          React.createElement('div', { className: 'form-group' },
            React.createElement('label', { className: 'form-label' }, 'Password'),
            React.createElement('input', { className: 'form-input', type: 'password', value: password, onChange: e => setPassword(e.target.value), placeholder: 'Min. 6 characters', required: true })
          ),
          React.createElement('div', { className: 'form-group' },
            React.createElement('label', { className: 'form-label' }, 'Institution (Optional)'),
            React.createElement('input', { className: 'form-input', value: institution, onChange: e => setInstitution(e.target.value), placeholder: 'University or organization' })
          ),
          error && React.createElement('div', { className: 'form-error text-center mb-3' }, error),
          React.createElement('button', { className: 'btn btn-primary btn-full btn-lg', type: 'submit', disabled: loading },
            loading ? React.createElement(Spinner) : 'Create Account'
          )
        ),
        React.createElement('div', { className: 'login-footer' },
          React.createElement('p', null, 'Already have an account? ',
            React.createElement('a', { href: '#', onClick: e => { e.preventDefault(); setMode('login'); setError(''); } }, 'Sign In')
          )
        )
      )
    );
  }

  // Login View (default)
  return React.createElement('div', { className: 'login-page' },
    React.createElement('div', { className: 'login-card' },
      React.createElement('div', { className: 'login-logo' },
        React.createElement('div', { className: 'login-logo-icon' }, '🛡️'),
        React.createElement('h1', null, 'CertVerify Pro'),
        React.createElement('p', null, 'AI-Powered Certificate Authentication'),
        React.createElement('div', { className: 'login-features' },
          React.createElement('span', { className: 'login-feature-badge badge badge-info' }, '🤖 ResNet50'),
          React.createElement('span', { className: 'login-feature-badge badge badge-warning' }, '🔐 Hash Check'),
          React.createElement('span', { className: 'login-feature-badge badge badge-success' }, '📋 DB Verify')
        )
      ),
      React.createElement('form', { onSubmit: handleLogin },
        React.createElement('div', { className: 'form-group' },
          React.createElement('label', { className: 'form-label' }, 'Email Address'),
          React.createElement('input', { className: 'form-input', type: 'email', value: email, onChange: e => setEmail(e.target.value), placeholder: 'you@example.com', required: true })
        ),
        React.createElement('div', { className: 'form-group' },
          React.createElement('label', { className: 'form-label' }, 'Password'),
          React.createElement('input', { className: 'form-input', type: 'password', value: password, onChange: e => setPassword(e.target.value), placeholder: 'Enter your password', required: true })
        ),
        React.createElement('div', { className: 'flex items-center justify-between mb-4', style: { fontSize: '13px' } },
          React.createElement('label', { className: 'flex items-center gap-2', style: { cursor: 'pointer', color: 'var(--text-secondary)' } },
            React.createElement('input', { type: 'checkbox', checked: rememberMe, onChange: e => setRememberMe(e.target.checked) }),
            'Remember me'
          )
        ),
        error && React.createElement('div', { className: 'form-error text-center mb-3' }, error),
        React.createElement('button', { className: 'btn btn-primary btn-full btn-lg', type: 'submit', disabled: loading },
          loading ? React.createElement(Spinner) : 'Sign In'
        )
      ),
      React.createElement('div', { className: 'login-footer' },
        React.createElement('p', null, "Don't have an account? ",
          React.createElement('a', { href: '#', onClick: e => { e.preventDefault(); setMode('signup'); setError(''); } }, 'Create Account')
        ),
        React.createElement('p', { className: 'mt-3', style: { fontSize: '11px' } }, '🔒 256-bit encrypted · Authorized access only')
      )
    )
  );
}

// ============================================================================
//  DASHBOARD PAGE
// ============================================================================

function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { addToast } = useToast();

  useEffect(() => {
    api.get('/history/stats').then(r => r.json()).then(data => {
      setStats(data);
      setLoading(false);
    }).catch(() => { setLoading(false); addToast('error', 'Failed to load dashboard'); });
  }, []);

  if (loading) return React.createElement(Layout, { breadcrumbs: ['Dashboard'] },
    React.createElement('div', { className: 'grid grid-4' },
      Array.from({ length: 4 }).map((_, i) => React.createElement('div', { key: i, className: 'skeleton skeleton-card' }))
    )
  );

  const s = stats || { total_verifications: 0, real_count: 0, fake_count: 0, error_count: 0, accuracy_rate: 0, recent_verifications: [] };

  return React.createElement(Layout, { breadcrumbs: ['Dashboard'] },
    React.createElement('div', { className: 'page-header' },
      React.createElement('h1', { className: 'page-title' }, `Welcome back, ${user?.name || 'User'} 👋`),
      React.createElement('p', { className: 'page-subtitle' }, 'Here\'s your verification activity overview')
    ),

    React.createElement('div', { className: 'grid grid-4 mb-6' },
      React.createElement(StatCard, { value: s.total_verifications, label: 'Total Verifications', icon: '📊', gradient: 'linear-gradient(135deg, #1a1f3a, #0f3460)', delay: 1 }),
      React.createElement(StatCard, { value: s.real_count, label: 'Authentic Certificates', icon: '✅', gradient: 'linear-gradient(135deg, #166534, #22c55e)', delay: 2 }),
      React.createElement(StatCard, { value: s.fake_count, label: 'Fraudulent Detected', icon: '🚨', gradient: 'linear-gradient(135deg, #991b1b, #ef4444)', delay: 3 }),
      React.createElement(StatCard, { value: `${s.accuracy_rate}%`, label: 'Authenticity Rate', icon: '🎯', gradient: 'linear-gradient(135deg, #1e40af, #3b82f6)', delay: 4 })
    ),

    React.createElement('div', { className: 'grid', style: { gridTemplateColumns: '2fr 1fr' } },
      React.createElement('div', { className: 'card animate-fade-in' },
        React.createElement('h3', { className: 'font-bold text-lg mb-4' }, '📋 Recent Verifications'),
        s.recent_verifications.length === 0
          ? React.createElement(EmptyState, { icon: '📭', title: 'No verifications yet', message: 'Upload a certificate to get started.' })
          : React.createElement('div', { className: 'table-wrapper' },
              React.createElement('table', { className: 'table' },
                React.createElement('thead', null,
                  React.createElement('tr', null,
                    React.createElement('th', null, 'Cert ID'),
                    React.createElement('th', null, 'File'),
                    React.createElement('th', null, 'Result'),
                    React.createElement('th', null, 'Score'),
                    React.createElement('th', null, 'Date')
                  )
                ),
                React.createElement('tbody', null,
                  s.recent_verifications.map(v =>
                    React.createElement('tr', { key: v.id },
                      React.createElement('td', { style: { fontFamily: 'monospace', fontWeight: 600 } }, v.cert_id),
                      React.createElement('td', null, v.filename?.substring(0, 25) || '—'),
                      React.createElement('td', null,
                        React.createElement('span', { className: `badge ${v.result === 'REAL' ? 'badge-success' : v.result === 'FAKE' ? 'badge-danger' : 'badge-warning'}` },
                          `${v.result === 'REAL' ? '✅' : '❌'} ${v.result}`
                        )
                      ),
                      React.createElement('td', null, `${v.overall_score}/4`),
                      React.createElement('td', null, v.created_at ? new Date(v.created_at).toLocaleDateString() : '—')
                    )
                  )
                )
              )
            )
      ),
      React.createElement('div', { className: 'card animate-fade-in' },
        React.createElement('h3', { className: 'font-bold text-lg mb-4' }, '⚡ Quick Actions'),
        React.createElement('div', { className: 'flex flex-col gap-3' },
          React.createElement(Link, { to: '/upload', className: 'btn btn-primary btn-full' }, '📤 Upload Certificate'),
          React.createElement(Link, { to: '/history', className: 'btn btn-outline btn-full' }, '📋 View History'),
          React.createElement(Link, { to: '/profile', className: 'btn btn-ghost btn-full' }, '👤 Edit Profile')
        ),
        React.createElement('div', { className: 'card mt-4', style: { background: 'var(--bg-tertiary)', padding: '16px', border: 'none' } },
          React.createElement('div', { className: 'text-sm font-semibold mb-2' }, '🧠 Verification Pipeline'),
          React.createElement('div', { className: 'flex flex-col gap-2' },
            ['🏛️ University Authenticity', '📋 Database Cross-Reference', '🤖 ResNet50 AI Analysis', '🔐 Hash Integrity Check'].map(s =>
              React.createElement('div', { key: s, className: 'flex items-center gap-2 text-sm text-secondary' }, s)
            )
          )
        )
      )
    )
  );
}

// ============================================================================
//  UPLOAD PAGE
// ============================================================================

function UploadPage() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleFile = (f) => {
    if (!f) return;
    const valid = ['image/jpeg', 'image/png', 'image/jpg', 'image/bmp', 'image/webp'];
    if (!valid.includes(f.type)) { addToast('error', 'Invalid file type', 'Please upload JPG, PNG, or BMP.'); return; }
    if (f.size > 10 * 1024 * 1024) { addToast('error', 'File too large', 'Maximum 10MB allowed.'); return; }
    setFile(f);
    setResult(null);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(f);
  };

  const handleUpload = async () => {
    if (!file) { addToast('warning', 'No file', 'Please select a certificate image.'); return; }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/verify/upload', formData);
      const data = await res.json();
      if (res.ok) {
        setResult(data);
        addToast(data.result === 'REAL' ? 'success' : 'error',
          data.result === 'REAL' ? 'Certificate Verified!' : 'Certificate Flagged!',
          `Score: ${data.overall_score}/4 · Confidence: ${data.confidence_score}%`
        );
      } else {
        addToast('error', 'Verification failed', data.detail || 'An error occurred.');
      }
    } catch (err) {
      addToast('error', 'Network error', 'Could not reach the server.');
    }
    setUploading(false);
  };

  const handleClear = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  return React.createElement(Layout, { breadcrumbs: ['Upload Certificate'] },
    React.createElement('div', { className: 'page-header' },
      React.createElement('h1', { className: 'page-title' }, '📤 Upload Certificate'),
      React.createElement('p', { className: 'page-subtitle' }, 'Upload a certificate image to run 4-stage AI verification')
    ),

    React.createElement('div', { className: 'grid', style: { gridTemplateColumns: result ? '1fr 2fr' : '1fr' } },
      React.createElement('div', { className: 'card' },
        React.createElement('div', {
          className: `dropzone ${dragOver ? 'drag-over' : ''}`,
          onClick: () => fileRef.current?.click(),
          onDragOver: e => { e.preventDefault(); setDragOver(true); },
          onDragLeave: () => setDragOver(false),
          onDrop: e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); },
        },
          React.createElement('input', { ref: fileRef, type: 'file', accept: 'image/*', onChange: e => handleFile(e.target.files[0]), style: { display: 'none' } }),
          preview
            ? React.createElement('div', { className: 'dropzone-preview' },
                React.createElement('img', { src: preview, alt: 'Preview' }),
                React.createElement('p', { className: 'text-sm text-muted mt-2' }, file?.name)
              )
            : React.createElement(React.Fragment, null,
                React.createElement('span', { className: 'dropzone-icon' }, '📁'),
                React.createElement('div', { className: 'dropzone-text' }, 'Drag & drop or click to browse'),
                React.createElement('div', { className: 'dropzone-hint' }, 'Supports JPG, PNG, BMP · Max 10MB')
              )
        ),
        React.createElement('div', { className: 'flex gap-3 mt-4' },
          React.createElement('button', {
            className: 'btn btn-primary btn-full btn-lg',
            onClick: handleUpload,
            disabled: !file || uploading,
          }, uploading ? React.createElement(React.Fragment, null, React.createElement(Spinner), ' Analyzing...') : '🚀 Run Verification'),
          file && React.createElement('button', { className: 'btn btn-outline', onClick: handleClear }, '✕')
        ),

        uploading && React.createElement('div', { className: 'card mt-4', style: { background: 'var(--accent-primary-light)', textAlign: 'center', padding: '20px' } },
          React.createElement(Spinner, { size: 'large' }),
          React.createElement('p', { className: 'font-semibold mt-3' }, 'Running Multi-Stage Verification...'),
          React.createElement('p', { className: 'text-sm text-muted mt-1' }, 'AI model analyzing document. This takes 5-15 seconds.')
        )
      ),

      result && React.createElement(VerificationResult, { result })
    )
  );
}

// ============================================================================
//  VERIFICATION RESULT COMPONENT
// ============================================================================

function VerificationResult({ result }) {
  const isReal = result.result === 'REAL';
  const isFake = result.result === 'FAKE';
  const isError = result.result === 'ERROR';

  const verdictStyle = isReal
    ? { bg: 'linear-gradient(135deg, #f0fdf4, #dcfce7)', border: '#22c55e', color: '#15803d', icon: '✅', text: 'CERTIFICATE VERIFIED — AUTHENTIC' }
    : isFake
    ? { bg: 'linear-gradient(135deg, #fef2f2, #fee2e2)', border: '#ef4444', color: '#dc2626', icon: '❌', text: 'CERTIFICATE REJECTED — FRAUDULENT' }
    : { bg: 'linear-gradient(135deg, #fffbeb, #fef3c7)', border: '#f59e0b', color: '#92400e', icon: '⚠️', text: 'VERIFICATION ERROR' };

  const scoreColor = result.overall_score === 4 ? '#22c55e' : result.overall_score >= 2 ? '#f59e0b' : '#ef4444';

  return React.createElement('div', { className: 'card animate-scale-in' },
    React.createElement('div', {
      className: 'verdict-card',
      style: { background: verdictStyle.bg, border: `2px solid ${verdictStyle.border}` }
    },
      React.createElement('div', { className: 'verdict-icon' }, verdictStyle.icon),
      React.createElement('div', { className: 'verdict-text', style: { color: verdictStyle.color } }, verdictStyle.text),
      React.createElement('div', { className: 'verdict-meta' },
        React.createElement('span', { className: 'verdict-meta-item' }, `🆔 ${result.cert_id}`),
        React.createElement('span', { className: 'verdict-meta-item' }, `⚡ ${result.elapsed_seconds}s`),
        React.createElement('span', { className: 'badge', style: { background: scoreColor, color: 'white', fontWeight: 700, padding: '4px 14px' } },
          `Score: ${result.overall_score}/4`)
      )
    ),

    result.stages?.length > 0 && React.createElement(React.Fragment, null,
      React.createElement('div', { className: 'font-semibold text-sm text-muted mb-2 mt-4', style: { textTransform: 'uppercase', letterSpacing: '1px' } }, 'Verification Stages'),
      React.createElement('div', { className: 'stage-grid' },
        result.stages.map((s, i) =>
          React.createElement('div', {
            key: i,
            className: `stage-card stagger-${i + 1} animate-fade-in`,
            style: {
              background: s.passed ? 'var(--success-light)' : 'var(--danger-light)',
              borderColor: s.passed ? 'var(--success-border)' : 'var(--danger-border)',
            }
          },
            React.createElement('span', { className: 'stage-card-icon' }, s.icon),
            React.createElement('div', { className: 'stage-card-info' },
              React.createElement('div', { className: 'stage-card-label' }, s.label),
              React.createElement('div', { className: 'stage-card-status', style: { color: s.passed ? 'var(--success)' : 'var(--danger)' } },
                `${s.passed ? '✅' : '❌'} ${s.passed ? 'PASSED' : 'FAILED'}`)
            )
          )
        )
      )
    ),

    React.createElement('div', { className: 'card mt-4', style: { background: 'var(--bg-tertiary)', border: 'none', padding: '16px' } },
      React.createElement('div', { className: 'flex justify-between items-center mb-2' },
        React.createElement('span', { className: 'font-bold text-sm' }, '🎯 Trust Score'),
        React.createElement('span', { className: 'font-extrabold text-lg', style: { color: scoreColor } }, `${result.confidence_score}%`)
      ),
      React.createElement('div', { className: 'trust-score-bar' },
        React.createElement('div', { className: 'trust-score-fill', style: { width: `${result.confidence_score}%`, background: `linear-gradient(90deg, ${scoreColor}, ${scoreColor}cc)` } })
      )
    ),

    result.ocr_text && React.createElement('details', { className: 'mt-4' },
      React.createElement('summary', { className: 'font-semibold text-sm cursor-pointer', style: { cursor: 'pointer', color: 'var(--text-secondary)' } }, '📄 Extracted OCR Text'),
      React.createElement('div', { className: 'card mt-2', style: { background: 'var(--bg-tertiary)', fontSize: '12px', whiteSpace: 'pre-wrap', lineHeight: 1.7, color: 'var(--text-secondary)', maxHeight: '200px', overflow: 'auto', border: 'none' } }, result.ocr_text)
    )
  );
}

// ============================================================================
//  HISTORY PAGE
// ============================================================================

function HistoryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const { addToast } = useToast();
  const navigate = useNavigate();

  const fetchHistory = useCallback(() => {
    setLoading(true);
    let url = `/history?page=${page}&per_page=15`;
    if (filter) url += `&result_filter=${filter}`;
    if (dateFrom) url += `&date_from=${dateFrom}`;
    if (dateTo) url += `&date_to=${dateTo}`;
    api.get(url).then(r => r.json()).then(data => {
      setItems(data.items || []);
      setPages(data.pages || 1);
      setTotal(data.total || 0);
      setLoading(false);
    }).catch(() => { setLoading(false); addToast('error', 'Failed to load history'); });
  }, [page, filter, dateFrom, dateTo]);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  const handleExport = async () => {
    try {
      const res = await api.get('/history/export');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'certverify_history.csv';
      a.click();
      URL.revokeObjectURL(url);
      addToast('success', 'Export complete', 'CSV file downloaded.');
    } catch(e) {
      addToast('error', 'Export failed');
    }
  };

  return React.createElement(Layout, { breadcrumbs: ['Verification History'] },
    React.createElement('div', { className: 'page-header flex justify-between items-center' },
      React.createElement('div', null,
        React.createElement('h1', { className: 'page-title' }, '📋 Verification History'),
        React.createElement('p', { className: 'page-subtitle' }, `${total} total records`)
      ),
      React.createElement('button', { className: 'btn btn-outline', onClick: handleExport }, '📥 Export CSV')
    ),

    React.createElement('div', { className: 'filter-bar' },
      React.createElement('select', {
        className: 'form-input form-select',
        value: filter,
        onChange: e => { setFilter(e.target.value); setPage(1); },
      },
        React.createElement('option', { value: '' }, 'All Results'),
        React.createElement('option', { value: 'REAL' }, '✅ Real'),
        React.createElement('option', { value: 'FAKE' }, '❌ Fake'),
        React.createElement('option', { value: 'ERROR' }, '⚠️ Error')
      ),
      React.createElement('input', { type: 'date', className: 'form-input', value: dateFrom, onChange: e => { setDateFrom(e.target.value); setPage(1); }, placeholder: 'From' }),
      React.createElement('input', { type: 'date', className: 'form-input', value: dateTo, onChange: e => { setDateTo(e.target.value); setPage(1); }, placeholder: 'To' }),
      React.createElement('button', { className: 'btn btn-ghost btn-sm', onClick: () => { setFilter(''); setDateFrom(''); setDateTo(''); setPage(1); } }, '✕ Clear')
    ),

    React.createElement('div', { className: 'card' },
      loading
        ? React.createElement(LoadingSkeleton, { rows: 5, type: 'text' })
        : items.length === 0
        ? React.createElement(EmptyState, { icon: '📭', title: 'No records found', message: 'Try adjusting your filters.' })
        : React.createElement('div', { className: 'table-wrapper' },
            React.createElement('table', { className: 'table' },
              React.createElement('thead', null,
                React.createElement('tr', null,
                  React.createElement('th', null, 'Cert ID'),
                  React.createElement('th', null, 'Filename'),
                  React.createElement('th', null, 'Result'),
                  React.createElement('th', null, 'Confidence'),
                  React.createElement('th', null, 'Score'),
                  React.createElement('th', null, 'Time'),
                  React.createElement('th', null, 'Date'),
                  React.createElement('th', null, '')
                )
              ),
              React.createElement('tbody', null,
                items.map(v =>
                  React.createElement('tr', { key: v.id },
                    React.createElement('td', { style: { fontFamily: 'monospace', fontWeight: 600 } }, v.cert_id),
                    React.createElement('td', null, v.filename?.substring(0, 30) || '—'),
                    React.createElement('td', null,
                      React.createElement('span', { className: `badge ${v.result === 'REAL' ? 'badge-success' : v.result === 'FAKE' ? 'badge-danger' : 'badge-warning'}` },
                        `${v.result === 'REAL' ? '✅' : v.result === 'FAKE' ? '❌' : '⚠️'} ${v.result}`)
                    ),
                    React.createElement('td', null, `${v.confidence_score}%`),
                    React.createElement('td', null, `${v.overall_score}/4`),
                    React.createElement('td', null, `${v.elapsed_seconds}s`),
                    React.createElement('td', null, v.created_at ? new Date(v.created_at).toLocaleDateString() : '—'),
                    React.createElement('td', null,
                      React.createElement('button', { className: 'btn btn-ghost btn-sm', onClick: () => navigate(`/verify/${v.id}`) }, '🔍')
                    )
                  )
                )
              )
            )
          ),
      React.createElement(Pagination, { page, pages, onPageChange: setPage })
    )
  );
}

// ============================================================================
//  VERIFY RESULT PAGE (standalone — accessed from history)
// ============================================================================

function VerifyResultPage() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();
  const location = useLocation();
  const id = location.pathname.split('/').pop();

  useEffect(() => {
    api.get(`/verify/${id}`).then(r => {
      if (!r.ok) throw new Error('Not found');
      return r.json();
    }).then(data => {
      setResult(data);
      setLoading(false);
    }).catch(() => { setLoading(false); addToast('error', 'Verification record not found'); });
  }, [id]);

  return React.createElement(Layout, { breadcrumbs: ['History', 'Verification Detail'] },
    loading
      ? React.createElement(LoadingSkeleton, { rows: 4, type: 'card' })
      : result
        ? React.createElement(VerificationResult, { result })
        : React.createElement(EmptyState, { icon: '🔍', title: 'Record not found' })
  );
}

// ============================================================================
//  PROFILE PAGE
// ============================================================================

function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { addToast } = useToast();
  const [name, setName] = useState(user?.name || '');
  const [institution, setInstitution] = useState(user?.institution || '');
  const [saving, setSaving] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/profile', { name, institution });
      const data = await res.json();
      if (res.ok) {
        updateUser(data);
        addToast('success', 'Profile updated');
      } else {
        addToast('error', 'Update failed', data.detail);
      }
    } catch(e) { addToast('error', 'Network error'); }
    setSaving(false);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPw.length < 6) { addToast('warning', 'Password too short', 'Minimum 6 characters.'); return; }
    setPwSaving(true);
    try {
      const res = await api.put('/profile/password', { current_password: currentPw, new_password: newPw });
      const data = await res.json();
      if (res.ok) {
        addToast('success', 'Password changed');
        setCurrentPw('');
        setNewPw('');
      } else {
        addToast('error', 'Failed', data.detail);
      }
    } catch(e) { addToast('error', 'Network error'); }
    setPwSaving(false);
  };

  return React.createElement(Layout, { breadcrumbs: ['Profile'] },
    React.createElement('div', { className: 'page-header' },
      React.createElement('h1', { className: 'page-title' }, '👤 My Profile'),
      React.createElement('p', { className: 'page-subtitle' }, 'Manage your account settings')
    ),

    React.createElement('div', { className: 'grid grid-2' },
      React.createElement('div', { className: 'card animate-fade-in' },
        React.createElement('h3', { className: 'font-bold text-lg mb-4' }, 'Profile Information'),
        React.createElement('form', { onSubmit: handleSaveProfile },
          React.createElement('div', { className: 'form-group' },
            React.createElement('label', { className: 'form-label' }, 'Full Name'),
            React.createElement('input', { className: 'form-input', value: name, onChange: e => setName(e.target.value), required: true })
          ),
          React.createElement('div', { className: 'form-group' },
            React.createElement('label', { className: 'form-label' }, 'Email'),
            React.createElement('input', { className: 'form-input', value: user?.email || '', disabled: true, style: { opacity: 0.6 } })
          ),
          React.createElement('div', { className: 'form-group' },
            React.createElement('label', { className: 'form-label' }, 'Institution'),
            React.createElement('input', { className: 'form-input', value: institution, onChange: e => setInstitution(e.target.value) })
          ),
          React.createElement('div', { className: 'form-group' },
            React.createElement('label', { className: 'form-label' }, 'Role'),
            React.createElement('input', { className: 'form-input', value: user?.role || '', disabled: true, style: { opacity: 0.6 } })
          ),
          React.createElement('button', { className: 'btn btn-primary', type: 'submit', disabled: saving },
            saving ? React.createElement(Spinner) : 'Save Changes')
        )
      ),
      React.createElement('div', { className: 'card animate-fade-in' },
        React.createElement('h3', { className: 'font-bold text-lg mb-4' }, '🔒 Change Password'),
        React.createElement('form', { onSubmit: handleChangePassword },
          React.createElement('div', { className: 'form-group' },
            React.createElement('label', { className: 'form-label' }, 'Current Password'),
            React.createElement('input', { className: 'form-input', type: 'password', value: currentPw, onChange: e => setCurrentPw(e.target.value), required: true })
          ),
          React.createElement('div', { className: 'form-group' },
            React.createElement('label', { className: 'form-label' }, 'New Password'),
            React.createElement('input', { className: 'form-input', type: 'password', value: newPw, onChange: e => setNewPw(e.target.value), required: true, minLength: 6 })
          ),
          React.createElement('button', { className: 'btn btn-primary', type: 'submit', disabled: pwSaving },
            pwSaving ? React.createElement(Spinner) : 'Update Password')
        )
      )
    )
  );
}

// ============================================================================
//  ADMIN PAGE
// ============================================================================

function AdminPage() {
  const [tab, setTab] = useState('stats');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userPage, setUserPage] = useState(1);
  const [userPages, setUserPages] = useState(1);
  const [auditPage, setAuditPage] = useState(1);
  const [auditPages, setAuditPages] = useState(1);
  const { addToast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    if (tab === 'stats') {
      setLoading(true);
      api.get('/admin/stats').then(r => r.json()).then(data => {
        setStats(data);
        setLoading(false);
      }).catch(() => setLoading(false));
    } else if (tab === 'users') {
      setLoading(true);
      api.get(`/admin/users?page=${userPage}&per_page=15`).then(r => r.json()).then(data => {
        setUsers(data.items || []);
        setUserPages(data.pages || 1);
        setLoading(false);
      }).catch(() => setLoading(false));
    } else if (tab === 'audit') {
      setLoading(true);
      api.get(`/admin/audit-log?page=${auditPage}&per_page=20`).then(r => r.json()).then(data => {
        setAuditLogs(data.items || []);
        setAuditPages(data.pages || 1);
        setLoading(false);
      }).catch(() => setLoading(false));
    }
  }, [tab, userPage, auditPage]);

  const handleRoleChange = async (userId, newRole) => {
    const res = await api.put(`/admin/users/${userId}/role`, { role: newRole });
    if (res.ok) {
      addToast('success', 'Role updated');
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
    } else {
      const data = await res.json();
      addToast('error', 'Failed', data.detail);
    }
  };

  if (user?.role !== 'admin') return React.createElement(Layout, { breadcrumbs: ['Admin'] },
    React.createElement(EmptyState, { icon: '🔒', title: 'Access Denied', message: 'Admin privileges required.' })
  );

  return React.createElement(Layout, { breadcrumbs: ['Admin Panel'] },
    React.createElement('div', { className: 'page-header' },
      React.createElement('h1', { className: 'page-title' }, '⚙️ Admin Panel'),
      React.createElement('p', { className: 'page-subtitle' }, 'System management and oversight')
    ),

    React.createElement('div', { className: 'tab-nav' },
      ['stats', 'users', 'audit'].map(t =>
        React.createElement('button', {
          key: t,
          className: `tab-btn ${tab === t ? 'active' : ''}`,
          onClick: () => setTab(t),
        }, t === 'stats' ? '📊 System Stats' : t === 'users' ? '👥 Users' : '📝 Audit Log')
      )
    ),

    loading ? React.createElement(LoadingSkeleton, { rows: 4, type: 'card' }) :

    tab === 'stats' && stats ? React.createElement(React.Fragment, null,
      React.createElement('div', { className: 'grid grid-4 mb-6' },
        React.createElement(StatCard, { value: stats.total_users, label: 'Total Users', icon: '👥', gradient: 'linear-gradient(135deg,#1e40af,#3b82f6)', delay: 1 }),
        React.createElement(StatCard, { value: stats.total_verifications, label: 'Total Verifications', icon: '📊', gradient: 'linear-gradient(135deg,#1a1f3a,#0f3460)', delay: 2 }),
        React.createElement(StatCard, { value: stats.real_count, label: 'Authentic', icon: '✅', gradient: 'linear-gradient(135deg,#166534,#22c55e)', delay: 3 }),
        React.createElement(StatCard, { value: stats.fake_count, label: 'Fraudulent', icon: '🚨', gradient: 'linear-gradient(135deg,#991b1b,#ef4444)', delay: 4 })
      )
    ) : null,

    tab === 'users' ? React.createElement('div', { className: 'card' },
      React.createElement('div', { className: 'table-wrapper' },
        React.createElement('table', { className: 'table' },
          React.createElement('thead', null,
            React.createElement('tr', null,
              React.createElement('th', null, 'Name'),
              React.createElement('th', null, 'Email'),
              React.createElement('th', null, 'Institution'),
              React.createElement('th', null, 'Role'),
              React.createElement('th', null, 'Verified'),
              React.createElement('th', null, 'Verifications'),
              React.createElement('th', null, 'Actions')
            )
          ),
          React.createElement('tbody', null,
            users.map(u =>
              React.createElement('tr', { key: u.id },
                React.createElement('td', { className: 'font-semibold' }, u.name),
                React.createElement('td', null, u.email),
                React.createElement('td', null, u.institution || '—'),
                React.createElement('td', null,
                  React.createElement('span', { className: `badge ${u.role === 'admin' ? 'badge-info' : 'badge-neutral'}` }, u.role)
                ),
                React.createElement('td', null, u.is_verified ? '✅' : '❌'),
                React.createElement('td', null, u.verification_count || 0),
                React.createElement('td', null,
                  React.createElement('button', {
                    className: 'btn btn-ghost btn-sm',
                    onClick: () => handleRoleChange(u.id, u.role === 'admin' ? 'user' : 'admin'),
                  }, u.role === 'admin' ? '👤 Demote' : '⚙️ Promote')
                )
              )
            )
          )
        )
      ),
      React.createElement(Pagination, { page: userPage, pages: userPages, onPageChange: setUserPage })
    ) : null,

    tab === 'audit' ? React.createElement('div', { className: 'card' },
      React.createElement('div', { className: 'table-wrapper' },
        React.createElement('table', { className: 'table' },
          React.createElement('thead', null,
            React.createElement('tr', null,
              React.createElement('th', null, 'Time'),
              React.createElement('th', null, 'Event'),
              React.createElement('th', null, 'User'),
              React.createElement('th', null, 'Detail')
            )
          ),
          React.createElement('tbody', null,
            auditLogs.map(log =>
              React.createElement('tr', { key: log.id },
                React.createElement('td', { style: { whiteSpace: 'nowrap' } }, log.created_at ? new Date(log.created_at).toLocaleString() : '—'),
                React.createElement('td', null,
                  React.createElement('span', { className: `badge ${log.event_type.includes('FAIL') ? 'badge-danger' : log.event_type === 'VERIFY' ? 'badge-success' : 'badge-info'}` }, log.event_type)
                ),
                React.createElement('td', { className: 'font-semibold' }, log.user_email || '—'),
                React.createElement('td', { className: 'text-sm' }, log.detail)
              )
            )
          )
        )
      ),
      React.createElement(Pagination, { page: auditPage, pages: auditPages, onPageChange: setAuditPage })
    ) : null
  );
}

// ============================================================================
//  ERROR BOUNDARY
// ============================================================================

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false, error: null }; }
  static getDerivedStateFromError(error) { return { hasError: true, error }; }

  render() {
    if (this.state.hasError) {
      return React.createElement('div', { className: 'loading-overlay', style: { minHeight: '100vh' } },
        React.createElement('div', { style: { fontSize: '64px' } }, '⚠️'),
        React.createElement('h2', { className: 'font-bold text-xl' }, 'Something went wrong'),
        React.createElement('p', { className: 'text-secondary' }, this.state.error?.message || 'An unexpected error occurred'),
        React.createElement('button', { className: 'btn btn-primary mt-4', onClick: () => { this.setState({ hasError: false }); window.location.href = '/'; } }, '🏠 Go Home')
      );
    }
    return this.props.children;
  }
}

// ============================================================================
//  APP ROOT
// ============================================================================

function App() {
  return React.createElement(ErrorBoundary, null,
    React.createElement(BrowserRouter, null,
      React.createElement(ThemeProvider, null,
        React.createElement(ToastProvider, null,
          React.createElement(AuthProvider, null,
            React.createElement(ToastContainer),
            React.createElement(Routes, null,
              React.createElement(Route, { path: '/login', element: React.createElement(LoginPage) }),
              React.createElement(Route, { path: '/signup', element: React.createElement(LoginPage) }),
              React.createElement(Route, { path: '/dashboard', element: React.createElement(ProtectedRoute, null, React.createElement(DashboardPage)) }),
              React.createElement(Route, { path: '/upload', element: React.createElement(ProtectedRoute, null, React.createElement(UploadPage)) }),
              React.createElement(Route, { path: '/history', element: React.createElement(ProtectedRoute, null, React.createElement(HistoryPage)) }),
              React.createElement(Route, { path: '/verify/:id', element: React.createElement(ProtectedRoute, null, React.createElement(VerifyResultPage)) }),
              React.createElement(Route, { path: '/profile', element: React.createElement(ProtectedRoute, null, React.createElement(ProfilePage)) }),
              React.createElement(Route, { path: '/admin', element: React.createElement(ProtectedRoute, null, React.createElement(AdminPage)) }),
              React.createElement(Route, { path: '/', element: React.createElement(Navigate, { to: '/dashboard', replace: true }) }),
              React.createElement(Route, { path: '*', element: React.createElement(Navigate, { to: '/dashboard', replace: true }) })
            )
          )
        )
      )
    )
  );
}

// ============================================================================
//  RENDER
// ============================================================================

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(React.createElement(App));

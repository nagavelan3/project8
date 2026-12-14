import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plane, User, Shield, Headphones } from 'lucide-react';
import { login as loginApi } from '../api/authApi';
import { useAuth } from '../context/AuthContext';

const demoAccounts = [
  { label: 'Alice Johnson', role: 'Requester', email: 'alice@demo.com', password: 'demo123', icon: User, color: 'border-blue-200 hover:bg-blue-50 text-blue-700' },
  { label: 'Bob Manager',   role: 'Manager',   email: 'bob@demo.com',   password: 'demo123', icon: Shield, color: 'border-purple-200 hover:bg-purple-50 text-purple-700' },
  { label: 'Carol Support', role: 'Support',   email: 'carol@demo.com', password: 'demo123', icon: Headphones, color: 'border-emerald-200 hover:bg-emerald-50 text-emerald-700' },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e, overrideEmail, overridePassword) => {
    if (e) e.preventDefault();
    const em = overrideEmail || email;
    const pw = overridePassword || password;
    if (!em || !pw) { setError('Please enter email and password.'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await loginApi(em, pw);
      if (res.data.success) {
        login(res.data.data);
        navigate('/dashboard');
      } else {
        setError(res.data.message || 'Login failed.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Server error. Make sure the backend is running on port 5000.');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (account) => {
    setEmail(account.email);
    setPassword(account.password);
    handleLogin(null, account.email, account.password);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex p-4 bg-indigo-600 rounded-2xl shadow-lg mb-4">
            <Plane className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Weather Travel Advisor</h1>
          <p className="text-gray-500 mt-2">Smart travel recommendations powered by real weather data</p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-sm"
              />
            </div>
            {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition-colors"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Demo Accounts */}
          <div className="mt-6">
            <p className="text-xs text-gray-400 text-center mb-3 uppercase tracking-wider">Quick Demo Login</p>
            <div className="space-y-2">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.email}
                  onClick={() => quickLogin(acc)}
                  disabled={loading}
                  className={`w-full flex items-center gap-3 px-4 py-3 border rounded-lg text-sm font-medium transition-colors ${acc.color}`}
                >
                  <acc.icon className="w-4 h-4" />
                  <span className="flex-1 text-left">{acc.label}</span>
                  <span className="text-xs opacity-60">{acc.role}</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-400 text-center mt-3">Password for all accounts: <code className="bg-gray-100 px-1 rounded">demo123</code></p>
          </div>
        </div>
      </div>
    </div>
  );
}

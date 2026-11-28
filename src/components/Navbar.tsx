import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { LogOut, Menu, X } from 'lucide-react';

export function Navbar() {
  const { user, logout, isAdmin } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  const navLinkClass = (path: string) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors hover:underline underline-offset-4 ${
      location.pathname === path ? 'text-blue-700 font-semibold' : 'text-slate-600 hover:text-slate-900'
    }`;

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-40 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-8 h-16">
          {/* Zone 1: Brand wordmark */}
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5 text-slate-900 whitespace-nowrap shrink-0"
          >
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
              D2D
            </div>
            <span className="font-bold text-lg tracking-tight">Data2Dollars</span>
          </Link>

          {/* Zone 2: Concise single-line navigation links */}
          <div className="hidden md:flex items-center gap-6">
            <Link to="/curriculum" className={navLinkClass('/curriculum')}>
              Roadmap
            </Link>
            <Link to="/curriculum/power-bi" className={navLinkClass('/curriculum/power-bi')}>
              Power BI
            </Link>
            <Link to="/resources" className={navLinkClass('/resources')}>
              Resources
            </Link>
            {user && !isAdmin && (
              <>
                <Link to="/dashboard" className={navLinkClass('/dashboard')}>
                  Dashboard
                </Link>
                <Link to="/analyzer" className={navLinkClass('/analyzer')}>
                  AI Analyst
                </Link>
              </>
            )}
            {user && isAdmin && (
              <Link to="/admin" className={navLinkClass('/admin')}>
                Admin Panel
              </Link>
            )}
          </div>

          {/* Zone 3: Primary action / account */}
          <div className="hidden md:flex items-center gap-4 shrink-0">
            {user ? (
              <>
                <span className="text-sm text-slate-600 whitespace-nowrap truncate max-w-[160px]">
                  {user.name}
                </span>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-slate-600 hover:text-slate-900 px-3 py-2 whitespace-nowrap shrink-0"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Start Free
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          <Link
            to="/curriculum"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Roadmap (24 Weeks)
          </Link>
          <Link
            to="/curriculum/power-bi"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Power BI Masterclass
          </Link>
          <Link
            to="/resources"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Resources
          </Link>

          {user ? (
            <>
              {isAdmin ? (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2.5 rounded-lg text-sm font-medium text-blue-700 hover:bg-blue-50"
                >
                  Admin Panel
                </Link>
              ) : (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2.5 rounded-lg text-sm font-medium text-blue-700 hover:bg-blue-50"
                  >
                    My Dashboard
                  </Link>
                  <Link
                    to="/analyzer"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2.5 rounded-lg text-sm font-medium text-purple-700 hover:bg-purple-50"
                  >
                    AI Analyst
                  </Link>
                </>
              )}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between px-3">
                <span className="text-sm text-slate-500">{user.name}</span>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-600 py-2"
                >
                  <LogOut className="w-4 h-4" />
                  Sign out
                </button>
              </div>
            </>
          ) : (
            <div className="pt-2 border-t border-slate-100 flex items-center gap-3 px-3">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700"
              >
                Log in
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold"
              >
                Start Free
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}

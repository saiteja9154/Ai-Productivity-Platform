import { SynvoraMark } from './SynvoraMark';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../hooks/useTheme';
import { Button } from './ui/Button';
import {
  Sparkles,
  LogOut,
  LayoutDashboard,
  LogIn,
  UserPlus,
  Menu,
  X,
  Sun,
  Moon,
  ArrowRight
} from 'lucide-react';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <header className="border-b border-border backdrop-blur-md bg-background/85 sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        {/* Brand */}
        <Link to="/" onClick={closeMenu} className="flex items-center gap-2.5 group">
          <div className="h-8 w-8 rounded-lg flex items-center justify-center shadow-sm">
            <SynvoraMark className="h-8 w-8" />
          </div>
          <span className="font-semibold text-sm tracking-tight text-foreground">
            Synvora
          </span>
        </Link>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            className="h-8 w-8 rounded-lg border border-border bg-card hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {isAuthenticated ? (
            <>
              <Link to="/dashboard">
                <Button size="sm" className="text-xs">
                  <LayoutDashboard className="h-3.5 w-3.5 mr-1.5" />
                  Open Workspace
                  <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                </Button>
              </Link>
              <Link to="/settings">
                <Button variant="outline" size="sm" className="text-xs">
                  {user?.name || 'Account'}
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-xs text-muted-foreground hover:text-rose-500"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm" className="text-xs">
                  <LogIn className="h-3.5 w-3.5 mr-1.5" />
                  Sign In
                </Button>
              </Link>
              <Link to="/signup">
                <Button size="sm" className="text-xs">
                  <UserPlus className="h-3.5 w-3.5 mr-1.5" />
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Actions */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="h-8 w-8 rounded-lg border border-border bg-card flex items-center justify-center text-muted-foreground"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="p-2 rounded-lg border border-border bg-card text-foreground"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border bg-background px-4 py-4 space-y-2">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" onClick={closeMenu} className="block">
                <Button className="w-full justify-center text-xs">
                  <LayoutDashboard className="h-3.5 w-3.5 mr-1.5" />
                  Open Workspace
                </Button>
              </Link>
              <Link to="/settings" onClick={closeMenu} className="block">
                <Button variant="outline" className="w-full justify-center text-xs">
                  Settings ({user?.name || 'Account'})
                </Button>
              </Link>
              <Button variant="ghost" onClick={handleLogout} className="w-full justify-center text-xs text-rose-500">
                <LogOut className="h-3.5 w-3.5 mr-1.5" />
                Sign Out
              </Button>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link to="/login" onClick={closeMenu}>
                <Button variant="outline" size="sm" className="w-full text-xs">
                  Sign In
                </Button>
              </Link>
              <Link to="/signup" onClick={closeMenu}>
                <Button size="sm" className="w-full text-xs">
                  Get Started
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

export default Navbar;


import { SynvoraMark } from '../components/SynvoraMark';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../hooks/useTheme';
import { getDocuments, getTasks, getAuditLogs } from '../services/api';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Dialog, DialogContent } from '../components/ui/Dialog';
import {
  LayoutDashboard,
  FileText,
  CheckSquare,
  Bot,
  GitFork,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Search,
  Bell,
  Sun,
  Moon,
  LogOut,
  User as UserIcon,
  ChevronDown,
  Sparkles,
  Clock,
  ArrowRight,
  ChevronRight,
  AlertTriangle
} from 'lucide-react';

const NAV_ITEMS = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Documents', path: '/documents', icon: FileText },
  { name: 'Tasks', path: '/tasks', icon: CheckSquare },
  { name: 'AI Studio', path: '/ai', icon: Bot },
  { name: 'Workflows', path: '/workflows', icon: GitFork },
  { name: 'Settings', path: '/settings', icon: Settings }
];

const ROUTE_META = {
  '/dashboard': { title: 'Dashboard', section: 'Workspace' },
  '/documents': { title: 'Documents', section: 'Workspace' },
  '/tasks': { title: 'Tasks', section: 'Workspace' },
  '/ai': { title: 'AI Studio', section: 'Intelligence' },
  '/workflows': { title: 'Workflows', section: 'Automation' },
  '/settings': { title: 'Settings', section: 'Account' },
  '/profile': { title: 'Settings', section: 'Account' }
};

function SidebarBody({
  mobile = false,
  sidebarCollapsed,
  onToggleSidebar,
  onCloseMobile,
  user,
  initials,
  onLogout,
  isNavActive
}) {
  return (
    <div className="flex flex-col h-full bg-card border-r border-border">
      {/* Workspace Brand */}
      <div className={`h-14 px-3 flex items-center border-b border-border ${!mobile && sidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
        <Link
          to="/dashboard"
          onClick={() => mobile && onCloseMobile()}
          className="flex items-center gap-2.5 min-w-0"
        >
          <div className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0 shadow-sm">
            <SynvoraMark className="h-8 w-8" />
          </div>
          {(mobile || !sidebarCollapsed) && (
            <div className="min-w-0">
              <div className="text-sm font-semibold text-foreground truncate leading-tight">
                Synvora
              </div>
              <div className="text-[11px] text-muted-foreground truncate">
                Workspace
              </div>
            </div>
          )}
        </Link>

        {mobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          !sidebarCollapsed && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {/* Expand button when collapsed on desktop */}
      {!mobile && sidebarCollapsed && (
        <div className="px-2 pt-2 flex justify-center">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => mobile && onCloseMobile()}
              title={!mobile && sidebarCollapsed ? item.name : undefined}
              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                !mobile && sidebarCollapsed ? 'justify-center' : ''
              } ${
                active
                  ? 'bg-primary/10 text-primary border border-primary/20'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/70 border border-transparent'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-primary' : ''}`} />
              {(mobile || !sidebarCollapsed) && <span className="truncate">{item.name}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom User Section */}
      <div className="p-2.5 border-t border-border">
        <div className={`flex items-center gap-2.5 rounded-lg p-2 bg-muted/40 border border-border/60 ${!mobile && sidebarCollapsed ? 'justify-center' : ''}`}>
          <Link
            to="/settings"
            onClick={() => mobile && onCloseMobile()}
            className="h-8 w-8 rounded-full bg-primary/15 border border-primary/25 text-primary text-xs font-semibold flex items-center justify-center shrink-0"
            title={user?.name || 'Settings'}
          >
            {initials}
          </Link>
          {(mobile || !sidebarCollapsed) && (
            <>
              <Link
                to="/settings"
                onClick={() => mobile && onCloseMobile()}
                className="min-w-0 flex-1"
              >
                <div className="text-xs font-semibold text-foreground truncate">
                  {user?.name || 'Workspace User'}
                </div>
                <div className="text-[11px] text-muted-foreground truncate">
                  {user?.email || 'Member'}
                </div>
              </Link>
              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                aria-label="Sign out"
                className="p-1.5 rounded-md text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('ai_productivity_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  // Topbar Popovers & Global Search
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchDocs, setSearchDocs] = useState([]);
  const [searchTasks, setSearchTasks] = useState([]);
  const searchInputRef = useRef(null);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef(null);

  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);

  const currentMeta = ROUTE_META[location.pathname] || { title: 'Workspace', section: 'Platform' };

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('ai_productivity_sidebar_collapsed', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Keyboard shortcut Ctrl/Cmd + K for Global Search
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Close popovers on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search input when modal opens & load fresh searchable items
  useEffect(() => {
    if (!searchOpen) return;
    setTimeout(() => searchInputRef.current?.focus(), 20);
    let cancelled = false;
    Promise.allSettled([getDocuments({ limit: 50 }), getTasks({ limit: 50 })])
      .then(([docsRes, tasksRes]) => {
        if (cancelled) return;
        setSearchDocs(docsRes.status === 'fulfilled' ? docsRes.value.data || [] : []);
        setSearchTasks(tasksRes.status === 'fulfilled' ? tasksRes.value.data || [] : []);
      })
      .finally(() => {
        if (!cancelled) setSearchLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [searchOpen]);

  // Build notification items from API responses
  const fetchNotificationsData = useCallback(async () => {
    let prefs = { overdueAlerts: true, activityFeed: true };
    try {
      const raw = localStorage.getItem('ai_productivity_notif_prefs');
      if (raw) prefs = { ...prefs, ...JSON.parse(raw) };
    } catch {
      // ignore
    }

    const [tasksRes, auditRes] = await Promise.allSettled([
      prefs.overdueAlerts ? getTasks({ limit: 50 }) : Promise.resolve({ data: [] }),
      prefs.activityFeed ? getAuditLogs({ limit: 8 }) : Promise.resolve({ data: [] })
    ]);

    const items = [];
    const now = new Date();

    if (prefs.overdueAlerts && tasksRes.status === 'fulfilled') {
      const taskList = tasksRes.value.data || [];
      const overdue = taskList.filter((t) => {
        const d = t.dueDate || t.deadline;
        return d && t.status !== 'completed' && t.status !== 'COMPLETED' && new Date(d) < now;
      });
      overdue.slice(0, 4).forEach((t) => {
        items.push({
          id: `overdue-${t._id}`,
          type: 'overdue',
          title: `Overdue: ${t.title}`,
          subtitle: `Due ${new Date(t.dueDate || t.deadline).toLocaleDateString()}`,
          path: '/tasks'
        });
      });
    }

    if (prefs.activityFeed && auditRes.status === 'fulfilled') {
      const logs = auditRes.value.data || [];
      logs.slice(0, 5).forEach((log) => {
        items.push({
          id: `audit-${log._id}`,
          type: 'activity',
          title: (log.action || 'ACTIVITY').replaceAll('_', ' ').toLowerCase(),
          subtitle: `${log.details?.title || log.details?.name || log.entityType} • ${new Date(log.createdAt).toLocaleString()}`,
          path: log.entityType === 'Document' ? '/documents' : log.entityType === 'Task' ? '/tasks' : '/dashboard'
        });
      });
    }

    const overdueCount = items.filter((i) => i.type === 'overdue').length;
    return {
      items,
      unreadCount: overdueCount > 0 ? overdueCount : Math.min(items.length, 3)
    };
  }, []);

  const loadNotifications = useCallback(async () => {
    setNotifLoading(true);
    try {
      const res = await fetchNotificationsData();
      setNotifications(res.items);
      setUnreadCount(res.unreadCount);
    } catch {
      // keep silent on header background check
    } finally {
      setNotifLoading(false);
    }
  }, [fetchNotificationsData]);

  useEffect(() => {
    let active = true;
    fetchNotificationsData()
      .then((res) => {
        if (!active) return;
        setNotifications(res.items);
        setUnreadCount(res.unreadCount);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [fetchNotificationsData, location.pathname]);

  const handleLogout = () => {
    setAccountOpen(false);
    logout();
    navigate('/login');
  };

  const normalizedQ = searchQuery.trim().toLowerCase();
  const matchedPages = NAV_ITEMS.filter((item) =>
    !normalizedQ || item.name.toLowerCase().includes(normalizedQ)
  );
  const matchedDocs = searchDocs
    .filter((doc) =>
      !normalizedQ
        ? true
        : doc.title?.toLowerCase().includes(normalizedQ) ||
          doc.description?.toLowerCase().includes(normalizedQ)
    )
    .slice(0, 5);
  const matchedTasks = searchTasks
    .filter((task) =>
      !normalizedQ
        ? true
        : task.title?.toLowerCase().includes(normalizedQ) ||
          task.description?.toLowerCase().includes(normalizedQ)
    )
    .slice(0, 5);

  const initials = (user?.name || 'U')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const isNavActive = (path) => {
    if (path === '/settings') {
      return location.pathname === '/settings' || location.pathname === '/profile';
    }
    return location.pathname === path;
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden md:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          sidebarCollapsed ? 'w-16' : 'w-60'
        }`}
      >
        <SidebarBody
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={toggleSidebar}
          onCloseMobile={() => setMobileOpen(false)}
          user={user}
          initials={initials}
          onLogout={handleLogout}
          isNavActive={isNavActive}
        />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10 shadow-2xl">
            <SidebarBody
              mobile
              sidebarCollapsed={sidebarCollapsed}
              onToggleSidebar={toggleSidebar}
              onCloseMobile={() => setMobileOpen(false)}
              user={user}
              initials={initials}
              onLogout={handleLogout}
              isNavActive={isNavActive}
            />
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-14 sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3">
          {/* Left: Mobile Menu + Breadcrumb / Page Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-1.5 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5 text-sm min-w-0">
              <span className="hidden sm:inline text-muted-foreground text-xs">{currentMeta.section}</span>
              <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-muted-foreground/60" />
              <h1 className="font-semibold text-foreground truncate">{currentMeta.title}</h1>
            </div>
          </div>

          {/* Right: Global Search, Notifications, Theme Toggle, User Menu */}
          <div className="flex items-center gap-2">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 h-8 px-2.5 sm:px-3 rounded-lg border border-border bg-card hover:bg-muted/60 text-xs text-muted-foreground transition-colors"
              aria-label="Global search"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search documents & tasks...</span>
              <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono rounded bg-muted text-muted-foreground border border-border">
                Ctrl K
              </kbd>
            </button>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  if (!notifOpen) loadNotifications();
                }}
                className="relative h-8 w-8 rounded-lg border border-border bg-card hover:bg-muted/60 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Notifications"
                title="Notifications & Activity"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-semibold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border bg-popover text-popover-foreground shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                    <span className="text-xs font-semibold">Notifications & Activity</span>
                    <button
                      type="button"
                      onClick={() => setUnreadCount(0)}
                      className="text-[11px] text-primary hover:underline"
                    >
                      Mark read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-border">
                    {notifLoading ? (
                      <div className="p-4 text-xs text-muted-foreground text-center">Loading updates...</div>
                    ) : notifications.length === 0 ? (
                      <div className="p-6 text-xs text-muted-foreground text-center">
                        No recent alerts or workspace activity yet.
                      </div>
                    ) : (
                      notifications.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate(item.path);
                          }}
                          className="w-full text-left px-4 py-2.5 hover:bg-muted/50 transition-colors flex items-start gap-2.5"
                        >
                          <div className={`mt-0.5 h-6 w-6 rounded-md flex items-center justify-center shrink-0 ${
                            item.type === 'overdue'
                              ? 'bg-rose-500/10 text-rose-500'
                              : 'bg-primary/10 text-primary'
                          }`}>
                            {item.type === 'overdue' ? <AlertTriangle className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-foreground capitalize truncate">{item.title}</p>
                            <p className="text-[11px] text-muted-foreground truncate mt-0.5">{item.subtitle}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                  <div className="px-4 py-2 border-t border-border bg-muted/30 flex justify-between items-center">
                    <Link
                      to="/settings"
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      Notification preferences
                    </Link>
                    <Link
                      to="/dashboard"
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] text-primary hover:underline"
                    >
                      Dashboard
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="h-8 w-8 rounded-lg border border-border bg-card hover:bg-muted/60 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* User Account Menu */}
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((prev) => !prev)}
                className="flex items-center gap-2 h-8 pl-1.5 pr-2 rounded-lg border border-border bg-card hover:bg-muted/60 transition-colors"
                aria-label="Account menu"
              >
                <span className="h-5 w-5 rounded-full bg-primary/15 text-primary text-[10px] font-semibold flex items-center justify-center">
                  {initials}
                </span>
                <span className="hidden sm:inline text-xs font-medium text-foreground max-w-[110px] truncate">
                  {user?.name || 'Account'}
                </span>
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              </button>

              {accountOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-popover text-popover-foreground shadow-xl z-50 overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-border">
                    <div className="text-xs font-semibold text-foreground truncate">{user?.name || 'User'}</div>
                    <div className="text-[11px] text-muted-foreground truncate">{user?.email}</div>
                    <Badge variant="secondary" className="mt-1.5 text-[10px] capitalize">
                      {user?.role || 'user'}
                    </Badge>
                  </div>
                  <div className="p-1.5 space-y-0.5">
                    <Link
                      to="/settings"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs text-foreground hover:bg-muted transition-colors"
                    >
                      <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
                      Profile & Settings
                    </Link>
                    <Link
                      to="/"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs text-foreground hover:bg-muted transition-colors"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
                      Public Home
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs text-rose-500 hover:bg-rose-500/10 transition-colors"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Workspace Page Body */}
        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>

      {/* Global Search Dialog */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="max-w-xl p-0">
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search documents, tasks, or jump to a section..."
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            {searchQuery && (
              <Button variant="ghost" size="sm" onClick={() => setSearchQuery('')} className="h-6 px-2 text-xs">
                Clear
              </Button>
            )}
          </div>

          <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
            {/* Quick Navigation */}
            {matchedPages.length > 0 && (
              <div>
                <div className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Navigate
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                  {matchedPages.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(item.path);
                        }}
                        className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-foreground hover:bg-muted transition-colors text-left"
                      >
                        <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span className="truncate">{item.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Documents Results */}
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground flex justify-between">
                <span>Documents</span>
                {searchLoading && <span>Searching...</span>}
              </div>
              {matchedDocs.length === 0 ? (
                <p className="px-2 py-2 text-xs text-muted-foreground">No matching documents.</p>
              ) : (
                <div className="space-y-1">
                  {matchedDocs.map((doc) => (
                    <button
                      key={doc._id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(`/documents?q=${encodeURIComponent(doc.title)}`);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-muted transition-colors text-left"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                        <span className="text-xs font-medium text-foreground truncate">{doc.title}</span>
                      </div>
                      <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Tasks Results */}
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Tasks
              </div>
              {matchedTasks.length === 0 ? (
                <p className="px-2 py-2 text-xs text-muted-foreground">No matching tasks.</p>
              ) : (
                <div className="space-y-1">
                  {matchedTasks.map((task) => (
                    <button
                      key={task._id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(`/tasks?q=${encodeURIComponent(task.title)}`);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-muted transition-colors text-left"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <CheckSquare className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        <span className="text-xs font-medium text-foreground truncate">{task.title}</span>
                      </div>
                      <Badge variant="outline" className="text-[10px] capitalize shrink-0">
                        {task.status}
                      </Badge>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AppLayout;


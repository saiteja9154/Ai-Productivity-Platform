import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../hooks/useTheme';
import authService from '../services/authService';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { toast } from 'sonner';
import {
  User as UserIcon,
  Mail,
  ShieldCheck,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  RefreshCw,
  Sun,
  Moon,
  Bell,
  LogOut,
  KeyRound
} from 'lucide-react';

const NOTIF_PREFS_KEY = 'ai_productivity_notif_prefs';

function loadNotifPrefs() {
  try {
    const raw = localStorage.getItem(NOTIF_PREFS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return { overdueAlerts: true, activityFeed: true };
}

export function Profile() {
  const { user, updateUser, refreshProfile, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [name, setName] = useState(() => user?.name || '');
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [notifPrefs, setNotifPrefs] = useState(loadNotifPrefs);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);

    if (!name.trim()) {
      setErrorMessage('Name cannot be empty.');
      return;
    }

    setLoading(true);

    try {
      const updatedData = await authService.updateProfile({
        name: name.trim()
      });

      updateUser(updatedData);
      setSuccessMessage('Profile updated successfully.');
      toast.success('Profile updated');
    } catch (err) {
      setErrorMessage(err.message || 'Failed to update profile.');
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    try {
      const fresh = await refreshProfile();
      if (fresh?.name) setName(fresh.name);
      setSuccessMessage('Profile synced from server.');
      toast.success('Profile synced');
    } catch (err) {
      setErrorMessage(err.message || 'Failed to sync profile.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleToggleNotifPref = (key) => {
    setNotifPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      toast.success('Notification preference saved');
      return next;
    });
  };

  const handleSignOut = () => {
    logout();
    navigate('/login');
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Settings</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Manage your profile, workspace appearance, notifications, and session
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="text-xs self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          {isRefreshing ? 'Syncing...' : 'Sync Profile'}
        </Button>
      </div>

      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs flex items-center gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Account Overview */}
        <Card className="h-fit">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary text-base font-bold">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="min-w-0">
                <CardTitle className="truncate">{user?.name || 'User'}</CardTitle>
                <Badge variant={user?.role === 'admin' ? 'success' : 'secondary'} className="text-[10px] mt-1 capitalize">
                  {user?.role || 'user'}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3.5 text-xs">
            <div className="space-y-1">
              <span className="text-muted-foreground flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                Email Address
              </span>
              <p className="font-mono text-foreground break-all">{user?.email || '—'}</p>
            </div>

            <div className="space-y-1">
              <span className="text-muted-foreground flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                Role
              </span>
              <p className="capitalize font-medium text-foreground">{user?.role || 'user'}</p>
            </div>

            <div className="space-y-1">
              <span className="text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                Member Since
              </span>
              <p className="text-foreground">{formatDate(user?.createdAt)}</p>
            </div>

            <div className="pt-3 border-t border-border">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSignOut}
                className="w-full text-xs text-rose-500 hover:bg-rose-500/10"
              >
                <LogOut className="h-3.5 w-3.5 mr-1.5" />
                Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Right Column: Profile Form, Theme, Notifications, Security */}
        <div className="lg:col-span-2 space-y-6">
          {/* Profile Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription className="text-xs">
                Update your display name across documents, tasks, and activity logs
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdate} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground block">Full Name</label>
                  <div className="relative">
                    <UserIcon className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground block">Email Address</label>
                  <Input type="email" disabled value={user?.email || ''} />
                  <p className="text-[11px] text-muted-foreground">
                    Primary account email is managed by workspace authentication.
                  </p>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" size="sm" disabled={loading} className="text-xs">
                    {loading ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-3.5 w-3.5 mr-1.5" />
                        Save Changes
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Theme Preferences */}
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription className="text-xs">
                Choose your preferred interface theme
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`p-3.5 rounded-xl border text-left transition-colors flex items-center gap-3 ${
                    theme === 'light'
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-background hover:bg-muted/50 text-muted-foreground'
                  }`}
                >
                  <div className="h-8 w-8 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                    <Sun className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-foreground">Light</div>
                    <div className="text-[11px] text-muted-foreground">Clean daylight interface</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`p-3.5 rounded-xl border text-left transition-colors flex items-center gap-3 ${
                    theme === 'dark'
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-background hover:bg-muted/50 text-muted-foreground'
                  }`}
                >
                  <div className="h-8 w-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                    <Moon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-foreground">Dark</div>
                    <div className="text-[11px] text-muted-foreground">Low-glare dark workspace</div>
                  </div>
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Notification Preferences */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" />
                Notifications
              </CardTitle>
              <CardDescription className="text-xs">
                Configure which workspace updates appear in your top bar notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <label className="flex items-center justify-between gap-4 p-3 rounded-lg border border-border bg-muted/20 cursor-pointer">
                <div>
                  <div className="text-xs font-medium text-foreground">Overdue task alerts</div>
                  <div className="text-[11px] text-muted-foreground">
                    Highlight tasks past their deadline in the notification popover
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={notifPrefs.overdueAlerts}
                  onChange={() => handleToggleNotifPref('overdueAlerts')}
                  className="h-4 w-4 accent-primary"
                />
              </label>

              <label className="flex items-center justify-between gap-4 p-3 rounded-lg border border-border bg-muted/20 cursor-pointer">
                <div>
                  <div className="text-xs font-medium text-foreground">Workspace activity feed</div>
                  <div className="text-[11px] text-muted-foreground">
                    Include recent document, task, and workflow updates from audit logs
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={notifPrefs.activityFeed}
                  onChange={() => handleToggleNotifPref('activityFeed')}
                  className="h-4 w-4 accent-primary"
                />
              </label>
            </CardContent>
          </Card>

          {/* Account Security */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-emerald-500" />
                Session &amp; Security
              </CardTitle>
              <CardDescription className="text-xs">
                Authentication status for your current browser session
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs space-y-2">
              <div className="flex items-center justify-between py-1.5 border-b border-border">
                <span className="text-muted-foreground">Authentication</span>
                <Badge variant="success" className="text-[10px]">JWT Bearer Active</Badge>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-muted-foreground">User Identifier</span>
                <span className="font-mono text-[11px] text-muted-foreground">{user?.userId || user?._id || '—'}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default Profile;

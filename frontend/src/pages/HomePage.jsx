import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { checkApiHealth } from '../services/api';
import {
  FileText,
  CheckSquare,
  Bot,
  GitFork,
  ArrowRight,
  LayoutDashboard,
  LogIn,
  UserPlus,
  ShieldCheck,
  Search,
  Upload,
  Kanban
} from 'lucide-react';

const CAPABILITIES = [
  {
    title: 'Documents & Knowledge Base',
    description: 'Write markdown notes, upload project files up to 10MB, preview contents, and share across your workspace.',
    icon: FileText,
    highlights: ['Grid & list views', 'Instant search & filters', 'Secure file downloads']
  },
  {
    title: 'Tasks & Kanban Board',
    description: 'Plan sprints with To-Do, In Progress, and Completed columns, drag-and-drop transitions, and deadline tracking.',
    icon: Kanban,
    highlights: ['Priority & overdue alerts', 'Assignee management', 'Board & list views']
  },
  {
    title: 'Local AI Studio',
    description: 'Summarize documents, parse meeting notes into actionable tasks, and draft updates locally without external keys.',
    icon: Bot,
    highlights: ['Document summarization', 'Task extraction', 'Template generation']
  },
  {
    title: 'Workflow Automation',
    description: 'Automate recurring operational steps with manual, event-driven, and scheduled workflow triggers.',
    icon: GitFork,
    highlights: ['Ordered execution steps', 'Event triggers', 'Execution audit history']
  }
];

export function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const [apiOnline, setApiOnline] = useState(null);

  useEffect(() => {
    let mounted = true;
    checkApiHealth()
      .then((res) => {
        if (mounted) setApiOnline(Boolean(res.success));
      })
      .catch(() => {
        if (mounted) setApiOnline(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="flex-1 flex flex-col justify-between">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 w-full space-y-16">
        {/* Hero */}
        <section className="max-w-3xl mx-auto text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            <span>Unified Productivity Workspace</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground leading-tight">
            Focused execution for documents, tasks, and workflows
          </h1>

          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Bring your team’s documentation, sprint tasks, automated pipelines, and local productivity tools into one clean, keyboard-friendly workspace.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            {isAuthenticated ? (
              <>
                <Link to="/dashboard">
                  <Button size="lg" className="text-sm px-6">
                    <LayoutDashboard className="h-4 w-4 mr-2" />
                    Open Workspace
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </Link>
                <Link to="/documents">
                  <Button variant="outline" size="lg" className="text-sm">
                    <FileText className="h-4 w-4 mr-2" />
                    Documents
                  </Button>
                </Link>
                <Link to="/tasks">
                  <Button variant="outline" size="lg" className="text-sm">
                    <CheckSquare className="h-4 w-4 mr-2" />
                    Tasks
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link to="/signup">
                  <Button size="lg" className="text-sm px-6">
                    <UserPlus className="h-4 w-4 mr-2" />
                    Get Started
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="outline" size="lg" className="text-sm px-6">
                    <LogIn className="h-4 w-4 mr-2" />
                    Sign In
                  </Button>
                </Link>
              </>
            )}
          </div>

          {isAuthenticated && user?.name && (
            <p className="text-xs text-muted-foreground">
              Signed in as <span className="font-medium text-foreground">{user.name}</span>
            </p>
          )}
        </section>

        {/* Core Product Capabilities */}
        <section className="space-y-6">
          <div className="text-center space-y-1">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
              Everything your team needs to ship
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Built for speed and clarity, backed by persistent storage and role-aware authentication.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <Card key={cap.title} className="hover:border-primary/40 transition-colors">
                  <CardHeader className="pb-3">
                    <div className="h-9 w-9 rounded-lg bg-primary/10 border border-primary/20 text-primary flex items-center justify-center mb-2">
                      <Icon className="h-4 w-4" />
                    </div>
                    <CardTitle>{cap.title}</CardTitle>
                    <CardDescription className="text-xs leading-relaxed">
                      {cap.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {cap.highlights.map((item) => (
                        <span
                          key={item}
                          className="text-[11px] px-2.5 py-1 rounded-md bg-muted text-muted-foreground border border-border"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Compact Workflow Strip */}
        <section className="rounded-xl border border-border bg-card p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-foreground">
              {isAuthenticated ? 'Ready to continue in your workspace?' : 'Start organizing your workspace today'}
            </h3>
            <p className="text-xs text-muted-foreground">
              Search across documents and tasks, track overdue priorities, and manage team deliverables from one place.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-muted-foreground mr-2">
              <Search className="h-3.5 w-3.5" />
              <Upload className="h-3.5 w-3.5" />
              <CheckSquare className="h-3.5 w-3.5" />
            </span>
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button size="sm" className="text-xs">
                  Go to Dashboard
                  <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                </Button>
              </Link>
            ) : (
              <Link to="/signup">
                <Button size="sm" className="text-xs">
                  Create Free Account
                  <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                </Button>
              </Link>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card/40 py-5 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>AI Productivity Platform © {new Date().getFullYear()}</span>
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                apiOnline === true
                  ? 'bg-emerald-500'
                  : apiOnline === false
                  ? 'bg-rose-500'
                  : 'bg-muted-foreground/50'
              }`}
            />
            <span>
              {apiOnline === true
                ? 'API Service Online'
                : apiOnline === false
                ? 'API Service Unreachable'
                : 'Checking service status...'}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default HomePage;

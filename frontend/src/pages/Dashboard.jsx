import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/Dialog';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Select } from '../components/ui/Select';
import { getDashboardSummary, createDocument, createTask } from '../services/api';
import { toast } from 'sonner';
import {
  FileText,
  CheckSquare,
  ArrowRight,
  RefreshCw,
  Clock,
  AlertCircle,
  AlertTriangle,
  CircleDashed,
  CheckCircle2,
  Plus,
  Calendar,
  Activity,
  Bot,
  Loader2
} from 'lucide-react';

export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState({
    documents: [],
    documentsError: null,
    tasks: [],
    tasksError: null,
    taskMetrics: null,
    workflows: [],
    auditLogs: []
  });

  // Quick Create Document Modal
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docDesc, setDocDesc] = useState('');
  const [docContent, setDocContent] = useState('');
  const [savingDoc, setSavingDoc] = useState(false);

  // Quick Create Task Modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState('medium');
  const [taskDeadline, setTaskDeadline] = useState('');
  const [savingTask, setSavingTask] = useState(false);

  const fetchSummary = useCallback(async () => {
    const summary = await getDashboardSummary();
    setData(summary);
  }, []);

  useEffect(() => {
    let active = true;
    getDashboardSummary()
      .then((summary) => {
        if (active) setData(summary);
      })
      .catch((err) => {
        console.error('Failed to load dashboard summary:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchSummary();
    } finally {
      setRefreshing(false);
    }
  };

  const handleQuickCreateDoc = async (e) => {
    e.preventDefault();
    if (!docTitle.trim()) {
      toast.error('Document title is required');
      return;
    }
    setSavingDoc(true);
    try {
      await createDocument({
        title: docTitle.trim(),
        description: docDesc.trim(),
        content: docContent,
        documentType: 'TEXT'
      });
      toast.success('Document created');
      setDocModalOpen(false);
      setDocTitle('');
      setDocDesc('');
      setDocContent('');
      await fetchSummary();
    } catch (err) {
      toast.error(err.message || 'Failed to create document');
    } finally {
      setSavingDoc(false);
    }
  };

  const handleQuickCreateTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) {
      toast.error('Task title is required');
      return;
    }
    setSavingTask(true);
    try {
      await createTask({
        title: taskTitle.trim(),
        description: taskDesc.trim(),
        priority: taskPriority,
        status: 'todo',
        dueDate: taskDeadline ? new Date(taskDeadline) : undefined,
        deadline: taskDeadline ? new Date(taskDeadline) : undefined
      });
      toast.success('Task created');
      setTaskModalOpen(false);
      setTaskTitle('');
      setTaskDesc('');
      setTaskPriority('medium');
      setTaskDeadline('');
      await fetchSummary();
    } catch (err) {
      toast.error(err.message || 'Failed to create task');
    } finally {
      setSavingTask(false);
    }
  };

  const now = new Date();

  const totalDocuments = data.documents.length;
  const totalTasks = data.taskMetrics?.total ?? data.tasks.length;
  const pendingTasks = data.taskMetrics?.todo ?? data.tasks.filter((t) => ['todo', 'pending', 'TODO'].includes(t.status)).length;
  const inProgressTasks = data.taskMetrics?.inProgress ?? data.tasks.filter((t) => ['in-progress', 'IN_PROGRESS'].includes(t.status)).length;
  const completedTasks = data.taskMetrics?.completed ?? data.tasks.filter((t) => ['completed', 'COMPLETED'].includes(t.status)).length;
  const overdueTasks = data.taskMetrics?.overdue ?? data.tasks.filter((t) => {
    const raw = t.dueDate || t.deadline;
    return raw && !['completed', 'COMPLETED'].includes(t.status) && new Date(raw) < now;
  }).length;

  const recentDocuments = [...data.documents]
    .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
    .slice(0, 5);

  const upcomingDeadlines = [...data.tasks]
    .filter((t) => (t.dueDate || t.deadline) && !['completed', 'COMPLETED'].includes(t.status))
    .sort((a, b) => new Date(a.dueDate || a.deadline) - new Date(b.dueDate || b.deadline))
    .slice(0, 5);

  const recentActivity = data.auditLogs.length > 0
    ? data.auditLogs
        .filter((log) => ['Task', 'Document', 'Workflow'].includes(log.entityType))
        .slice(0, 6)
    : [...data.tasks]
        .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
        .slice(0, 6)
        .map((t) => ({
          _id: t._id,
          action: t.status === 'completed' ? 'TASK_COMPLETED' : 'TASK_UPDATED',
          entityType: 'Task',
          details: { title: t.title, status: t.status },
          createdAt: t.updatedAt || t.createdAt
        }));

  const metricCards = [
    {
      label: 'Total Documents',
      value: totalDocuments,
      icon: FileText,
      tone: 'text-blue-500 bg-blue-500/10',
      to: '/documents'
    },
    {
      label: 'Total Tasks',
      value: totalTasks,
      icon: CheckSquare,
      tone: 'text-primary bg-primary/10',
      to: '/tasks'
    },
    {
      label: 'Pending',
      value: pendingTasks,
      icon: CircleDashed,
      tone: 'text-amber-500 bg-amber-500/10',
      to: '/tasks'
    },
    {
      label: 'In Progress',
      value: inProgressTasks,
      icon: RefreshCw,
      tone: 'text-sky-500 bg-sky-500/10',
      to: '/tasks'
    },
    {
      label: 'Completed',
      value: completedTasks,
      icon: CheckCircle2,
      tone: 'text-emerald-500 bg-emerald-500/10',
      to: '/tasks'
    },
    {
      label: 'Overdue',
      value: overdueTasks,
      icon: AlertTriangle,
      tone: overdueTasks > 0 ? 'text-rose-500 bg-rose-500/10' : 'text-muted-foreground bg-muted',
      highlight: overdueTasks > 0,
      to: '/tasks'
    }
  ];

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header & Quick Actions */}
      <div className="sv-dashboard-heading flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="sv-eyebrow mb-2">WORKSPACE OVERVIEW</div><h2 className="text-3xl font-bold tracking-tight text-foreground">
            {getGreeting()}, {user?.name?.split(' ')[0] || 'there'}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Your workspace at a glance. Track progress, upcoming deadlines, and recent activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDocModalOpen(true)}
            className="text-xs"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            New Document
          </Button>
          <Button
            size="sm"
            onClick={() => setTaskModalOpen(true)}
            className="text-xs"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            New Task
          </Button>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} to={card.to} className="block group">
              <Card
                className={`p-4 hover:border-primary/40 transition-colors h-full ${
                  card.highlight ? 'border-rose-500/40 bg-rose-500/5' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {card.label}
                  </span>
                  <div className={`h-7 w-7 rounded-md flex items-center justify-center ${card.tone}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                </div>
                <div className="mt-2.5 text-2xl font-bold text-foreground">
                  {loading ? <Skeleton className="h-7 w-10" /> : card.value}
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Main Content Grid: Recent Documents + Upcoming Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Documents */}
        <Card className="flex flex-col">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Documents</CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  Latest notes and uploaded files in your workspace
                </CardDescription>
              </div>
              <Link to="/documents">
                <Button variant="ghost" size="sm" className="text-xs h-8">
                  View all <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </Link>
            </div>
          </CardHeader>

          <CardContent className="pt-4 flex-1">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-lg" />
                ))}
              </div>
            ) : data.documentsError ? (
              <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/25 text-center space-y-2">
                <AlertCircle className="h-5 w-5 text-rose-500 mx-auto" />
                <p className="text-xs text-rose-500">{data.documentsError}</p>
                <Button size="sm" variant="outline" onClick={handleRefresh} className="text-xs">
                  Retry
                </Button>
              </div>
            ) : recentDocuments.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No documents yet"
                description="Create your first markdown note or upload a file to build your workspace knowledge base."
                action={
                  <Button size="sm" onClick={() => setDocModalOpen(true)} className="text-xs">
                    <Plus className="h-3.5 w-3.5 mr-1.5" />
                    Create Document
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-border">
                {recentDocuments.map((doc) => {
                  const isFile = doc.documentType === 'FILE' || Boolean(doc.fileUrl);
                  return (
                    <button
                      key={doc._id}
                      type="button"
                      onClick={() => navigate(`/documents?q=${encodeURIComponent(doc.title)}`)}
                      className="w-full py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left hover:opacity-80 transition-opacity"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-foreground truncate">{doc.title}</span>
                          <Badge variant={isFile ? 'info' : 'secondary'} className="text-[10px] shrink-0">
                            {isFile ? 'File' : 'Note'}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {doc.description || doc.originalFileName || doc.content || 'No description'}
                        </p>
                      </div>
                      <span className="text-[11px] text-muted-foreground shrink-0">
                        {new Date(doc.updatedAt || doc.createdAt).toLocaleDateString()}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>

          <CardFooter className="border-t border-border pt-3 justify-between text-xs text-muted-foreground">
            <span>{totalDocuments} total documents</span>
            <Link to="/documents" className="text-primary hover:underline font-medium">
              Open Documents
            </Link>
          </CardFooter>
        </Card>

        {/* Upcoming Deadlines */}
        <Card className="flex flex-col">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Upcoming Deadlines</CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  Open tasks ordered by nearest due date
                </CardDescription>
              </div>
              <Link to="/tasks">
                <Button variant="ghost" size="sm" className="text-xs h-8">
                  Open board <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </Link>
            </div>
          </CardHeader>

          <CardContent className="pt-4 flex-1">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-lg" />
                ))}
              </div>
            ) : data.tasksError ? (
              <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/25 text-center space-y-2">
                <AlertCircle className="h-5 w-5 text-rose-500 mx-auto" />
                <p className="text-xs text-rose-500">{data.tasksError}</p>
                <Button size="sm" variant="outline" onClick={handleRefresh} className="text-xs">
                  Retry
                </Button>
              </div>
            ) : upcomingDeadlines.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="No upcoming deadlines"
                description="Tasks with due dates that are still pending or in progress will appear here."
                action={
                  <Button size="sm" onClick={() => setTaskModalOpen(true)} className="text-xs">
                    <Plus className="h-3.5 w-3.5 mr-1.5" />
                    Schedule Task
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-border">
                {upcomingDeadlines.map((task) => {
                  const due = new Date(task.dueDate || task.deadline);
                  const isOverdue = due < now;
                  return (
                    <button
                      key={task._id}
                      type="button"
                      onClick={() => navigate(`/tasks?q=${encodeURIComponent(task.title)}`)}
                      className="w-full py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left hover:opacity-80 transition-opacity"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-foreground truncate">{task.title}</span>
                          <Badge
                            variant={
                              task.priority === 'urgent' || task.priority === 'high'
                                ? 'error'
                                : task.priority === 'medium'
                                ? 'warning'
                                : 'secondary'
                            }
                            className="text-[10px] capitalize shrink-0"
                          >
                            {task.priority || 'medium'}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          Assignee: {task.assignedTo?.name || task.assignee?.name || 'Unassigned'}
                        </p>
                      </div>
                      <span className={`text-xs font-medium shrink-0 flex items-center gap-1 ${isOverdue ? 'text-rose-500' : 'text-muted-foreground'}`}>
                        <Clock className="h-3 w-3" />
                        {due.toLocaleDateString()}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>

          <CardFooter className="border-t border-border pt-3 justify-between text-xs text-muted-foreground">
            <span>{overdueTasks > 0 ? `${overdueTasks} overdue` : 'All deadlines on track'}</span>
            <Link to="/tasks" className="text-primary hover:underline font-medium">
              Manage Tasks
            </Link>
          </CardFooter>
        </Card>
      </div>

      {/* Recent Activity + Quick Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                <div>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Latest updates recorded across tasks, documents, and workflows
                  </CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-4">
            {loading ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-10 w-full rounded-lg" />
                ))}
              </div>
            ) : recentActivity.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No activity yet"
                description="Creating tasks, updating statuses, or uploading documents will show up in your activity timeline."
              />
            ) : (
              <div className="divide-y divide-border">
                {recentActivity.map((item) => (
                  <div key={item._id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground capitalize truncate">
                        {(item.action || 'ACTIVITY').replaceAll('_', ' ').toLowerCase()}
                        {item.details?.title ? ` — ${item.details.title}` : ''}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {item.user?.name ? `${item.user.name} • ` : ''}
                        {item.entityType}
                      </p>
                    </div>
                    <span className="text-[11px] text-muted-foreground shrink-0">
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Workspace Actions */}
        <Card>
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Jump directly to common workflows
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-2">
            <Button
              variant="outline"
              onClick={() => setDocModalOpen(true)}
              className="w-full justify-between text-xs h-9"
            >
              <span className="flex items-center gap-2">
                <FileText className="h-3.5 w-3.5 text-blue-500" />
                Create a Markdown Note
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Button>
            <Button
              variant="outline"
              onClick={() => setTaskModalOpen(true)}
              className="w-full justify-between text-xs h-9"
            >
              <span className="flex items-center gap-2">
                <CheckSquare className="h-3.5 w-3.5 text-emerald-500" />
                Add a Task to Kanban
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Button>
            <Link to="/ai" className="block">
              <Button variant="outline" className="w-full justify-between text-xs h-9">
                <span className="flex items-center gap-2">
                  <Bot className="h-3.5 w-3.5 text-primary" />
                  Open AI Studio
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
              </Button>
            </Link>
            <Link to="/workflows" className="block">
              <Button variant="outline" className="w-full justify-between text-xs h-9">
                <span className="flex items-center gap-2">
                  <Activity className="h-3.5 w-3.5 text-amber-500" />
                  Manage Workflows ({loading ? '…' : data.workflows.length})
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Quick Create Document Dialog */}
      <Dialog open={docModalOpen} onOpenChange={setDocModalOpen}>
        <DialogContent onClose={() => setDocModalOpen(false)}>
          <form onSubmit={handleQuickCreateDoc}>
            <DialogHeader>
              <DialogTitle>New Document</DialogTitle>
              <DialogDescription>Create a new note in your Documents workspace.</DialogDescription>
            </DialogHeader>
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground block">Title</label>
                <Input
                  required
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="e.g. Q4 Product Roadmap"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground block">Description</label>
                <Input
                  value={docDesc}
                  onChange={(e) => setDocDesc(e.target.value)}
                  placeholder="Short summary (optional)"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground block">Content</label>
                <Textarea
                  rows={5}
                  value={docContent}
                  onChange={(e) => setDocContent(e.target.value)}
                  placeholder="Write markdown or plain text..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setDocModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={savingDoc}>
                {savingDoc && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
                Create Document
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Quick Create Task Dialog */}
      <Dialog open={taskModalOpen} onOpenChange={setTaskModalOpen}>
        <DialogContent onClose={() => setTaskModalOpen(false)}>
          <form onSubmit={handleQuickCreateTask}>
            <DialogHeader>
              <DialogTitle>New Task</DialogTitle>
              <DialogDescription>Add a task directly to your To-Do column.</DialogDescription>
            </DialogHeader>
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground block">Task Title</label>
                <Input
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Review sprint deliverables"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground block">Description</label>
                <Textarea
                  rows={3}
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Context or acceptance criteria (optional)"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground block">Priority</label>
                  <Select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground block">Due Date</label>
                  <Input
                    type="date"
                    value={taskDeadline}
                    onChange={(e) => setTaskDeadline(e.target.value)}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setTaskModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={savingTask}>
                {savingTask && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
                Create Task
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default Dashboard;


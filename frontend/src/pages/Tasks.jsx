import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Select } from '../components/ui/Select';
import { Skeleton } from '../components/ui/Skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/Dialog';
import {
  getTasks,
  getTaskMetrics,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
  getUsers,
  getDocuments
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import {
  CheckSquare,
  RefreshCw,
  Search,
  AlertCircle,
  User as UserIcon,
  FileText,
  Clock,
  Filter,
  Plus,
  Kanban,
  List as ListIcon,
  Trash2,
  Edit3,
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  CircleDashed,
  Check,
  Calendar,
  Flame,
  GripVertical
} from 'lucide-react';

function normalizeMetrics(raw = {}) {
  return {
    total: raw.total ?? raw.totalTasks ?? 0,
    todo: raw.todo ?? raw.todoTasks ?? 0,
    inProgress: raw.inProgress ?? raw.inProgressTasks ?? 0,
    completed: raw.completed ?? raw.completedTasks ?? 0,
    overdue: raw.overdue ?? raw.overdueTasks ?? 0
  };
}

export function Tasks() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [tasks, setTasks] = useState([]);
  const [metrics, setMetrics] = useState({
    total: 0,
    todo: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0
  });
  const [usersList, setUsersList] = useState([]);
  const [documentsList, setDocumentsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // View state & filters
  const [viewMode, setViewMode] = useState('board'); // 'board' | 'list'
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all'); // 'all' | 'mine'
  const urlQuery = searchParams.get('q');
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const [searchTerm, setSearchTerm] = useState(() => urlQuery || '');

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    if (urlQuery !== null) {
      setSearchTerm(urlQuery);
    }
  }

  // Drag and Drop state
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dropTargetCol, setDropTargetCol] = useState(null);

  // Dialog state
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [dialogTitle, setDialogTitle] = useState('');
  const [dialogDesc, setDialogDesc] = useState('');
  const [dialogStatus, setDialogStatus] = useState('todo');
  const [dialogPriority, setDialogPriority] = useState('medium');
  const [dialogAssignee, setDialogAssignee] = useState('');
  const [dialogDeadline, setDialogDeadline] = useState('');
  const [dialogRelatedDoc, setDialogRelatedDoc] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Delete confirmation
  const [deletingTask, setDeletingTask] = useState(null);

  const currentUserId = user?._id || user?.userId;

  const fetchAllTaskData = useCallback(async () => {
    const [tasksRes, metricsRes, usersRes, docsRes] = await Promise.allSettled([
      getTasks(),
      getTaskMetrics(),
      getUsers(),
      getDocuments({ limit: 50 })
    ]);

    if (tasksRes.status !== 'fulfilled') {
      throw new Error(tasksRes.reason?.message || 'Failed to fetch tasks');
    }

    return {
      tasks: tasksRes.value.data || [],
      metrics: metricsRes.status === 'fulfilled' && metricsRes.value.data
        ? normalizeMetrics(metricsRes.value.data)
        : null,
      users: usersRes.status === 'fulfilled' && usersRes.value.data ? usersRes.value.data : [],
      documents: docsRes.status === 'fulfilled' && docsRes.value.data ? docsRes.value.data : []
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchAllTaskData()
      .then((res) => {
        if (!active) return;
        setTasks(res.tasks);
        if (res.metrics) setMetrics(res.metrics);
        setUsersList(res.users);
        setDocumentsList(res.documents);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Failed to load tasks');
        toast.error('Could not load tasks: ' + err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAllTaskData]);

  const handleRefresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAllTaskData();
      setTasks(res.tasks);
      if (res.metrics) setMetrics(res.metrics);
      setUsersList(res.users);
      setDocumentsList(res.documents);
    } catch (err) {
      setError(err.message || 'Failed to load tasks');
      toast.error('Could not load tasks: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const refreshMetricsOnly = async () => {
    const mRes = await getTaskMetrics().catch(() => null);
    if (mRes?.data) {
      setMetrics(normalizeMetrics(mRes.data));
    }
  };

  const handleOpenDialog = (task = null, defaultCol = 'todo') => {
    if (task) {
      setEditingTask(task);
      setDialogTitle(task.title || '');
      setDialogDesc(task.description || '');
      setDialogStatus(
        task.status === 'completed' || task.status === 'COMPLETED' ? 'completed' :
        task.status === 'in-progress' || task.status === 'IN_PROGRESS' ? 'in-progress' : 'todo'
      );
      setDialogPriority((task.priority || 'medium').toLowerCase());
      setDialogAssignee(task.assignedTo?._id || task.assignee?._id || task.assignedTo || task.assignee || '');
      const rawDate = task.dueDate || task.deadline;
      setDialogDeadline(rawDate ? new Date(rawDate).toISOString().split('T')[0] : '');
      setDialogRelatedDoc(task.relatedDocument?._id || task.relatedDocument || '');
    } else {
      setEditingTask(null);
      setDialogTitle('');
      setDialogDesc('');
      setDialogStatus(defaultCol);
      setDialogPriority('medium');
      setDialogAssignee(currentUserId || '');
      setDialogDeadline('');
      setDialogRelatedDoc('');
    }
    setIsDialogOpen(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    if (!dialogTitle.trim()) {
      toast.error('Task title is required');
      return;
    }

    setActionLoading(true);
    try {
      const payload = {
        title: dialogTitle.trim(),
        description: dialogDesc.trim(),
        status: dialogStatus,
        priority: dialogPriority,
        assignee: dialogAssignee || null,
        assignedTo: dialogAssignee || null,
        deadline: dialogDeadline ? new Date(dialogDeadline).toISOString() : null,
        dueDate: dialogDeadline ? new Date(dialogDeadline).toISOString() : null,
        relatedDocument: dialogRelatedDoc || null
      };

      if (editingTask) {
        await updateTask(editingTask._id, payload);
        toast.success('Task updated');
      } else {
        await createTask(payload);
        toast.success('Task created');
      }

      setIsDialogOpen(false);
      await handleRefresh();
    } catch (err) {
      toast.error(err.message || 'Failed to save task');
    } finally {
      setActionLoading(false);
    }
  };

  const handleShiftStatus = async (task, newStatus) => {
    const prevTasks = [...tasks];
    setTasks((prev) => prev.map((t) => (t._id === task._id ? { ...t, status: newStatus } : t)));

    try {
      await updateTaskStatus(task._id, newStatus);
      toast.success(`Moved to ${newStatus.replace('-', ' ')}`);
      await refreshMetricsOnly();
    } catch (err) {
      setTasks(prevTasks);
      toast.error(err.message || 'Failed to update task status');
    }
  };

  const handleDragStart = (e, task) => {
    e.dataTransfer.setData('text/plain', task._id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedTaskId(task._id);
  };

  const handleDragOver = (e, colStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dropTargetCol !== colStatus) {
      setDropTargetCol(colStatus);
    }
  };

  const handleDragLeave = () => {
    setDropTargetCol(null);
  };

  const handleDrop = async (e, colStatus) => {
    e.preventDefault();
    setDropTargetCol(null);
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    setDraggedTaskId(null);

    if (!taskId) return;
    const task = tasks.find((t) => t._id === taskId);
    if (!task) return;

    const currentStatusNorm = getNormalizedStatus(task.status);
    if (currentStatusNorm === colStatus) return;

    const prevTasks = [...tasks];
    setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, status: colStatus } : t)));

    try {
      await updateTaskStatus(taskId, colStatus);
      const colLabels = { todo: 'To-Do', 'in-progress': 'In Progress', completed: 'Completed' };
      toast.success(`Moved to "${colLabels[colStatus] || colStatus}"`);
      await refreshMetricsOnly();
    } catch (err) {
      setTasks(prevTasks);
      toast.error(err.message || 'Failed to persist task status');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingTask) return;
    setActionLoading(true);
    try {
      await deleteTask(deletingTask._id);
      toast.success('Task deleted');
      setDeletingTask(null);
      await handleRefresh();
    } catch (err) {
      toast.error(err.message || 'Failed to delete task');
    } finally {
      setActionLoading(false);
    }
  };

  const isOverdue = (task) => {
    const rawDate = task.deadline || task.dueDate;
    if (!rawDate) return false;
    if (task.status === 'completed' || task.status === 'COMPLETED') return false;
    return new Date(rawDate) < new Date();
  };

  const getNormalizedStatus = (status) => {
    if (!status) return 'todo';
    const s = status.toLowerCase();
    if (s === 'pending' || s === 'todo') return 'todo';
    if (s === 'in-progress' || s === 'in_progress') return 'in-progress';
    if (s === 'completed') return 'completed';
    return s;
  };

  const getPriorityBadge = (priority) => {
    const p = (priority || 'medium').toLowerCase();
    switch (p) {
      case 'urgent':
        return (
          <Badge variant="error" className="text-[10px] uppercase gap-1">
            <Flame className="h-3 w-3" />
            Urgent
          </Badge>
        );
      case 'high':
        return <Badge variant="warning" className="text-[10px] capitalize">High</Badge>;
      case 'medium':
        return <Badge variant="info" className="text-[10px] capitalize">Medium</Badge>;
      default:
        return <Badge variant="secondary" className="text-[10px] capitalize">Low</Badge>;
    }
  };

  const filteredTasks = tasks.filter((task) => {
    const normStatus = getNormalizedStatus(task.status);
    if (statusFilter !== 'all' && normStatus !== statusFilter) return false;

    if (priorityFilter !== 'all') {
      const p = (task.priority || 'medium').toLowerCase();
      if (p !== priorityFilter.toLowerCase()) return false;
    }

    if (assigneeFilter === 'mine') {
      const assignedId = task.assignedTo?._id || task.assignee?._id || task.assignedTo || task.assignee;
      const assignedEmail = task.assignedTo?.email || task.assignee?.email;
      if (assignedId !== currentUserId && assignedEmail !== user?.email) return false;
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const matchTitle = task.title?.toLowerCase().includes(term);
      const matchDesc = task.description?.toLowerCase().includes(term);
      const matchAssignee = (task.assignedTo?.name || task.assignee?.name)?.toLowerCase().includes(term);
      const matchTeam = task.team?.name?.toLowerCase().includes(term);
      if (!matchTitle && !matchDesc && !matchAssignee && !matchTeam) return false;
    }

    return true;
  });

  const kanbanColumns = [
    {
      id: 'todo',
      title: 'To-Do',
      subtitle: 'TODO',
      icon: CircleDashed,
      color: 'text-amber-500',
      badgeVariant: 'warning',
      tasks: filteredTasks.filter((t) => getNormalizedStatus(t.status) === 'todo')
    },
    {
      id: 'in-progress',
      title: 'In Progress',
      subtitle: 'IN_PROGRESS',
      icon: RefreshCw,
      color: 'text-sky-500',
      badgeVariant: 'info',
      tasks: filteredTasks.filter((t) => getNormalizedStatus(t.status) === 'in-progress')
    },
    {
      id: 'completed',
      title: 'Completed',
      subtitle: 'COMPLETED',
      icon: CheckCircle2,
      color: 'text-emerald-500',
      badgeVariant: 'success',
      tasks: filteredTasks.filter((t) => getNormalizedStatus(t.status) === 'completed')
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Tasks & Kanban</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Track priorities, deadlines, and sprint progress across columns or list view
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={loading} className="text-xs">
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => handleOpenDialog(null, 'todo')} className="text-xs">
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            New Task
          </Button>
        </div>
      </div>

      {/* Metrics Row (Connected to /api/tasks/metrics) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Total Tasks</span>
            <CheckSquare className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 text-2xl font-bold text-foreground">
            {loading ? <Skeleton className="h-7 w-10" /> : metrics.total || tasks.length}
          </div>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-amber-500">
            <span>To-Do</span>
            <CircleDashed className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold text-foreground">
            {loading ? <Skeleton className="h-7 w-10" /> : metrics.todo}
          </div>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-sky-500">
            <span>In Progress</span>
            <RefreshCw className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold text-foreground">
            {loading ? <Skeleton className="h-7 w-10" /> : metrics.inProgress}
          </div>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-emerald-500">
            <span>Completed</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold text-foreground">
            {loading ? <Skeleton className="h-7 w-10" /> : metrics.completed}
          </div>
        </Card>

        <Card className={`p-4 flex flex-col justify-between ${metrics.overdue > 0 ? 'border-rose-500/40 bg-rose-500/5' : ''}`}>
          <div className="flex items-center justify-between text-xs text-rose-500">
            <span>Overdue</span>
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className={`mt-2 text-2xl font-bold ${metrics.overdue > 0 ? 'text-rose-500' : 'text-foreground'}`}>
            {loading ? <Skeleton className="h-7 w-10" /> : metrics.overdue}
          </div>
        </Card>
      </div>

      {/* Control Bar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              placeholder="Search tasks by title, description, or assignee..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-14 text-xs"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground hover:text-foreground"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <div className="flex items-center bg-card border border-border p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => setAssigneeFilter('all')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  assigneeFilter === 'all' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                All Tasks
              </button>
              <button
                type="button"
                onClick={() => setAssigneeFilter('mine')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  assigneeFilter === 'mine' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                My Tasks
              </button>
            </div>

            <div className="flex items-center bg-card border border-border p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('board')}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'board' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Kanban board view"
                aria-label="Kanban board view"
              >
                <Kanban className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'list' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
                title="List view"
                aria-label="List view"
              >
                <ListIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-muted-foreground flex items-center mr-1">
              <Filter className="h-3.5 w-3.5 mr-1" /> Priority:
            </span>
            {['all', 'urgent', 'high', 'medium', 'low'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriorityFilter(p)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors border ${
                  priorityFilter === p
                    ? 'bg-primary/15 text-primary border-primary/30'
                    : 'bg-card text-muted-foreground border-border hover:text-foreground'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {viewMode === 'list' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-muted-foreground mr-1">Status:</span>
              {[
                { id: 'all', label: 'All' },
                { id: 'todo', label: 'To-Do' },
                { id: 'in-progress', label: 'In Progress' },
                { id: 'completed', label: 'Completed' }
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStatusFilter(s.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors border ${
                    statusFilter === s.id
                      ? 'bg-primary/15 text-primary border-primary/30'
                      : 'bg-card text-muted-foreground border-border hover:text-foreground'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <Card className="border-rose-500/30 bg-rose-500/5 p-6 text-center space-y-3">
          <AlertCircle className="h-7 w-7 text-rose-500 mx-auto" />
          <h3 className="text-sm font-semibold text-foreground">Unable to load tasks</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">{error}</p>
          <Button size="sm" variant="outline" onClick={handleRefresh} className="text-xs">
            Retry
          </Button>
        </Card>
      )}

      {/* Loading Skeletons */}
      {loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3].map((col) => (
            <Card key={col} className="p-4 space-y-3">
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </Card>
          ))}
        </div>
      )}

      {/* Kanban Board View */}
      {!loading && !error && viewMode === 'board' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
          {kanbanColumns.map((col) => {
            const isDropActive = dropTargetCol === col.id;
            const ColIcon = col.icon;

            return (
              <div
                key={col.id}
                onDragOver={(e) => handleDragOver(e, col.id)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, col.id)}
                className={`rounded-xl border p-3.5 flex flex-col min-h-[480px] transition-all ${
                  isDropActive
                    ? 'border-primary bg-primary/5 ring-2 ring-primary/25'
                    : 'border-border bg-card/60'
                }`}
              >
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <ColIcon className={`h-4 w-4 ${col.color}`} />
                    <h3 className="text-sm font-semibold text-foreground">{col.title}</h3>
                    <Badge variant={col.badgeVariant} className="text-[10px]">
                      {col.tasks.length}
                    </Badge>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenDialog(null, col.id)}
                    className="h-7 w-7 p-0"
                    title={`Add task to ${col.title}`}
                    aria-label={`Add task to ${col.title}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto max-h-[70vh] pr-0.5">
                  {col.tasks.length === 0 ? (
                    <div className="py-12 px-4 text-center border border-dashed border-border rounded-lg space-y-2">
                      <p className="text-xs text-muted-foreground">No tasks in {col.title}</p>
                      <button
                        type="button"
                        onClick={() => handleOpenDialog(null, col.id)}
                        className="text-xs text-primary hover:underline font-medium inline-flex items-center gap-1"
                      >
                        <Plus className="h-3 w-3" /> Add task
                      </button>
                    </div>
                  ) : (
                    col.tasks.map((task) => {
                      const overdue = isOverdue(task);
                      const isDragging = draggedTaskId === task._id;

                      return (
                        <Card
                          key={task._id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, task)}
                          className={`hover:border-primary/40 transition-all cursor-grab active:cursor-grabbing group select-none ${
                            isDragging ? 'opacity-40 scale-95 border-dashed border-primary' : ''
                          } ${overdue ? 'border-rose-500/40' : ''}`}
                        >
                          <CardHeader className="p-3.5 pb-2">
                            <div className="flex items-start justify-between gap-1.5 mb-1.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {getPriorityBadge(task.priority)}
                                {overdue && (
                                  <Badge variant="error" className="text-[10px] gap-1">
                                    <Clock className="h-2.5 w-2.5" />
                                    Overdue
                                  </Badge>
                                )}
                              </div>
                              <GripVertical className="h-3.5 w-3.5 text-muted-foreground opacity-50 group-hover:opacity-100 shrink-0" />
                            </div>

                            <CardTitle className="text-sm font-semibold group-hover:text-primary transition-colors leading-snug">
                              {task.title}
                            </CardTitle>

                            {task.description && (
                              <CardDescription className="text-xs line-clamp-2 mt-1">
                                {task.description}
                              </CardDescription>
                            )}
                          </CardHeader>

                          <CardContent className="p-3.5 pt-0 space-y-2">
                            {task.relatedDocument && (
                              <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-muted/60 border border-border text-[11px] text-primary truncate">
                                <FileText className="h-3 w-3 shrink-0" />
                                <span className="truncate">{task.relatedDocument.title}</span>
                              </div>
                            )}

                            <div className="flex items-center justify-between pt-2 border-t border-border text-[11px] text-muted-foreground">
                              <div className="flex items-center gap-1.5 truncate max-w-[140px]">
                                <span className="h-5 w-5 rounded-full bg-primary/15 text-primary text-[10px] font-semibold flex items-center justify-center shrink-0">
                                  {(task.assignedTo?.name || task.assignee?.name || 'U')[0].toUpperCase()}
                                </span>
                                <span className="truncate text-foreground">
                                  {task.assignedTo?.name || task.assignee?.name || 'Unassigned'}
                                </span>
                              </div>

                              {(task.dueDate || task.deadline) && (
                                <span className={`text-[10px] font-mono flex items-center gap-1 ${overdue ? 'text-rose-500 font-semibold' : ''}`}>
                                  <Calendar className="h-3 w-3" />
                                  {new Date(task.dueDate || task.deadline).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          </CardContent>

                          <CardFooter className="p-2 px-3 border-t border-border bg-muted/30 flex items-center justify-between">
                            {col.id !== 'todo' ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleShiftStatus(task, col.id === 'completed' ? 'in-progress' : 'todo')}
                                className="h-6 px-1.5 text-muted-foreground hover:text-foreground"
                                title={col.id === 'completed' ? 'Move to In Progress' : 'Move to To-Do'}
                              >
                                <ChevronLeft className="h-3.5 w-3.5" />
                              </Button>
                            ) : (
                              <div className="w-6" />
                            )}

                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleOpenDialog(task)}
                                className="h-6 w-6 p-0 text-muted-foreground hover:text-primary"
                                title="Edit task"
                              >
                                <Edit3 className="h-3 w-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeletingTask(task)}
                                className="h-6 w-6 p-0 text-muted-foreground hover:text-rose-500"
                                title="Delete task"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>

                            {col.id !== 'completed' ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleShiftStatus(task, col.id === 'todo' ? 'in-progress' : 'completed')}
                                className="h-6 px-1.5 text-muted-foreground hover:text-foreground"
                                title={col.id === 'todo' ? 'Move to In Progress' : 'Move to Completed'}
                              >
                                <ChevronRight className="h-3.5 w-3.5" />
                              </Button>
                            ) : (
                              <div className="w-6" />
                            )}
                          </CardFooter>
                        </Card>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* List View */}
      {!loading && !error && viewMode === 'list' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/60 text-muted-foreground text-[11px] uppercase tracking-wider border-b border-border">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">Task</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Priority</th>
                  <th scope="col" className="px-4 py-3 font-medium">Assignee</th>
                  <th scope="col" className="px-4 py-3 font-medium">Deadline</th>
                  <th scope="col" className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-muted-foreground">
                      No tasks found matching your filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((task) => {
                    const normStatus = getNormalizedStatus(task.status);
                    const overdue = isOverdue(task);

                    return (
                      <tr key={task._id} className="hover:bg-muted/40 transition-colors">
                        <td className="px-5 py-3">
                          <button
                            type="button"
                            onClick={() => handleOpenDialog(task)}
                            className="font-semibold text-foreground hover:text-primary text-xs text-left block"
                          >
                            {task.title}
                          </button>
                          {task.description && (
                            <p className="text-muted-foreground text-[11px] truncate max-w-sm mt-0.5">
                              {task.description}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Select
                            value={normStatus}
                            onChange={(e) => handleShiftStatus(task, e.target.value)}
                            className="h-7 w-auto text-[11px] font-medium"
                            aria-label={`Change status for ${task.title}`}
                          >
                            <option value="todo">To-Do</option>
                            <option value="in-progress">In Progress</option>
                            <option value="completed">Completed</option>
                          </Select>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {getPriorityBadge(task.priority)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-foreground">
                          <span className="flex items-center gap-1.5">
                            <UserIcon className="h-3 w-3 text-muted-foreground" />
                            {task.assignedTo?.name || task.assignee?.name || 'Unassigned'}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-[11px] font-mono">
                          {(task.dueDate || task.deadline) ? (
                            <span className={overdue ? 'text-rose-500 font-semibold' : 'text-muted-foreground'}>
                              {new Date(task.dueDate || task.deadline).toLocaleDateString()}
                              {overdue && ' (Overdue)'}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">No deadline</span>
                          )}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => handleOpenDialog(task)} className="h-7 px-2 text-primary" title="Edit">
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setDeletingTask(task)} className="h-7 px-2 text-rose-500" title="Delete">
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create / Edit Task Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg" onClose={() => setIsDialogOpen(false)}>
          <form onSubmit={handleSaveTask}>
            <DialogHeader>
              <DialogTitle>{editingTask ? 'Edit Task' : 'Create New Task'}</DialogTitle>
              <DialogDescription>Set status, priority, assignee, deadline, and optional linked document.</DialogDescription>
            </DialogHeader>

            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">
                  Task Title <span className="text-rose-500">*</span>
                </label>
                <Input
                  required
                  placeholder="e.g. Finalize Q4 release checklist"
                  value={dialogTitle}
                  onChange={(e) => setDialogTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">
                  Description <span className="text-muted-foreground font-normal">(Optional)</span>
                </label>
                <Textarea
                  rows={3}
                  placeholder="Provide acceptance criteria or context..."
                  value={dialogDesc}
                  onChange={(e) => setDialogDesc(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-foreground">Status</label>
                  <Select value={dialogStatus} onChange={(e) => setDialogStatus(e.target.value)}>
                    <option value="todo">To-Do</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-foreground">Priority</label>
                  <Select value={dialogPriority} onChange={(e) => setDialogPriority(e.target.value)}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-foreground">Assignee</label>
                  <Select value={dialogAssignee} onChange={(e) => setDialogAssignee(e.target.value)}>
                    <option value="">Unassigned</option>
                    {usersList.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.role || 'Member'})
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-foreground">Deadline</label>
                  <Input
                    type="date"
                    value={dialogDeadline}
                    onChange={(e) => setDialogDeadline(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">
                  Linked Document <span className="text-muted-foreground font-normal">(Optional)</span>
                </label>
                <Select value={dialogRelatedDoc} onChange={(e) => setDialogRelatedDoc(e.target.value)}>
                  <option value="">None</option>
                  {documentsList.map((doc) => (
                    <option key={doc._id} value={doc._id}>
                      {doc.title}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setIsDialogOpen(false)} disabled={actionLoading}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={actionLoading}>
                {actionLoading ? (
                  <>
                    <RefreshCw className="h-3 w-3 mr-1.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5 mr-1" />
                    {editingTask ? 'Update Task' : 'Create Task'}
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deletingTask)} onOpenChange={(open) => !open && setDeletingTask(null)}>
        {deletingTask && (
          <DialogContent className="max-w-md" onClose={() => setDeletingTask(null)}>
            <DialogHeader>
              <DialogTitle>Delete Task?</DialogTitle>
              <DialogDescription>
                Are you sure you want to permanently delete <strong>&ldquo;{deletingTask.title}&rdquo;</strong>? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button size="sm" variant="outline" onClick={() => setDeletingTask(null)} disabled={actionLoading}>
                Cancel
              </Button>
              <Button size="sm" variant="destructive" onClick={handleDeleteConfirm} disabled={actionLoading}>
                {actionLoading ? (
                  <>
                    <RefreshCw className="h-3 w-3 mr-1.5 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  'Delete Permanently'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

export default Tasks;

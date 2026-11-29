import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Select } from '../components/ui/Select';
import { EmptyState } from '../components/ui/EmptyState';
import {
  aiChat,
  aiSummarize,
  aiProcessMeetingNotes,
  aiConfirmMeetingTasks,
  aiGenerateEmail,
  aiGenerateContent,
  getDocuments,
  getWorkflows,
  runWorkflow
} from '../services/api';
import { toast } from 'sonner';
import {
  Bot,
  Sparkles,
  MessageSquare,
  FileText,
  CheckSquare,
  Mail,
  Copy,
  Check,
  Send,
  Trash2,
  RefreshCw,
  Layers,
  ArrowRight,
  GitFork,
  Play,
  Info
} from 'lucide-react';

export function AIAssistant() {
  const [searchParams] = useSearchParams();
  const urlTab = searchParams.get('tab');
  const [prevUrlTab, setPrevUrlTab] = useState(urlTab);
  const [activeTab, setActiveTab] = useState(() => {
    return ['chat', 'summarize', 'meeting', 'workflows', 'templates'].includes(urlTab) ? urlTab : 'chat';
  });

  if (urlTab !== prevUrlTab) {
    setPrevUrlTab(urlTab);
    if (urlTab && ['chat', 'summarize', 'meeting', 'workflows', 'templates'].includes(urlTab)) {
      setActiveTab(urlTab);
    }
  }

  // Shared documents & workflows lists
  const [savedDocs, setSavedDocs] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [workflowsLoading, setWorkflowsLoading] = useState(false);

  // TAB 1: Productivity Assistant (Rule-based Q&A)
  const [messages, setMessages] = useState([
    {
      sender: 'assistant',
      text: 'Hello! I am your workspace productivity assistant powered by the built-in local rule-based engine. Ask about tasks, Kanban priorities, document summarization, or workflow automation.',
      suggestions: [
        'How do I create and automate tasks?',
        'How do workflows and triggers work?',
        'How can I extract tasks from meeting notes?',
        'What productivity frameworks are recommended?'
      ]
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const handleSendMessage = async (queryText) => {
    const textToSend = queryText || chatInput;
    if (!textToSend.trim() || chatLoading) return;

    const userMsg = { sender: 'user', text: textToSend.trim() };
    setMessages((prev) => [...prev, userMsg]);
    if (!queryText) setChatInput('');
    setChatLoading(true);

    try {
      const res = await aiChat(textToSend.trim());
      const reply = res.data?.answer || 'Request processed.';
      const suggestions = res.data?.suggestions || [];
      setMessages((prev) => [...prev, { sender: 'assistant', text: reply, suggestions }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: `Error: ${err.message || 'Unable to process request.'}`,
          isError: true
        }
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        sender: 'assistant',
        text: 'Conversation cleared. Ask about tasks, workflows, documents, or productivity practices.',
        suggestions: [
          'How do I build an automated workflow?',
          'Explain the Kanban columns and priority levels',
          'Summarize a document',
          'Convert meeting notes to tasks'
        ]
      }
    ]);
  };

  // TAB 2: Document Summarization
  const [summaryText, setSummaryText] = useState('');
  const [targetSentences, setTargetSentences] = useState(3);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryResult, setSummaryResult] = useState(null);
  const [summaryError, setSummaryError] = useState(null);
  const [selectedDocId, setSelectedDocId] = useState('');

  useEffect(() => {
    let active = true;
    getDocuments({ documentType: 'TEXT' })
      .then((res) => {
        if (!active) return;
        const docs = (res.data || []).filter((d) => d.documentType !== 'FILE' && !d.fileUrl);
        setSavedDocs(docs);
        const paramDocId = searchParams.get('docId');
        if (paramDocId) {
          const found = docs.find((d) => d._id === paramDocId);
          if (found) {
            setSelectedDocId(found._id);
            setSummaryText(found.content || found.description || '');
          }
        }
      })
      .catch(() => { });

    Promise.resolve()
      .then(() => {
        if (active) setWorkflowsLoading(true);
        return getWorkflows();
      })
      .then((res) => {
        if (active) setWorkflows(res.data || []);
      })
      .catch(() => { })
      .finally(() => {
        if (active) setWorkflowsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [searchParams]);

  const handleSelectDocument = (e) => {
    const docId = e.target.value;
    setSelectedDocId(docId);
    if (!docId) return;
    const doc = savedDocs.find((d) => d._id === docId);
    if (doc) {
      setSummaryText(doc.content || doc.description || '');
    }
  };

  const handleRunSummary = async () => {
    if (!summaryText.trim() || summaryLoading) return;
    setSummaryLoading(true);
    setSummaryError(null);
    setSummaryResult(null);

    try {
      const res = await aiSummarize({
        text: summaryText,
        options: { targetSentences }
      });
      setSummaryResult(res.data);
    } catch (err) {
      setSummaryError(err.message || 'Summarization failed');
    } finally {
      setSummaryLoading(false);
    }
  };

  // TAB 3: Task Suggestions (Extract from Meeting Notes / Documents)
  const [meetingNotes, setMeetingNotes] = useState('');
  const [meetingLoading, setMeetingLoading] = useState(false);
  const [meetingResult, setMeetingResult] = useState(null);
  const [meetingError, setMeetingError] = useState(null);
  const [confirmingTasks, setConfirmingTasks] = useState(false);
  const [confirmSuccess, setConfirmSuccess] = useState(null);

  const handleLoadDocForTasks = (e) => {
    const docId = e.target.value;
    if (!docId) return;
    const doc = savedDocs.find((d) => d._id === docId);
    if (doc) {
      setMeetingNotes(doc.content || doc.description || '');
    }
  };

  const handleProcessMeetingNotes = async () => {
    if (!meetingNotes.trim() || meetingLoading) return;
    setMeetingLoading(true);
    setMeetingError(null);
    setConfirmSuccess(null);

    try {
      const res = await aiProcessMeetingNotes(meetingNotes);
      setMeetingResult(res.data);
    } catch (err) {
      setMeetingError(err.message || 'Failed to extract tasks');
    } finally {
      setMeetingLoading(false);
    }
  };

  const handleToggleTaskSelected = (index) => {
    if (!meetingResult) return;
    const updated = [...meetingResult.extractedTasks];
    updated[index] = { ...updated[index], selected: !updated[index].selected };
    setMeetingResult({ ...meetingResult, extractedTasks: updated });
  };

  const handleUpdateTaskField = (index, field, value) => {
    if (!meetingResult) return;
    const updated = [...meetingResult.extractedTasks];
    updated[index] = { ...updated[index], [field]: value };
    setMeetingResult({ ...meetingResult, extractedTasks: updated });
  };

  const handleConfirmTasks = async () => {
    if (!meetingResult || !meetingResult.extractedTasks) return;
    const selected = meetingResult.extractedTasks.filter((t) => t.selected);
    if (selected.length === 0) {
      setMeetingError('Select at least one task to save');
      return;
    }

    setConfirmingTasks(true);
    setMeetingError(null);

    try {
      const res = await aiConfirmMeetingTasks(selected);
      setConfirmSuccess(`Created ${res.count} task(s) in your Kanban board.`);
      toast.success(`Created ${res.count} task(s)`);
      const remaining = meetingResult.extractedTasks.map((t) => ({ ...t, selected: false }));
      setMeetingResult({ ...meetingResult, extractedTasks: remaining });
    } catch (err) {
      setMeetingError(err.message || 'Failed to save tasks');
    } finally {
      setConfirmingTasks(false);
    }
  };

  // TAB 4: Workflow Automation Quick Trigger
  const [runningWorkflowId, setRunningWorkflowId] = useState(null);

  const handleQuickRunWorkflow = async (wf) => {
    setRunningWorkflowId(wf._id);
    try {
      const res = await runWorkflow(wf._id);
      toast.success(`Workflow "${wf.name}" finished (${res.data?.status || 'completed'})`);
      const refreshed = await getWorkflows();
      setWorkflows(refreshed.data || []);
    } catch (err) {
      toast.error(err.message || 'Workflow execution failed');
    } finally {
      setRunningWorkflowId(null);
    }
  };

  // TAB 5: Templates
  const [templateCategory, setTemplateCategory] = useState('email');
  const [emailTemplateType, setEmailTemplateType] = useState('task_assignment');
  const [contentTemplateType, setContentTemplateType] = useState('sprint_goal');
  const [templateContext, setTemplateContext] = useState({
    taskTitle: '',
    assigneeName: '',
    priority: 'High',
    dueDate: '',
    description: '',
    meetingTitle: '',
    projectName: 'AI Productivity Platform',
    theme: ''
  });
  const [generatedDraft, setGeneratedDraft] = useState('');
  const [draftSubject, setDraftSubject] = useState('');
  const [draftLoading, setDraftLoading] = useState(false);
  const [copiedDraft, setCopiedDraft] = useState(false);

  const handleGenerateDraft = async () => {
    setDraftLoading(true);
    setCopiedDraft(false);

    try {
      if (templateCategory === 'email') {
        const res = await aiGenerateEmail({
          templateType: emailTemplateType,
          context: templateContext
        });
        setDraftSubject(res.data?.subject || '');
        setGeneratedDraft(res.data?.body || '');
      } else {
        const res = await aiGenerateContent({
          contentType: contentTemplateType,
          params: templateContext
        });
        setDraftSubject(res.data?.title || '');
        setGeneratedDraft(res.data?.content || '');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to generate draft');
    } finally {
      setDraftLoading(false);
    }
  };

  const handleCopyDraft = () => {
    const fullText = draftSubject ? `Subject: ${draftSubject}\n\n${generatedDraft}` : generatedDraft;
    navigator.clipboard.writeText(fullText);
    setCopiedDraft(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedDraft(false), 2500);
  };

  const tabs = [
    { id: 'chat', label: 'Productivity Assistant', icon: MessageSquare },
    { id: 'summarize', label: 'Document Summarizer', icon: FileText },
    { id: 'meeting', label: 'Task Suggestions', icon: Layers },
    { id: 'workflows', label: 'Workflow Automation', icon: GitFork },
    { id: 'templates', label: 'Draft Templates', icon: Mail }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">AI Studio</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Document summarization, deterministic task suggestions, productivity assistant, and workflow automation
          </p>
        </div>

        <Badge variant="outline" className="self-start sm:self-auto text-xs gap-1.5 px-3 py-1">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          Local Deterministic Engine Active
        </Badge>
      </div>

      {/* Honest Provider Status Banner */}
      <Card className="p-4 bg-muted/40 border-border">
        <div className="flex items-start gap-3">
          <div className="h-8 w-8 rounded-lg bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0 mt-0.5">
            <Info className="h-4 w-4" />
          </div>
          <div className="space-y-1 text-xs">
            <div className="font-semibold text-foreground">
              Provider Status: Local Rule-Based Engine (No External LLM Provider Configured)
            </div>
            <p className="text-muted-foreground leading-relaxed">
              No external generative AI key (such as OpenAI or Gemini) is configured in this environment. Document summarization, task extraction, template generation, and assistant Q&amp;A run locally using deterministic backend services (<code className="font-mono text-[11px] text-foreground">/api/ai/*</code>) and workflow automation (<code className="font-mono text-[11px] text-foreground">/api/workflows/*</code>).
            </p>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3 overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${active
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Productivity Assistant */}
      {activeTab === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <Card className="lg:col-span-3 flex flex-col h-[580px] overflow-hidden">
            <CardHeader className="border-b border-border pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-primary" />
                  Productivity Assistant
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  Deterministic guidance on workflows, Kanban tasks, and document features
                </CardDescription>
              </div>
              <Button size="sm" variant="ghost" onClick={handleClearChat} className="text-xs h-8">
                <Trash2 className="h-3.5 w-3.5 mr-1" />
                Clear
              </Button>
            </CardHeader>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${msg.sender === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : msg.isError
                          ? 'bg-rose-500/10 border border-rose-500/25 text-rose-500'
                          : 'bg-muted/60 border border-border text-foreground'
                      }`}
                  >
                    {msg.text}
                  </div>

                  {msg.suggestions && msg.suggestions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5 max-w-[85%]">
                      {msg.suggestions.map((sug, sIdx) => (
                        <button
                          key={sIdx}
                          type="button"
                          onClick={() => handleSendMessage(sug)}
                          className="text-[11px] px-2.5 py-1 rounded-full bg-card hover:bg-muted text-primary border border-border transition-colors text-left"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {chatLoading && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground p-2">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin text-primary" />
                  <span>Processing request...</span>
                </div>
              )}
            </div>

            <div className="p-3 border-t border-border bg-muted/30">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                <Input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask about workflows, Kanban columns, or document summarization..."
                  disabled={chatLoading}
                  className="flex-1 text-xs"
                />
                <Button type="submit" size="sm" disabled={chatLoading || !chatInput.trim()} className="h-9 px-3.5">
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </form>
            </div>
          </Card>

          <div className="space-y-4">
            <Card className="p-4 space-y-3">
              <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Supported Topics
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Matched locally against built-in platform documentation:
              </p>
              <div className="space-y-1.5">
                {[
                  'How do workflows and triggers work?',
                  'How do I create and automate tasks?',
                  'What productivity frameworks are recommended?',
                  'How can I extract tasks from meeting notes?',
                  'Explain the Kanban columns and priority levels',
                  'Summarize a document'
                ].map((prompt, pIdx) => (
                  <button
                    key={pIdx}
                    type="button"
                    onClick={() => handleSendMessage(prompt)}
                    className="w-full text-left text-[11px] p-2 rounded-lg bg-muted/50 hover:bg-muted text-foreground border border-border transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: Document Summarizer */}
      {activeTab === 'summarize' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle>Document Input</CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  Paste text or load an existing note from Documents
                </CardDescription>
              </div>
              {savedDocs.length > 0 && (
                <Select
                  value={selectedDocId}
                  onChange={handleSelectDocument}
                  className="w-auto h-8 text-xs"
                  aria-label="Load saved document"
                >
                  <option value="">Load saved note...</option>
                  {savedDocs.map((d) => (
                    <option key={d._id} value={d._id}>{d.title}</option>
                  ))}
                </Select>
              )}
            </div>

            <Textarea
              rows={12}
              value={summaryText}
              onChange={(e) => setSummaryText(e.target.value)}
              placeholder="Paste report, meeting transcript, or markdown text..."
              className="font-mono text-xs leading-relaxed"
            />

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>Sentences:</span>
                <Select
                  value={targetSentences}
                  onChange={(e) => setTargetSentences(parseInt(e.target.value, 10))}
                  className="w-auto h-8 text-xs"
                  aria-label="Target sentences"
                >
                  <option value={1}>1 sentence</option>
                  <option value={2}>2 sentences</option>
                  <option value={3}>3 sentences</option>
                  <option value={5}>5 sentences</option>
                </Select>
              </div>

              <Button
                onClick={handleRunSummary}
                disabled={summaryLoading || !summaryText.trim()}
                size="sm"
                className="text-xs"
              >
                {summaryLoading ? 'Summarizing...' : 'Summarize'}
              </Button>
            </div>

            {summaryError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs">
                {summaryError}
              </div>
            )}
          </Card>

          <Card className="p-6 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <CardTitle>Summary Output</CardTitle>
                {summaryResult && (
                  <Badge variant="info" className="text-[10px]">
                    Compression: {summaryResult.compressionRatio}
                  </Badge>
                )}
              </div>

              {summaryResult ? (
                <div className="space-y-4 text-xs">
                  <div className="p-4 rounded-xl bg-muted/40 border border-border text-foreground leading-relaxed">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-primary mb-1.5">
                      Extracted Abstract
                    </div>
                    {summaryResult.summary}
                  </div>

                  {summaryResult.keyPoints && summaryResult.keyPoints.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Key Points
                      </div>
                      <div className="space-y-1.5">
                        {summaryResult.keyPoints.map((pt, pIdx) => (
                          <div key={pIdx} className="p-2.5 rounded-lg bg-muted/30 border border-border text-foreground flex items-start gap-2">
                            <span className="text-primary font-bold">•</span>
                            <span>{pt}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 rounded-lg bg-muted/40 border border-border">
                      <div className="text-[10px] text-muted-foreground">Original Words</div>
                      <div className="text-sm font-bold text-foreground">{summaryResult.originalWordCount}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-muted/40 border border-border">
                      <div className="text-[10px] text-muted-foreground">Summary Words</div>
                      <div className="text-sm font-bold text-foreground">{summaryResult.summaryWordCount}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-muted/40 border border-border">
                      <div className="text-[10px] text-muted-foreground">Reading Time</div>
                      <div className="text-sm font-bold text-foreground">{summaryResult.readingTimeMinutes} min</div>
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={FileText}
                  title="No summary generated yet"
                  description="Paste text or pick a saved document on the left, then click Summarize."
                />
              )}
            </div>

            {summaryResult && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(summaryResult.summary);
                  toast.success('Summary copied to clipboard');
                }}
                className="w-full text-xs"
              >
                <Copy className="h-3.5 w-3.5 mr-1.5" />
                Copy Summary
              </Button>
            )}
          </Card>
        </div>
      )}

      {/* TAB 3: Task Suggestions */}
      {activeTab === 'meeting' && (
        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-4">
              <div>
                <CardTitle>Extract Task Suggestions</CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  Parse action items (e.g. &ldquo;TODO:&rdquo;, &ldquo;- [ ]&rdquo;, &ldquo;@user ...&rdquo;, priorities, due dates) and confirm into your Tasks board
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {savedDocs.length > 0 && (
                  <Select
                    defaultValue=""
                    onChange={handleLoadDocForTasks}
                    className="w-auto h-8 text-xs"
                    aria-label="Load document for task extraction"
                  >
                    <option value="">Load from note...</option>
                    {savedDocs.map((d) => (
                      <option key={d._id} value={d._id}>{d.title}</option>
                    ))}
                  </Select>
                )}
                <Button
                  onClick={handleProcessMeetingNotes}
                  disabled={meetingLoading || !meetingNotes.trim()}
                  size="sm"
                  className="text-xs"
                >
                  {meetingLoading ? 'Extracting...' : 'Suggest Tasks'}
                </Button>
              </div>
            </div>

            <Textarea
              rows={7}
              value={meetingNotes}
              onChange={(e) => setMeetingNotes(e.target.value)}
              placeholder={"Paste meeting notes or action list, e.g.:\n- [ ] Finalize API documentation by Friday (high)\n- TODO: Review onboarding copy by tomorrow"}
              className="font-mono text-xs leading-relaxed"
            />

            {meetingError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs">
                {meetingError}
              </div>
            )}

            {confirmSuccess && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-xs flex items-center justify-between">
                <span>{confirmSuccess}</span>
                <Link to="/tasks" className="font-medium hover:underline flex items-center gap-1">
                  Open Tasks <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            )}
          </Card>

          {meetingResult && (
            <Card className="p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-4">
                <div>
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <CheckSquare className="h-4 w-4 text-primary" />
                    Suggested Tasks ({meetingResult.extractedTasks?.length || 0})
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Review and edit titles or priorities before creating them in your workspace.
                  </p>
                </div>
                <Button
                  onClick={handleConfirmTasks}
                  disabled={confirmingTasks || (meetingResult.extractedTasks?.filter((t) => t.selected).length === 0)}
                  size="sm"
                  className="text-xs"
                >
                  {confirmingTasks ? 'Creating...' : 'Create Selected Tasks'}
                </Button>
              </div>

              {meetingResult.extractedTasks && meetingResult.extractedTasks.length > 0 ? (
                <div className="space-y-3">
                  {meetingResult.extractedTasks.map((task, idx) => (
                    <div
                      key={task.tempId || idx}
                      className={`p-4 rounded-xl border transition-opacity ${task.selected ? 'border-primary/40 bg-muted/30' : 'border-border opacity-60'
                        }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={task.selected}
                          onChange={() => handleToggleTaskSelected(idx)}
                          className="mt-1.5 h-4 w-4 rounded border-border accent-primary"
                        />

                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-4 gap-3">
                          <div className="sm:col-span-2 space-y-1">
                            <label className="block text-[10px] font-medium text-muted-foreground uppercase">Title</label>
                            <Input
                              value={task.title}
                              onChange={(e) => handleUpdateTaskField(idx, 'title', e.target.value)}
                              className="h-8 text-xs"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[10px] font-medium text-muted-foreground uppercase">Priority</label>
                            <Select
                              value={task.priority}
                              onChange={(e) => handleUpdateTaskField(idx, 'priority', e.target.value)}
                              className="h-8 text-xs"
                            >
                              <option value="low">Low</option>
                              <option value="medium">Medium</option>
                              <option value="high">High</option>
                              <option value="urgent">Urgent</option>
                            </Select>
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[10px] font-medium text-muted-foreground uppercase">Assignee</label>
                            <div className="h-8 px-2.5 rounded-lg bg-muted/50 border border-border text-xs text-foreground flex items-center truncate">
                              {task.assigneeName || 'Unassigned'}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={CheckSquare}
                  title="No action items detected"
                  description="Try formatting items as bulleted action lines (e.g. '- [ ] Update roadmap by Friday')."
                />
              )}
            </Card>
          )}
        </div>
      )}

      {/* TAB 4: Workflow Automation */}
      {activeTab === 'workflows' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-foreground">Workspace Automation Pipelines</h3>
              <p className="text-xs text-muted-foreground">
                Run configured workflows or open the full Workflow Builder to create triggers and multi-step actions.
              </p>
            </div>
            <Link to="/workflows">
              <Button size="sm" className="text-xs">
                <GitFork className="h-3.5 w-3.5 mr-1.5" />
                Open Workflow Builder
                <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
              </Button>
            </Link>
          </div>

          {workflowsLoading ? (
            <Card className="p-8 text-center text-xs text-muted-foreground">Loading workflows...</Card>
          ) : workflows.length === 0 ? (
            <EmptyState
              icon={GitFork}
              title="No workflows configured yet"
              description="Create automated pipelines triggered manually, on task events, document uploads, or schedules."
              action={
                <Link to="/workflows">
                  <Button size="sm" className="text-xs">Create Workflow</Button>
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {workflows.map((wf) => (
                <Card key={wf._id} className="p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground truncate">{wf.name}</span>
                      <Badge variant={wf.status === 'active' ? 'success' : 'secondary'} className="text-[10px] capitalize">
                        {wf.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {wf.description || 'No description provided.'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-border text-xs">
                    <span className="text-muted-foreground">
                      Trigger: <strong className="text-foreground">{wf.trigger?.type || 'manual'}</strong> • {wf.steps?.length || 0} step(s)
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleQuickRunWorkflow(wf)}
                      disabled={runningWorkflowId === wf._id}
                      className="h-7 text-xs"
                    >
                      <Play className="h-3 w-3 mr-1" />
                      {runningWorkflowId === wf._id ? 'Running...' : 'Run'}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: Templates */}
      {activeTab === 'templates' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 space-y-4">
            <div className="border-b border-border pb-3">
              <CardTitle>Template Generator</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Generate structured email drafts and project specifications from deterministic templates
              </CardDescription>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTemplateCategory('email')}
                className={`py-2 rounded-lg text-xs font-medium border transition-colors ${templateCategory === 'email'
                    ? 'bg-primary/10 border-primary/40 text-primary'
                    : 'bg-background border-border text-muted-foreground'
                  }`}
              >
                Email Drafts
              </button>
              <button
                type="button"
                onClick={() => setTemplateCategory('content')}
                className={`py-2 rounded-lg text-xs font-medium border transition-colors ${templateCategory === 'content'
                    ? 'bg-primary/10 border-primary/40 text-primary'
                    : 'bg-background border-border text-muted-foreground'
                  }`}
              >
                Project Specs &amp; Goals
              </button>
            </div>

            {templateCategory === 'email' ? (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">Email Template</label>
                <Select value={emailTemplateType} onChange={(e) => setEmailTemplateType(e.target.value)} className="text-xs">
                  <option value="task_assignment">Task Assignment Notification</option>
                  <option value="task_reminder">Task Due Reminder</option>
                  <option value="meeting_summary">Meeting Summary &amp; Decisions</option>
                  <option value="project_update">Weekly Project Update</option>
                  <option value="workflow_completion">Workflow Completion Report</option>
                </Select>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">Document Template</label>
                <Select value={contentTemplateType} onChange={(e) => setContentTemplateType(e.target.value)} className="text-xs">
                  <option value="sprint_goal">Sprint Goal (SMART Objective)</option>
                  <option value="retrospective_template">Sprint Retrospective Framework</option>
                  <option value="task_spec">Task User Story &amp; Spec</option>
                </Select>
              </div>
            )}

            <div className="space-y-3 pt-2 border-t border-border">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-foreground">Task or Topic Title</label>
                <Input
                  value={templateContext.taskTitle}
                  onChange={(e) => setTemplateContext({ ...templateContext, taskTitle: e.target.value })}
                  placeholder="e.g. Launch Customer Portal"
                  className="text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-foreground">Recipient Name</label>
                  <Input
                    value={templateContext.assigneeName}
                    onChange={(e) => setTemplateContext({ ...templateContext, assigneeName: e.target.value })}
                    placeholder="e.g. Alex"
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-foreground">Due Date</label>
                  <Input
                    type="date"
                    value={templateContext.dueDate}
                    onChange={(e) => setTemplateContext({ ...templateContext, dueDate: e.target.value })}
                    className="text-xs"
                  />
                </div>
              </div>
            </div>

            <Button onClick={handleGenerateDraft} disabled={draftLoading} className="w-full text-xs">
              {draftLoading ? 'Generating...' : 'Generate Draft'}
            </Button>
          </Card>

          <Card className="p-6 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <CardTitle>Generated Output</CardTitle>
                {copiedDraft && (
                  <Badge variant="success" className="text-[10px]">
                    <Check className="h-3 w-3 mr-1" /> Copied
                  </Badge>
                )}
              </div>

              {draftSubject && (
                <div className="p-2.5 rounded-lg bg-muted/40 border border-border text-xs font-medium text-foreground">
                  <span className="text-muted-foreground mr-2 font-normal">Subject:</span>
                  {draftSubject}
                </div>
              )}

              <Textarea
                rows={12}
                value={generatedDraft}
                onChange={(e) => setGeneratedDraft(e.target.value)}
                placeholder="Click 'Generate Draft' to populate an editable template..."
                className="font-mono text-xs leading-relaxed"
              />
            </div>

            {generatedDraft && (
              <Button variant="outline" size="sm" onClick={handleCopyDraft} className="w-full text-xs">
                <Copy className="h-3.5 w-3.5 mr-1.5" />
                Copy to Clipboard
              </Button>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

export default AIAssistant;

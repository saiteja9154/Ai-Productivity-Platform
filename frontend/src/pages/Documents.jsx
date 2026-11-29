import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Select } from '../components/ui/Select';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/Dialog';
import {
  getDocuments,
  createDocument,
  uploadDocument,
  updateDocument,
  deleteDocument,
  downloadDocument
} from '../services/api';
import { toast } from 'sonner';
import {
  FileText,
  Upload,
  Plus,
  Search,
  RefreshCw,
  Trash2,
  Edit3,
  Download,
  LayoutGrid,
  List,
  FileCode,
  FileSpreadsheet,
  FileImage,
  File,
  Eye,
  Check,
  AlertCircle,
  Calendar,
  User as UserIcon,
  Building2,
  HardDrive,
  Copy,
  Sparkles
} from 'lucide-react';

export function Documents() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters & View State
  const urlQuery = searchParams.get('q');
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const [searchTerm, setSearchTerm] = useState(() => urlQuery || '');
  const [typeFilter, setTypeFilter] = useState('ALL'); // ALL, TEXT, FILE
  const [sortBy, setSortBy] = useState('updated'); // updated | created | title | size
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    if (urlQuery !== null) {
      setSearchTerm(urlQuery);
    }
  }

  // Editor Modal
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [editorTitle, setEditorTitle] = useState('');
  const [editorDesc, setEditorDesc] = useState('');
  const [editorContent, setEditorContent] = useState('');
  const [editorTab, setEditorTab] = useState('write');

  // Upload Modal
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  // Viewer Modal & Delete Modal
  const [viewingDoc, setViewingDoc] = useState(null);
  const [deletingDoc, setDeletingDoc] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadDocuments = useCallback(async () => {
    const response = await getDocuments();
    return response.data || [];
  }, []);

  useEffect(() => {
    let active = true;
    loadDocuments()
      .then((docs) => {
        if (active) {
          setDocuments(docs);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Failed to load documents');
          toast.error('Could not load documents: ' + err.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadDocuments]);

  const handleRefresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const docs = await loadDocuments();
      setDocuments(docs);
    } catch (err) {
      setError(err.message || 'Failed to load documents');
      toast.error('Could not load documents: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEditor = (doc = null) => {
    if (doc) {
      setEditingDoc(doc);
      setEditorTitle(doc.title || '');
      setEditorDesc(doc.description || '');
      setEditorContent(doc.content || '');
    } else {
      setEditingDoc(null);
      setEditorTitle('');
      setEditorDesc('');
      setEditorContent('');
    }
    setEditorTab('write');
    setIsEditorOpen(true);
  };

  const handleSaveDocument = async (e) => {
    e.preventDefault();
    if (!editorTitle.trim()) {
      toast.error('Document title is required');
      return;
    }

    setActionLoading(true);
    try {
      if (editingDoc) {
        await updateDocument(editingDoc._id, {
          title: editorTitle.trim(),
          description: editorDesc.trim(),
          content: editorContent
        });
        toast.success('Document updated');
      } else {
        await createDocument({
          title: editorTitle.trim(),
          description: editorDesc.trim(),
          content: editorContent,
          documentType: 'TEXT'
        });
        toast.success('Document created');
      }
      setIsEditorOpen(false);
      const docs = await loadDocuments();
      setDocuments(docs);
    } catch (err) {
      toast.error(err.message || 'Failed to save document');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFileChange = (file) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size exceeds the 10MB limit');
      return;
    }
    setUploadFile(file);
    if (!uploadTitle) {
      const nameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      setUploadTitle(nameWithoutExt);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadFile) {
      toast.error('Please select a file to upload');
      return;
    }
    if (!uploadTitle.trim()) {
      toast.error('Title is required for uploaded file');
      return;
    }

    setActionLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', uploadFile);
      formData.append('title', uploadTitle.trim());
      if (uploadDesc.trim()) {
        formData.append('description', uploadDesc.trim());
      }

      await uploadDocument(formData);
      toast.success('File uploaded');
      setIsUploadOpen(false);
      setUploadFile(null);
      setUploadTitle('');
      setUploadDesc('');
      const docs = await loadDocuments();
      setDocuments(docs);
    } catch (err) {
      toast.error(err.message || 'Failed to upload document');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownload = async (doc) => {
    try {
      toast.info(`Preparing "${doc.originalFileName || doc.title}"...`);
      await downloadDocument(doc._id, doc.originalFileName || doc.title);
      toast.success('Download started');
    } catch (err) {
      toast.error(err.message || 'Download failed');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingDoc) return;
    setActionLoading(true);
    try {
      await deleteDocument(deletingDoc._id);
      toast.success('Document deleted');
      setDeletingDoc(null);
      const docs = await loadDocuments();
      setDocuments(docs);
    } catch (err) {
      toast.error(err.message || 'Failed to delete document');
    } finally {
      setActionLoading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes && bytes !== 0) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getDocumentIcon = (doc) => {
    const isFile = doc.documentType === 'FILE' || doc.fileUrl;
    if (!isFile) {
      return <FileText className="h-4 w-4 text-blue-500" />;
    }
    const mime = (doc.mimeType || '').toLowerCase();
    const name = (doc.originalFileName || doc.title || '').toLowerCase();
    if (mime.includes('pdf') || name.endsWith('.pdf')) {
      return <FileText className="h-4 w-4 text-rose-500" />;
    }
    if (mime.includes('image') || /\.(png|jpe?g|webp|gif)$/.test(name)) {
      return <FileImage className="h-4 w-4 text-emerald-500" />;
    }
    if (mime.includes('csv') || mime.includes('excel') || mime.includes('spreadsheet') || /\.(csv|xlsx?)$/.test(name)) {
      return <FileSpreadsheet className="h-4 w-4 text-amber-500" />;
    }
    if (mime.includes('json') || /\.(json|js|jsx|ts|tsx)$/.test(name)) {
      return <FileCode className="h-4 w-4 text-purple-500" />;
    }
    return <File className="h-4 w-4 text-primary" />;
  };

  const filteredDocs = documents
    .filter((doc) => {
      if (typeFilter !== 'ALL') {
        const isFile = doc.documentType === 'FILE' || Boolean(doc.fileUrl);
        if (typeFilter === 'FILE' && !isFile) return false;
        if (typeFilter === 'TEXT' && isFile) return false;
      }
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const matchTitle = doc.title?.toLowerCase().includes(term);
        const matchDesc = doc.description?.toLowerCase().includes(term);
        const matchContent = doc.content?.toLowerCase().includes(term);
        const matchFileName = doc.originalFileName?.toLowerCase().includes(term);
        const matchTeam = doc.team?.name?.toLowerCase().includes(term);
        if (!matchTitle && !matchDesc && !matchContent && !matchFileName && !matchTeam) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'title') {
        return (a.title || '').localeCompare(b.title || '');
      }
      if (sortBy === 'size') {
        return (b.fileSize || 0) - (a.fileSize || 0);
      }
      if (sortBy === 'created') {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      return new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt);
    });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Documents</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Workspace notes, specifications, and uploaded file assets ({documents.length} total)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading}
            className="text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setUploadFile(null);
              setUploadTitle('');
              setUploadDesc('');
              setIsUploadOpen(true);
            }}
            className="text-xs"
          >
            <Upload className="h-3.5 w-3.5 mr-1.5" />
            Upload File
          </Button>
          <Button
            size="sm"
            onClick={() => handleOpenEditor()}
            className="text-xs"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            New Document
          </Button>
        </div>
      </div>

      {/* Control Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            placeholder="Search by title, description, filename, or content..."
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

        <div className="flex flex-wrap items-center gap-2">
          {/* Type Filter */}
          <div className="flex items-center bg-card border border-border p-0.5 rounded-lg">
            {[
              { id: 'ALL', label: `All (${documents.length})` },
              { id: 'TEXT', label: `Notes (${documents.filter((d) => d.documentType === 'TEXT' || (!d.documentType && !d.fileUrl)).length})` },
              { id: 'FILE', label: `Files (${documents.filter((d) => d.documentType === 'FILE' || Boolean(d.fileUrl)).length})` }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  typeFilter === tab.id
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Sort */}
          <Select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-auto h-8 text-xs"
            aria-label="Sort documents"
          >
            <option value="updated">Sort: Recently updated</option>
            <option value="created">Sort: Newest created</option>
            <option value="title">Sort: Title A–Z</option>
            <option value="size">Sort: File size</option>
          </Select>

          {/* View Mode */}
          <div className="flex items-center bg-card border border-border p-0.5 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'grid' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
              title="Grid view"
              aria-label="Grid view"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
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
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <Card className="border-rose-500/30 bg-rose-500/5 p-6 text-center space-y-3">
          <AlertCircle className="h-7 w-7 text-rose-500 mx-auto" />
          <h3 className="text-sm font-semibold text-foreground">Unable to load documents</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">{error}</p>
          <Button size="sm" variant="outline" onClick={handleRefresh} className="text-xs">
            Retry
          </Button>
        </Card>
      )}

      {/* Loading Skeletons */}
      {loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="p-5 space-y-3">
              <div className="flex justify-between items-center">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-4 w-16" />
              </div>
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-8 w-full" />
            </Card>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredDocs.length === 0 && (
        <EmptyState
          icon={FileText}
          title="No documents found"
          description={
            searchTerm || typeFilter !== 'ALL'
              ? 'No documents match your active search or filter criteria.'
              : 'Create a markdown note or upload a file to start building your knowledge base.'
          }
          action={
            <>
              {(searchTerm || typeFilter !== 'ALL') && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearchTerm('');
                    setTypeFilter('ALL');
                  }}
                  className="text-xs"
                >
                  Reset Filters
                </Button>
              )}
              <Button size="sm" onClick={() => handleOpenEditor()} className="text-xs">
                <Plus className="h-3.5 w-3.5 mr-1.5" />
                New Document
              </Button>
              <Button size="sm" variant="outline" onClick={() => setIsUploadOpen(true)} className="text-xs">
                <Upload className="h-3.5 w-3.5 mr-1.5" />
                Upload File
              </Button>
            </>
          }
        />
      )}

      {/* Grid View */}
      {!loading && !error && filteredDocs.length > 0 && viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDocs.map((doc) => {
            const isFile = doc.documentType === 'FILE' || Boolean(doc.fileUrl);
            const isText = !isFile;

            return (
              <Card
                key={doc._id}
                className="hover:border-primary/40 transition-colors flex flex-col justify-between group"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-lg bg-muted border border-border flex items-center justify-center shrink-0">
                        {getDocumentIcon(doc)}
                      </div>
                      <Badge variant={isFile ? 'success' : 'info'} className="text-[10px]">
                        {isFile ? 'File' : 'Note'}
                      </Badge>
                    </div>

                    {doc.team?.name && (
                      <Badge variant="outline" className="text-[10px] truncate max-w-[120px]">
                        <Building2 className="h-3 w-3 mr-1" />
                        {doc.team.name}
                      </Badge>
                    )}
                  </div>

                  <CardTitle className="text-base group-hover:text-primary transition-colors line-clamp-1">
                    {doc.title}
                  </CardTitle>

                  {doc.description && (
                    <CardDescription className="text-xs line-clamp-2 mt-1">
                      {doc.description}
                    </CardDescription>
                  )}

                  {doc.content && (
                    <p className="text-muted-foreground text-[11px] line-clamp-3 mt-2 p-2.5 rounded-lg bg-muted/50 border border-border font-mono">
                      {doc.content}
                    </p>
                  )}
                </CardHeader>

                <CardContent className="pb-3 text-xs space-y-2">
                  <div className="flex items-center justify-between text-muted-foreground pt-2 border-t border-border">
                    <span className="flex items-center text-[11px] truncate">
                      <UserIcon className="h-3 w-3 mr-1 shrink-0" />
                      {doc.owner?.name || doc.uploadedBy?.name || 'Member'}
                    </span>
                    <span className="flex items-center text-[11px] font-mono shrink-0">
                      <Calendar className="h-3 w-3 mr-1" />
                      {new Date(doc.updatedAt || doc.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  {isFile && (
                    <div className="flex items-center justify-between text-[11px] text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1.5 rounded-lg border border-emerald-500/20">
                      <div className="flex items-center gap-1.5 truncate">
                        <HardDrive className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{doc.originalFileName || 'Uploaded file'}</span>
                      </div>
                      <span className="font-mono text-[10px] shrink-0 ml-2">
                        {formatFileSize(doc.fileSize)}
                      </span>
                    </div>
                  )}
                </CardContent>

                <CardFooter className="pt-2.5 border-t border-border flex items-center justify-between gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setViewingDoc(doc)}
                    className="flex-1 text-xs h-8"
                  >
                    <Eye className="h-3.5 w-3.5 mr-1" />
                    Preview
                  </Button>

                  {isText && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEditor(doc)}
                      className="text-xs h-8 px-2.5"
                      title="Edit document"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Button>
                  )}

                  {isFile && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownload(doc)}
                      className="text-emerald-600 dark:text-emerald-400 text-xs h-8 px-2.5"
                      title="Download file"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDeletingDoc(doc)}
                    className="text-rose-500 hover:bg-rose-500/10 text-xs h-8 px-2.5"
                    title="Delete document"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {/* List View */}
      {!loading && !error && filteredDocs.length > 0 && viewMode === 'list' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/60 text-muted-foreground text-[11px] uppercase tracking-wider border-b border-border">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">Document</th>
                  <th scope="col" className="px-4 py-3 font-medium">Type</th>
                  <th scope="col" className="px-4 py-3 font-medium">Size</th>
                  <th scope="col" className="px-4 py-3 font-medium">Owner</th>
                  <th scope="col" className="px-4 py-3 font-medium">Updated</th>
                  <th scope="col" className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredDocs.map((doc) => {
                  const isFile = doc.documentType === 'FILE' || Boolean(doc.fileUrl);

                  return (
                    <tr key={doc._id} className="hover:bg-muted/40 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-lg bg-muted border border-border flex items-center justify-center shrink-0">
                            {getDocumentIcon(doc)}
                          </div>
                          <div className="min-w-0 max-w-xs md:max-w-md">
                            <button
                              type="button"
                              onClick={() => setViewingDoc(doc)}
                              className="font-semibold text-foreground hover:text-primary text-xs truncate block text-left"
                            >
                              {doc.title}
                            </button>
                            <p className="text-muted-foreground text-[11px] truncate">
                              {doc.description || doc.originalFileName || (doc.content ? doc.content.slice(0, 60) : 'No description')}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant={isFile ? 'success' : 'info'} className="text-[10px]">
                          {isFile ? 'FILE' : 'TEXT'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-muted-foreground">
                        {isFile ? formatFileSize(doc.fileSize) : '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-foreground">
                        {doc.owner?.name || doc.uploadedBy?.name || 'Member'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[11px] text-muted-foreground font-mono">
                        {new Date(doc.updatedAt || doc.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => setViewingDoc(doc)} className="h-7 px-2" title="Preview">
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          {!isFile && (
                            <Button variant="ghost" size="sm" onClick={() => handleOpenEditor(doc)} className="h-7 px-2 text-primary" title="Edit">
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          {isFile && (
                            <Button variant="ghost" size="sm" onClick={() => handleDownload(doc)} className="h-7 px-2 text-emerald-500" title="Download">
                              <Download className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" onClick={() => setDeletingDoc(doc)} className="h-7 px-2 text-rose-500" title="Delete">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* MODAL 1: Document Editor */}
      <Dialog open={isEditorOpen} onOpenChange={setIsEditorOpen}>
        <DialogContent className="max-w-2xl" onClose={() => setIsEditorOpen(false)}>
          <form onSubmit={handleSaveDocument}>
            <DialogHeader>
              <DialogTitle>{editingDoc ? 'Edit Document' : 'Create New Document'}</DialogTitle>
              <DialogDescription>Compose markdown notes saved directly to your workspace.</DialogDescription>
            </DialogHeader>

            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">
                  Document Title <span className="text-rose-500">*</span>
                </label>
                <Input
                  required
                  placeholder="e.g. System Architecture Specification"
                  value={editorTitle}
                  onChange={(e) => setEditorTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">
                  Description <span className="text-muted-foreground font-normal">(Optional)</span>
                </label>
                <Input
                  placeholder="Short summary of this document..."
                  value={editorDesc}
                  onChange={(e) => setEditorDesc(e.target.value)}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-foreground">Content</label>
                  <div className="flex items-center bg-muted border border-border rounded-md p-0.5">
                    <button
                      type="button"
                      onClick={() => setEditorTab('write')}
                      className={`px-2.5 py-0.5 rounded text-[11px] font-medium transition-colors ${
                        editorTab === 'write' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Write
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorTab('preview')}
                      className={`px-2.5 py-0.5 rounded text-[11px] font-medium transition-colors ${
                        editorTab === 'preview' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Preview
                    </button>
                  </div>
                </div>

                {editorTab === 'write' ? (
                  <Textarea
                    rows={9}
                    placeholder="Write your document content here..."
                    value={editorContent}
                    onChange={(e) => setEditorContent(e.target.value)}
                    className="font-mono text-xs resize-y leading-relaxed"
                  />
                ) : (
                  <div className="w-full bg-background border border-border rounded-lg p-3 text-xs text-foreground min-h-[180px] max-h-[300px] overflow-y-auto whitespace-pre-wrap leading-relaxed">
                    {editorContent || <span className="text-muted-foreground italic">No content written yet.</span>}
                  </div>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setIsEditorOpen(false)} disabled={actionLoading}>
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
                    {editingDoc ? 'Update Document' : 'Save Document'}
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: Upload File */}
      <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
        <DialogContent className="max-w-xl" onClose={() => setIsUploadOpen(false)}>
          <form onSubmit={handleUploadSubmit}>
            <DialogHeader>
              <DialogTitle>Upload Document File</DialogTitle>
              <DialogDescription>Upload PDF, Markdown, CSV, Office documents, or images up to 10MB.</DialogDescription>
            </DialogHeader>

            <div className="p-6 space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    handleFileChange(e.dataTransfer.files[0]);
                  }
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-primary bg-primary/10'
                    : uploadFile
                    ? 'border-emerald-500/50 bg-emerald-500/5'
                    : 'border-border hover:border-primary/40 bg-muted/30'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept=".pdf,.txt,.md,.csv,.json,.doc,.docx,.png,.jpg,.jpeg,.webp"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileChange(e.target.files[0]);
                    }
                  }}
                />

                {uploadFile ? (
                  <div className="space-y-1.5">
                    <div className="h-9 w-9 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
                      <Check className="h-4 w-4" />
                    </div>
                    <div className="text-xs font-semibold text-foreground">{uploadFile.name}</div>
                    <div className="text-[11px] text-muted-foreground font-mono">
                      {formatFileSize(uploadFile.size)} • {uploadFile.type || 'Custom file'}
                    </div>
                    <p className="text-[10px] text-muted-foreground">Click or drag to replace</p>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="h-9 w-9 rounded-lg bg-muted text-muted-foreground flex items-center justify-center mx-auto">
                      <Upload className="h-4 w-4" />
                    </div>
                    <p className="text-xs font-medium text-foreground">
                      Drag and drop your file here, or <span className="text-primary underline">browse</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      PDF, TXT, MD, CSV, DOC, DOCX, Images (Max 10MB)
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">
                  Display Title <span className="text-rose-500">*</span>
                </label>
                <Input
                  required
                  placeholder="Title for the uploaded document"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">
                  Description <span className="text-muted-foreground font-normal">(Optional)</span>
                </label>
                <Input
                  placeholder="Short description of this file asset..."
                  value={uploadDesc}
                  onChange={(e) => setUploadDesc(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setIsUploadOpen(false)} disabled={actionLoading}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={actionLoading || !uploadFile}>
                {actionLoading ? (
                  <>
                    <RefreshCw className="h-3 w-3 mr-1.5 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-3.5 w-3.5 mr-1" />
                    Upload File
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 3: View Document Details */}
      <Dialog open={Boolean(viewingDoc)} onOpenChange={(open) => !open && setViewingDoc(null)}>
        {viewingDoc && (
          <DialogContent className="max-w-2xl" onClose={() => setViewingDoc(null)}>
            <DialogHeader className="pr-10">
              <div className="flex items-center gap-2 mb-1">
                <Badge variant={viewingDoc.documentType === 'FILE' || viewingDoc.fileUrl ? 'success' : 'info'} className="text-[10px]">
                  {viewingDoc.documentType === 'FILE' || viewingDoc.fileUrl ? 'File Asset' : 'Markdown Note'}
                </Badge>
                {viewingDoc.team?.name && (
                  <Badge variant="outline" className="text-[10px]">{viewingDoc.team.name}</Badge>
                )}
              </div>
              <DialogTitle className="text-lg">{viewingDoc.title}</DialogTitle>
              {viewingDoc.description && (
                <DialogDescription>{viewingDoc.description}</DialogDescription>
              )}
              <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground pt-2">
                <span>Owner: <strong className="text-foreground">{viewingDoc.owner?.name || viewingDoc.uploadedBy?.name || 'Member'}</strong></span>
                <span>•</span>
                <span>Created: {new Date(viewingDoc.createdAt).toLocaleString()}</span>
                <span>•</span>
                <span>Updated: {new Date(viewingDoc.updatedAt || viewingDoc.createdAt).toLocaleString()}</span>
              </div>
            </DialogHeader>

            <div className="p-6 max-h-[55vh] overflow-y-auto space-y-4">
              {(viewingDoc.documentType === 'FILE' || viewingDoc.fileUrl) && (
                <div className="p-4 rounded-xl border border-border bg-muted/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                      {getDocumentIcon(viewingDoc)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {viewingDoc.originalFileName || viewingDoc.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground font-mono">
                        {formatFileSize(viewingDoc.fileSize)} • {viewingDoc.mimeType || 'Application file'}
                      </p>
                    </div>
                  </div>
                  <Button size="sm" onClick={() => handleDownload(viewingDoc)} className="text-xs shrink-0">
                    <Download className="h-3.5 w-3.5 mr-1.5" />
                    Download
                  </Button>
                </div>
              )}

              {viewingDoc.content && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Document Content
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(viewingDoc.content);
                        toast.success('Content copied to clipboard');
                      }}
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      <Copy className="h-3 w-3" />
                      Copy
                    </button>
                  </div>
                  <div className="p-4 rounded-xl border border-border bg-muted/30 text-xs text-foreground leading-relaxed whitespace-pre-wrap select-text">
                    {viewingDoc.content}
                  </div>
                </div>
              )}

              {!viewingDoc.content && !viewingDoc.fileUrl && viewingDoc.documentType !== 'FILE' && (
                <p className="text-xs text-muted-foreground italic text-center py-4">
                  No text content recorded for this document.
                </p>
              )}
            </div>

            <DialogFooter className="justify-between">
              <div className="flex items-center gap-2">
                {viewingDoc.documentType !== 'FILE' && !viewingDoc.fileUrl && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const doc = viewingDoc;
                        setViewingDoc(null);
                        handleOpenEditor(doc);
                      }}
                      className="text-xs"
                    >
                      <Edit3 className="h-3.5 w-3.5 mr-1.5" />
                      Edit
                    </Button>
                    {viewingDoc.content && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const docId = viewingDoc._id;
                          setViewingDoc(null);
                          navigate(`/ai?tab=summarize&docId=${docId}`);
                        }}
                        className="text-xs"
                      >
                        <Sparkles className="h-3.5 w-3.5 mr-1.5 text-primary" />
                        Summarize in AI Studio
                      </Button>
                    )}
                  </>
                )}
              </div>

              <Button size="sm" variant="outline" onClick={() => setViewingDoc(null)} className="text-xs">
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      {/* MODAL 4: Delete Confirmation */}
      <Dialog open={Boolean(deletingDoc)} onOpenChange={(open) => !open && setDeletingDoc(null)}>
        {deletingDoc && (
          <DialogContent className="max-w-md" onClose={() => setDeletingDoc(null)}>
            <DialogHeader>
              <DialogTitle>Delete Document?</DialogTitle>
              <DialogDescription>
                Are you sure you want to permanently delete <strong>&ldquo;{deletingDoc.title}&rdquo;</strong>?
                {deletingDoc.documentType === 'FILE' && ' The uploaded file will also be removed from storage.'}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button size="sm" variant="outline" onClick={() => setDeletingDoc(null)} disabled={actionLoading}>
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

export default Documents;

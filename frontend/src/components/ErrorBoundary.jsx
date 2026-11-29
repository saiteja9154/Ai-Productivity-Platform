import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './ui/Button';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('Application render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-border bg-card p-6 text-center space-y-4 shadow-lg">
            <div className="h-11 w-11 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 flex items-center justify-center mx-auto">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-base font-semibold">Something went wrong</h1>
              <p className="text-xs text-muted-foreground">
                {this.state.error?.message || 'An unexpected error occurred while rendering this view.'}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2">
              <Button
                size="sm"
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  window.location.href = '/';
                }}
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                Reload App
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

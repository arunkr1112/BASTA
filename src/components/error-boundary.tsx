import { Component, type ErrorInfo, type ReactNode } from 'react';

import { ErrorState } from '@/components/error-state';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught', error, info.componentStack);
    }
  }

  private reset = () => this.setState({ error: null });

  override render() {
    if (this.state.error) {
      return (
        this.props.fallback ?? (
          <div className="p-6">
            <ErrorState
              title="This section crashed"
              description={this.state.error.message}
              onRetry={this.reset}
            />
          </div>
        )
      );
    }
    return this.props.children;
  }
}

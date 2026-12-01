import { Component, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  resetKey: string;
}

interface ErrorBoundaryState {
  failed: boolean;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  componentDidUpdate(prev: ErrorBoundaryProps) {
    if (prev.resetKey !== this.props.resetKey && this.state.failed) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="card mx-auto mt-16 max-w-md text-center">
        <p className="font-medium">Cet écran a rencontré une erreur.</p>
        <p className="mt-1 text-xs text-dim">Change d'onglet ou réessaie.</p>
        <button className="btn-primary mt-4" onClick={() => this.setState({ failed: false })}>
          Réessayer
        </button>
      </div>
    );
  }
}

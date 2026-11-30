import { Component } from 'react';

/** Last-resort safety net: recover from unexpected render errors gracefully. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Unexpected error', error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="fatal" role="alert">
        <h1>Something went wrong</h1>
        <p>The game hit an unexpected problem. Your statistics are safe.</p>
        <button type="button" className="btn btn-primary btn-md" onClick={() => window.location.reload()}>
          Reload game
        </button>
      </div>
    );
  }
}

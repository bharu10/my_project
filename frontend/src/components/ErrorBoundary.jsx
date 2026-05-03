// frontend/src/components/ErrorBoundary.jsx
import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by ErrorBoundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-red-50 p-8">
          <div className="max-w-2xl mx-auto">
            <h1 className="text-3xl font-bold text-red-600 mb-4">⚠️ Application Error</h1>
            <div className="bg-white border-2 border-red-200 rounded-lg p-6 mb-6">
              <h2 className="text-xl font-semibold text-red-700 mb-2">Error Details:</h2>
              <pre className="bg-red-50 p-4 rounded overflow-auto text-sm text-red-900 font-mono">
                {this.state.error?.toString()}
              </pre>
            </div>
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-6">
              <h2 className="text-lg font-semibold text-blue-700 mb-2">📋 Troubleshooting:</h2>
              <ol className="list-decimal list-inside space-y-2 text-blue-900">
                <li>Open browser Developer Tools (F12 or Ctrl+Shift+I)</li>
                <li>Go to Console tab</li>
                <li>Check for error messages</li>
                <li>Make sure the backend is running on port 3000</li>
                <li>Try refreshing the page (Ctrl+R or Cmd+R)</li>
                <li>Clear browser cache (Ctrl+Shift+Delete)</li>
              </ol>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

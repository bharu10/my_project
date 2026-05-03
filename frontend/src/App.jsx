// frontend/src/App.jsx
import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import GeneratorPage from './pages/TestCaseGenerator/GeneratorPage';
import ResultsPage from './pages/TestCaseGenerator/ResultsPage';
import ProfilePage from './pages/ProfilePage';
import ScriptGeneratorPage from './pages/TestScriptGenerator/ScriptGeneratorPage';
import ScriptResultsPage from './pages/TestScriptGenerator/ScriptResultsPage';
import FeatureGeneratorPage from './pages/FeatureGenerator/FeatureGeneratorPage';
import AdminRAGDashboard from './rag_pipeline/pages/AdminRAGDashboard';
import RAGGeneratorPage from './rag_pipeline/pages/RAGGeneratorPage';
import RAGResultsPage from './rag_pipeline/pages/ResultsPage';
import EvaluationPage from './deepeval/pages/EvaluationPage';
import NoCodeAutomationGeneratorPage from './pages/NoCodeAutomation/GeneratorPage';
import NoCodeAutomationCodeEditorPage from './pages/NoCodeAutomation/CodeEditorPage';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';

function App() {
  const { isInitialized, isAuthenticated, initializeAuth } = useAuthStore();

  useEffect(() => {
    console.log('App mounted, initializing auth...');
    initializeAuth();
  }, [initializeAuth]);

  console.log('App rendering, isInitialized:', isInitialized);

  if (!isInitialized) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin h-10 w-10 border-4 border-indigo-600 border-r-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />} />
            <Route path="/signup" element={isAuthenticated ? <Navigate to="/" replace /> : <SignupPage />} />
            
            {/* Test Case Generator Routes */}
            <Route 
              path="/generate" 
              element={<ProtectedRoute><GeneratorPage /></ProtectedRoute>} 
            />
            <Route 
              path="/results/:storyId" 
              element={<ProtectedRoute><ResultsPage /></ProtectedRoute>} 
            />
            
            {/* Test Script Generator Routes */}
            <Route 
              path="/generate-script" 
              element={<ProtectedRoute><ScriptGeneratorPage /></ProtectedRoute>} 
            />
            <Route 
              path="/scripts/:storyId" 
              element={<ProtectedRoute><ScriptResultsPage /></ProtectedRoute>} 
            />
            
            {/* Feature Generator Route */}
            <Route 
              path="/feature-generator" 
              element={<ProtectedRoute><FeatureGeneratorPage /></ProtectedRoute>} 
            />
            
            {/* User Profile */}
            <Route 
              path="/profile" 
              element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} 
            />
            
            {/* RAG Pipeline Routes */}
            <Route 
              path="/admin/rag-dashboard" 
              element={<ProtectedRoute><AdminRAGDashboard /></ProtectedRoute>} 
            />
            <Route 
              path="/admin/rag-generate" 
              element={<ProtectedRoute><RAGGeneratorPage /></ProtectedRoute>} 
            />
            <Route 
              path="/admin/rag-results/:storyId" 
              element={<ProtectedRoute><RAGResultsPage /></ProtectedRoute>} 
            />
            
            {/* DeepEval Evaluation Routes */}
            <Route 
              path="/deepeval/evaluate" 
              element={<ProtectedRoute><EvaluationPage /></ProtectedRoute>} 
            />
            
            {/* No-Code Automation Routes */}
            <Route 
              path="/admin/automation-generator" 
              element={<ProtectedRoute><NoCodeAutomationGeneratorPage /></ProtectedRoute>} 
            />
            <Route 
              path="/admin/automation/editor" 
              element={<ProtectedRoute><NoCodeAutomationCodeEditorPage /></ProtectedRoute>} 
            />
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </ErrorBoundary>
  );
}

export default App;

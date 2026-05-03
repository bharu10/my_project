// frontend/src/pages/HomePage.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

function HomePage() {
  const { isAuthenticated } = useAuthStore();

  const quickLinks = [
    {
      to: isAuthenticated ? '/generate' : '/signup',
      icon: '📋',
      label: 'Test Cases',
      subtitle: 'Generate cases from stories',
      color: 'from-blue-600 to-blue-700'
    },
    {
      to: isAuthenticated ? '/generate-script' : '/signup',
      icon: '🤖',
      label: 'Test Scripts',
      subtitle: 'Automated script generation',
      color: 'from-purple-600 to-purple-700'
    },
    {
      to: isAuthenticated ? '/feature-generator' : '/signup',
      icon: '🔄',
      label: 'Feature Files',
      subtitle: 'Gherkin feature generation',
      color: 'from-green-600 to-green-700'
    },
    {
      to: isAuthenticated ? '/admin/rag-dashboard' : '/signup',
      icon: '🧠',
      label: 'RAG Dashboard',
      subtitle: 'Retrieval-augmented generation',
      color: 'from-indigo-600 to-indigo-700'
    },
    {
      to: isAuthenticated ? '/admin/automation-generator' : '/signup',
      icon: '⚙️',
      label: 'No-Code Builder',
      subtitle: 'Visual automation builder',
      color: 'from-orange-600 to-orange-700'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      {/* Hero Section */}
      <section className="pt-20 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold mb-6">
                <span className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></span>
                ✨ AI-Powered Testing Platform
              </div>
              <h1 className="text-6xl sm:text-7xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 leading-tight">
                Quality Testing<br />Reimagined
              </h1>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
                Transform user stories into comprehensive test cases and automated scripts using cutting-edge AI. 
                Save time, improve coverage, and ship with confidence at scale.
              </p>
            </div>

            {/* Quick Action Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3 pt-8">
              {quickLinks.map((link, idx) => (
                <Link
                  key={idx}
                  to={link.to}
                  className={`group relative overflow-hidden rounded-xl bg-gradient-to-br ${link.color} text-white p-1 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1`}
                >
                  <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-10 transition-opacity"></div>
                  <div className="relative bg-gradient-to-br from-gray-900/10 to-transparent backdrop-blur px-4 py-5 h-full flex flex-col items-center justify-center text-center">
                    <div className="text-3xl mb-2">{link.icon}</div>
                    <div className="font-bold text-sm">{link.label}</div>
                    <div className="text-xs opacity-90 mt-1">{link.subtitle}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Generator Comparison Section */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {/* Test Case Generator Card */}
        <div className="group h-full bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden hover:-translate-y-1 border border-gray-100">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 px-6 py-8 border-b border-blue-200">
            <div className="text-5xl mb-3">📋</div>
            <h2 className="text-xl font-bold text-gray-900">Test Case Generator</h2>
          </div>
          <div className="p-6 flex flex-col h-full">
            <p className="text-sm text-gray-600 mb-6 flex-grow">
              Automatically generate comprehensive test cases from user stories and acceptance criteria using AI intelligence.
            </p>
            <div className="space-y-3 mb-6 flex-grow">
              <div className="flex items-start gap-3">
                <span className="text-blue-600 text-lg flex-shrink-0 mt-0.5">✓</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">AI-Generated Test Cases</p>
                  <p className="text-xs text-gray-600">Cover all acceptance criteria and edge cases</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-blue-600 text-lg flex-shrink-0 mt-0.5">✓</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">Quality Scoring</p>
                  <p className="text-xs text-gray-600">Confidence metrics for each test case</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-blue-600 text-lg flex-shrink-0 mt-0.5">✓</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">Smart Validation</p>
                  <p className="text-xs text-gray-600">Detect duplicates and ensure diversity</p>
                </div>
              </div>
            </div>
            <Link
              to={isAuthenticated ? '/generate' : '/signup'}
              className="group/btn relative w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg hover:bg-blue-700 hover:-translate-y-0.5 active:translate-y-0"
            >
              <span className="relative">{isAuthenticated ? 'Start Generating' : 'Get Started'}</span>
            </Link>
          </div>
        </div>

        {/* Test Script Generator Card */}
        <div className="group h-full bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden hover:-translate-y-1 border border-gray-100">
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 px-6 py-8 border-b border-purple-200">
            <div className="text-5xl mb-3">🤖</div>
            <h2 className="text-xl font-bold text-gray-900">Test Script Generator</h2>
          </div>
          <div className="p-6 flex flex-col h-full">
            <p className="text-sm text-gray-600 mb-6 flex-grow">
              Generate ready-to-execute automated test scripts in multiple frameworks and programming languages.
            </p>
            <div className="space-y-3 mb-6 flex-grow">
              <div className="flex items-start gap-3">
                <span className="text-purple-600 text-lg flex-shrink-0 mt-0.5">✓</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">Multi-Framework Support</p>
                  <p className="text-xs text-gray-600">Cypress, Playwright, Selenium, Pytest</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-purple-600 text-lg flex-shrink-0 mt-0.5">✓</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">7+ Languages</p>
                  <p className="text-xs text-gray-600">JavaScript, Python, Java, C#, Ruby, Go, TypeScript</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-purple-600 text-lg flex-shrink-0 mt-0.5">✓</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">Framework-Aware</p>
                  <p className="text-xs text-gray-600">Best practices for each framework</p>
                </div>
              </div>
            </div>
            <Link
              to={isAuthenticated ? '/generate-script' : '/signup'}
              className="group/btn relative w-full bg-purple-600 text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg hover:bg-purple-700 hover:-translate-y-0.5 active:translate-y-0"
            >
              <span className="relative">{isAuthenticated ? 'Start Generating' : 'Get Started'}</span>
            </Link>
          </div>
        </div>

        {/* Feature File Generator Card */}
        <div className="group h-full bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden hover:-translate-y-1 border border-gray-100">
          <div className="bg-gradient-to-br from-green-50 to-green-100 px-6 py-8 border-b border-green-200">
            <div className="text-5xl mb-3">🔄</div>
            <h2 className="text-xl font-bold text-gray-900">Feature & Script Generator</h2>
          </div>
          <div className="p-6 flex flex-col h-full">
            <p className="text-sm text-gray-600 mb-6 flex-grow">
              Convert test cases to Gherkin feature files and generate test scripts in multiple frameworks.
            </p>
            <div className="space-y-3 mb-6 flex-grow">
              <div className="flex items-start gap-3">
                <span className="text-green-600 text-lg flex-shrink-0 mt-0.5">✓</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">Gherkin Conversion</p>
                  <p className="text-xs text-gray-600">Transform test cases to feature files</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-green-600 text-lg flex-shrink-0 mt-0.5">✓</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">Feature-Based Scripts</p>
                  <p className="text-xs text-gray-600">Generate from Gherkin syntax</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-green-600 text-lg flex-shrink-0 mt-0.5">✓</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">Edit & Download</p>
                  <p className="text-xs text-gray-600">Review, modify, and export</p>
                </div>
              </div>
            </div>
            <Link
              to={isAuthenticated ? '/feature-generator' : '/signup'}
              className="group/btn relative w-full bg-green-600 text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg hover:bg-green-700 hover:-translate-y-0.5 active:translate-y-0"
            >
              <span className="relative">{isAuthenticated ? 'Start Generating' : 'Get Started'}</span>
            </Link>
          </div>
        </div>

        {/* RAG Dashboard Card */}
        <div className="group h-full bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden hover:-translate-y-1 border border-gray-100">
          <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 px-6 py-8 border-b border-indigo-200">
            <div className="text-5xl mb-3">🧠</div>
            <h2 className="text-xl font-bold text-gray-900">RAG Dashboard</h2>
          </div>
          <div className="p-6 flex flex-col h-full">
            <p className="text-sm text-gray-600 mb-6 flex-grow">
              Advanced Retrieval-Augmented Generation engine for intelligent test case generation using your knowledge base.
            </p>
            <div className="space-y-3 mb-6 flex-grow">
              <div className="flex items-start gap-3">
                <span className="text-indigo-600 text-lg flex-shrink-0 mt-0.5">✓</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">Smart Retrieval</p>
                  <p className="text-xs text-gray-600">Vector, keyword, and hybrid search</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-indigo-600 text-lg flex-shrink-0 mt-0.5">✓</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">Context-Aware Generation</p>
                  <p className="text-xs text-gray-600">Leverage existing knowledge base</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-indigo-600 text-lg flex-shrink-0 mt-0.5">✓</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">Performance Analytics</p>
                  <p className="text-xs text-gray-600">Track metrics and optimize</p>
                </div>
              </div>
            </div>
            <Link
              to={isAuthenticated ? '/admin/rag-dashboard' : '/signup'}
              className="group/btn relative w-full bg-indigo-600 text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg hover:bg-indigo-700 hover:-translate-y-0.5 active:translate-y-0"
            >
              <span className="relative">{isAuthenticated ? 'Open Dashboard' : 'Get Started'}</span>
            </Link>
          </div>
        </div>

        {/* No-Code Automation Card */}
        <div className="group h-full bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden hover:-translate-y-1 border border-gray-100">
          <div className="bg-gradient-to-br from-orange-50 to-orange-100 px-6 py-8 border-b border-orange-200">
            <div className="text-5xl mb-3">⚙️</div>
            <h2 className="text-xl font-bold text-gray-900">No-Code Automation</h2>
          </div>
          <div className="p-6 flex flex-col h-full">
            <p className="text-sm text-gray-600 mb-6 flex-grow">
              Create automated test scripts without writing code using our visual no-code builder.
            </p>
            <div className="space-y-3 mb-6 flex-grow">
              <div className="flex items-start gap-3">
                <span className="text-orange-600 text-lg flex-shrink-0 mt-0.5">✓</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">Visual Builder</p>
                  <p className="text-xs text-gray-600">Drag-and-drop test creation</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-orange-600 text-lg flex-shrink-0 mt-0.5">✓</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">Record & Playback</p>
                  <p className="text-xs text-gray-600">Capture user interactions</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-orange-600 text-lg flex-shrink-0 mt-0.5">✓</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">Code Generation</p>
                  <p className="text-xs text-gray-600">Export executable scripts</p>
                </div>
              </div>
            </div>
            <Link
              to={isAuthenticated ? '/admin/automation-generator' : '/signup'}
              className="group/btn relative w-full bg-orange-600 text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg hover:bg-orange-700 hover:-translate-y-0.5 active:translate-y-0"
            >
              <span className="relative">{isAuthenticated ? 'Start Automating' : 'Get Started'}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Why Choose Our Platform?</h2>
            <p className="text-xl text-gray-600">Powerful features built for modern QA teams</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: '⚡',
                title: 'AI-Powered Generation',
                description: 'Leverages advanced LLMs to generate intelligent, comprehensive test assets in seconds'
              },
              {
                icon: '🎯',
                title: 'Quality Focused',
                description: 'Rule-based validation ensures all cases meet acceptance criteria and cover edge cases'
              },
              {
                icon: '📊',
                title: 'Confidence Scoring',
                description: 'Multi-factor scoring helps prioritize and validate all generated test assets'
              },
              {
                icon: '⚙️',
                title: 'Smart Validation',
                description: 'Detects duplicates, ensures diversity, and validates completeness automatically'
              },
              {
                icon: '📥',
                title: 'Multiple Export Formats',
                description: 'Export to Excel, JSON, CSV, and feature files for seamless integration'
              },
              {
                icon: '🔒',
                title: 'Enterprise Ready',
                description: 'JWT authentication, rate limiting, and comprehensive audit logging built-in'
              }
            ].map((feature, idx) => (
              <div key={idx} className="group relative bg-white border border-gray-200 rounded-xl p-8 hover:shadow-xl hover:border-blue-300 transition-all duration-300">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-xl"></div>
                <div className="relative">
                  <div className="text-4xl mb-4">{feature.icon}</div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">{feature.title}</h3>
                  <p className="text-gray-600">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-blue-600 to-indigo-600">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-white mb-4">Ready to Transform Your Testing?</h2>
          <p className="text-xl text-blue-100 mb-8">Join teams that are saving hours on test case generation</p>
          {!isAuthenticated && (
            <Link
              to="/signup"
              className="inline-block px-8 py-4 bg-white text-blue-600 rounded-lg font-bold hover:bg-blue-50 transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-1"
            >
              Get Started Free →
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}

export default HomePage;

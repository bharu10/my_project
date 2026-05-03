// frontend/src/components/Navbar.jsx
import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

function Navbar() {
  const { user, logout, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleGeneratorSelect = (path) => {
    navigate(path);
    setIsDropdownOpen(false);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
      <nav className="bg-indigo-600 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo/Home Link */}
            <Link to="/" className="text-2xl font-bold hover:text-indigo-200 transition">
              ⚙️ QA Automation
            </Link>

            {/* Navigation Links */}
            <div className="flex items-center gap-6">
              {isAuthenticated ? (
                <>
                  {/* Generators Dropdown */}
                  <div className="relative" ref={dropdownRef}>
                    <button
                      onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                      className="hover:text-indigo-200 transition font-medium flex items-center gap-1"
                    >
                      Generators
                      <svg 
                        className={`w-4 h-4 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`}
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                      </svg>
                    </button>

                    {/* Dropdown Menu */}
                    {isDropdownOpen && (
                      <div className="absolute right-0 mt-2 w-64 bg-white text-gray-800 rounded-lg shadow-xl z-50">
                        <button
                          onClick={() => handleGeneratorSelect('/generate')}
                          className="block w-full text-left px-4 py-3 hover:bg-indigo-50 transition border-b border-gray-200 font-medium"
                        >
                          📋 Test Case Generator
                        </button>
                        <button
                          onClick={() => handleGeneratorSelect('/generate-script')}
                          className="block w-full text-left px-4 py-3 hover:bg-indigo-50 transition border-b border-gray-200 font-medium"
                        >
                          🤖 Test Script Generator
                        </button>
                        <button
                          onClick={() => handleGeneratorSelect('/feature-generator')}
                          className="block w-full text-left px-4 py-3 hover:bg-indigo-50 transition border-b border-gray-200 font-medium"
                        >
                          🔄 Feature & Script Generator
                        </button>
                        <button
                          onClick={() => handleGeneratorSelect('/admin/automation-generator')}
                          className="block w-full text-left px-4 py-3 hover:bg-orange-50 transition border-b border-gray-200 font-medium text-orange-700"
                        >
                          🎬 No-Code Automation
                        </button>
                        <div className="border-t border-gray-200">
                          <button
                            onClick={() => handleGeneratorSelect('/admin/rag-dashboard')}
                            className="block w-full text-left px-4 py-3 hover:bg-purple-50 transition font-medium text-purple-700"
                          >
                            🧠 RAG Dashboard
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <Link to="/profile" className="hover:text-indigo-200 transition font-medium">
                    {user?.email || 'Profile'}
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="bg-indigo-700 hover:bg-indigo-800 px-4 py-2 rounded-lg transition"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="hover:text-indigo-200 transition font-medium">
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    className="bg-white text-indigo-600 hover:bg-indigo-50 px-4 py-2 rounded-lg font-medium transition"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>
    );
}

export default Navbar;

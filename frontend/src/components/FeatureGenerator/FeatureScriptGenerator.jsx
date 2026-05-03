// frontend/src/components/FeatureGenerator/FeatureScriptGenerator.jsx
import React, { useState } from 'react';
import { useFeatureGeneratorStore } from '../../store/featureGeneratorStore';
import LoadingSpinner from '../LoadingSpinner';
import './FeatureScriptGenerator.css';

export default function FeatureScriptGenerator({ featureText, onScriptsGenerated }) {
  const [framework, setFramework] = useState('cypress');
  const [language, setLanguage] = useState('javascript');
  const [isGenerating, setIsGenerating] = useState(false);

  const { generateScriptsFromFeature } = useFeatureGeneratorStore();

  const frameworks = ['cypress', 'playwright', 'selenium', 'pytest'];
  const languages = {
    cypress: ['javascript', 'typescript'],
    playwright: ['javascript', 'typescript', 'python', 'java', 'csharp'],
    selenium: ['java', 'python', 'csharp', 'ruby'],
    pytest: ['python']
  };

  const handleGenerateScripts = async (e) => {
    e.preventDefault();
    setIsGenerating(true);

    try {
      await generateScriptsFromFeature(featureText, framework, language);
      onScriptsGenerated();
    } catch (err) {
      console.error('Generation failed:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFrameworkChange = (e) => {
    const newFramework = e.target.value;
    setFramework(newFramework);
    // Reset language to first available for new framework
    setLanguage(languages[newFramework]?.[0] || 'javascript');
  };

  return (
    <div className="feature-script-generator">
      <form onSubmit={handleGenerateScripts} className="generator-form">
        <div className="form-section">
          <h3>Select Target Framework & Language</h3>

          <div className="form-group">
            <label htmlFor="framework">Test Framework</label>
            <select
              id="framework"
              value={framework}
              onChange={handleFrameworkChange}
              className="form-control"
              disabled={isGenerating}
            >
              {frameworks.map((fw) => (
                <option key={fw} value={fw}>
                  {fw.charAt(0).toUpperCase() + fw.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="language">Programming Language</label>
            <select
              id="language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="form-control"
              disabled={isGenerating}
            >
              {(languages[framework] || ['javascript']).map((lang) => (
                <option key={lang} value={lang}>
                  {lang.charAt(0).toUpperCase() + lang.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="selection-summary">
            <p>
              <strong>Output:</strong> {framework.toUpperCase()} test script in {language.toUpperCase()}
            </p>
          </div>
        </div>

        <div className="form-actions">
          {isGenerating ? (
            <>
              <LoadingSpinner />
              <p className="generating-text">Generating scripts from feature file...</p>
            </>
          ) : (
            <button type="submit" className="btn btn-primary btn-large">
              Generate Test Scripts
            </button>
          )}
        </div>
      </form>

      <div className="feature-preview">
        <h4>Feature File Preview</h4>
        <pre className="preview-text">{featureText.substring(0, 300)}...</pre>
      </div>
    </div>
  );
}

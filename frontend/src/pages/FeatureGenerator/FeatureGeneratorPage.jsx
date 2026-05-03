// frontend/src/pages/FeatureGenerator/FeatureGeneratorPage.jsx
import React, { useState } from 'react';
import { useFeatureGeneratorStore } from '../../store/featureGeneratorStore';
import FeatureFileViewer from '../../components/FeatureGenerator/FeatureFileViewer';
import FeatureScriptGenerator from '../../components/FeatureGenerator/FeatureScriptGenerator';
import ScriptViewerEditor from '../../components/FeatureGenerator/ScriptViewerEditor';
import LoadingSpinner from '../../components/LoadingSpinner';
import Alert from '../../components/Alert';
import './FeatureGeneratorPage.css';

export default function FeatureGeneratorPage() {
  const [activeStep, setActiveStep] = useState('select'); // select, review, generate, scripts

  const {
    featureText,
    isLoadingFeature,
    isLoadingScripts,
    generatedScripts,
    error,
    convertTextToFeature,
    setFeatureText,
    clearError,
    reset
  } = useFeatureGeneratorStore();

  const [featureTitle, setFeatureTitle] = useState('');
  const [stepsText, setStepsText] = useState('');
  const [preconditions, setPreconditions] = useState('');
  const [expectedResult, setExpectedResult] = useState('');

  const handleConvertToFeature = async () => {
    if (!stepsText.trim()) {
      return;
    }

    try {
      await convertTextToFeature({
        title: featureTitle || 'Feature from Test Steps',
        stepsText,
        preconditions,
        expectedResult
      });
      setActiveStep('review');
    } catch (err) {
      console.error('Conversion failed:', err);
    }
  };

  const handleGenerateScripts = async () => {
    if (!featureText) {
      return;
    }
    setActiveStep('generate');
  };

  const handleScriptsGenerated = () => {
    setActiveStep('scripts');
  };

  const handleReset = () => {
    reset();
    setActiveStep('select');
    setFeatureTitle('');
    setStepsText('');
    setPreconditions('');
    setExpectedResult('');
  };

  return (
    <div className="feature-generator-page">
      <div className="page-header">
        <h1>Feature File to Test Script Generator</h1>
        <p>Convert test cases to Gherkin feature files and generate test scripts in multiple frameworks</p>
      </div>

      {error && (
        <div className="alert-container">
          <Alert
            type="error"
            title="Error"
            message={error}
            onDismiss={clearError}
          />
        </div>
      )}

      <div className="feature-generator-container">
        {/* Step Indicator */}
        <div className="steps-indicator">
          <div className={`step ${activeStep === 'select' ? 'active' : ''} ${['select', 'review', 'generate', 'scripts'].includes(activeStep) ? 'completed' : ''}`}>
            <div className="step-number">1</div>
            <div className="step-label">Enter Test Steps</div>
          </div>
          <div className={`step ${activeStep === 'review' ? 'active' : ''} ${['review', 'generate', 'scripts'].includes(activeStep) ? 'completed' : ''}`}>
            <div className="step-number">2</div>
            <div className="step-label">Review Feature</div>
          </div>
          <div className={`step ${['generate', 'scripts'].includes(activeStep) ? 'active' : ''} ${activeStep === 'scripts' ? 'completed' : ''}`}>
            <div className="step-number">3</div>
            <div className="step-label">Generate Scripts</div>
          </div>
          <div className={`step ${activeStep === 'scripts' ? 'active' : ''}`}>
            <div className="step-number">4</div>
            <div className="step-label">View Scripts</div>
          </div>
        </div>

        {/* Step Content */}
        <div className="steps-content">
{/* Step 1: Enter Test Steps */}
          {activeStep === 'select' && (
            <div className="step-content">
              <h2>Step 1: Enter Test Steps</h2>
              <p>Paste your test steps as text and convert them into a Gherkin feature file.</p>

              <div className="form-group">
                <label htmlFor="featureTitle">Feature Title</label>
                <input
                  id="featureTitle"
                  type="text"
                  value={featureTitle}
                  onChange={(e) => setFeatureTitle(e.target.value)}
                  className="form-control"
                  placeholder="e.g., User Registration Flow"
                />
              </div>

              <div className="form-group">
                <label htmlFor="preconditions">Preconditions (optional)</label>
                <input
                  id="preconditions"
                  type="text"
                  value={preconditions}
                  onChange={(e) => setPreconditions(e.target.value)}
                  className="form-control"
                  placeholder="e.g., User is on the signup page"
                />
              </div>

              <div className="form-group">
                <label htmlFor="stepsText">Test Steps</label>
                <textarea
                  id="stepsText"
                  value={stepsText}
                  onChange={(e) => setStepsText(e.target.value)}
                  className="form-control textarea-large"
                  placeholder="Enter one step per line, for example:\n1. Navigate to signup page\n2. Enter email and password\n3. Click Register"
                />
              </div>

              <div className="form-group">
                <label htmlFor="expectedResult">Expected Result (optional)</label>
                <input
                  id="expectedResult"
                  type="text"
                  value={expectedResult}
                  onChange={(e) => setExpectedResult(e.target.value)}
                  className="form-control"
                  placeholder="e.g., Account is created successfully"
                />
              </div>

              <div className="button-group">
                <button
                  className="btn btn-primary"
                  onClick={handleConvertToFeature}
                >
                  Convert to Feature File
                </button>
              </div>
            </div>
          )}


          {/* Step 2: Review Feature */}
          {activeStep === 'review' && featureText && (
            <div className="step-content">
              <h2>Step 2: Review Feature File</h2>
              <FeatureFileViewer
                featureText={featureText}
                onEdit={setFeatureText}
                editable={true}
              />
              <div className="button-group">
                <button
                  className="btn btn-primary"
                  onClick={handleGenerateScripts}
                >
                  Generate Scripts
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => setActiveStep('select')}
                >
                  Back
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Generate Scripts */}
          {activeStep === 'generate' && featureText && (
            <div className="step-content">
              <h2>Step 3: Generate Test Scripts</h2>
              {isLoadingScripts ? (
                <LoadingSpinner />
              ) : (
                <>
                  <FeatureScriptGenerator
                    featureText={featureText}
                    onScriptsGenerated={handleScriptsGenerated}
                  />
                  <button
                    className="btn btn-secondary"
                    onClick={() => setActiveStep('review')}
                    style={{ marginTop: '1rem' }}
                  >
                    Back
                  </button>
                </>
              )}
            </div>
          )}

          {/* Step 4: View Scripts */}
          {activeStep === 'scripts' && generatedScripts.length > 0 && (
            <div className="step-content">
              <h2>Step 4: Generated Scripts</h2>
              <ScriptViewerEditor scripts={generatedScripts} />
              <div className="button-group">
                <button
                  className="btn btn-primary"
                  onClick={handleReset}
                >
                  Generate Another
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => setActiveStep('generate')}
                >
                  Back
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import '../styles/metricsDisplay.css';

const MetricsDisplay = ({ evaluation }) => {
  if (!evaluation || !evaluation.metrics) {
    return <div className="metrics-empty">No evaluation data</div>;
  }

  const metrics = evaluation.metrics;
  const verdict = evaluation.overall_verdict;

  const getMetricColor = (score, metricName) => {
    if (metricName === 'bias' || metricName === 'hallucination') {
      // For these metrics, lower is better
      if (score <= 0.2) return '#10b981'; // green
      if (score <= 0.35) return '#f59e0b'; // yellow
      return '#ef4444'; // red
    } else {
      // For other metrics, higher is better
      if (score >= 0.75) return '#10b981'; // green
      if (score >= 0.6) return '#f59e0b'; // yellow
      return '#ef4444'; // red
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pass':
        return '✅';
      case 'fail':
        return '❌';
      case 'warning':
        return '⚠️';
      default:
        return '•';
    }
  };

  return (
    <div className="metrics-display">
      {/* Metrics Grid */}
      <div className="metrics-grid">
        {Object.entries(metrics).map(([metricName, metricData]) => {
          const percentage = (metricData.score * 100).toFixed(1);
          const color = getMetricColor(metricData.score, metricName);
          const displayName = metricName
            .split('_')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');

          return (
            <div key={metricName} className="metric-card">
              <div className="metric-header">
                <h4 className="metric-name">{displayName}</h4>
                <span className="metric-status">
                  {getStatusIcon(metricData.status)}
                </span>
              </div>

              <div className="metric-score">
                <div
                  className="score-circle"
                  style={{
                    background: `conic-gradient(${color} 0deg ${
                      metricData.score * 360
                    }deg, #e5e7eb ${metricData.score * 360}deg)`
                  }}
                >
                  <span className="score-text">{percentage}%</span>
                </div>
              </div>

              <div className="metric-details">
                <div className="detail-row">
                  <span className="detail-label">Status:</span>
                  <span className={`detail-value status-${metricData.status}`}>
                    {metricData.status.toUpperCase()}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Threshold:</span>
                  <span className="detail-value">
                    {(metricData.threshold * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Overall Verdict */}
      <div className="overall-verdict-section">
        <h3 className="verdict-title">📋 Overall Assessment</h3>

        <div className="verdict-content">
          <div className="verdict-card">
            <div className="verdict-row">
              <span className="verdict-label">Quality Rating:</span>
              <span className={`verdict-value rating-${verdict.quality_rating}`}>
                {verdict.quality_rating.toUpperCase()}
              </span>
            </div>

            <div className="verdict-row">
              <span className="verdict-label">Composite Score:</span>
              <span className="verdict-value">
                {(verdict.composite_score * 100).toFixed(1)}%
              </span>
            </div>

            <div className="verdict-row">
              <span className="verdict-label">Status:</span>
              <span className={`verdict-status ${verdict.passed ? 'passed' : 'failed'}`}>
                {verdict.passed ? '✅ PASSED' : '❌ FAILED'}
              </span>
            </div>

            {verdict.failed_metrics.length > 0 && (
              <div className="verdict-row">
                <span className="verdict-label">Failed Metrics:</span>
                <span className="failed-metrics">
                  {verdict.failed_metrics.join(', ')}
                </span>
              </div>
            )}

            <div className="verdict-recommendation">
              <span className="rec-label">Recommendation:</span>
              <p className="rec-text">{verdict.recommendation}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MetricsDisplay;

// frontend/src/components/FeedbackRecorder.jsx
import React, { useState } from 'react';
import { useRAGStore } from '../rag_pipeline/store/ragStore';
import { useAuthStore } from '../store/authStore';

export const FeedbackRecorder = ({ storyId, testCaseId, onClose, onSuccess }) => {
  const { recordFeedback, ragEnabled } = useRAGStore();
  const { token } = useAuthStore();

  const [feedback, setFeedback] = useState({
    rating: 4,
    isUseful: true,
    notes: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setError(null);

    try {
      await recordFeedback(storyId, testCaseId, feedback, token);
      setSuccess(true);
      setTimeout(() => {
        onSuccess?.();
        onClose?.();
      }, 1500);
    } catch (err) {
      setError(err.message || 'Failed to record feedback');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-md w-full max-h-96 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-500 to-purple-600 px-6 py-4">
          <h2 className="text-xl font-bold text-white">💬 Feedback</h2>
          <p className="text-blue-100 text-sm">Help us improve test case generation</p>
        </div>

        {success ? (
          <div className="flex flex-col items-center justify-center p-8 text-center">
            <div className="text-5xl mb-3">✅</div>
            <p className="text-lg font-semibold text-gray-800">Thank you!</p>
            <p className="text-gray-600 text-sm mt-1">Your feedback helps us improve</p>
          </div>
        ) : (
          <div className="p-6 space-y-4 overflow-y-auto max-h-80">
            {/* Rating */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                How would you rate these test cases?
              </label>
              <div className="flex gap-2 justify-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setFeedback({ ...feedback, rating: star })}
                    className={`text-3xl transition-transform ${
                      star <= feedback.rating
                        ? 'text-yellow-400 scale-110'
                        : 'text-gray-300 hover:scale-105'
                    }`}
                    disabled={isSubmitting}
                  >
                    ★
                  </button>
                ))}
              </div>
              <p className="text-center text-xs text-gray-500 mt-1">
                {feedback.rating === 1 && 'Poor'}
                {feedback.rating === 2 && 'Fair'}
                {feedback.rating === 3 && 'Good'}
                {feedback.rating === 4 && 'Very Good'}
                {feedback.rating === 5 && 'Excellent'}
              </p>
            </div>

            {/* Usefulness */}
            <div>
              <label className="flex items-center cursor-pointer bg-blue-50 p-3 rounded">
                <input
                  type="checkbox"
                  checked={feedback.isUseful}
                  onChange={(e) => setFeedback({ ...feedback, isUseful: e.target.checked })}
                  disabled={isSubmitting}
                  className="w-4 h-4 text-blue-600 bg-white border-gray-300 rounded"
                />
                <span className="ml-2 text-sm font-medium text-gray-700">
                  These test cases are useful for my project
                </span>
              </label>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Additional Notes (optional)
              </label>
              <textarea
                value={feedback.notes}
                onChange={(e) => setFeedback({ ...feedback, notes: e.target.value })}
                disabled={isSubmitting}
                placeholder="e.g., Missing edge cases, could improve coverage..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 resize-none h-20"
              />
            </div>

            {ragEnabled && (
              <div className="bg-purple-50 border border-purple-200 rounded p-2 text-xs text-purple-700">
                ✓ Your feedback on RAG-enhanced results helps us optimize our retrieval system
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-800 px-3 py-2 rounded text-sm">
                ⚠️ {error}
              </div>
            )}
          </div>
        )}

        {!success && (
          <div className="bg-gray-50 px-6 py-4 flex gap-2 justify-end border-t">
            <button
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-gray-700 font-medium border border-gray-300 rounded-md hover:bg-gray-100 disabled:opacity-50"
            >
              Skip
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
            >
              {isSubmitting ? '⏳ Saving' : '✓ Submit'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FeedbackRecorder;

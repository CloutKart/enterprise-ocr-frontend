// hooks/useWebSocketOCR.js - Updated to use ocrClient service
import { useState } from 'react';
import ocrClient from '../services/ocrClient';

export const useWebSocketOCR = (wsUrl) => {
  const [isProcessing, setIsProcessing] = useState(false);

  /**
   * @param {File}        file
   * @param {Function}    onPageResult      - called with each page result
   * @param {Function}    onProgress        - called with progress updates
   * @param {string}      mode              - 'single' | 'dual'
   * @param {object|null} schema            - initial JSON Schema
   * @param {Function}    onTableDetected   - interactive table schema callback
   * @param {string}      pagesSpec         - optional page selection e.g. "3" or "1-5" (blank = all)
   */
  const processFileStream = async (file, onPageResult, onProgress, mode = 'single', schema = null, onTableDetected = null, pagesSpec = '') => {
    try {
      setIsProcessing(true);
      console.log(`[useWebSocketOCR] Starting streaming upload for ${file.name} (mode: ${mode})`);
      if (schema) console.log('[useWebSocketOCR] User schema attached:', schema);

      const result = await ocrClient.uploadFileStreaming(file, {
        onTaskCreated: (data) => {
          console.log('[useWebSocketOCR] Task created:', data.task_id);
        },
        onTableDetected: (data, replyCallback) => {
          if (onTableDetected) {
            onTableDetected(data, replyCallback);
          } else {
            replyCallback(null);
          }
        },
        onProgress: (progressData) => {
          // Only fire onPageResult during the OCR phase (not during chunk upload)
          // Upload phase sends page: 0 and text: null — skip those
          if (onPageResult && progressData.phase === 'ocr' && progressData.page > 0) {
            onPageResult({
              pageNumber: progressData.page,
              extractedText: progressData.text,
              error: null,
              confidence: progressData.confidence,
              preview: progressData.preview,
              has_table: progressData.has_table,
              session_id: progressData.session_id
            });
          }

          // Always forward progress updates
          if (onProgress) {
            onProgress({
              totalPages: progressData.totalPages,
              currentPage: progressData.page,
              percentage: progressData.progress
            });
          }
        },
        onComplete: (completeData) => {
          console.log('[useWebSocketOCR] Processing complete');
          setIsProcessing(false);
        },
        onError: (error) => {
          console.error('[useWebSocketOCR] Error:', error);
          setIsProcessing(false);
        },
        onCancel: (data) => {
          console.log('[useWebSocketOCR] Task cancelled');
          setIsProcessing(false);
        }
      }, mode, schema, pagesSpec);   // ← schema + page selection forwarded to ocrClient

      return result;
    } catch (error) {
      console.error('[useWebSocketOCR] Stream processing failed:', error);
      setIsProcessing(false);
      throw error;
    }
  };

  return { processFileStream, isProcessing };
};
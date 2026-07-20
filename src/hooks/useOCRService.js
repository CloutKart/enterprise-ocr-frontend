// hooks/useOCRService.js - Updated to use ocrClient service
import { useState, useCallback } from 'react';
import ocrClient from '../services/ocrClient';

export const useOCRService = (apiUrl) => {
  const [loading, setLoading] = useState(false);

  const processFile = useCallback(async (file, onProgress, mode = 'single') => {
    setLoading(true);

    try {
      console.log(`[useOCRService] Starting batch upload for: ${file.name} (mode: ${mode})`);

      const result = await ocrClient.uploadFileBatch(file, 'eng', mode);

      // Simulate progress for batch upload (since it completes all at once)
      if (onProgress) {
        onProgress(50);
        setTimeout(() => onProgress(100), 100);
      }

      // Convert backend format to what frontend expects
      if (result.success && result.pages) {
        const formattedResults = result.pages.map((pageData) => ({
          pageNumber: pageData.page,
          text: pageData.text || '',
          extractedText: pageData.text || '',
          tokenCount: pageData.text ? pageData.text.split(/\s+/).length : 0,
          error: pageData.error,
          confidence: null,
          preview: pageData.preview || null
        }));

        return formattedResults;
      } else {
        throw new Error(result.error || 'Processing failed');
      }

    } catch (error) {
      console.error('[useOCRService] Error:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  return {
    processFile,
    loading
  };
};

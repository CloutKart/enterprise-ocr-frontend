


















// src/App.js
import React, { useState, useEffect } from "react";
import { Zap, LayoutGrid, FileText, Settings, User } from "lucide-react";
import FileUpload from "./components/FileUpload";
import "./App.css";

import ongcLogo from "./assets/ongcLogo.jpg";
import ocrClient from "./services/ocrClient";

function App() {
  // State for AI Document Assistant
  const [chatVisible, setChatVisible] = useState(false);
  const [currentDocumentText, setCurrentDocumentText] = useState('');
  const [currentDocumentName, setCurrentDocumentName] = useState('');
  const [sessionReady, setSessionReady] = useState(false);

  // Initialize session on app mount
  useEffect(() => {
    const initSession = async () => {
      try {
        await ocrClient.ensureSession();
        setSessionReady(true);
        console.log('[App] Session initialized successfully');
      } catch (error) {
        console.error('[App] Failed to initialize session:', error);
        // Still set ready to true to allow UI to render
        setSessionReady(true);
      }
    };

    initSession();
  }, []);


  // Handler for when OCR processing is complete
  const handleOCRComplete = (ocrResults, fileName) => {
    console.log('[App] OCR Complete:', ocrResults.length, 'pages processed');

    // Combine all extracted text from all pages
    const allText = ocrResults
      .filter(page => !page.error && page.extractedText)
      .map(page => `Page ${page.pageNumber}:\n${page.extractedText}`)
      .join('\n\n---\n\n');

    if (allText.trim()) {
      setCurrentDocumentText(allText);
      setCurrentDocumentName(fileName || 'Document');

      console.log('[App] Document text set for AI Assistant:', allText.length, 'characters');
      console.log('[App] Document name:', fileName);
    }
  };

  return (
    <div className="app-wrapper">
      <FileUpload onOCRComplete={handleOCRComplete} />
    </div>
  );
}

export default App;


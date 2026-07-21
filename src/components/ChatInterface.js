import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send,
  Bot,
  User,
  Sparkles,
  Copy,
  RotateCcw,
  X
} from 'lucide-react';
import ocrClient from '../services/ocrClient';
import thinkerAscii from '../assets/thinker-ascii.png';
import './ChatInterface.css';

const TypewriterMessage = ({ text, isLast, onTypingStart, onTypingComplete }) => {
  const [displayedText, setDisplayedText] = useState('');
  
  const latestProps = useRef({ isLast, onTypingStart, onTypingComplete });
  useEffect(() => {
    latestProps.current = { isLast, onTypingStart, onTypingComplete };
  });

  useEffect(() => {
    setDisplayedText('');
    if (latestProps.current.isLast && latestProps.current.onTypingStart) {
      latestProps.current.onTypingStart();
    }
    let index = 0;
    const interval = setInterval(() => {
      setDisplayedText(prev => prev + text.charAt(index));
      index++;
      if (index >= text.length) {
        clearInterval(interval);
        if (latestProps.current.isLast && latestProps.current.onTypingComplete) {
          latestProps.current.onTypingComplete();
        }
      }
    }, 15);
    
    return () => {
      clearInterval(interval);
      if (latestProps.current.isLast && latestProps.current.onTypingComplete) {
        latestProps.current.onTypingComplete();
      }
    };
  }, [text]);

  return (
    <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>
      {displayedText}
    </p>
  );
};

const CatWalker = ({ isActive }) => {
  const walkFrames = [
    `    /\\_/\\\n___/ o.o \\\n(___      /\n   //   // `,
    `    /\\_/\\\n___/ -.- \\\n(___      /\n    \\\\   \\\\ `
  ];
  const sitFrame = `    /\\_/\\\n___/ o.o \\\n(___      /\n    ""  "" `;
  const sleepFrame = `   zZz     \n    /\\_/\\  \n___/ -.- \\ \n(_______)/ `;

  const [phase, setPhase] = useState('sleepLeft');
  const [walkTick, setWalkTick] = useState(0);

  useEffect(() => {
    let t;
    if (isActive && phase === 'sleepLeft') {
      t = setTimeout(() => setPhase('walkRight'), 50);
    }
    return () => clearTimeout(t);
  }, [isActive, phase]);

  useEffect(() => {
    let timeout;
    if (isActive) {
      if (phase === 'walkRight') timeout = setTimeout(() => setPhase('sitRight'), 3000);
      else if (phase === 'sitRight') timeout = setTimeout(() => setPhase('walkLeft'), 2000);
      else if (phase === 'walkLeft') timeout = setTimeout(() => setPhase('sitLeft'), 3000);
      else if (phase === 'sitLeft') timeout = setTimeout(() => setPhase('walkRight'), 2000);
    } else {
      if (phase === 'walkRight' || phase === 'sitRight' || phase === 'sitLeft') {
        setPhase('walkLeft');
      } else if (phase === 'walkLeft') {
        timeout = setTimeout(() => setPhase('sleepLeft'), 3000);
      }
    }
    return () => clearTimeout(timeout);
  }, [phase, isActive]);

  useEffect(() => {
    if (phase.startsWith('walk')) {
      const timer = setInterval(() => setWalkTick(t => t + 1), 200);
      return () => clearInterval(timer);
    }
  }, [phase]);

  const isWalking = phase.startsWith('walk');
  
  let currentFrame;
  if (isWalking) currentFrame = walkFrames[walkTick % 2];
  else if (phase.startsWith('sit')) currentFrame = sitFrame;
  else if (phase === 'sleepLeft') currentFrame = sleepFrame;
  else currentFrame = walkFrames[0];

  return (
    <div className="cat-walker-container">
      <div className={`cat-walker-inner ${phase}`}>
        {currentFrame}
      </div>
    </div>
  );
};

const ChatInterface = ({ extractedText, isVisible, onClose, documentName = "" }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isLoading && !isTyping && inputRef.current) {
      setTimeout(() => {
        if (inputRef.current) inputRef.current.focus();
      }, 10);
    }
  }, [isLoading, isTyping]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auto-analysis when document is loaded
  const performAutoAnalysis = useCallback(async () => {
    if (!extractedText) return;

    try {
      console.log('[Chat] Starting auto-analysis...');
      const formData = new FormData();
      formData.append('extracted_text', extractedText);
      formData.append('document_name', documentName);
      formData.append('analysis_type', 'summary');

      const apiBase = (process.env.REACT_APP_OCR_API_URL || `http://${window.location.hostname}:8000/upload/`)
        .replace('/upload/', '');
      const response = await fetch(`${apiBase}/analyze/`, {

        method: 'POST',
        body: formData
      });

      console.log('[Chat] Auto-analysis response status:', response.status);
      const result = await response.json();
      console.log('[Chat] Auto-analysis result:', result);

      if (result.success) {
        const autoMessage = {
          id: Date.now() + 1,
          sender: 'ai',
          text: `Quick Analysis:\n\n${result.analysis}`,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, autoMessage]);
      }
    } catch (error) {
      console.error('Auto-analysis error:', error);
    }
  }, [extractedText, documentName]);

  // Initialize chat with welcome message and auto-analysis
  useEffect(() => {
    if (isVisible && extractedText && messages.length === 0) {
      console.log('[Chat] Initializing chat interface...');
      setMessages([{
        id: Date.now(),
        sender: 'ai',
        text: `Hi! I've analyzed your document content. I can help you with summaries, explanations, questions, or any analysis of the extracted text. What would you like to know?`,
        timestamp: new Date()
      }]);

      // Auto-generate initial analysis
      performAutoAnalysis();
    }
  }, [isVisible, extractedText, messages.length, performAutoAnalysis]);

  // Updated sendMessage function using ocrClient service
  const sendMessage = async (message, extractedTextContent = null) => {
    if (!message.trim()) return;

    const userMessage = {
      id: Date.now(),
      sender: 'user',
      text: message.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      console.log('[Chat] Sending message via ocrClient:', message);

      // Convert messages to the format expected by backend
      const conversationHistory = messages.map(msg => ({
        role: msg.sender === 'user' ? 'user' : 'assistant',
        content: msg.text
      }));

      // RAG chatbot: routes to the SQL and/or prose lane over the knowledge base.
      // Numbers come from SQL rows (never computed by the model) and the provenance /
      // unverified-data warnings are computed server-side from the database.
      const apiBase = (process.env.REACT_APP_OCR_API_URL || `http://${window.location.hostname}:8000/upload/`)
        .replace('/upload/', '');
      const form = new FormData();
      form.append('message', message);
      if (ocrClient.sessionId) form.append('session_id', ocrClient.sessionId);

      const response = await fetch(`${apiBase}/rag-chat/`, { method: 'POST', body: form });
      const result = await response.json();
      console.log('[Chat] RAG response:', result);

      if (result && result.answer) {
        // Append provenance + warnings as plain text so the existing renderer shows them.
        const parts = [result.answer];
        if (result.citations && result.citations.length) {
          const src = result.citations
            .map(c => `${c.filename} p${c.page}`)
            .filter((v, i, a) => a.indexOf(v) === i)
            .slice(0, 4)
            .join(', ');
          if (src) parts.push(`\nSources: ${src}`);
        }
        if (result.warnings && result.warnings.length) {
          parts.push('\n' + result.warnings.join('\n'));
        }
        const aiMessage = {
          id: Date.now() + 1,
          sender: 'ai',
          text: parts.join('\n'),
          timestamp: new Date()
        };
        setMessages(prev => [...prev, aiMessage]);
      } else {
        throw new Error(result?.error || 'Chat request failed');
      }
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage = {
        id: Date.now() + 1,
        sender: 'ai',
        text: "I'm experiencing some technical difficulties connecting to the AI service. Please check if the backend server is running and try again.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    const message = input.trim();
    setInput('');
    await sendMessage(message);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const copyMessage = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      console.error('Copy failed:', error);
    }
  };

  const clearChat = () => {
    setMessages([]);
    // Reinitialize with welcome message
    if (extractedText) {
      setMessages([{
        id: Date.now(),
        sender: 'ai',
        text: `Hi! I've analyzed your document content. I can help you with summaries, explanations, questions, or any analysis of the extracted text. What would you like to know?`,
        timestamp: new Date()
      }]);
    }
  };



  if (!isVisible) return null;

  return (
    <div className="chat-interface">
      <div className="chat-header">
        <div className="chat-title">
          <h3>Thinker</h3>
          {documentName && <span className="document-name">{documentName}</span>}
        </div>
        <div className="chat-controls">
          <button onClick={clearChat} className="control-btn" title="Clear chat">
            <RotateCcw size={16} />
          </button>
          <button onClick={onClose} className="control-btn close-btn" title="Close chat">
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="chat-messages">
        {messages.map((message, index) => {
          const isLast = index === messages.length - 1;
          return (
            <div key={message.id} className={`message ${message.sender}`}>
              <div className="message-avatar">
                {message.sender === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div className="message-content">
                <div className="message-bubble">
                  {message.sender === 'ai' ? (
                    <TypewriterMessage 
                      text={message.text} 
                      isLast={isLast} 
                      onTypingStart={() => setIsTyping(true)}
                      onTypingComplete={() => setIsTyping(false)}
                    />
                  ) : (
                    <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{message.text}</p>
                  )}
                  <button
                    onClick={() => copyMessage(message.text)}
                    className="copy-message-btn"
                    title="Copy message"
                  >
                    <Copy size={12} />
                  </button>
                </div>
                <span className="message-time">
                  {message.timestamp.toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="message ai">
            <div className="message-avatar">
              <Bot size={16} />
            </div>
            <div className="message-content">
              <div className="message-bubble loading">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>



      <div className="chat-input-container">
        <div className="chat-input" style={{ position: 'relative' }}>
          <CatWalker isActive={isLoading || isTyping} />
          {(isLoading || isTyping) && (
            <div className="thinker-wrapper">
              <img src={thinkerAscii} className="thinker-art" alt="thinking..." />
            </div>
          )}
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask about the document content..."
            disabled={isLoading || isTyping}
            rows={input.split('\n').length}
            style={{ minHeight: '20px', maxHeight: '100px' }}
          />

          {(isLoading || isTyping) ? (
            <div className="hmm-text">&lt;hmm&gt;</div>
          ) : (
            <button
              onClick={handleSend}
              disabled={!input.trim()}
              className="send-btn"
            >
              <Send size={18} />
            </button>
          )}
        </div>
        {extractedText && (
          <div className="input-status">
            <span>Document loaded ({extractedText.length} characters)</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatInterface;

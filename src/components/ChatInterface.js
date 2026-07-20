// import React, { useState, useRef, useEffect } from 'react';
// import { 
//   Send, 
//   Bot, 
//   User, 
//   Sparkles,
//   Copy,
//   RotateCcw,
//   X
// } from 'lucide-react';
// import './ChatInterface.css';

// const ChatInterface = ({ extractedText, isVisible, onClose }) => {
//   const [messages, setMessages] = useState([]);
//   const [input, setInput] = useState('');
//   const [isLoading, setIsLoading] = useState(false);
//   const messagesEndRef = useRef(null);

//   const scrollToBottom = () => {
//     messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//   };

//   useEffect(() => {
//     scrollToBottom();
//   }, [messages]);

//   // Initialize chat with welcome message
//   useEffect(() => {
//     if (isVisible && extractedText && messages.length === 0) {
//       setMessages([{
//         id: Date.now(),
//         sender: 'ai',
//         text: `Hi! I've analyzed your document content. I can help you with summaries, explanations, questions, or any analysis of the extracted text. What would you like to know?`,
//         timestamp: new Date()
//       }]);
//     }
//   }, [isVisible, extractedText, messages.length]);

//   const handleSend = async () => {
//     if (!input.trim()) return;

//     const userMessage = {
//       id: Date.now(),
//       sender: 'user',
//       text: input.trim(),
//       timestamp: new Date()
//     };

//     setMessages(prev => [...prev, userMessage]);
//     setInput('');
//     setIsLoading(true);

//     try {
//       // TODO: Replace with your actual LLM API call
//       // For now, simulating AI response
//       await new Promise(resolve => setTimeout(resolve, 1500));

//       const aiMessage = {
//         id: Date.now() + 1,
//         sender: 'ai',
//         text: generateAIResponse(userMessage.text, extractedText),
//         timestamp: new Date()
//       };

//       setMessages(prev => [...prev, aiMessage]);
//     } catch (error) {
//       console.error('Chat error:', error);
//       const errorMessage = {
//         id: Date.now() + 1,
//         sender: 'ai',
//         text: "I'm experiencing some technical difficulties. Please try again in a moment.",
//         timestamp: new Date()
//       };
//       setMessages(prev => [...prev, errorMessage]);
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const generateAIResponse = (userQuestion, documentText) => {
//     // Simple demo responses - replace with actual LLM integration
//     const question = userQuestion.toLowerCase();

//     if (question.includes('summary') || question.includes('summarize')) {
//       return `Here's a summary of your document:\n\nBased on the extracted text, I can see this document contains ${documentText.split(' ').length} words across ${documentText.split('\n\n---\n\n').length} page(s). The main content appears to focus on [analyze your specific content here].\n\nWould you like me to elaborate on any specific section?`;
//     }

//     if (question.includes('key points') || question.includes('main points')) {
//       return `Here are the key points I've identified:\n\n• Point 1: [First major topic from your text]\n• Point 2: [Second important element]\n• Point 3: [Third significant aspect]\n\nThese points represent the core themes in your document. Would you like me to expand on any of these?`;
//     }

//     if (question.includes('explain') || question.includes('what')) {
//       return `Based on your document content, I can explain that [provide context-specific explanation]. The text suggests [analysis based on content].\n\nWould you like me to dive deeper into any particular aspect?`;
//     }

//     return `I understand you're asking: "${userQuestion}"\n\nBased on your document content, I can help analyze and explain the information. The extracted text contains valuable information that I can break down for you.\n\n🤖 **Note**: This is a demo response. Connect this to your preferred LLM API (OpenAI, Anthropic, etc.) for actual intelligent responses.\n\nWould you like me to focus on any specific part of your document?`;
//   };

//   const handleKeyPress = (e) => {
//     if (e.key === 'Enter' && !e.shiftKey) {
//       e.preventDefault();
//       handleSend();
//     }
//   };

//   const copyMessage = async (text) => {
//     try {
//       await navigator.clipboard.writeText(text);
//     } catch (error) {
//       console.error('Copy failed:', error);
//     }
//   };

//   const clearChat = () => {
//     setMessages([]);
//   };

//   const suggestedQuestions = [
//     "Summarize this document",
//     "What are the key points?",
//     "Explain the main concepts",
//     "Find important dates or numbers"
//   ];

//   if (!isVisible) return null;

//   return (
//     <div className="chat-interface">
//       <div className="chat-header">
//         <div className="chat-title">
//           <Sparkles size={20} />
//           <h3>AI Document Assistant</h3>
//         </div>
//         <div className="chat-controls">
//           <button onClick={clearChat} className="control-btn" title="Clear chat">
//             <RotateCcw size={16} />
//           </button>
//           <button onClick={onClose} className="control-btn close-btn" title="Close chat">
//             <X size={16} />
//           </button>
//         </div>
//       </div>

//       <div className="chat-messages">
//         {messages.map((message) => (
//           <div key={message.id} className={`message ${message.sender}`}>
//             <div className="message-avatar">
//               {message.sender === 'user' ? <User size={16} /> : <Bot size={16} />}
//             </div>
//             <div className="message-content">
//               <div className="message-bubble">
//                 <p>{message.text}</p>
//                 <button 
//                   onClick={() => copyMessage(message.text)}
//                   className="copy-message-btn"
//                   title="Copy message"
//                 >
//                   <Copy size={12} />
//                 </button>
//               </div>
//               <span className="message-time">
//                 {message.timestamp.toLocaleTimeString([], { 
//                   hour: '2-digit', 
//                   minute: '2-digit' 
//                 })}
//               </span>
//             </div>
//           </div>
//         ))}

//         {isLoading && (
//           <div className="message ai">
//             <div className="message-avatar">
//               <Bot size={16} />
//             </div>
//             <div className="message-content">
//               <div className="message-bubble loading">
//                 <div className="typing-indicator">
//                   <span></span>
//                   <span></span>
//                   <span></span>
//                 </div>
//               </div>
//             </div>
//           </div>
//         )}

//         <div ref={messagesEndRef} />
//       </div>

//       {messages.length === 1 && (
//         <div className="suggested-questions">
//           <p>Try asking:</p>
//           <div className="suggestions">
//             {suggestedQuestions.map((question, index) => (
//               <button
//                 key={index}
//                 onClick={() => setInput(question)}
//                 className="suggestion-btn"
//               >
//                 {question}
//               </button>
//             ))}
//           </div>
//         </div>
//       )}

//       <div className="chat-input-container">
//         <div className="chat-input">
//           <textarea
//             value={input}
//             onChange={(e) => setInput(e.target.value)}
//             onKeyPress={handleKeyPress}
//             placeholder="Ask about the document content..."
//             disabled={isLoading}
//             rows={1}
//           />
//           <button 
//             onClick={handleSend}
//             disabled={!input.trim() || isLoading}
//             className="send-btn"
//           >
//             <Send size={18} />
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default ChatInterface;









// import React, { useState, useRef, useEffect } from 'react';
// import { 
//   Send, 
//   Bot, 
//   User, 
//   Sparkles,
//   Copy,
//   RotateCcw,
//   X
// } from 'lucide-react';
// import './ChatInterface.css';

// const ChatInterface = ({ extractedText, isVisible, onClose, documentName = "" }) => {
//   const [messages, setMessages] = useState([]);
//   const [input, setInput] = useState('');
//   const [isLoading, setIsLoading] = useState(false);
//   const messagesEndRef = useRef(null);

//   const scrollToBottom = () => {
//     messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//   };

//   useEffect(() => {
//     scrollToBottom();
//   }, [messages]);

//   // Initialize chat with welcome message and auto-analysis
//   useEffect(() => {
//     if (isVisible && extractedText && messages.length === 0) {
//       setMessages([{
//         id: Date.now(),
//         sender: 'ai',
//         text: `Hi! I've analyzed your document content. I can help you with summaries, explanations, questions, or any analysis of the extracted text. What would you like to know?`,
//         timestamp: new Date()
//       }]);

//       // Auto-generate initial analysis
//       performAutoAnalysis();
//     }
//   }, [isVisible, extractedText]);

//   // Auto-analysis when document is loaded
//   const performAutoAnalysis = async () => {
//     if (!extractedText) return;

//     try {
//       const formData = new FormData();
//       formData.append('extracted_text', extractedText);
//       formData.append('document_name', documentName);
//       formData.append('analysis_type', 'summary');

//       const response = await fetch('http://localhost:8000/analyze/', {
//         method: 'POST',
//         body: formData
//       });

//       const result = await response.json();

//       if (result.success) {
//         const autoMessage = {
//           id: Date.now() + 1,
//           sender: 'ai',
//           text: `📄 **Quick Analysis**:\n\n${result.analysis}`,
//           timestamp: new Date()
//         };
//         setMessages(prev => [...prev, autoMessage]);
//       }
//     } catch (error) {
//       console.error('Auto-analysis error:', error);
//     }
//   };

//   // Updated sendMessage function that connects to your backend
//   const sendMessage = async (message, extractedTextContent = null) => {
//     if (!message.trim()) return;

//     const userMessage = {
//       id: Date.now(),
//       sender: 'user',
//       text: message.trim(),
//       timestamp: new Date()
//     };

//     setMessages(prev => [...prev, userMessage]);
//     setIsLoading(true);

//     try {
//       const formData = new FormData();
//       formData.append('message', message);
//       formData.append('extracted_text', extractedTextContent || extractedText || '');
//       formData.append('document_name', documentName);

//       // Convert messages to the format expected by backend
//       const conversationHistory = messages.map(msg => ({
//         role: msg.sender === 'user' ? 'user' : 'assistant',
//         content: msg.text
//       }));
//       formData.append('conversation_history', JSON.stringify(conversationHistory));

//       const response = await fetch('http://localhost:8000/chat/', {
//         method: 'POST',
//         body: formData
//       });

//       const result = await response.json();

//       if (result.success) {
//         const aiMessage = {
//           id: Date.now() + 1,
//           sender: 'ai',
//           text: result.response,
//           timestamp: new Date()
//         };
//         setMessages(prev => [...prev, aiMessage]);
//       } else {
//         throw new Error(result.error || 'Chat request failed');
//       }
//     } catch (error) {
//       console.error('Chat error:', error);
//       const errorMessage = {
//         id: Date.now() + 1,
//         sender: 'ai',
//         text: "I'm experiencing some technical difficulties connecting to the AI service. Please check if the backend server is running and try again.",
//         timestamp: new Date()
//       };
//       setMessages(prev => [...prev, errorMessage]);
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const handleSend = async () => {
//     if (!input.trim()) return;
//     const message = input.trim();
//     setInput('');
//     await sendMessage(message);
//   };

//   const handleKeyPress = (e) => {
//     if (e.key === 'Enter' && !e.shiftKey) {
//       e.preventDefault();
//       handleSend();
//     }
//   };

//   const copyMessage = async (text) => {
//     try {
//       await navigator.clipboard.writeText(text);
//     } catch (error) {
//       console.error('Copy failed:', error);
//     }
//   };

//   const clearChat = () => {
//     setMessages([]);
//     // Reinitialize with welcome message
//     if (extractedText) {
//       setMessages([{
//         id: Date.now(),
//         sender: 'ai',
//         text: `Hi! I've analyzed your document content. I can help you with summaries, explanations, questions, or any analysis of the extracted text. What would you like to know?`,
//         timestamp: new Date()
//       }]);
//     }
//   };

//   // Quick action buttons for common requests
//   const quickActions = [
//     { label: "Summarize Document", prompt: "Please provide a comprehensive summary of this document." },
//     { label: "Key Points", prompt: "What are the main key points or important information in this document?" },
//     { label: "Find Dates", prompt: "Extract all dates mentioned in this document." },
//     { label: "Find Numbers", prompt: "List all important numbers, amounts, or quantities mentioned." },
//     { label: "Ask Questions", prompt: "What questions can I ask about this document?" }
//   ];

//   const handleQuickAction = (prompt) => {
//     setInput(prompt);
//   };

//   if (!isVisible) return null;

//   return (
//     <div className="chat-interface">
//       <div className="chat-header">
//         <div className="chat-title">
//           <Sparkles size={20} />
//           <h3>AI Document Assistant</h3>
//           {documentName && <span className="document-name">{documentName}</span>}
//         </div>
//         <div className="chat-controls">
//           <button onClick={clearChat} className="control-btn" title="Clear chat">
//             <RotateCcw size={16} />
//           </button>
//           <button onClick={onClose} className="control-btn close-btn" title="Close chat">
//             <X size={16} />
//           </button>
//         </div>
//       </div>

//       <div className="chat-messages">
//         {messages.map((message) => (
//           <div key={message.id} className={`message ${message.sender}`}>
//             <div className="message-avatar">
//               {message.sender === 'user' ? <User size={16} /> : <Bot size={16} />}
//             </div>
//             <div className="message-content">
//               <div className="message-bubble">
//                 <p style={{ whiteSpace: 'pre-wrap' }}>{message.text}</p>
//                 <button 
//                   onClick={() => copyMessage(message.text)}
//                   className="copy-message-btn"
//                   title="Copy message"
//                 >
//                   <Copy size={12} />
//                 </button>
//               </div>
//               <span className="message-time">
//                 {message.timestamp.toLocaleTimeString([], { 
//                   hour: '2-digit', 
//                   minute: '2-digit' 
//                 })}
//               </span>
//             </div>
//           </div>
//         ))}

//         {isLoading && (
//           <div className="message ai">
//             <div className="message-avatar">
//               <Bot size={16} />
//             </div>
//             <div className="message-content">
//               <div className="message-bubble loading">
//                 <div className="typing-indicator">
//                   <span></span>
//                   <span></span>
//                   <span></span>
//                 </div>
//               </div>
//             </div>
//           </div>
//         )}

//         <div ref={messagesEndRef} />
//       </div>

//       {/* Quick Actions - show when there are few messages */}
//       {messages.length <= 2 && (
//         <div className="suggested-questions">
//           <p>Quick actions:</p>
//           <div className="suggestions">
//             {quickActions.map((action, index) => (
//               <button
//                 key={index}
//                 onClick={() => handleQuickAction(action.prompt)}
//                 className="suggestion-btn"
//                 title={action.prompt}
//               >
//                 {action.label}
//               </button>
//             ))}
//           </div>
//         </div>
//       )}

//       <div className="chat-input-container">
//         <div className="chat-input">
//           <textarea
//             value={input}
//             onChange={(e) => setInput(e.target.value)}
//             onKeyPress={handleKeyPress}
//             placeholder="Ask about the document content..."
//             disabled={isLoading}
//             rows={input.split('\n').length}
//             style={{ minHeight: '20px', maxHeight: '100px' }}
//           />
//           <button 
//             onClick={handleSend}
//             disabled={!input.trim() || isLoading}
//             className="send-btn"
//           >
//             <Send size={18} />
//           </button>
//         </div>
//         {extractedText && (
//           <div className="input-status">
//             <span>✅ Document loaded ({extractedText.length} characters)</span>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default ChatInterface;

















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
import './ChatInterface.css';
import ocrClient from '../services/ocrClient';

const ChatInterface = ({ extractedText, isVisible, onClose, documentName = "" }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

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
          text: `📄 **Quick Analysis**:\n\n${result.analysis}`,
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
          if (src) parts.push(`\n📎 Sources: ${src}`);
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

  // Quick action buttons for common requests
  const quickActions = [
    { label: "Summarize Document", prompt: "Please provide a comprehensive summary of this document." },
    { label: "Key Points", prompt: "What are the main key points or important information in this document?" },
    { label: "Find Dates", prompt: "Extract all dates mentioned in this document." },
    { label: "Find Numbers", prompt: "List all important numbers, amounts, or quantities mentioned." },
    { label: "Ask Questions", prompt: "What questions can I ask about this document?" }
  ];

  const handleQuickAction = (prompt) => {
    setInput(prompt);
  };

  if (!isVisible) return null;

  return (
    <div className="chat-interface">
      <div className="chat-header">
        <div className="chat-title">
          <Sparkles size={20} />
          <h3>AI Document Assistant</h3>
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
        {messages.map((message) => (
          <div key={message.id} className={`message ${message.sender}`}>
            <div className="message-avatar">
              {message.sender === 'user' ? <User size={16} /> : <Bot size={16} />}
            </div>
            <div className="message-content">
              <div className="message-bubble">
                <p style={{ whiteSpace: 'pre-wrap' }}>{message.text}</p>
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
        ))}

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

      {/* Quick Actions - show when there are few messages */}
      {messages.length <= 2 && (
        <div className="suggested-questions">
          <p>Quick actions:</p>
          <div className="suggestions">
            {quickActions.map((action, index) => (
              <button
                key={index}
                onClick={() => handleQuickAction(action.prompt)}
                className="suggestion-btn"
                title={action.prompt}
              >
                {action.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="chat-input-container">
        <div className="chat-input">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask about the document content..."
            disabled={isLoading}
            rows={input.split('\n').length}
            style={{ minHeight: '20px', maxHeight: '100px' }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="send-btn"
          >
            <Send size={18} />
          </button>
        </div>
        {extractedText && (
          <div className="input-status">
            <span>✅ Document loaded ({extractedText.length} characters)</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatInterface;


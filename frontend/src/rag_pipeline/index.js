/**
 * RAG Pipeline Module - ISOLATED from other folders
 * Central export point for all RAG-related functionality
 * 
 * ALL RAG concerns are contained here:
 * - config/ - Configuration (Groq credentials, LLM settings)
 * - services/ - Business logic (groqLLMService, ragSearchService)
 * - hooks/ - React integration (useRAG)
 * - store/ - State management (ragStore - UI state & API calls)
 * 
 * Separation: This folder does NOT depend on:
 * - ../store/ (auth, testcase stores)
 * - ../components/ 
 * - ../pages/
 * - Any other non-RAG modules
 */

// Configuration
export { default as groqConfig } from './config/groqConfig';

// Services
export { default as groqLLMService } from './services/groqLLMService';
export { default as ragSearchService } from './services/ragSearchService';

// Hooks
export { useRAG as default } from './hooks/useRAG';
export { useRAG } from './hooks/useRAG';

// State Management (UI state + API operations)
export { useRAGStore } from './store/ragStore';

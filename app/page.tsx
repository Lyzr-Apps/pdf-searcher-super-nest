'use client'

import * as React from 'react'
import { useState, useEffect, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { useRAGKnowledgeBase, type RAGDocument } from '@/lib/ragKnowledgeBase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { Loader2, Search, Plus, Trash2, ChevronDown, ChevronUp, FileText, Menu, X as CloseIcon } from 'lucide-react'

// Agent Configuration
const AGENT_ID = '6984674e61c888df27ca7250'
const RAG_ID = '698467373baf38c4fa584a9b'

// TypeScript Interfaces from Response Schema
interface AgentResponse {
  status: 'success' | 'error'
  result: {
    answer: string
    citations: string[]
    confidence: 'high' | 'medium' | 'low'
    related_topics: string[]
  }
  metadata: {
    agent_name: string
    timestamp: string
  }
}

interface Message {
  id: string
  type: 'user' | 'agent'
  content: string
  timestamp: Date
  response?: AgentResponse
}

// Inline Components
function UploadModal({ isOpen, onClose, ragId, onUploadSuccess }: {
  isOpen: boolean
  onClose: () => void
  ragId: string
  onUploadSuccess: () => void
}) {
  const { uploadDocument } = useRAGKnowledgeBase()
  const [isDragging, setIsDragging] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  if (!isOpen) return null

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0 && files[0].type === 'application/pdf') {
      await handleFileUpload(files[0])
    } else {
      alert('Please upload PDF files only')
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      await handleFileUpload(files[0])
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleFileUpload = async (file: File) => {
    if (file.size > 50 * 1024 * 1024) {
      alert('File size exceeds 50MB limit')
      return
    }

    setUploading(true)
    setUploadProgress(`Uploading ${file.name}...`)

    const result = await uploadDocument(ragId, file)

    if (result.success) {
      setUploadProgress('Upload successful!')
      setTimeout(() => {
        onUploadSuccess()
        onClose()
        setUploadProgress(null)
      }, 1000)
    } else {
      setUploadProgress(null)
      alert(result.error || 'Upload failed')
    }

    setUploading(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-white dark:bg-[#1a1a2e] rounded-lg shadow-xl w-full max-w-[600px] mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Upload Document</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={uploading}
            className="h-8 w-8 p-0"
          >
            <CloseIcon className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-6">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => !uploading && fileInputRef.current?.click()}
            className={cn(
              'border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors',
              isDragging
                ? 'border-[#4361ee] bg-[#4361ee]/10'
                : 'border-gray-300 dark:border-gray-600 hover:border-[#4361ee]',
              uploading && 'opacity-50 cursor-not-allowed'
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              onChange={handleFileSelect}
              disabled={uploading}
              className="hidden"
            />

            <FileText className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500 mb-4" />

            {uploadProgress ? (
              <div className="space-y-2">
                <p className="text-sm text-gray-600 dark:text-gray-400">{uploadProgress}</p>
                {uploading && <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#4361ee]" />}
              </div>
            ) : (
              <>
                <p className="text-base text-gray-700 dark:text-gray-300 mb-2">
                  Drag & drop your file here or{' '}
                  <span className="text-[#4361ee] hover:underline">browse files</span>
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  PDF files supported • Max 50MB
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function DocumentCard({ document, onDelete }: { document: RAGDocument; onDelete: (fileName: string) => void }) {
  const [isHovered, setIsHovered] = useState(false)

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Recently'
    try {
      return new Date(dateStr).toLocaleDateString()
    } catch {
      return 'Recently'
    }
  }

  return (
    <div
      className="group flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 rounded-lg transition-colors cursor-pointer"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <FileText className="h-5 w-5 text-red-500 flex-shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
            {document.fileName}
          </p>
          <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            {document.documentCount && <span>{document.documentCount} pages</span>}
            <span>•</span>
            <span>{formatDate(document.uploadedAt)}</span>
          </div>
        </div>
      </div>
      {isHovered && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDelete(document.fileName)}
          className="h-8 w-8 p-0 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  )
}

function CitationBadge({ citation, index }: { citation: string; index: number }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-1 bg-[#4361ee]/10 text-[#4361ee] rounded-full text-xs font-medium">
      <FileText className="h-3 w-3" />
      Source {index + 1}
    </span>
  )
}

function MessageBubble({ message }: { message: Message }) {
  const [isExpanded, setIsExpanded] = useState(false)

  if (message.type === 'user') {
    return (
      <div className="flex justify-end mb-4">
        <div className="max-w-[70%] bg-[#4361ee] text-white rounded-lg px-4 py-3">
          <p className="text-sm">{message.content}</p>
        </div>
      </div>
    )
  }

  const response = message.response
  if (!response) return null

  const confidenceColors = {
    high: 'text-green-600 dark:text-green-400',
    medium: 'text-yellow-600 dark:text-yellow-400',
    low: 'text-red-600 dark:text-red-400'
  }

  return (
    <div className="flex justify-start mb-4">
      <Card className="max-w-[70%] border-gray-200 dark:border-gray-700">
        <CardContent className="p-4 space-y-3">
          <p className="text-sm text-gray-900 dark:text-white leading-relaxed">
            {response.result.answer}
          </p>

          {response.result.confidence && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400">Confidence:</span>
              <span className={cn('text-xs font-medium', confidenceColors[response.result.confidence])}>
                {response.result.confidence.toUpperCase()}
              </span>
            </div>
          )}

          {response.result.citations && response.result.citations.length > 0 && (
            <div className="space-y-2">
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="flex items-center gap-2 text-xs text-[#4361ee] hover:underline"
              >
                {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                {response.result.citations.length} Citation{response.result.citations.length > 1 ? 's' : ''}
              </button>

              {isExpanded && (
                <div className="space-y-2 pt-2">
                  {response.result.citations.map((citation, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <CitationBadge citation={citation} index={idx} />
                      <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                        {citation}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {response.result.related_topics && response.result.related_topics.length > 0 && (
            <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Related topics:</p>
              <div className="flex flex-wrap gap-2">
                {response.result.related_topics.map((topic, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded text-xs"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const { documents, loading: docsLoading, fetchDocuments, removeDocuments } = useRAGKnowledgeBase()

  useEffect(() => {
    fetchDocuments(RAG_ID)
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: inputValue.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)

    try {
      const result = await callAIAgent(userMessage.content, AGENT_ID)

      if (result.success && result.response) {
        const agentMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'agent',
          content: '',
          timestamp: new Date(),
          response: result.response as AgentResponse
        }
        setMessages(prev => [...prev, agentMessage])
      } else {
        // Error handling
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'agent',
          content: '',
          timestamp: new Date(),
          response: {
            status: 'error',
            result: {
              answer: result.error || 'Sorry, I encountered an error processing your request.',
              citations: [],
              confidence: 'low',
              related_topics: []
            },
            metadata: {
              agent_name: 'Knowledge Search Agent',
              timestamp: new Date().toISOString()
            }
          }
        }
        setMessages(prev => [...prev, errorMessage])
      }
    } catch (error) {
      console.error('Error calling agent:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteDocument = async (fileName: string) => {
    if (!confirm(`Delete "${fileName}"?`)) return

    const result = await removeDocuments(RAG_ID, [fileName])

    if (!result.success) {
      alert(result.error || 'Delete failed')
    }
  }

  const handleNewChat = () => {
    setMessages([])
  }

  const handleUploadSuccess = () => {
    fetchDocuments(RAG_ID)
  }

  const hasDocuments = documents && documents.length > 0

  return (
    <div className="flex h-screen bg-white dark:bg-[#1a1a2e]">
      {/* Left Sidebar */}
      <div
        className={cn(
          'flex flex-col border-r border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-[#16161f] transition-all duration-300',
          isSidebarOpen ? 'w-[280px]' : 'w-0 overflow-hidden'
        )}
      >
        {/* Sidebar Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 bg-[#4361ee] rounded-lg flex items-center justify-center">
              <Search className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="font-semibold text-gray-900 dark:text-white">KnowledgeSearch</h1>
              <p className="text-xs text-gray-500 dark:text-gray-400">AI Document Search</p>
            </div>
          </div>

          <Button
            onClick={() => setIsUploadModalOpen(true)}
            className="w-full bg-[#4361ee] hover:bg-[#3651de] text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            Upload Documents
          </Button>
        </div>

        {/* Document List */}
        <div className="flex-1 overflow-y-auto p-4">
          {docsLoading && !documents ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            </div>
          ) : hasDocuments ? (
            <div className="space-y-1">
              <h3 className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 px-3">
                UPLOADED DOCUMENTS
              </h3>
              {documents.map((doc) => (
                <DocumentCard
                  key={doc.fileName}
                  document={doc}
                  onDelete={handleDeleteDocument}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 px-4">
              <FileText className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
              <p className="text-sm text-gray-500 dark:text-gray-400">No documents uploaded yet</p>
            </div>
          )}
        </div>

        {/* Storage Indicator */}
        {hasDocuments && (
          <div className="p-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-2">
              <span>Storage</span>
              <span>{documents.length} document{documents.length > 1 ? 's' : ''}</span>
            </div>
            <div className="h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div className="h-full bg-[#4361ee] rounded-full" style={{ width: '35%' }} />
            </div>
          </div>
        )}
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="h-16 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="h-9 w-9 p-0"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <h2 className="font-medium text-gray-900 dark:text-white">Knowledge Search</h2>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleNewChat}
            className="border-gray-300 dark:border-gray-600"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Chat
          </Button>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center max-w-md">
                <div className="h-20 w-20 bg-[#4361ee]/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Search className="h-10 w-10 text-[#4361ee]" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  {hasDocuments ? 'Ask anything about your documents' : 'Upload your first document to get started'}
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-6">
                  {hasDocuments
                    ? 'Search through your documents with AI-powered natural language queries'
                    : 'Start by uploading PDF documents to create your knowledge base'
                  }
                </p>
                {!hasDocuments && (
                  <Button
                    onClick={() => setIsUploadModalOpen(true)}
                    className="bg-[#4361ee] hover:bg-[#3651de] text-white"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Upload Document
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <>
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {isLoading && (
                <div className="flex justify-start mb-4">
                  <div className="bg-gray-100 dark:bg-gray-800 rounded-lg px-4 py-3 flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[#4361ee]" />
                    <span className="text-sm text-gray-600 dark:text-gray-400">Searching...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Search Input */}
        <div className="border-t border-gray-200 dark:border-gray-700 p-6">
          <div className="max-w-4xl mx-auto">
            <div className="flex gap-3">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="Ask anything about your documents..."
                disabled={isLoading || !hasDocuments}
                className="h-12 text-base border-gray-300 dark:border-gray-600 bg-white dark:bg-[#16161f]"
              />
              <Button
                onClick={handleSendMessage}
                disabled={isLoading || !inputValue.trim() || !hasDocuments}
                className="h-12 px-6 bg-[#4361ee] hover:bg-[#3651de] text-white"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Search className="h-5 w-5" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Upload Modal */}
      <UploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        ragId={RAG_ID}
        onUploadSuccess={handleUploadSuccess}
      />
    </div>
  )
}

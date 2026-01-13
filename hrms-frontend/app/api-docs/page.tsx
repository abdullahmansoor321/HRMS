'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

// Dynamically import SwaggerUI to avoid SSR issues
const SwaggerUI = dynamic(() => import('swagger-ui-react'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center min-h-screen bg-white">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading API Documentation...</p>
      </div>
    </div>
  ),
});

export default function ApiDocsPage() {
  const [mounted, setMounted] = useState(false);
  const [spec, setSpec] = useState<object | null>(null);

  // Check environment on mount to avoid hydration mismatch
  const isDev = process.env.NODE_ENV === 'development';

  useEffect(() => {
    setMounted(true);

    // Only load spec in development
    if (!isDev) return;

    // Load and modify the OpenAPI spec with Supabase URL from environment
    const loadSpec = async () => {
      try {
        const response = await fetch('/openapi.json');
        const openApiSpec = await response.json();

        // Inject the Supabase URL from environment variables (already established)
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';

        // Update the server URL - credentials are established via env, not displayed
        if (openApiSpec.servers && openApiSpec.servers.length > 0) {
          openApiSpec.servers[0].url = supabaseUrl;
        }

        setSpec(openApiSpec);
      } catch (error) {
        console.error('Failed to load OpenAPI spec:', error);
      }
    };

    loadSpec();
  }, [isDev]);

  // Suppress swagger-ui-react legacy lifecycle warnings (library issue, not our code)
  useEffect(() => {
    const originalWarn = console.warn;
    const originalError = console.error;

    console.warn = (...args: unknown[]) => {
      const msg = typeof args[0] === 'string' ? args[0] : '';
      if (msg.includes('UNSAFE_componentWillReceiveProps') ||
        msg.includes('componentWillReceiveProps') ||
        msg.includes('componentWillMount')) {
        return;
      }
      originalWarn.apply(console, args);
    };

    console.error = (...args: unknown[]) => {
      const msg = typeof args[0] === 'string' ? args[0] : '';
      if (msg.includes('UNSAFE_componentWillReceiveProps') ||
        msg.includes('componentWillReceiveProps') ||
        msg.includes('componentWillMount')) {
        return;
      }
      originalError.apply(console, args);
    };

    return () => {
      console.warn = originalWarn;
      console.error = originalError;
    };
  }, []);

  // Show loading state until mounted to avoid hydration mismatch
  if (!mounted) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading API Documentation...</p>
        </div>
      </div>
    );
  }

  // Block access in production (after mount to avoid hydration issues)
  if (!isDev) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white">
        <div className="text-center p-8">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-600">API documentation is only available in development mode.</p>
        </div>
      </div>
    );
  }


  return (
    <>
      {/* Swagger UI Light Theme Styles */}
      <style jsx global>{`
        /* Import Swagger UI CSS */
        @import url('https://unpkg.com/swagger-ui-react@5.17.14/swagger-ui.css');
        
        /* Force Light Theme */
        body {
          background-color: #ffffff !important;
        }
        
        .swagger-ui {
          background-color: #ffffff;
        }
        
        .swagger-ui .topbar {
          background-color: #1e3a5f !important;
          padding: 10px 0;
        }
        
        .swagger-ui .topbar .download-url-wrapper input {
          border-color: #89bf04;
        }
        
        .swagger-ui .info .title {
          color: #1e3a5f;
          font-size: 2rem;
        }
        
        .swagger-ui .info .description p {
          color: #3b4151;
        }
        
        .swagger-ui .opblock-tag {
          color: #1e3a5f;
          font-size: 1.25rem;
          border-bottom: 1px solid #e0e0e0;
        }
        
        .swagger-ui .opblock.opblock-get {
          background: rgba(97, 175, 254, 0.1);
          border-color: #61affe;
        }
        
        .swagger-ui .opblock.opblock-post {
          background: rgba(73, 204, 144, 0.1);
          border-color: #49cc90;
        }
        
        .swagger-ui .opblock.opblock-put {
          background: rgba(252, 161, 48, 0.1);
          border-color: #fca130;
        }
        
        .swagger-ui .opblock.opblock-delete {
          background: rgba(249, 62, 62, 0.1);
          border-color: #f93e3e;
        }
        
        .swagger-ui .opblock.opblock-patch {
          background: rgba(80, 227, 194, 0.1);
          border-color: #50e3c2;
        }
        
        .swagger-ui .opblock .opblock-summary-method {
          font-weight: 700;
          min-width: 80px;
          text-align: center;
          border-radius: 4px;
        }
        
        .swagger-ui .opblock .opblock-summary-path {
          font-size: 14px;
          color: #3b4151;
        }
        
        .swagger-ui .opblock .opblock-summary-description {
          color: #6b7280;
        }
        
        .swagger-ui .btn {
          border-radius: 4px;
        }
        
        .swagger-ui .btn.execute {
          background-color: #4990e2;
          border-color: #4990e2;
        }
        
        .swagger-ui .btn.execute:hover {
          background-color: #357abd;
        }
        
        .swagger-ui select {
          border-radius: 4px;
          border-color: #d1d5db;
        }
        
        .swagger-ui .model-box {
          background: #f9fafb;
          border-radius: 4px;
        }
        
        .swagger-ui .model {
          color: #3b4151;
        }
        
        .swagger-ui table tbody tr td {
          padding: 10px;
          border-bottom: 1px solid #e5e7eb;
        }
        
        .swagger-ui .response-col_status {
          font-weight: 600;
        }
        
        .swagger-ui .scheme-container {
          background: #f9fafb;
          box-shadow: none;
          border: 1px solid #e5e7eb;
          border-radius: 4px;
          padding: 16px;
        }
        
        /* Custom Header */
        .api-docs-header {
          background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%);
          color: white;
          padding: 20px;
          text-align: center;
          border-bottom: 3px solid #49cc90;
        }
        
        .api-docs-header h1 {
          margin: 0;
          font-size: 1.75rem;
          font-weight: 700;
        }
        
        .api-docs-header p {
          margin: 8px 0 0 0;
          opacity: 0.9;
          font-size: 0.9rem;
        }
        
        .dev-badge {
          display: inline-block;
          background: #fbbf24;
          color: #1e3a5f;
          padding: 2px 10px;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 600;
          margin-left: 12px;
          vertical-align: middle;
        }
      `}</style>

      <div className="min-h-screen bg-white">
        {/* Custom Header */}
        <div className="api-docs-header">
          <h1>
            HRMS API Documentation
            <span className="dev-badge">DEV ONLY</span>
          </h1>
          <p>Human Resource Management System - Edge Functions & Supabase Tables</p>
        </div>

        {/* Swagger UI */}
        {spec ? (
          <SwaggerUI
            spec={spec}
            docExpansion="list"
            defaultModelsExpandDepth={1}
            displayOperationId={false}
            filter={true}
            showExtensions={true}
            showCommonExtensions={true}
            tryItOutEnabled={true}
            requestInterceptor={(req: unknown) => {
              // Auto-inject the Supabase anon key from environment variables
              const request = req as { headers: Record<string, string> };
              const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
              if (anonKey && request.headers) {
                request.headers['apikey'] = anonKey;
              }
              return request;
            }}
          />
        ) : (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading API specification...</p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

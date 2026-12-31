/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { AnimatePresence } from "motion/react";
import { AudioProvider } from "@/context/AudioContext";
import { AuthProvider } from "@/context/AuthContext";
import { FullscreenHandler } from "@/components/FullscreenHandler";
import { Component, ComponentType, ReactNode, Suspense, lazy, useEffect } from "react";
import { logVisit } from '@/lib/analytics';
import { Loader2 } from "lucide-react";
import { SmoothScroll } from "@/components/SmoothScroll";

function AnalyticsTracker() { useEffect(() => { logVisit(); }, []); return null; }

function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  retries = 2
) {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await factory();
      } catch (err) {
        lastError = err;
        if (attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
        }
      }
    }
    const reloadKey = "chunk_reload_attempted";
    if (typeof window !== "undefined" && !sessionStorage.getItem(reloadKey)) {
      sessionStorage.setItem(reloadKey, "1");
      window.location.reload();
      return new Promise<{ default: T }>(() => {});
    }
    sessionStorage.removeItem(reloadKey);
    throw lastError;
  });
}

class RouteErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4 text-center px-4">
          <p className="text-slate-600 text-sm">Failed to load this page. Please try again.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Lazy-loaded components
const Home = lazyWithRetry(() => import("@/pages/Home").then(m => ({ default: m.Home })));
const Gallery = lazyWithRetry(() => import("@/pages/Gallery").then(m => ({ default: m.Gallery })));
const Music = lazyWithRetry(() => import("@/pages/Music").then(m => ({ default: m.Music })));
const Blog = lazyWithRetry(() => import("@/pages/Blog").then(m => ({ default: m.Blog })));
const Contact = lazyWithRetry(() => import("@/pages/Contact").then(m => ({ default: m.Contact })));
const Projects = lazyWithRetry(() => import("@/pages/Projects").then(m => ({ default: m.Projects })));
const Lab = lazyWithRetry(() => import("@/pages/Lab").then(m => ({ default: m.Lab })));
const Privacy = lazyWithRetry(() => import("@/pages/Privacy").then(m => ({ default: m.Privacy })));
const Terms = lazyWithRetry(() => import("@/pages/Terms").then(m => ({ default: m.Terms })));
const About = lazyWithRetry(() => import("@/pages/About").then(m => ({ default: m.About })));
const NotFound = lazyWithRetry(() => import("@/pages/NotFound").then(m => ({ default: m.NotFound })));
const Admin = lazyWithRetry(() => import("@/pages/Admin").then(m => ({ default: m.Admin })));

function PageFallback() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-slate-400 animate-spin" />
    </div>
  );
}

export default function App() {
  useEffect(() => {
    sessionStorage.removeItem("chunk_reload_attempted");
  }, []);

  return (
    <Router>
      <AnalyticsTracker />
      <FullscreenHandler />
      <AuthProvider>
        <AudioProvider>
          <SmoothScroll>
            <Layout>
              <RouteErrorBoundary>
                <AnimatePresence mode="wait">
                  <Suspense fallback={<PageFallback />}>
                    <Routes>
                      <Route path="/" element={<Home />} />
                      <Route path="/projects" element={<Projects />} />
                      <Route path="/lab" element={<Lab />} />
                      <Route path="/gallery" element={<Gallery />} />
                      <Route path="/music" element={<Music />} />
                      <Route path="/blog" element={<Blog />} />
                      <Route path="/contact" element={<Contact />} />
                      <Route path="/privacy" element={<Privacy />} />
                      <Route path="/terms" element={<Terms />} />
                      <Route path="/about" element={<About />} />
                      <Route path="/admin" element={<Admin />} />
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Suspense>
                </AnimatePresence>
              </RouteErrorBoundary>
            </Layout>
          </SmoothScroll>
        </AudioProvider>
      </AuthProvider>
    </Router>
  );
}

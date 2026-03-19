import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Toaster } from 'react-hot-toast';

import ParticleCanvas from './components/ui/ParticleCanvas';
import Navbar from './components/Navbar';
import WorkflowListPage   from './pages/WorkflowListPage';
import WorkflowEditorPage from './pages/WorkflowEditorPage';
import ExecutionPage      from './pages/ExecutionPage';
import AuditLogPage       from './pages/AuditLogPage';

import './styles/globals.css';

// Page transition wrapper
const PageTransition = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, filter: 'blur(12px)', y: 20 }}
    animate={{ opacity: 1, filter: 'blur(0px)',  y: 0 }}
    exit={{ opacity: 0, filter: 'blur(12px)',    y: -20 }}
    transition={{ duration: 0.4, ease: 'easeInOut' }}
    style={{ minHeight: '100vh' }}
  >
    {children}
  </motion.div>
);

// Animated routes — needs access to useLocation
const AnimatedRoutes = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Navigate to="/workflows" replace />} />
        <Route
          path="/workflows"
          element={<PageTransition><WorkflowListPage /></PageTransition>}
        />
        <Route
          path="/workflows/new"
          element={<PageTransition><WorkflowEditorPage /></PageTransition>}
        />
        <Route
          path="/workflows/:id/edit"
          element={<PageTransition><WorkflowEditorPage /></PageTransition>}
        />
        <Route
          path="/workflows/:id/execute"
          element={<PageTransition><ExecutionPage /></PageTransition>}
        />
        <Route
          path="/audit"
          element={<PageTransition><AuditLogPage /></PageTransition>}
        />
        <Route path="*" element={<Navigate to="/workflows" replace />} />
      </Routes>
    </AnimatePresence>
  );
};

const App = () => (
  <BrowserRouter>
    {/* Particle canvas — fixed behind everything */}
    <ParticleCanvas />

    {/* Fixed top navbar */}
    <Navbar />

    {/* Main content — offset for navbar */}
    <div style={{ paddingTop: 64, position: 'relative', zIndex: 1 }}>
      <AnimatedRoutes />
    </div>

    {/* Toast notifications */}
    <Toaster
      position="top-right"
      toastOptions={{
        style: {
          background:     'rgba(20,20,40,0.95)',
          color:          '#fff',
          border:         '1px solid rgba(255,255,255,0.08)',
          backdropFilter: 'blur(16px)',
          fontSize:       14,
        },
        success: { iconTheme: { primary: '#10B981', secondary: '#05050F' } },
        error:   { iconTheme: { primary: '#EF4444', secondary: '#05050F' } },
      }}
    />
  </BrowserRouter>
);

export default App;

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Suspense, lazy, useEffect } from "react";
import { AuthProvider } from "@/components/AuthProvider";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PerformanceMonitor } from "@/utils/performance";
import "@/index.css";

// Lazy load pages for better performance
const LoginPage = lazy(() => import("@/pages/Login"));
const RegisterPage = lazy(() => import("@/pages/Register"));
const DashboardPage = lazy(() => import("@/pages/Dashboard"));
const ExplorePage = lazy(() => import("@/pages/Explore"));
const ProfileEditPage = lazy(() => import("@/pages/ProfileEdit"));
const ProfileViewPage = lazy(() => import("@/pages/ProfileView"));
const CommunityOverviewPage = lazy(() => import("@/pages/CommunityOverview"));
const CommunityChatPage = lazy(() => import("@/pages/CommunityChat"));
const CommunityTasksPage = lazy(() => import("@/pages/CommunityTasks"));
const CommunityMembersPage = lazy(() => import("@/pages/CommunityMembers"));
const CommunitySettingsPage = lazy(() => import("@/pages/CommunitySettings"));
const MessagesListPage = lazy(() => import("@/pages/MessagesList"));
const DMThreadPage = lazy(() => import("@/pages/DMThread"));
const NotificationsPage = lazy(() => import("@/pages/Notifications"));
const NotFound = lazy(() => import("@/pages/NotFound"));

// Optimized QueryClient with caching
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes (replaced cacheTime)
      retry: 3,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 1,
    },
  },
});

// Loading component
const LoadingSpinner = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
  </div>
);

// Performance monitoring wrapper
const withPerformanceMonitoring = (Component: React.ComponentType<any>, name: string) => {
  return (props: any) => {
    PerformanceMonitor.startMeasure(`${name}-render`);
    
    useEffect(() => {
      PerformanceMonitor.endMeasure(`${name}-render`);
    });
    
    return <Component {...props} />;
  };
};

const App = () => {
  PerformanceMonitor.startMeasure('App-render');
  
  useEffect(() => {
    PerformanceMonitor.endMeasure('App-render');
    
    // Log performance metrics in development
    if (import.meta.env.DEV) {
      setInterval(() => {
        const metrics = PerformanceMonitor.getAllMetrics();
        console.log('Performance Metrics:', metrics);
      }, 30000); // Log every 30 seconds
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Suspense fallback={<LoadingSpinner />}>
            <Routes>
              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
              <Route path="/explore" element={<ProtectedRoute><ExplorePage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><ProfileEditPage /></ProtectedRoute>} />
              <Route path="/profile/:username" element={<ProtectedRoute><ProfileViewPage /></ProtectedRoute>} />
              <Route path="/c/:slug" element={<ProtectedRoute><CommunityOverviewPage /></ProtectedRoute>} />
              <Route path="/c/:slug/chat" element={<ProtectedRoute><CommunityChatPage /></ProtectedRoute>} />
              <Route path="/c/:slug/tasks" element={<ProtectedRoute><CommunityTasksPage /></ProtectedRoute>} />
              <Route path="/c/:slug/members" element={<ProtectedRoute><CommunityMembersPage /></ProtectedRoute>} />
              <Route path="/c/:slug/settings" element={<ProtectedRoute><CommunitySettingsPage /></ProtectedRoute>} />
              <Route path="/messages" element={<ProtectedRoute><MessagesListPage /></ProtectedRoute>} />
              <Route path="/messages/:username" element={<ProtectedRoute><DMThreadPage /></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;

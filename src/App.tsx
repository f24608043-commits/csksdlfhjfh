import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { AuthProvider } from "@/components/AuthProvider";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import LoginPage from "@/pages/Login";
import RegisterPage from "@/pages/Register";
import DashboardPage from "@/pages/Dashboard";
import ExplorePage from "@/pages/Explore";
import ProfileEditPage from "@/pages/ProfileEdit";
import ProfileViewPage from "@/pages/ProfileView";
import CommunityOverviewPage from "@/pages/CommunityOverview";
import CommunityChatPage from "@/pages/CommunityChat";
import CommunityTasksPage from "@/pages/CommunityTasks";
import CommunityMembersPage from "@/pages/CommunityMembers";
import CommunitySettingsPage from "@/pages/CommunitySettings";
import MessagesListPage from "@/pages/MessagesList";
import DMThreadPage from "@/pages/DMThread";
import NotificationsPage from "@/pages/Notifications";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AuthProvider>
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
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;

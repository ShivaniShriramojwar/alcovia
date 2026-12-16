import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AdminLayout } from "@/components/layout/AdminLayout";
import { PagePlaceholder } from "@/components/shared/PagePlaceholder";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute";
import { RoleGuard } from "@/features/auth/components/RoleGuard";
import { DashboardPage } from "@/features/dashboard/pages/DashboardPage";
import { StudentsPage } from "@/features/students/pages/StudentsPage";
import { StudentDetailsPage } from "@/features/students/pages/StudentDetailsPage";
import { PaymentsTrialsPage } from "@/features/payments/pages/PaymentsTrialsPage";
import { PipelinePage } from "@/features/pipeline/pages/PipelinePage";
import { NotificationsPage } from "@/features/notifications/pages/NotificationsPage";
import { AutomationSettingsPage } from "@/features/settings/pages/AutomationSettingsPage";
import { SimulationClockPage } from "@/features/settings/pages/SimulationClockPage";
import { QuestionsPage } from "@/features/questions/pages/QuestionsPage";
import { StudentOnboardingPage } from "@/features/onboarding/pages/StudentOnboardingPage";
import { ParentOnboardingPage } from "@/features/onboarding/pages/ParentOnboardingPage";
import { OnboardingDashboardPage } from "@/features/onboarding/pages/OnboardingDashboardPage";
import { OnboardingDetailsPage } from "@/features/onboarding/pages/OnboardingDetailsPage";
import { EngagementPage } from "@/features/engagement/pages/EngagementPage";
import { ParentsPage } from "@/features/parents/pages/ParentsPage";
import { ParentDetailsPage } from "@/features/parents/pages/ParentDetailsPage";
import { CrosPage } from "@/features/cros/pages/CrosPage";
import { CroDetailsPage } from "@/features/cros/pages/CroDetailsPage";
export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}

        <Route path="/login" element={<LoginPage />} />
        <Route path="/unauthorized" element={<PagePlaceholder title="Access denied" description="Your account does not have access to this area." />} />

        <Route
          path="/parent/onboarding/:token"
          element={<ParentOnboardingPage />}
        />

        <Route
          path="/student/onboarding"
          element={<ProtectedRoute><RoleGuard roles={["STUDENT"]}><StudentOnboardingPage /></RoleGuard></ProtectedRoute>}
        />

        {/* Admin routes */}

        <Route element={<ProtectedRoute><RoleGuard roles={["ADMIN", "CRO"]} fallback="/unauthorized"><AdminLayout /></RoleGuard></ProtectedRoute>}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/students" element={<StudentsPage />} />

          <Route path="/students/:studentId" element={<StudentDetailsPage />} />
          <Route path="/onboarding" element={<OnboardingDashboardPage />} />
          <Route path="/onboarding/:id" element={<OnboardingDetailsPage />} />
          <Route path="/parents" element={<RoleGuard roles={["ADMIN"]}><ParentsPage /></RoleGuard>} />
          <Route path="/parents/:id" element={<RoleGuard roles={["ADMIN"]}><ParentDetailsPage /></RoleGuard>} />
          <Route path="/cros" element={<RoleGuard roles={["ADMIN"]}><CrosPage /></RoleGuard>} />
          <Route path="/cros/me" element={<RoleGuard roles={["CRO"]}><CroDetailsPage own /></RoleGuard>} />
          <Route path="/cros/:id" element={<RoleGuard roles={["ADMIN"]}><CroDetailsPage /></RoleGuard>} />

          <Route path="/payments" element={<RoleGuard roles={["ADMIN", "CRO"]}><PaymentsTrialsPage /></RoleGuard>} />
          <Route path="/pipeline" element={<PipelinePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />

          <Route path="/settings/automation" element={<RoleGuard roles={["ADMIN", "CRO"]}><AutomationSettingsPage /></RoleGuard>} />
          <Route path="/settings/simulation" element={<RoleGuard roles={["ADMIN"]}><SimulationClockPage /></RoleGuard>} />

          <Route
            path="/questions"
            element={<QuestionsPage />}
          />

          <Route
            path="/engagement"
            element={<EngagementPage />}
          />
        </Route>

        <Route element={<ProtectedRoute><RoleGuard roles={["PARENT"]} fallback="/unauthorized"><AdminLayout /></RoleGuard></ProtectedRoute>}>
          <Route path="/my-children" element={<ParentDetailsPage own />} />
          <Route path="/my-notifications" element={<NotificationsPage />} />
        </Route>
        <Route element={<ProtectedRoute><RoleGuard roles={["STUDENT"]} fallback="/unauthorized"><AdminLayout /></RoleGuard></ProtectedRoute>}>
          <Route path="/my-notifications" element={<NotificationsPage />} />
        </Route>

        {/* 404 route */}

        <Route
          path="*"
          element={<PagePlaceholder title="404 - Page Not Found" />}
        />
      </Routes>
    </BrowserRouter>
  );
}

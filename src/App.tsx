import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { queryClient } from "@/lib/queryClient";
import { AuthProvider } from "@/features/auth/AuthContext";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";
import { RoleGuard } from "@/features/auth/RoleGuard";
import { LoginPage } from "@/features/auth/LoginPage";
import { Layout } from "@/app/Layout";
import { ForbiddenPage } from "@/app/ForbiddenPage";
import { NotFoundPage } from "@/app/NotFoundPage";

// Feature pages
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { AllUsersPage } from "@/features/users/AllUsersPage";
import { VerificationQueuePage } from "@/features/verification/VerificationQueuePage";
import { UserReportsPage } from "@/features/users/UserReportsPage";
import { UserDetailPage } from "@/features/users/UserDetailPage";
import { AllTasksPage } from "@/features/tasks/AllTasksPage";
import { TaskDetailPage } from "@/features/tasks/TaskDetailPage";
import { LiveMapPage } from "@/features/tasks/LiveMapPage";
import { CategoriesPage } from "@/features/categories/CategoriesPage";
import { OffersPage } from "@/features/offers/OffersPage";
import { WalletsPage } from "@/features/payments/WalletsPage";
import { TransactionsPage } from "@/features/payments/TransactionsPage";
import { WithdrawalsPage } from "@/features/withdrawals/WithdrawalsPage";
import { PaymentMethodsPage } from "@/features/payments/PaymentMethodsPage";
import { ReviewsPage } from "@/features/reviews/ReviewsPage";
import { MessagingPage } from "@/features/messaging-oversight/MessagingPage";
import { NotificationsPage } from "@/features/notifications/NotificationsPage";
import { PromotionsPage } from "@/features/promotions/PromotionsPage";
import { ReferralsPage } from "@/features/referrals/ReferralsPage";
import { SupportPage } from "@/features/support/SupportPage";
import { ReportsPage } from "@/features/reports/ReportsPage";
import { AuditLogPage } from "@/features/audit-log/AuditLogPage";
import { AppLogsPage } from "@/features/app-logs/AppLogsPage";
import { AppConfigPage } from "@/features/settings/AppConfigPage";
import { FAQsPage } from "@/features/settings/FAQsPage";
import { AdminTeamPage } from "@/features/settings/AdminTeamPage";

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/403" element={<ForbiddenPage />} />

              {/* Authenticated shell */}
              <Route element={<ProtectedRoute />}>
                <Route element={<Layout />}>
                  <Route index element={<DashboardPage />} />

                  {/* Users — static routes before :id param */}
                  <Route path="users" element={<AllUsersPage />} />
                  <Route path="users/verification" element={<VerificationQueuePage />} />
                  <Route path="users/reports" element={<UserReportsPage />} />
                  <Route path="users/:id" element={<UserDetailPage />} />

                  {/* Tasks — static routes before :id param */}
                  <Route path="tasks" element={<AllTasksPage />} />
                  <Route path="tasks/map" element={<LiveMapPage />} />
                  <Route path="tasks/categories" element={<CategoriesPage />} />
                  <Route path="tasks/:id" element={<TaskDetailPage />} />

                  {/* Offers */}
                  <Route path="offers" element={<OffersPage />} />

                  {/* Finance — role-gated */}
                  <Route element={<RoleGuard allowed={["super_admin", "admin", "finance"]} />}>
                    <Route path="finance/wallets" element={<WalletsPage />} />
                    <Route path="finance/transactions" element={<TransactionsPage />} />
                    <Route path="finance/withdrawals" element={<WithdrawalsPage />} />
                    <Route path="finance/payment-methods" element={<PaymentMethodsPage />} />
                  </Route>

                  {/* Engagement */}
                  <Route path="reviews" element={<ReviewsPage />} />
                  <Route path="messaging" element={<MessagingPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="promotions" element={<PromotionsPage />} />
                  <Route path="referrals" element={<ReferralsPage />} />

                  {/* Support */}
                  <Route path="support" element={<SupportPage />} />

                  {/* Intelligence */}
                  <Route path="reports" element={<ReportsPage />} />
                  <Route path="app-logs" element={<AppLogsPage />} />
                  <Route element={<RoleGuard allowed={["super_admin", "admin"]} />}>
                    <Route path="audit-log" element={<AuditLogPage />} />
                  </Route>

                  {/* Settings */}
                  <Route element={<RoleGuard allowed={["super_admin", "admin"]} />}>
                    <Route path="settings/config" element={<AppConfigPage />} />
                  </Route>
                  <Route path="settings/faqs" element={<FAQsPage />} />
                  <Route element={<RoleGuard allowed={["super_admin"]} />}>
                    <Route path="settings/team" element={<AdminTeamPage />} />
                  </Route>

                  {/* Catch-all */}
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Route>
            </Routes>
          </BrowserRouter>
          <Toaster position="top-right" richColors />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

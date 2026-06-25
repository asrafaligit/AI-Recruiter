import { Routes, Route, Navigate } from 'react-router';
import { ProtectedRoute, RoleRoute } from './routes/ProtectedRoute.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import DashboardPage from './pages/dashboard/DashboardPage.jsx';
import CandidatesListPage from './pages/candidates/CandidatesListPage.jsx';
import CandidateFormPage from './pages/candidates/CandidateFormPage.jsx';
import CandidateDetailPage from './pages/candidates/CandidateDetailPage.jsx';
import JobsListPage from './pages/jobs/JobsListPage.jsx';
import JobFormPage from './pages/jobs/JobFormPage.jsx';
import JobDetailPage from './pages/jobs/JobDetailPage.jsx';
import AssessmentsListPage from './pages/assessments/AssessmentsListPage.jsx';
import AssessmentFormPage from './pages/assessments/AssessmentFormPage.jsx';
import AssessmentDetailPage from './pages/assessments/AssessmentDetailPage.jsx';
import InterviewsListPage from './pages/interviews/InterviewsListPage.jsx';
import InterviewFormPage from './pages/interviews/InterviewFormPage.jsx';
import InterviewDetailPage from './pages/interviews/InterviewDetailPage.jsx';
import AuditLogPage from './pages/audit/AuditLogPage.jsx';
import JobPublicPage from './pages/jobs/JobPublicPage.jsx';
import TakeAssessmentPage from './pages/assessments/TakeAssessmentPage.jsx';
import ProfilePage from './pages/auth/ProfilePage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/jobs/public/:id" element={<JobPublicPage />} />

      <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<DashboardPage />} />

        <Route path="/candidates" element={<CandidatesListPage />} />
        <Route path="/candidates/new" element={<CandidateFormPage />} />
        <Route path="/candidates/:id" element={<CandidateDetailPage />} />

        <Route path="/jobs" element={<JobsListPage />} />
        <Route path="/jobs/new" element={<JobFormPage />} />
        <Route path="/jobs/:id" element={<JobDetailPage />} />

        <Route path="/assessments" element={<AssessmentsListPage />} />
        <Route path="/assessments/new" element={<AssessmentFormPage />} />
        <Route path="/assessments/:id" element={<AssessmentDetailPage />} />

        <Route path="/interviews" element={<InterviewsListPage />} />
        <Route path="/interviews/new" element={<InterviewFormPage />} />
        <Route path="/interviews/:id" element={<InterviewDetailPage />} />

        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/student/assessments/:submissionId" element={<TakeAssessmentPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

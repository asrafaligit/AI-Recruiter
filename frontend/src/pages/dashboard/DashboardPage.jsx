import { useEffect, useState } from 'react';
import { Box, Grid, Card, CardContent, Typography, Tabs, Tab, Button, Chip, Alert, Paper } from '@mui/material';
import { People, Work, Event, TrendingUp, Assignment, Badge } from '@mui/icons-material';
import { analyticsApi, studentApi } from '../../api/index.js';
import LoadingState from '../../components/common/LoadingState.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  
  // Recruiter Dashboard state
  const [stats, setStats] = useState(null);
  
  // Student Dashboard state
  const [activeTab, setActiveTab] = useState(0);
  const [assessments, setAssessments] = useState([]);
  const [applications, setApplications] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.role === 'Student') {
      Promise.all([
        studentApi.assessments(),
        studentApi.applications()
      ])
        .then(([assData, appData]) => {
          setAssessments(assData || []);
          setApplications(appData || []);
        })
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    } else {
      analyticsApi.dashboard()
        .then(setStats)
        .catch(() => setStats(null))
        .finally(() => setLoading(false));
    }
  }, [user]);

  if (loading) return <LoadingState />;

  // Render Student Dashboard
  if (user?.role === 'Student') {
    const pendingAssessments = assessments.filter(a => !a.submittedAt);
    const completedAssessments = assessments.filter(a => a.submittedAt);

    return (
      <Box>
        <Typography variant="h4" gutterBottom>Student Portal</Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Welcome back, {user.firstName}! Track your progress and tasks here.
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} sx={{ mb: 3 }}>
          <Tab label={`Assigned Assessments (${pendingAssessments.length})`} />
          <Tab label={`Completed Assessments (${completedAssessments.length})`} />
          <Tab label={`My Applications (${applications.length})`} />
        </Tabs>

        {activeTab === 0 && (
          <Box>
            {pendingAssessments.length === 0 ? (
              <Paper sx={{ p: 4, textAlign: 'center' }}>
                <Typography color="text.secondary">No pending assessments assigned to you.</Typography>
              </Paper>
            ) : (
              <DataTable
                columns={[
                  { field: 'title', label: 'Assessment Title', render: (r) => r.assessmentId?.title ?? 'Unknown Test' },
                  { field: 'type', label: 'Type', render: (r) => r.assessmentId?.type ?? 'MCQ' },
                  { field: 'timeLimit', label: 'Time Limit', render: (r) => `${r.assessmentId?.timeLimitMinutes ?? 60} mins` },
                  { field: 'deadline', label: 'Deadline', render: (r) => r.deadline ? new Date(r.deadline).toLocaleDateString() : 'No deadline' },
                  {
                    field: 'action',
                    label: 'Action',
                    render: (r) => (
                      <Button
                        variant="contained"
                        size="small"
                        onClick={() => navigate(`/student/assessments/${r._id}`)}
                      >
                        Take Test
                      </Button>
                    ),
                  },
                ]}
                rows={pendingAssessments}
              />
            )}
          </Box>
        )}

        {activeTab === 1 && (
          <Box>
            {completedAssessments.length === 0 ? (
              <Paper sx={{ p: 4, textAlign: 'center' }}>
                <Typography color="text.secondary">You have not completed any assessments yet.</Typography>
              </Paper>
            ) : (
              <DataTable
                columns={[
                  { field: 'title', label: 'Assessment Title', render: (r) => r.assessmentId?.title ?? 'Unknown Test' },
                  { field: 'submittedAt', label: 'Completed On', render: (r) => new Date(r.submittedAt).toLocaleDateString() },
                  { field: 'score', label: 'Score Obtained', render: (r) => `${Math.round(r.score)}%` },
                  {
                    field: 'passed',
                    label: 'Status',
                    render: (r) => (
                      <Chip
                        label={r.passed ? 'Passed' : 'Failed'}
                        color={r.passed ? 'success' : 'error'}
                        size="small"
                      />
                    ),
                  },
                ]}
                rows={completedAssessments}
              />
            )}
          </Box>
        )}

        {activeTab === 2 && (
          <Box>
            {applications.length === 0 ? (
              <Paper sx={{ p: 4, textAlign: 'center' }}>
                <Typography color="text.secondary">You haven't applied for any jobs yet.</Typography>
              </Paper>
            ) : (
              <DataTable
                columns={[
                  { field: 'title', label: 'Job Position', render: (r) => r.jobId?.title ?? 'Deleted Position' },
                  { field: 'location', label: 'Location', render: (r) => r.jobId?.location || 'Remote' },
                  { field: 'employmentType', label: 'Type', render: (r) => r.jobId?.employmentType || 'Full-time' },
                  { field: 'appliedAt', label: 'Applied Date', render: (r) => new Date(r.appliedAt || r.createdAt).toLocaleDateString() },
                  {
                    field: 'status',
                    label: 'Application Status',
                    render: (r) => (
                      <Chip
                        label={r.status}
                        color={
                          ['Hired', 'Offer'].includes(r.status)
                            ? 'success'
                            : r.status === 'Rejected'
                            ? 'error'
                            : 'info'
                        }
                        size="small"
                      />
                    ),
                  },
                ]}
                rows={applications}
              />
            )}
          </Box>
        )}
      </Box>
    );
  }

  // Render Recruiter/Admin Dashboard
  const cards = [
    { label: 'Active Candidates', value: stats?.hiring?.activeCandidates ?? 0, icon: <People color="primary" />, color: '#E3F2FD' },
    { label: 'Open Positions', value: stats?.pipeline?.openJobs ?? 0, icon: <Work color="secondary" />, color: '#EDE7F6' },
    { label: 'Upcoming Interviews', value: stats?.hiring?.upcomingInterviews ?? 0, icon: <Event color="success" />, color: '#E8F5E9' },
    { label: 'Hire Rate', value: `${stats?.hiring?.hireRate ?? 0}%`, icon: <TrendingUp color="warning" />, color: '#FFF3E0' },
  ];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Dashboard</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>Recruitment pipeline overview</Typography>

      <Grid container spacing={3}>
        {cards.map((stat) => (
          <Grid key={stat.label} size={{ xs: 12, sm: 6, md: 3 }}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: stat.color }}>{stat.icon}</Box>
                  <Box>
                    <Typography variant="h5">{stat.value}</Typography>
                    <Typography variant="body2" color="text.secondary">{stat.label}</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}

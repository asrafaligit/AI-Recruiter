import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { Box, Paper, Typography, Button, Alert, Chip, Stack, Container, Divider } from '@mui/material';
import { Work, LocationOn, AccountCircle } from '@mui/icons-material';
import { studentApi } from '../../api/index.js';
import LoadingState from '../../components/common/LoadingState.jsx';
import { useSelector } from 'react-redux';

// We do a direct fetch since the route is unauthenticated
const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';

export default function JobPublicPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useSelector((s) => s.auth);

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/jobs/public/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error('Job not found or not published');
        return res.json();
      })
      .then(setJob)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleApply = async () => {
    setApplying(true);
    setError('');
    setSuccess('');
    try {
      await studentApi.applyJob(id);
      setSuccess('You have successfully applied for this job! Check your email for details.');
    } catch (err) {
      setError(err.message || 'Failed to submit application');
    } finally {
      setApplying(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error && !job) {
    return (
      <Container maxWidth="md" sx={{ mt: 8 }}>
        <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        <Button onClick={() => navigate('/dashboard')}>Go to Dashboard</Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Paper sx={{ p: 4, mb: 4 }} elevation={2}>
        <Stack spacing={3}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography variant="h4" fontWeight="600" gutterBottom>
                {job.title}
              </Typography>
              <Typography variant="h6" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <AccountCircle fontSize="small" /> {job.organizationId?.name || 'Recruiter'}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', gap: 1 }}>
                <Chip icon={<LocationOn />} label={job.location || 'Remote'} variant="outlined" />
                <Chip icon={<Work />} label={job.employmentType || 'Full-time'} variant="outlined" />
                <Chip label={`Job ID: ${job.jobId || '—'}`} color="secondary" variant="outlined" />
              </Stack>
            </Box>
          </Box>

          <Divider />

          <Box>
            <Typography variant="h6" gutterBottom>Job Description</Typography>
            <Typography style={{ whiteSpace: 'pre-line' }} paragraph color="text.secondary">
              {job.description}
            </Typography>
          </Box>

          {job.requirements?.length > 0 && (
            <Box>
              <Typography variant="h6" gutterBottom>Requirements</Typography>
              <ul>
                {job.requirements.map((req, index) => (
                  <li key={index}>
                    <Typography color="text.secondary">{req}</Typography>
                  </li>
                ))}
              </ul>
            </Box>
          )}

          <Divider />

          <Box sx={{ pt: 1 }}>
            {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}
            {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

            {!isAuthenticated ? (
              <Paper variant="outlined" sx={{ p: 3, bgcolor: '#fcfcfc', textAlign: 'center' }}>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  Interested in this position? Sign in or register as a student to apply.
                </Typography>
                <Stack direction="row" spacing={2} justifyContent="center">
                  <Button variant="contained" onClick={() => navigate('/login')}>Sign In to Apply</Button>
                  <Button variant="outlined" onClick={() => navigate('/register')}>Register as Student</Button>
                </Stack>
              </Paper>
            ) : user?.role === 'Student' || user?.role === 'Candidate' ? (
              <Box sx={{ textAlign: 'center' }}>
                <Button
                  variant="contained"
                  size="large"
                  onClick={handleApply}
                  disabled={applying || !!success}
                  sx={{ px: 6, py: 1.5 }}
                >
                  {applying ? 'Submitting Application...' : success ? 'Applied' : 'Apply For This Position'}
                </Button>
                {success && (
                  <Button variant="text" onClick={() => navigate('/dashboard')} sx={{ display: 'block', mx: 'auto', mt: 2 }}>
                    Go to Portal Dashboard
                  </Button>
                )}
              </Box>
            ) : (
              <Alert severity="warning">
                You are currently logged in as a <strong>{user?.role}</strong>. Only <strong>Student</strong> accounts can apply to jobs via the public page.
              </Alert>
            )}
          </Box>
        </Stack>
      </Paper>
    </Container>
  );
}

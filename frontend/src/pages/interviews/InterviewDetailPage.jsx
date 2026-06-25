import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { Box, Paper, Typography, Button, Alert } from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import { interviewsApi } from '../../api/index.js';

export default function InterviewDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    interviewsApi.get(id)
      .then(setInterview)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const cancel = async () => {
    await interviewsApi.cancel(id);
    navigate('/interviews');
  };

  const meeting = async () => {
    const updated = await interviewsApi.meeting(id, 'google_meet');
    setInterview(updated);
  };

  if (loading) return <LoadingState />;
  if (!interview) return <Alert severity="error">{error}</Alert>;

  return (
    <Box>
      <PageHeader title="Interview Details" />
      <Paper sx={{ p: 3 }}>
        {interview.interviewId && (
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            ID: {interview.interviewId}
          </Typography>
        )}
        <Typography>Candidate: {interview.candidateId?.firstName} {interview.candidateId?.lastName}</Typography>
        <Typography>Job: {interview.jobId?.title}</Typography>
        <Typography>Scheduled: {new Date(interview.scheduledAt).toLocaleString()}</Typography>
        <Typography>Duration: {interview.durationMinutes} min</Typography>
        <Typography>Status: {interview.status}</Typography>
        <Typography>Meeting: {interview.meetingUrl || 'Not generated'}</Typography>
        <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
          <Button variant="contained" onClick={meeting}>Generate Meeting Link</Button>
          <Button color="error" onClick={cancel}>Cancel Interview</Button>
          <Button onClick={() => navigate('/interviews')}>Back</Button>
        </Box>
      </Paper>
    </Box>
  );
}

import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { Box, Paper, Typography, TextField, Button, Alert, Stack } from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import { assessmentsApi } from '../../api/index.js';

export default function AssessmentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [assessment, setAssessment] = useState(null);
  const [results, setResults] = useState([]);
  const [candidateId, setCandidateId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([assessmentsApi.get(id), assessmentsApi.results(id)])
      .then(([a, r]) => { setAssessment(a); setResults(r.submissions || []); })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const send = async () => {
    setError('');
    try {
      await assessmentsApi.send(id, { candidateId });
      setCandidateId('');
      const r = await assessmentsApi.results(id);
      setResults(r.submissions || []);
    } catch (err) {
      setError(err.message || 'Failed to assign assessment to candidate');
    }
  };

  if (loading) return <LoadingState />;
  if (!assessment) return <Alert severity="error">{error}</Alert>;

  return (
    <Box>
      <PageHeader title={assessment.title} subtitle={`${assessment.type} · ${assessment.status}`} />
      
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography>Passing score: {assessment.passingScore ?? '—'}</Typography>
        <Typography>Time limit: {assessment.timeLimitMinutes ?? '—'} min</Typography>
        <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
          <TextField size="small" label="Candidate ID (e.g. CAND-XXXXXX)" value={candidateId} onChange={(e) => setCandidateId(e.target.value)} />
          <Button variant="contained" onClick={send} disabled={!candidateId}>Send to Candidate</Button>
        </Box>
      </Paper>
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>Results ({results.length})</Typography>
        {results.length === 0 ? (
          <Typography color="text.secondary">No submissions yet.</Typography>
        ) : (
          results.map((r) => (
            <Typography key={r._id} variant="body2" sx={{ mb: 1 }}>
              {r.candidateId?.firstName} {r.candidateId?.lastName} ({r.candidateId?.email}) — Score: {r.score !== undefined && r.score !== null ? `${Math.round(r.score)}%` : 'Pending'}
            </Typography>
          ))
        )}
      </Paper>
      <Stack direction="row" spacing={2}>
        <Button variant="outlined" onClick={() => navigate('/assessments')}>Back to Assessments</Button>
        <Button variant="outlined" color="secondary" onClick={() => navigate('/candidates')}>Go to Candidates</Button>
        <Button variant="text" onClick={() => navigate('/dashboard')}>Dashboard</Button>
      </Stack>
    </Box>
  );
}

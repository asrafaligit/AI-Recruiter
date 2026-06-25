import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import {
  Box, Paper, Typography, Chip, TextField, Button, Alert, Divider, Stack,
} from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import { candidatesApi, aiApi } from '../../api/index.js';

export default function CandidateDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [summary, setSummary] = useState('');

  const load = async () => {
    try {
      setCandidate(await candidatesApi.get(id));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const addNote = async () => {
    await candidatesApi.addNote(id, note);
    setNote('');
    load();
  };

  const uploadResume = async () => {
    await candidatesApi.uploadResume(id, resumeText);
    setResumeText('');
    load();
  };

  const generateSummary = async () => {
    const result = await aiApi.summary(id);
    setSummary(result.data?.summary || 'Generated');
    load();
  };

  if (loading) return <LoadingState />;
  if (!candidate) return <Alert severity="error">{error || 'Not found'}</Alert>;

  return (
    <Box>
      <PageHeader title={`${candidate.firstName} ${candidate.lastName}`} subtitle={candidate.email} />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Stack spacing={3}>
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>Profile ({candidate.candidateId || '—'})</Typography>
          <Typography>Status: {candidate.status}</Typography>
          <Typography>Phone: {candidate.phone || '—'}</Typography>
          <Typography>Source: {candidate.source || '—'}</Typography>
          <Typography>Match Score: {candidate.matchScore ?? '—'}</Typography>
          <Box sx={{ mt: 1, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {(candidate.tags || []).map((t) => <Chip key={t} label={t} size="small" />)}
          </Box>
          <Button sx={{ mt: 2 }} variant="outlined" onClick={generateSummary}>Generate AI Summary</Button>
          {(summary || candidate.aiSummary) && (
            <Typography sx={{ mt: 2 }} color="text.secondary">{summary || candidate.aiSummary}</Typography>
          )}
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>Resume</Typography>
          <TextField fullWidth multiline rows={4} placeholder="Paste resume text..." value={resumeText} onChange={(e) => setResumeText(e.target.value)} />
          <Button sx={{ mt: 1 }} variant="contained" onClick={uploadResume} disabled={!resumeText}>Parse Resume</Button>
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>Notes</Typography>
          {(candidate.notes || []).map((n, i) => (
            <Typography key={i} sx={{ mb: 1 }} variant="body2">{n.content}</Typography>
          ))}
          <Divider sx={{ my: 2 }} />
          <TextField fullWidth multiline rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          <Button sx={{ mt: 1 }} onClick={addNote} disabled={!note}>Add Note</Button>
        </Paper>

        <Button onClick={() => navigate('/candidates')}>Back to list</Button>
      </Stack>
    </Box>
  );
}

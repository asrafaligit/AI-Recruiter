import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Box, TextField, Button, Paper, Alert, MenuItem } from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';
import { interviewsApi } from '../../api/index.js';

export default function InterviewFormPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    candidateId: '', jobId: '', scheduledAt: '', durationMinutes: 60, meetingProvider: 'google_meet', notes: '',
  });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const result = await interviewsApi.create(form);
      navigate(`/interviews/${result._id}`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Box>
      <PageHeader title="Schedule Interview" />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Paper sx={{ p: 3, maxWidth: 600 }}>
        <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField label="Candidate ID" required value={form.candidateId} onChange={(e) => setForm({ ...form, candidateId: e.target.value })} />
          <TextField label="Job ID" required value={form.jobId} onChange={(e) => setForm({ ...form, jobId: e.target.value })} />
          <TextField label="Scheduled At" type="datetime-local" required InputLabelProps={{ shrink: true }} value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} />
          <TextField type="number" label="Duration (minutes)" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
          <TextField select label="Meeting Provider" value={form.meetingProvider} onChange={(e) => setForm({ ...form, meetingProvider: e.target.value })}>
            {['google_meet', 'zoom', 'outlook'].map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
          </TextField>
          <TextField label="Notes" multiline rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button type="submit" variant="contained">Schedule</Button>
            <Button onClick={() => navigate('/interviews')}>Cancel</Button>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
}

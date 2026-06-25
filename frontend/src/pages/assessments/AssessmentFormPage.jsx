import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Box, TextField, Button, Paper, Alert, MenuItem } from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';
import { assessmentsApi } from '../../api/index.js';

export default function AssessmentFormPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', type: 'MCQ', passingScore: 70, timeLimitMinutes: 60 });
  const [error, setError] = useState('');
  const [aiMode, setAiMode] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const result = aiMode
        ? await assessmentsApi.generate({ job_title: form.title, skills: ['general'], question_count: 10 })
        : await assessmentsApi.create({ ...form, questions: [] });
      navigate(`/assessments/${result._id}`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Box>
      <PageHeader title="Create Assessment" />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Paper sx={{ p: 3, maxWidth: 600 }}>
        <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <TextField select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            {['MCQ', 'Coding', 'AIGenerated'].map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
          </TextField>
          <TextField type="number" label="Passing Score" value={form.passingScore} onChange={(e) => setForm({ ...form, passingScore: Number(e.target.value) })} />
          <Button variant={aiMode ? 'contained' : 'outlined'} onClick={() => setAiMode(!aiMode)}>
            {aiMode ? 'AI Generate: ON' : 'AI Generate: OFF'}
          </Button>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button type="submit" variant="contained">Create</Button>
            <Button onClick={() => navigate('/assessments')}>Cancel</Button>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
}

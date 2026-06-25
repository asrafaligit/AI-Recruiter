import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Box, TextField, Button, Paper, Alert } from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';
import { jobsApi } from '../../api/index.js';

export default function JobFormPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '', description: '', location: '', employmentType: 'Full-time', requirements: '',
  });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        requirements: form.requirements.split(',').map((s) => s.trim()).filter(Boolean),
      };
      const result = await jobsApi.create(payload);
      navigate(`/jobs/${result._id}`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Box>
      <PageHeader title="Create Job" />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Paper sx={{ p: 3, maxWidth: 700 }}>
        <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <TextField label="Description" required multiline rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <TextField label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          <TextField label="Employment Type" value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })} />
          <TextField label="Requirements (comma-separated)" value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} />
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button type="submit" variant="contained">Create</Button>
            <Button onClick={() => navigate('/jobs')}>Cancel</Button>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
}

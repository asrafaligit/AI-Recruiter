import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Box, TextField, Button, Paper, Alert } from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';
import { candidatesApi } from '../../api/index.js';

export default function CandidateFormPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', firstName: '', lastName: '', phone: '', source: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await candidatesApi.create(form);
      navigate(`/candidates/${result._id}`);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <Box>
      <PageHeader title="New Candidate" />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Paper sx={{ p: 3, maxWidth: 600 }}>
        <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField label="First Name" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          <TextField label="Last Name" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          <TextField label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <TextField label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <TextField label="Source" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} />
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button type="submit" variant="contained" disabled={loading}>Create</Button>
            <Button onClick={() => navigate('/candidates')}>Cancel</Button>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
}

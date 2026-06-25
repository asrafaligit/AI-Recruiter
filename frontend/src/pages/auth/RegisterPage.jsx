import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link as RouterLink, useNavigate } from 'react-router';
import {
  Box, Button, TextField, Typography, Link, Alert, Paper, Container, Grid, Tabs, Tab,
} from '@mui/material';
import { register as registerUser } from '../../store/slices/authSlice.js';

export default function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [role, setRole] = useState('Recruiter');
  const [form, setForm] = useState({
    email: '', password: '', firstName: '', lastName: '', organizationName: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { email, password, firstName, lastName, organizationName } = form;

    if (role === 'Recruiter') {
      if (!email || !password || !firstName || !lastName || !organizationName) {
        setError('All fields are required');
        return;
      }
    } else {
      if (!email || !password || !firstName || !lastName) {
        setError('All fields are required');
        return;
      }
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    const payload = role === 'Student'
      ? { email, password, firstName, lastName, role: 'Student' }
      : { email, password, firstName, lastName, organizationName, role: 'OrganizationAdmin' };

    setLoading(true);
    const result = await dispatch(registerUser(payload));
    setLoading(false);

    if (registerUser.fulfilled.match(result)) {
      navigate('/dashboard');
    } else {
      setError(result.error?.message || 'Registration failed. Email may already be in use.');
    }
  };

  return (
    <Container maxWidth="sm">
      <Paper elevation={0} sx={{ p: 4, mt: 8 }}>
        <Typography variant="h4" gutterBottom>Create Account</Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Sign up to AI Recruiter portal
        </Typography>

        <Tabs value={role} onChange={(_, v) => { setRole(v); setError(''); }} sx={{ mb: 3 }} variant="fullWidth">
          <Tab label="Recruiter" value="Recruiter" />
          <Tab label="Student" value="Student" />
        </Tabs>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Grid container spacing={2}>
            <Grid size={6}>
              <TextField fullWidth label="First Name" name="firstName" value={form.firstName} onChange={handleChange} />
            </Grid>
            <Grid size={6}>
              <TextField fullWidth label="Last Name" name="lastName" value={form.lastName} onChange={handleChange} />
            </Grid>
          </Grid>
          {role === 'Recruiter' && (
            <TextField fullWidth label="Organization Name" name="organizationName" margin="normal" value={form.organizationName} onChange={handleChange} />
          )}
          <TextField fullWidth label="Email" name="email" margin="normal" value={form.email} onChange={handleChange} />
          <TextField fullWidth label="Password" name="password" type="password" margin="normal" value={form.password} onChange={handleChange} />
          <Button type="submit" fullWidth variant="contained" size="large" sx={{ mt: 3 }} disabled={loading}>
            {loading ? 'Creating...' : 'Create Account'}
          </Button>
        </Box>

        <Box sx={{ mt: 2, textAlign: 'center' }}>
          <Link component={RouterLink} to="/login">Already have an account? Sign in</Link>
        </Box>
      </Paper>
    </Container>
  );
}

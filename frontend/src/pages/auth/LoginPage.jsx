import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import {
  Box, Button, TextField, Typography, Link, Alert, Paper, Container, Tabs, Tab,
} from '@mui/material';
import { login, clearError } from '../../store/slices/authSlice.js';

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loading, error } = useSelector((state) => state.auth);
  const [role, setRole] = useState('Recruiter');
  const [form, setForm] = useState({ email: '', password: '' });
  const [validationError, setValidationError] = useState('');

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setValidationError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      setValidationError('Email and password are required');
      return;
    }
    dispatch(clearError());
    const result = await dispatch(login({ ...form, role }));
    if (login.fulfilled.match(result)) {
      const redirect = searchParams.get('redirect');
      if (redirect) {
        window.location.assign(redirect);
        return;
      }
      navigate('/dashboard');
    }
  };

  return (
    <Container maxWidth="sm">
      <Paper elevation={0} sx={{ p: 4, mt: 8 }}>
        <Typography variant="h4" gutterBottom>Sign In</Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Sign in to AI Recruiter portal
        </Typography>

        <Tabs
          value={role}
          onChange={(_, v) => { setRole(v); setValidationError(''); dispatch(clearError()); }}
          sx={{ mb: 3 }}
          variant="fullWidth"
        >
          <Tab label="Recruiter" value="Recruiter" />
          <Tab label="Student" value="Student" />
        </Tabs>

        {(error || validationError) && (
          <Alert severity="error" sx={{ mb: 2 }}>{validationError || error}</Alert>
        )}

        <Box component="form" onSubmit={handleSubmit} noValidate>
          <TextField
            fullWidth
            label="Email"
            name="email"
            margin="normal"
            value={form.email}
            onChange={handleChange}
          />
          <TextField
            fullWidth
            label="Password"
            name="password"
            type="password"
            margin="normal"
            value={form.password}
            onChange={handleChange}
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            sx={{ mt: 3 }}
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </Box>

        <Box sx={{ mt: 2, textAlign: 'center' }}>
          <Link component={RouterLink} to="/register">Create an account</Link>
        </Box>
      </Paper>
    </Container>
  );
}

import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router';
import {
  Box, Paper, Typography, Tabs, Tab, TextField, Button, Alert, MenuItem, Divider, Container, Stack, Grid,
} from '@mui/material';
import { organizationApi, usersApi, authApi } from '../../api/index.js';
import { fetchMe } from '../../store/slices/authSlice.js';
import LoadingState from '../../components/common/LoadingState.jsx';
import DataTable from '../../components/common/DataTable.jsx';

export default function ProfilePage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);

  const [activeTab, setActiveTab] = useState(0);
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '' });
  const [org, setOrg] = useState(null);
  const [orgName, setOrgName] = useState('');
  const [users, setUsers] = useState([]);
  const [subscription, setSubscription] = useState(null);
  
  // Add Member state
  const [member, setMember] = useState({ email: '', password: '', firstName: '', lastName: '', role: 'Recruiter' });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isAdmin = ['OrganizationAdmin', 'SuperAdmin'].includes(user?.role);
  const isStudent = user?.role === 'Student';

  const load = async () => {
    if (!isAdmin || isStudent) {
      setLoading(false);
      return;
    }
    try {
      const [orgData, usersData, subData] = await Promise.all([
        organizationApi.current(),
        usersApi.list().catch(() => ({ users: [] })),
        organizationApi.subscription().catch(() => ({})),
      ]);
      setOrg(orgData);
      setOrgName(orgData.name);
      setUsers(usersData.users || []);
      setSubscription(subData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      setForm({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
      });
      load();
    }
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!form.firstName || !form.lastName) {
      setError('First name and last name are required');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await authApi.updateProfile(form);
      await dispatch(fetchMe());
      setSuccess('Profile updated successfully!');
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveOrg = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await organizationApi.update({ name: orgName });
      setSuccess('Organization updated successfully');
      await load();
    } catch (err) {
      setError(err.message || 'Failed to update organization');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    const { email, password, firstName, lastName, role } = member;
    if (!email || !password || !firstName || !lastName || !role) {
      setError('All fields are required to add a member');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await usersApi.create(member);
      setMember({ email: '', password: '', firstName: '', lastName: '', role: 'Recruiter' });
      setSuccess('Member added successfully!');
      await load();
    } catch (err) {
      setError(err.message || 'Failed to add member');
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivateMember = async (id) => {
    if (window.confirm('Are you sure you want to deactivate this member?')) {
      setLoading(true);
      setError('');
      setSuccess('');
      try {
        await usersApi.deactivate(id);
        setSuccess('Member deactivated successfully');
        await load();
      } catch (err) {
        setError(err.message || 'Failed to deactivate member');
      } finally {
        setLoading(false);
      }
    }
  };

  if (!user) return <LoadingState />;
  if (loading && activeTab !== 0) return <LoadingState />;

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Paper sx={{ p: 4 }} elevation={2}>
        <Typography variant="h4" fontWeight="600" gutterBottom>Profile & Settings</Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Manage your account information and organization configurations
        </Typography>

        {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}
        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

        {isAdmin && !isStudent && (
          <Tabs value={activeTab} onChange={(_, v) => { setActiveTab(v); setError(''); setSuccess(''); }} sx={{ mb: 3 }}>
            <Tab label="My Profile" />
            <Tab label="Organization" />
            <Tab label="Members" />
            <Tab label="Subscription" />
          </Tabs>
        )}

        {/* Tab 0: My Profile (All Roles) */}
        {activeTab === 0 && (
          <Box component="form" onSubmit={handleProfileSubmit} noValidate>
            <Stack spacing={3}>
              <TextField
                fullWidth
                label="Email Address"
                value={user.email}
                disabled
                helperText="Email address cannot be changed"
              />
              <TextField
                fullWidth
                label="First Name"
                name="firstName"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              />
              <TextField
                fullWidth
                label="Last Name"
                name="lastName"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              />
              <TextField
                fullWidth
                label="Phone Number"
                name="phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />

              <Box sx={{ display: 'flex', gap: 2, pt: 1 }}>
                <Button type="submit" variant="contained" disabled={loading} sx={{ px: 4 }}>
                  {loading ? 'Saving...' : 'Save Changes'}
                </Button>
                <Button variant="outlined" onClick={() => navigate('/dashboard')}>
                  Back to Dashboard
                </Button>
              </Box>
            </Stack>
          </Box>
        )}

        {/* Tab 1: Organization (Admins only) */}
        {activeTab === 1 && isAdmin && (
          <Stack spacing={3}>
            <TextField
              fullWidth
              label="Organization Name"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
            />
            <Box>
              <Button variant="contained" onClick={handleSaveOrg} disabled={loading}>
                Save Changes
              </Button>
            </Box>
          </Stack>
        )}

        {/* Tab 2: Members (Admins only) */}
        {activeTab === 2 && isAdmin && (
          <Stack spacing={4}>
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom fontWeight="600">Add a Member</Typography>
              <Box component="form" onSubmit={handleAddMember}>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="First Name"
                      value={member.firstName}
                      onChange={(e) => setMember({ ...member, firstName: e.target.value })}
                      required
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Last Name"
                      value={member.lastName}
                      onChange={(e) => setMember({ ...member, lastName: e.target.value })}
                      required
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Email"
                      type="email"
                      value={member.email}
                      onChange={(e) => setMember({ ...member, email: e.target.value })}
                      required
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Password"
                      type="password"
                      value={member.password}
                      onChange={(e) => setMember({ ...member, password: e.target.value })}
                      required
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      select
                      fullWidth
                      label="Role"
                      value={member.role}
                      onChange={(e) => setMember({ ...member, role: e.target.value })}
                      required
                    >
                      {['Recruiter', 'HiringManager', 'Interviewer', 'OrganizationAdmin'].map((r) => (
                        <MenuItem key={r} value={r}>{r}</MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid item xs={12}>
                    <Button type="submit" variant="contained" disabled={loading}>
                      Add Member
                    </Button>
                  </Grid>
                </Grid>
              </Box>
            </Paper>

            <Box>
              <Typography variant="h6" gutterBottom fontWeight="600">Organization Members</Typography>
              <DataTable
                columns={[
                  { field: 'name', label: 'Name', render: (r) => `${r.firstName} ${r.lastName}` },
                  { field: 'email', label: 'Email' },
                  { field: 'role', label: 'Role' },
                  { field: 'status', label: 'Status' },
                  {
                    field: 'actions',
                    label: 'Actions',
                    render: (r) => (
                      r.status !== 'Deactivated' && r._id !== user.id && (
                        <Button
                          variant="outlined"
                          color="error"
                          size="small"
                          onClick={() => handleDeactivateMember(r._id)}
                          disabled={loading}
                        >
                          Deactivate
                        </Button>
                      )
                    )
                  }
                ]}
                rows={users}
              />
            </Box>
          </Stack>
        )}

        {/* Tab 3: Subscription (Admins only) */}
        {activeTab === 3 && isAdmin && subscription && (
          <Stack spacing={3}>
            <Box>
              <Typography variant="h6" gutterBottom fontWeight="600">Subscription Overview</Typography>
              <Typography sx={{ mb: 0.5 }}><strong>Current Plan:</strong> {subscription.plan}</Typography>
              <Typography sx={{ mb: 0.5 }}><strong>Max Users:</strong> {subscription.maxUsers}</Typography>
              <Typography sx={{ mb: 0.5 }}><strong>Max Candidates:</strong> {subscription.maxCandidates}</Typography>
            </Box>
            <Divider />
            <Box>
              <Typography variant="h6" gutterBottom fontWeight="600">Upgrade/Change Plan</Typography>
              <TextField
                select
                fullWidth
                label="Select Plan"
                value={subscription.plan}
                onChange={async (e) => {
                  setLoading(true);
                  setError('');
                  setSuccess('');
                  try {
                    const updated = await organizationApi.updateSubscription({ plan: e.target.value });
                    setSubscription(updated);
                    setSuccess('Subscription plan updated successfully!');
                  } catch (err) {
                    setError(err.message || 'Failed to update subscription');
                  } finally {
                    setLoading(false);
                  }
                }}
                sx={{ mt: 1 }}
              >
                {['Free', 'Starter', 'Professional', 'Enterprise'].map((plan) => (
                  <MenuItem key={plan} value={plan}>{plan}</MenuItem>
                ))}
              </TextField>
            </Box>
          </Stack>
        )}
      </Paper>
    </Container>
  );
}

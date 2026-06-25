import { useEffect, useState } from 'react';
import {
  Box, Paper, Typography, Tabs, Tab, TextField, Button, Alert, MenuItem, Divider,
} from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import { organizationApi, usersApi } from '../../api/index.js';
import { useSelector } from 'react-redux';

export default function SettingsPage() {
  const { user } = useSelector((s) => s.auth);
  const [tab, setTab] = useState(0);
  const [org, setOrg] = useState(null);
  const [users, setUsers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [orgName, setOrgName] = useState('');
  const [invite, setInvite] = useState({ email: '', role: 'Recruiter' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    try {
      const [orgData, usersData, invData, subData] = await Promise.all([
        organizationApi.current(),
        usersApi.list().catch(() => ({ users: [] })),
        organizationApi.invitations().catch(() => ({ invitations: [] })),
        organizationApi.subscription().catch(() => ({})),
      ]);
      setOrg(orgData);
      setOrgName(orgData.name);
      setUsers(usersData.users || []);
      setInvitations(invData.invitations || []);
      setSubscription(subData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const saveOrg = async () => {
    await organizationApi.update({ name: orgName });
    setMessage('Organization updated');
    load();
  };

  const sendInvite = async () => {
    await organizationApi.invite(invite);
    setInvite({ email: '', role: 'Recruiter' });
    setMessage('Invitation sent');
    load();
  };

  if (loading) return <LoadingState />;

  const isAdmin = ['OrganizationAdmin', 'SuperAdmin'].includes(user?.role);

  return (
    <Box>
      <PageHeader title="Settings" subtitle={org?.name} />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {message && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setMessage('')}>{message}</Alert>}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Organization" />
        {isAdmin && <Tab label="Users" />}
        {isAdmin && <Tab label="Invitations" />}
        {isAdmin && <Tab label="Subscription" />}
      </Tabs>

      {tab === 0 && (
        <Paper sx={{ p: 3, maxWidth: 500 }}>
          <TextField fullWidth label="Organization Name" value={orgName} onChange={(e) => setOrgName(e.target.value)} disabled={!isAdmin} />
          {isAdmin && <Button sx={{ mt: 2 }} variant="contained" onClick={saveOrg}>Save</Button>}
        </Paper>
      )}

      {tab === 1 && isAdmin && (
        <DataTable
          columns={[
            { field: 'name', label: 'Name', render: (r) => `${r.firstName} ${r.lastName}` },
            { field: 'email', label: 'Email' },
            { field: 'role', label: 'Role' },
            { field: 'status', label: 'Status' },
          ]}
          rows={users}
        />
      )}

      {tab === 2 && isAdmin && (
        <Box>
          <Paper sx={{ p: 3, mb: 3, maxWidth: 500 }}>
            <Typography variant="h6" gutterBottom>Invite User</Typography>
            <TextField fullWidth label="Email" sx={{ mb: 2 }} value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} />
            <TextField select fullWidth label="Role" sx={{ mb: 2 }} value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })}>
              {['Recruiter', 'HiringManager', 'Interviewer', 'OrganizationAdmin'].map((r) => (
                <MenuItem key={r} value={r}>{r}</MenuItem>
              ))}
            </TextField>
            <Button variant="contained" onClick={sendInvite}>Send Invitation</Button>
          </Paper>
          <DataTable
            columns={[
              { field: 'email', label: 'Email' },
              { field: 'role', label: 'Role' },
              { field: 'expiresAt', label: 'Expires', render: (r) => new Date(r.expiresAt).toLocaleDateString() },
            ]}
            rows={invitations}
          />
        </Box>
      )}

      {tab === 3 && isAdmin && subscription && (
        <Paper sx={{ p: 3, maxWidth: 500 }}>
          <Typography variant="h6" gutterBottom>Subscription Settings</Typography>
          <Box sx={{ mb: 2 }}>
            <Typography sx={{ mb: 0.5 }}><strong>Current Plan:</strong> {subscription.plan}</Typography>
            <Typography sx={{ mb: 0.5 }}><strong>Max Users:</strong> {subscription.maxUsers}</Typography>
            <Typography sx={{ mb: 0.5 }}><strong>Max Candidates:</strong> {subscription.maxCandidates}</Typography>
          </Box>
          <Divider sx={{ my: 2 }} />
          <Typography variant="subtitle1" gutterBottom><strong>Upgrade/Change Plan:</strong></Typography>
          <TextField
            select
            fullWidth
            label="Select Plan"
            value={subscription.plan}
            onChange={async (e) => {
              try {
                const updated = await organizationApi.updateSubscription({ plan: e.target.value });
                setSubscription(updated);
                setMessage('Subscription plan updated successfully!');
                setError('');
              } catch (err) {
                setError(err.message);
                setMessage('');
              }
            }}
            sx={{ mt: 1 }}
          >
            {['Free', 'Starter', 'Professional', 'Enterprise'].map((plan) => (
              <MenuItem key={plan} value={plan}>{plan}</MenuItem>
            ))}
          </TextField>
        </Paper>
      )}
    </Box>
  );
}

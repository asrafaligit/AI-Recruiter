import { useEffect, useState } from 'react';
import { Box, Alert } from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import { auditApi } from '../../api/index.js';

export default function AuditLogPage() {
  const [data, setData] = useState({ logs: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    auditApi.logs({ limit: 100 })
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    { field: 'action', label: 'Action' },
    { field: 'resource', label: 'Resource' },
    { field: 'user', label: 'User', render: (r) => r.userId ? `${r.userId.firstName || ''} ${r.userId.lastName || ''}`.trim() || r.userId.email : '—' },
    { field: 'createdAt', label: 'Time', render: (r) => new Date(r.createdAt).toLocaleString() },
  ];

  return (
    <Box>
      <PageHeader title="Audit Log" subtitle={`${data.total} events`} />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading ? <LoadingState /> : <DataTable columns={columns} rows={data.logs} />}
    </Box>
  );
}

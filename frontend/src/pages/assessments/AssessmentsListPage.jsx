import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Box, Alert, Chip } from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import { assessmentsApi } from '../../api/index.js';

export default function AssessmentsListPage() {
  const navigate = useNavigate();
  const [data, setData] = useState({ assessments: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    assessmentsApi.list()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    { field: 'title', label: 'Title' },
    { field: 'type', label: 'Type', render: (r) => <Chip label={r.type} size="small" /> },
    { field: 'status', label: 'Status' },
    { field: 'passingScore', label: 'Pass Score', render: (r) => r.passingScore ?? '—' },
  ];

  return (
    <Box>
      <PageHeader title="Assessments" actionLabel="Create Assessment" onAction={() => navigate('/assessments/new')} />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading ? <LoadingState /> : (
        <DataTable columns={columns} rows={data.assessments} onRowClick={(r) => navigate(`/assessments/${r._id}`)} />
      )}
    </Box>
  );
}

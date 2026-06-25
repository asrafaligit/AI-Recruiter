import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Box, Alert, Chip } from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import { interviewsApi } from '../../api/index.js';

export default function InterviewsListPage() {
  const navigate = useNavigate();
  const [data, setData] = useState({ interviews: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    interviewsApi.list()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    { field: 'interviewId', label: 'Interview ID', render: (r) => r.interviewId || '—' },
    {
      field: 'candidate',
      label: 'Candidate',
      render: (r) => r.candidateId ? `${r.candidateId.firstName} ${r.candidateId.lastName}` : '—',
    },
    { field: 'job', label: 'Job', render: (r) => r.jobId?.title || '—' },
    { field: 'scheduledAt', label: 'Scheduled', render: (r) => new Date(r.scheduledAt).toLocaleString() },
    { field: 'status', label: 'Status', render: (r) => <Chip label={r.status} size="small" /> },
  ];

  return (
    <Box>
      <PageHeader title="Interviews" actionLabel="Schedule" onAction={() => navigate('/interviews/new')} />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading ? <LoadingState /> : (
        <DataTable columns={columns} rows={data.interviews} onRowClick={(r) => navigate(`/interviews/${r._id}`)} />
      )}
    </Box>
  );
}

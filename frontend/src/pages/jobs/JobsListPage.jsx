import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Box, Alert, Chip, Button } from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import { jobsApi } from '../../api/index.js';

export default function JobsListPage() {
  const navigate = useNavigate();
  const [data, setData] = useState({ jobs: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);

  const load = async () => {
    setLoading(true);
    try {
      setData(await jobsApi.list());
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSelectRow = (id, checked) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id]);
    } else {
      setSelectedIds((prev) => prev.filter((x) => x !== id));
    }
  };

  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedIds(data.jobs.map((j) => j._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleDeleteSelected = async () => {
    if (window.confirm(`Are you sure you want to delete the selected ${selectedIds.length} job(s)?`)) {
      setLoading(true);
      setError('');
      try {
        await jobsApi.bulkDelete(selectedIds);
        setSelectedIds([]);
        await load();
      } catch (err) {
        setError(err.message || 'Failed to delete jobs');
      } finally {
        setLoading(false);
      }
    }
  };

  const columns = [
    { field: 'jobId', label: 'Job ID', render: (r) => r.jobId ?? '—' },
    { field: 'title', label: 'Title' },
    { field: 'status', label: 'Status', render: (r) => <Chip label={r.status} size="small" /> },
    { field: 'location', label: 'Location', render: (r) => r.location || '—' },
    { field: 'employmentType', label: 'Type', render: (r) => r.employmentType || '—' },
  ];

  return (
    <Box>
      <PageHeader title="Jobs" subtitle={`${data.total} positions`} actionLabel="Create Job" onAction={() => navigate('/jobs/new')} />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      
      {selectedIds.length > 0 && (
        <Box sx={{ mb: 2 }}>
          <Button
            variant="contained"
            color="error"
            onClick={handleDeleteSelected}
            disabled={loading}
          >
            Delete Selected ({selectedIds.length})
          </Button>
        </Box>
      )}

      {loading ? <LoadingState /> : (
        <DataTable
          columns={columns}
          rows={data.jobs}
          onRowClick={(r) => navigate(`/jobs/${r._id}`)}
          selectedIds={selectedIds}
          onSelectRow={handleSelectRow}
          onSelectAll={handleSelectAll}
        />
      )}
    </Box>
  );
}

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Box, TextField, Alert, Button } from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import { candidatesApi } from '../../api/index.js';

export default function CandidatesListPage() {
  const navigate = useNavigate();
  const [data, setData] = useState({ candidates: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);

  const load = async (q = query) => {
    setLoading(true);
    try {
      setData(await candidatesApi.list({ query: q }));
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
      setSelectedIds(data.candidates.map((c) => c._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleDeleteSelected = async () => {
    if (window.confirm(`Are you sure you want to delete the selected ${selectedIds.length} candidate(s)?`)) {
      setLoading(true);
      setError('');
      try {
        await candidatesApi.bulkDelete(selectedIds);
        setSelectedIds([]);
        await load();
      } catch (err) {
        setError(err.message || 'Failed to delete candidates');
      } finally {
        setLoading(false);
      }
    }
  };

  const columns = [
    { field: 'candidateId', label: 'Candidate ID', render: (r) => r.candidateId ?? '—' },
    { field: 'name', label: 'Name', render: (r) => `${r.firstName} ${r.lastName}` },
    { field: 'email', label: 'Email' },
    { field: 'status', label: 'Status' },
    { field: 'source', label: 'Source' },
    { field: 'matchScore', label: 'Score', render: (r) => r.matchScore ?? '—' },
  ];

  return (
    <Box>
      <PageHeader title="Candidates" subtitle={`${data.total} total`} actionLabel="Add Candidate" onAction={() => navigate('/candidates/new')} />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, gap: 1 }}>
        <TextField
          size="small" placeholder="Search..." value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load()}
        />
        {selectedIds.length > 0 && (
          <Button
            variant="contained"
            color="error"
            onClick={handleDeleteSelected}
            disabled={loading}
          >
            Delete Selected ({selectedIds.length})
          </Button>
        )}
      </Box>

      {loading ? <LoadingState /> : (
        <DataTable
          columns={columns}
          rows={data.candidates}
          onRowClick={(r) => navigate(`/candidates/${r._id}`)}
          selectedIds={selectedIds}
          onSelectRow={handleSelectRow}
          onSelectAll={handleSelectAll}
        />
      )}
    </Box>
  );
}

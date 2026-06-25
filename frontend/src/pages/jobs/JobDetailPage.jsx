import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import {
  Box, Paper, Typography, Button, Alert, Chip, Stack, Grid,
} from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import { jobsApi } from '../../api/index.js';

export default function JobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [pipeline, setPipeline] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [jobData, pipelineData] = await Promise.all([
        jobsApi.get(id),
        jobsApi.pipeline(id),
      ]);
      setJob(jobData);
      setPipeline(pipelineData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const publish = async () => {
    await jobsApi.publish(id);
    load();
  };

  if (loading) return <LoadingState />;
  if (!job) return <Alert severity="error">{error}</Alert>;

  return (
    <Box>
      <PageHeader title={job.title} subtitle={job.location} />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Stack spacing={3}>
        <Paper sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2, alignItems: 'center' }}>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Chip label={job.status} color={job.status === 'Published' ? 'success' : 'default'} />
              <Typography variant="body2" color="text.secondary">Job ID: {job.jobId || '—'}</Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              {job.status === 'Published' && (
                <Button
                  variant="outlined"
                  onClick={() => {
                    const shareUrl = `${window.location.origin}/jobs/public/${job._id}`;
                    navigator.clipboard.writeText(shareUrl);
                    alert(`Public Job Link Copied:\n${shareUrl}`);
                  }}
                >
                  Copy Share Link
                </Button>
              )}
              {job.status === 'Draft' && (
                <Button variant="contained" onClick={publish}>Publish Job</Button>
              )}
            </Box>
          </Box>
          <Typography paragraph>{job.description}</Typography>
          <Typography variant="body2" color="text.secondary">
            Requirements: {(job.requirements || []).join(', ') || '—'}
          </Typography>
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>Pipeline ({pipeline?.totalApplications ?? 0} applications)</Typography>
          <Grid container spacing={2}>
            {(pipeline?.stages || []).map((stage) => (
              <Grid key={stage._id || stage.name} size={{ xs: 12, sm: 6, md: 4 }}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography fontWeight={600}>{stage.name}</Typography>
                  <Typography color="text.secondary">{stage.count ?? 0} candidates</Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Paper>

        <Button onClick={() => navigate('/jobs')}>Back to jobs</Button>
      </Stack>
    </Box>
  );
}

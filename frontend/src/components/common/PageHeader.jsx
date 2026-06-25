import { Box, Typography, Button } from '@mui/material';

export default function PageHeader({ title, subtitle, action, actionLabel, onAction }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
      <Box>
        <Typography variant="h4" gutterBottom>{title}</Typography>
        {subtitle && <Typography color="text.secondary">{subtitle}</Typography>}
      </Box>
      {(action || onAction) && (
        <Button variant="contained" onClick={onAction}>{actionLabel || 'Add'}</Button>
      )}
    </Box>
  );
}

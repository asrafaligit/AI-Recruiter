import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Checkbox,
} from '@mui/material';

export default function DataTable({ columns, rows, onRowClick, selectedIds = [], onSelectRow, onSelectAll }) {
  const showCheckbox = !!onSelectRow;
  const isAllSelected = rows.length > 0 && selectedIds.length === rows.length;
  const isSomeSelected = selectedIds.length > 0 && selectedIds.length < rows.length;

  return (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            {showCheckbox && (
              <TableCell padding="checkbox">
                <Checkbox
                  indeterminate={isSomeSelected}
                  checked={isAllSelected}
                  onChange={(e) => onSelectAll?.(e.target.checked)}
                />
              </TableCell>
            )}
            {columns.map((col) => (
              <TableCell key={col.field}>{col.label}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => {
            const isSelected = selectedIds.includes(row._id || row.id);
            return (
              <TableRow
                key={row._id || row.id}
                hover
                selected={isSelected}
                sx={{ cursor: onRowClick ? 'pointer' : 'default' }}
                onClick={(e) => {
                  if (e.target.type === 'checkbox' || e.target.closest('.MuiCheckbox-root')) {
                    return;
                  }
                  onRowClick?.(row);
                }}
              >
                {showCheckbox && (
                  <TableCell padding="checkbox">
                    <Checkbox
                      checked={isSelected}
                      onChange={(e) => onSelectRow?.(row._id || row.id, e.target.checked)}
                    />
                  </TableCell>
                )}
                {columns.map((col) => (
                  <TableCell key={col.field}>
                    {col.render ? col.render(row) : row[col.field]}
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

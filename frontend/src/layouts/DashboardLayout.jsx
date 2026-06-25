import { Outlet, useNavigate, useLocation } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Drawer, List, ListItemButton, ListItemIcon, ListItemText,
  AppBar, Toolbar, Typography, IconButton, Avatar, Menu, MenuItem,
  Paper, Button,
} from '@mui/material';
import {
  Dashboard, People, Work, Assessment, Event, Menu as MenuIcon, ArrowBack,
} from '@mui/icons-material';
import { useState } from 'react';
import { logout } from '../store/slices/authSlice.js';

const DRAWER_WIDTH = 260;

const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: <Dashboard /> },
  { label: 'Candidates', path: '/candidates', icon: <People />, roles: ['SuperAdmin', 'OrganizationAdmin', 'Recruiter', 'HiringManager', 'Interviewer'] },
  { label: 'Jobs', path: '/jobs', icon: <Work />, roles: ['SuperAdmin', 'OrganizationAdmin', 'Recruiter', 'HiringManager', 'Interviewer'] },
  { label: 'Assessments', path: '/assessments', icon: <Assessment />, roles: ['SuperAdmin', 'OrganizationAdmin', 'Recruiter', 'HiringManager', 'Interviewer'] },
  { label: 'Interviews', path: '/interviews', icon: <Event />, roles: ['SuperAdmin', 'OrganizationAdmin', 'Recruiter', 'HiringManager', 'Interviewer'] },
];

export default function DashboardLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { user, organization } = useSelector((state) => state.auth);
  const { sidebarOpen } = useSelector((state) => state.ui);
  const [anchorEl, setAnchorEl] = useState(null);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const isStudent = user?.role === 'Student';
  const isBlocked = user?.role !== 'Student' && organization?.subscription?.plan === 'Free';
  const filteredNavItems = navItems.filter((item) => !item.roles || item.roles.includes(user?.role));

  if (isBlocked && location.pathname !== '/profile') {
    return (
      <Box sx={{ display: 'flex' }}>
        <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
          <Toolbar>
            <Typography variant="h6" sx={{ flexGrow: 1 }}>
              AI Recruiter
            </Typography>
            <IconButton onClick={(e) => setAnchorEl(e.currentTarget)}>
              <Avatar sx={{ width: 32, height: 32 }}>
                {user?.firstName?.[0]}{user?.lastName?.[0]}
              </Avatar>
            </IconButton>
            <Menu anchorEl={anchorEl} open={!!anchorEl} onClose={() => setAnchorEl(null)}>
              <MenuItem disabled>{user?.email}</MenuItem>
              <MenuItem onClick={() => { setAnchorEl(null); navigate('/profile'); }}>Profile</MenuItem>
              <MenuItem onClick={handleLogout}>Logout</MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>
        <Box component="main" sx={{ flexGrow: 1, p: 3, textAlign: 'center', mt: 8 }}>
          <Toolbar />
          <Paper elevation={3} sx={{ p: 5, maxWidth: 500, mx: 'auto', mt: 4 }}>
            <Typography variant="h4" color="error" fontWeight="600" gutterBottom>
              Account Blocked
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
              To get access to the AI Recruiter platform, please purchase a subscription plan first.
            </Typography>
            <Button
              variant="contained"
              size="large"
              color="primary"
              onClick={() => navigate('/profile')}
            >
              Purchase a Plan
            </Button>
          </Paper>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Toolbar>
          {!isStudent ? (
            <IconButton color="inherit" edge="start" sx={{ mr: 2 }}>
              <MenuIcon />
            </IconButton>
          ) : (
            location.pathname !== '/dashboard' && (
              <IconButton color="inherit" edge="start" sx={{ mr: 2 }} onClick={() => navigate('/dashboard')}>
                <ArrowBack />
              </IconButton>
            )
          )}
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            {isStudent ? 'Student Portal' : 'AI Recruiter'}
          </Typography>
          <IconButton onClick={(e) => setAnchorEl(e.currentTarget)}>
            <Avatar sx={{ width: 32, height: 32 }}>
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </Avatar>
          </IconButton>
          <Menu anchorEl={anchorEl} open={!!anchorEl} onClose={() => setAnchorEl(null)}>
            <MenuItem disabled>{user?.email}</MenuItem>
            <MenuItem onClick={() => { setAnchorEl(null); navigate('/profile'); }}>Profile</MenuItem>
            <MenuItem onClick={handleLogout}>Logout</MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      {!isStudent && (
        <Drawer
          variant="persistent" open={sidebarOpen}
          sx={{
            width: DRAWER_WIDTH,
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
          }}
        >
          <Toolbar />
          <List>
            {filteredNavItems.map((item) => (
              <ListItemButton
                key={item.path}
                selected={location.pathname.startsWith(item.path)}
                onClick={() => navigate(item.path)}
              >
                <ListItemIcon>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            ))}
          </List>
        </Drawer>
      )}

      <Box component="main" sx={{ flexGrow: 1, p: 3, ml: (!isStudent && sidebarOpen) ? `${DRAWER_WIDTH}px` : 0 }}>
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}

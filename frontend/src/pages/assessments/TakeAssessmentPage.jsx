import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router';
import {
  Box, Paper, Typography, Button, Alert, Radio, RadioGroup,
  FormControlLabel, FormControl, FormLabel, Stack, Container, Divider, Card, CardContent, Grid,
  IconButton,
} from '@mui/material';
import { Timer, AssignmentTurnedIn, ArrowBack } from '@mui/icons-material';
import { studentApi } from '../../api/index.js';
import LoadingState from '../../components/common/LoadingState.jsx';

export default function TakeAssessmentPage() {
  const { submissionId } = useParams();
  const navigate = useNavigate();

  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  // Answers state: Maps question index or ID to selected option
  const [answers, setAnswers] = useState({});

  // Timer state (seconds remaining)
  const [timeLeft, setTimeLeft] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    studentApi.getAssessment(submissionId)
      .then((data) => {
        setSubmission(data);
        if (data.submittedAt) {
          setResult(data);
        } else {
          // Initialize timer
          const mins = data.assessmentId?.timeLimitMinutes || 60;
          setTimeLeft(mins * 60);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [submissionId]);

  // Start countdown timer
  useEffect(() => {
    if (timeLeft === null || result) return;

    if (timeLeft <= 0) {
      handleAutoSubmit();
      return;
    }

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [timeLeft, result]);

  const handleAnswerChange = (questionIndex, value) => {
    setAnswers({ ...answers, [questionIndex]: value });
  };

  const handleAutoSubmit = () => {
    alert('Time limit reached! Your assessment is being submitted automatically.');
    submitAnswers(answers);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (window.confirm('Are you sure you want to submit your answers?')) {
      submitAnswers(answers);
    }
  };

  const submitAnswers = async (answersToSubmit) => {
    setSubmitting(true);
    setError('');
    try {
      const data = await studentApi.submitAssessment(submissionId, answersToSubmit);
      setResult(data);
      if (timerRef.current) clearInterval(timerRef.current);
    } catch (err) {
      setError(err.message || 'Failed to submit assessment');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return [
      h > 0 ? h : null,
      m.toString().padStart(2, '0'),
      s.toString().padStart(2, '0'),
    ].filter(Boolean).join(':');
  };

  if (loading) return <LoadingState />;

  // Display results page if submitted/completed
  if (result) {
    return (
      <Container maxWidth="sm" sx={{ mt: 8 }}>
        <Paper sx={{ p: 4, textAlign: 'center' }} elevation={2}>
          <AssignmentTurnedIn sx={{ fontSize: 60, color: result.passed ? 'success.main' : 'error.main', mb: 2 }} />
          <Typography variant="h4" gutterBottom>Assessment Completed</Typography>
          <Typography variant="h6" color="text.secondary" sx={{ mb: 3 }}>
            {submission?.assessmentId?.title || 'Assessment'}
          </Typography>
          <Divider sx={{ my: 3 }} />
          <Grid container spacing={2} sx={{ mb: 4 }}>
            <Grid item xs={6}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="body2" color="text.secondary">Your Score</Typography>
                  <Typography variant="h4" fontWeight="600">{Math.round(result.score)}%</Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="body2" color="text.secondary">Result</Typography>
                  <Typography variant="h4" fontWeight="600" color={result.passed ? 'success.main' : 'error.main'}>
                    {result.passed ? 'Passed' : 'Failed'}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
          <Button variant="contained" size="large" onClick={() => navigate('/dashboard')} fullWidth>
            Return to Dashboard
          </Button>
        </Paper>
      </Container>
    );
  }

  const assessment = submission?.assessmentId;
  let questions = assessment?.questions || [];
  if (typeof questions === 'string') {
    let cleaned = questions.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/, '').trim();
    }
    try {
      questions = JSON.parse(cleaned);
    } catch (e) {
      questions = [];
    }
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      {/* Sticky Top Header with Title and Timer */}
      <Paper
        sx={{
          p: 2,
          mb: 4,
          position: 'sticky',
          top: 70,
          zIndex: 10,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          borderLeft: '5px solid #1976d2',
        }}
        elevation={3}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <IconButton onClick={() => navigate('/dashboard')} sx={{ color: 'primary.main' }}>
            <ArrowBack />
          </IconButton>
          <Box>
            <Typography variant="h5" fontWeight="600">
              {assessment?.title || 'Assessment'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Total Questions: {questions.length} | Passing Score: {assessment?.passingScore || 60}%
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: timeLeft < 60 ? 'error.main' : 'text.primary' }}>
          <Timer />
          <Typography variant="h5" fontWeight="700">
            {formatTime(timeLeft)}
          </Typography>
        </Box>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={3}>
          {questions.map((q, qIndex) => (
            <Card key={qIndex} variant="outlined">
              <CardContent sx={{ p: 3 }}>
                <Typography variant="subtitle1" fontWeight="600" sx={{ mb: 2 }}>
                  Question {qIndex + 1}: {q.question || q.question_text || q.text || 'Question Text'}
                </Typography>
                <FormControl component="fieldset" fullWidth>
                  <RadioGroup
                    name={`question-${qIndex}`}
                    value={answers[qIndex] || ''}
                    onChange={(e) => handleAnswerChange(qIndex, e.target.value)}
                  >
                    {Array.isArray(q.options) ? (
                      q.options.map((opt, optIndex) => (
                        <FormControlLabel
                          key={optIndex}
                          value={opt}
                          control={<Radio />}
                          label={opt}
                          sx={{ mb: 1 }}
                        />
                      ))
                    ) : (
                      // Support object options if they are keys (A, B, C, D)
                      Object.entries(q.options || {}).map(([key, val]) => (
                        <FormControlLabel
                          key={key}
                          value={key}
                          control={<Radio />}
                          label={`${key}. ${val}`}
                          sx={{ mb: 1 }}
                        />
                      ))
                    )}
                  </RadioGroup>
                </FormControl>
              </CardContent>
            </Card>
          ))}

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', pt: 2, pb: 6 }}>
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={submitting}
              sx={{ px: 6, py: 1.5 }}
            >
              {submitting ? 'Submitting Answers...' : 'Submit Assessment'}
            </Button>
          </Box>
        </Stack>
      </Box>
    </Container>
  );
}

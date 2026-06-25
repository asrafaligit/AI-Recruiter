import { config } from '../../config/index.js';
import { Candidate, Job } from '../../models/index.js';
import { AppError } from '../../middleware/errorHandler.js';

async function callAi(path, body) {
  const response = await fetch(`${config.aiServiceUrl}/api/v1${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const text = await response.text();
    throw new AppError(502, 'ai_error', `AI service error: ${text}`);
  }
  return response.json();
}

export class AiService {
  async rank(tenant, { candidateId, jobId }) {
    const [candidate, job] = await Promise.all([
      Candidate.findOne({ _id: candidateId, organizationId: tenant.organizationId }),
      Job.findOne({ _id: jobId, organizationId: tenant.organizationId }),
    ]);
    if (!candidate) throw new AppError(404, 'not_found', 'Candidate not found');
    if (!job) throw new AppError(404, 'not_found', 'Job not found');

    const result = await callAi('/rank', {
      candidate_skills: candidate.skills ?? [],
      job_requirements: job.requirements ?? [],
      resume_text: candidate.resumeText ?? '',
    });

    if (result.data?.overall_score != null) {
      candidate.matchScore = result.data.overall_score;
      await candidate.save();
    }

    return result;
  }

  async summary(tenant, candidateId, jobId) {
    const candidate = await Candidate.findOne({
      _id: candidateId,
      organizationId: tenant.organizationId,
    }).lean();
    if (!candidate) throw new AppError(404, 'not_found', 'Candidate not found');

    let job = null;
    if (jobId) {
      job = await Job.findOne({ _id: jobId, organizationId: tenant.organizationId }).lean();
    }

    const result = await callAi('/summary', {
      candidate_data: candidate,
      job_data: job,
    });

    if (result.data?.summary) {
      await Candidate.updateOne({ _id: candidateId }, { aiSummary: result.data.summary });
    }

    return result;
  }

  async interviewQuestions(tenant, { jobId, questionCount }) {
    const job = await Job.findOne({ _id: jobId, organizationId: tenant.organizationId }).lean();
    if (!job) throw new AppError(404, 'not_found', 'Job not found');

    return callAi('/interview-questions', {
      job_title: job.title,
      skills: job.requirements ?? [],
      question_count: questionCount ?? 10,
    });
  }

  async offerLetter(tenant, data) {
    return callAi('/offer-letter', data);
  }

  async parseResume(tenant, candidateId, resumeText) {
    const candidate = await Candidate.findOne({
      _id: candidateId,
      organizationId: tenant.organizationId,
    });
    if (!candidate) throw new AppError(404, 'not_found', 'Candidate not found');

    const result = await callAi('/parse/resume', { resume_text: resumeText, candidate_id: candidateId });
    candidate.resumeText = resumeText;
    candidate.parsedData = result.data;
    if (result.data?.structured) {
      try {
        const parsed = typeof result.data.structured === 'string'
          ? JSON.parse(result.data.structured)
          : result.data.structured;
        if (parsed.skills) candidate.skills = parsed.skills;
      } catch { /* keep existing */ }
    }
    await candidate.save();
    return result;
  }
}

export const aiService = new AiService();

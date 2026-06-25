from app.services.gemini_service import gemini_service

SUMMARY_SYSTEM = "You are an expert technical recruiter. Generate concise, actionable candidate summaries."

class ResumeParser:
    async def parse(self, resume_text: str) -> dict:
        structured = await gemini_service.complete(
            f"""Extract structured data from this resume. Return JSON with fields:
            full_name, email, phone, years_experience, current_title, skills (list),
            education (list), experience (list of company, title, duration).

            Resume:
            {resume_text[:8000]}""",
            system="Extract structured resume data. Return valid JSON only.",
        )
        return {"structured": structured, "word_count": len(resume_text.split())}

class CandidateRanker:
    async def rank(self, candidate_skills: list[str], job_requirements: list[str], resume_text: str = "") -> dict:
        result = await gemini_service.complete(
            f"""Score this candidate match from 0-100.
            Candidate skills: {candidate_skills}
            Job requirements: {job_requirements}
            Resume excerpt: {resume_text[:2000] if resume_text else 'N/A'}

            Return JSON with: overall_score, matched_skills, missing_skills, reasoning""",
            system="You are a recruitment scoring engine. Return valid JSON only.",
        )
        return {"analysis": result}

class SummaryGenerator:
    async def generate(self, candidate_data: dict, job_data: dict | None = None) -> str:
        context = f"Candidate: {candidate_data}\n"
        if job_data:
            context += f"Job: {job_data}\n"
        return await gemini_service.complete(
            f"Generate a 3-paragraph hiring summary:\n{context}",
            system=SUMMARY_SYSTEM,
        )

resume_parser = ResumeParser()
candidate_ranker = CandidateRanker()
summary_generator = SummaryGenerator()

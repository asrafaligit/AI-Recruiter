from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
from app.services.resume_parser import resume_parser, candidate_ranker, summary_generator
from app.services.gemini_service import gemini_service

router = APIRouter()

class ParseResumeRequest(BaseModel):
    resume_text: str
    candidate_id: Optional[str] = None

class RankRequest(BaseModel):
    candidate_skills: list[str]
    job_requirements: list[str]
    resume_text: Optional[str] = ""

class SummaryRequest(BaseModel):
    candidate_data: dict
    job_data: Optional[dict] = None

class AssessmentRequest(BaseModel):
    job_title: str
    skills: list[str]
    difficulty: str = "medium"
    question_count: int = 10

@router.post("/parse/resume")
async def parse_resume(req: ParseResumeRequest):
    result = await resume_parser.parse(req.resume_text)
    return {"success": True, "data": result}

@router.post("/rank")
async def rank_candidates(req: RankRequest):
    result = await candidate_ranker.rank(req.candidate_skills, req.job_requirements, req.resume_text or "")
    return {"success": True, "data": result}

@router.post("/summary")
async def generate_summary(req: SummaryRequest):
    summary = await summary_generator.generate(req.candidate_data, req.job_data)
    return {"success": True, "data": {"summary": summary}}

@router.post("/assessment/generate")
async def generate_assessment(req: AssessmentRequest):
    questions = await gemini_service.complete(
        f"""Generate {req.question_count} {req.difficulty} MCQ questions for a {req.job_title} role.
        Skills: {', '.join(req.skills)}
        Return JSON array with: question, options (4), correct_answer, explanation.""",
        system="Generate technical assessment questions. Return valid JSON only.",
    )
    return {"success": True, "data": {"questions": questions}}

@router.post("/interview-questions")
async def generate_interview_questions(req: AssessmentRequest):
    questions = await gemini_service.complete(
        f"""Generate {req.question_count} interview questions for {req.job_title}.
        Skills: {', '.join(req.skills)}
        Return JSON array with: question, category, expected_signals.""",
        system="Generate interview questions for recruiters. Return valid JSON only.",
    )
    return {"success": True, "data": {"questions": questions}}

@router.post("/offer-letter")
async def generate_offer_letter(data: dict):
    letter = await gemini_service.complete(
        f"Generate a professional offer letter with this data: {data}",
        system="You generate formal offer letters for hiring.",
    )
    return {"success": True, "data": {"offerLetter": letter}}

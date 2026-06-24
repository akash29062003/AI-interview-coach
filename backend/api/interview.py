from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel
import json
import datetime
from backend.database.database import get_db
from backend.models import models
from backend.api.auth import get_current_user
from backend.services import resume_service, ollama_service, pdf_service

router = APIRouter()

# Pydantic Schemas
class StartInterviewRequest(BaseModel):
    role: str
    difficulty: str
    total_questions: int
    skills: list[str] | None = None

class SubmitAnswerRequest(BaseModel):
    interview_id: int
    answer: str

# API Routes
@router.post("/upload-resume")
async def upload_resume(
    file: UploadFile = File(...),
    current_user: models.User = Depends(get_current_user)
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file format. Please upload a PDF resume."
        )
        
    try:
        contents = await file.read()
        skills = resume_service.extract_skills_from_pdf(contents)
        return {"skills": skills}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to parse resume: {str(e)}"
        )

@router.post("/start-interview")
async def start_interview(
    req: StartInterviewRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    if req.total_questions not in [5, 10, 15]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Number of questions must be 5, 10, or 15."
        )
        
    # Save the interview setup
    resume_skills_str = ",".join(req.skills) if req.skills else None
    db_interview = models.Interview(
        user_id=current_user.id,
        role=req.role,
        difficulty=req.difficulty,
        total_questions=req.total_questions,
        resume_skills=resume_skills_str,
        overall_score=None
    )
    db.add(db_interview)
    db.commit()
    db.refresh(db_interview)
    
    # Generate the first question using Ollama
    try:
        first_question = await ollama_service.generate_question(
            role=req.role,
            difficulty=req.difficulty,
            skills=req.skills or [],
            previous_questions=[]
        )
    except Exception as e:
        # Rollback the interview creation since it failed
        db.delete(db_interview)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(e)
        )
        
    # Save the first question to the DB
    db_question = models.Question(
        interview_id=db_interview.id,
        question=first_question,
        answer=None,
        score=None,
        feedback=None
    )
    db.add(db_question)
    db.commit()
    db.refresh(db_question)
    
    return {
        "interview_id": db_interview.id,
        "question_id": db_question.id,
        "question": first_question,
        "question_number": 1,
        "total_questions": db_interview.total_questions
    }

@router.post("/submit-answer")
async def submit_answer(
    req: SubmitAnswerRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Verify interview exists and belongs to current user
    interview = db.query(models.Interview).filter(
        models.Interview.id == req.interview_id,
        models.Interview.user_id == current_user.id
    ).first()
    
    if not interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview session not found."
        )
        
    # Find active question (last question without an answer yet)
    question = db.query(models.Question).filter(
        models.Question.interview_id == interview.id,
        models.Question.answer.is_(None)
    ).order_by(models.Question.id.desc()).first()
    
    if not question:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active question found for this interview. It might be completed."
        )
        
    if not req.answer.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Answer content cannot be empty."
        )
        
    # Evaluate answer using Ollama
    try:
        evaluation = await ollama_service.evaluate_answer(question.question, req.answer)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Ollama evaluation failed: {str(e)}"
        )
        
    # Save the answer, score, and serialized feedback to the DB
    question.answer = req.answer
    question.score = float(evaluation.get("score", 5.0))
    question.feedback = json.dumps(evaluation)
    db.commit()
    
    # Check if this was the final question
    answered_count = db.query(models.Question).filter(
        models.Question.interview_id == interview.id,
        models.Question.answer.isnot(None)
    ).count()
    
    is_completed = answered_count >= interview.total_questions
    response_payload = {
        "is_completed": is_completed,
        "evaluation": evaluation,
        "question_number": answered_count,
        "total_questions": interview.total_questions
    }
    
    if is_completed:
        # Compile all questions and evaluations
        db_questions = db.query(models.Question).filter(
            models.Question.interview_id == interview.id
        ).all()
        
        questions_answers_evals = []
        for q in db_questions:
            try:
                fb_dict = json.loads(q.feedback) if q.feedback else {}
            except Exception:
                fb_dict = {}
            questions_answers_evals.append({
                "question": q.question,
                "answer": q.answer,
                "score": q.score,
                "feedback_strengths": fb_dict.get("strengths", "N/A"),
                "feedback_weaknesses": fb_dict.get("weaknesses", "N/A")
            })
            
        # Generate final report via Ollama
        try:
            report_data = await ollama_service.generate_final_report(
                role=interview.role,
                difficulty=interview.difficulty,
                questions_answers_evals=questions_answers_evals
            )
        except Exception as e:
            # Create a basic fallback report if LLM report fails
            report_data = {
                "overall_score": sum(q.score for q in db_questions) / len(db_questions),
                "technical_score": sum(q.score for q in db_questions) / len(db_questions),
                "communication_score": 5.0,
                "problem_solving_score": 5.0,
                "readiness_level": "Average",
                "strength_summary": "Interview completed. AI summary generation encountered an error.",
                "weakness_summary": str(e),
                "recommended_topics": ["Review core role concepts."]
            }
            
        # Update interview overall score
        interview.overall_score = float(report_data.get("overall_score", 5.0))
        
        # Save report JSON
        db_report = models.Report(
            interview_id=interview.id,
            report_json=json.dumps(report_data)
        )
        db.add(db_report)
        db.commit()
        
        response_payload["report"] = report_data
    else:
        # Generate next question
        previous_questions = [q.question for q in db.query(models.Question).filter(
            models.Question.interview_id == interview.id
        ).all()]
        
        skills = interview.resume_skills.split(",") if interview.resume_skills else []
        try:
            next_q_text = await ollama_service.generate_question(
                role=interview.role,
                difficulty=interview.difficulty,
                skills=skills,
                previous_questions=previous_questions
            )
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Ollama question generation failed: {str(e)}"
            )
            
        # Save next question to DB
        db_next_question = models.Question(
            interview_id=interview.id,
            question=next_q_text,
            answer=None,
            score=None,
            feedback=None
        )
        db.add(db_next_question)
        db.commit()
        db.refresh(db_next_question)
        
        response_payload["next_question"] = {
            "question_id": db_next_question.id,
            "question": next_q_text,
            "question_number": answered_count + 1
        }
        
    return response_payload

@router.get("/interview-report/{interview_id}")
def get_interview_report(
    interview_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    interview = db.query(models.Interview).filter(
        models.Interview.id == interview_id,
        models.Interview.user_id == current_user.id
    ).first()
    
    if not interview:
        raise HTTPException(
            status_code=404,
            detail="Interview not found."
        )
        
    report = db.query(models.Report).filter(models.Report.interview_id == interview_id).first()
    if not report:
        raise HTTPException(
            status_code=404,
            detail="Report not generated for this interview."
        )
        
    questions = db.query(models.Question).filter(models.Question.interview_id == interview_id).all()
    
    formatted_questions = []
    for q in questions:
        try:
            fb = json.loads(q.feedback) if q.feedback else {}
        except Exception:
            fb = {}
        formatted_questions.append({
            "id": q.id,
            "question": q.question,
            "answer": q.answer,
            "score": q.score,
            "technical_knowledge": fb.get("technical_knowledge", "N/A"),
            "communication": fb.get("communication", "N/A"),
            "problem_solving": fb.get("problem_solving", "N/A"),
            "strengths": fb.get("strengths", "N/A"),
            "weaknesses": fb.get("weaknesses", "N/A"),
            "improved_answer": fb.get("improved_answer", "N/A")
        })
        
    return {
        "interview": {
            "id": interview.id,
            "role": interview.role,
            "difficulty": interview.difficulty,
            "total_questions": interview.total_questions,
            "overall_score": interview.overall_score,
            "created_at": interview.created_at
        },
        "report": json.loads(report.report_json),
        "questions": formatted_questions
    }

@router.get("/interview-report/{interview_id}/pdf")
def export_interview_pdf(
    interview_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    interview = db.query(models.Interview).filter(
        models.Interview.id == interview_id,
        models.Interview.user_id == current_user.id
    ).first()
    
    if not interview:
        raise HTTPException(
            status_code=404,
            detail="Interview not found."
        )
        
    report = db.query(models.Report).filter(models.Report.interview_id == interview_id).first()
    if not report:
        raise HTTPException(
            status_code=404,
            detail="Report not generated for this interview."
        )
        
    questions = db.query(models.Question).filter(models.Question.interview_id == interview_id).all()
    
    questions_list = []
    for q in questions:
        try:
            fb = json.loads(q.feedback) if q.feedback else {}
        except Exception:
            fb = {}
        questions_list.append({
            "question": q.question,
            "answer": q.answer,
            "score": q.score,
            "technical_knowledge": fb.get("technical_knowledge", "N/A"),
            "communication": fb.get("communication", "N/A"),
            "problem_solving": fb.get("problem_solving", "N/A"),
            "strengths": fb.get("strengths", "N/A"),
            "weaknesses": fb.get("weaknesses", "N/A"),
            "improved_answer": fb.get("improved_answer", "N/A")
        })
        
    report_dict = json.loads(report.report_json)
    date_str = interview.created_at.strftime("%Y-%m-%d %H:%M")
    
    try:
        pdf_bytes = pdf_service.generate_interview_pdf(
            user_name=current_user.name,
            role=interview.role,
            difficulty=interview.difficulty,
            date_str=date_str,
            overall_score=interview.overall_score or 0.0,
            report_data=report_dict,
            questions_data=questions_list
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate PDF: {str(e)}"
        )
        
    # Return as StreamingResponse
    import io
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=interview_report_{interview_id}.pdf"}
    )

@router.get("/analytics")
def get_analytics(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    interviews = db.query(models.Interview).filter(
        models.Interview.user_id == current_user.id,
        models.Interview.overall_score.isnot(None)
    ).order_by(models.Interview.created_at.asc()).all()
    
    if not interviews:
        return {
            "total_interviews": 0,
            "average_score": 0.0,
            "highest_score": 0.0,
            "improvement_percentage": 0.0,
            "history": []
        }
        
    scores = [intv.overall_score for intv in interviews]
    total_interviews = len(interviews)
    average_score = round(sum(scores) / total_interviews, 1)
    highest_score = round(max(scores), 1)
    
    # Calculate improvement percentage: (latest_score - earliest_score) / earliest_score * 100
    earliest_score = scores[0]
    latest_score = scores[-1]
    if earliest_score > 0:
        improvement_pct = round(((latest_score - earliest_score) / earliest_score) * 100, 1)
    else:
        improvement_pct = 0.0
        
    history_data = []
    for intv in interviews:
        history_data.append({
            "id": intv.id,
            "role": intv.role,
            "difficulty": intv.difficulty,
            "score": intv.overall_score,
            "date": intv.created_at.strftime("%Y-%m-%d")
        })
        
    return {
        "total_interviews": total_interviews,
        "average_score": average_score,
        "highest_score": highest_score,
        "improvement_percentage": improvement_pct,
        "history": history_data
    }

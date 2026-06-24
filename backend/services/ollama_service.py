import json
import httpx
import re

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "deepseek-r1"

def clean_think_tags(text: str) -> str:
    """Removes the <think>...</think> tags from LLM response."""
    return re.sub(r'<think>.*?</think>', '', text, flags=re.DOTALL).strip()

def extract_json(text: str) -> dict | None:
    """Tries to extract JSON from markdown blocks or raw text."""
    cleaned = clean_think_tags(text)
    # Search for json code block
    json_block = re.search(r'```json\s*(.*?)\s*```', cleaned, re.DOTALL)
    if json_block:
        try:
            return json.loads(json_block.group(1).strip())
        except json.JSONDecodeError:
            pass
            
    # Search for any code block
    code_block = re.search(r'```\s*(.*?)\s*```', cleaned, re.DOTALL)
    if code_block:
        try:
            return json.loads(code_block.group(1).strip())
        except json.JSONDecodeError:
            pass
            
    # Try parsing raw string
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        pass
        
    # Try finding first { and last }
    first_brace = cleaned.find('{')
    last_brace = cleaned.rfind('}')
    if first_brace != -1 and last_brace != -1:
        try:
            return json.loads(cleaned[first_brace:last_brace+1])
        except json.JSONDecodeError:
            pass
            
    return None

async def call_ollama(prompt: str) -> str:
    """Calls local Ollama instance with deepseek-r1 model."""
    async with httpx.AsyncClient(timeout=60.0) as client:
        try:
            response = await client.post(
                OLLAMA_URL,
                json={
                    "model": MODEL_NAME,
                    "prompt": prompt,
                    "stream": False
                }
            )
            response.raise_for_status()
            res_data = response.json()
            return res_data.get("response", "")
        except Exception as e:
            print(f"Ollama connection error: {e}")
            raise RuntimeError(
                f"Failed to communicate with local Ollama service. "
                f"Please make sure Ollama is running and '{MODEL_NAME}' is pulled.\n"
                f"Error details: {str(e)}"
            )

async def generate_question(role: str, difficulty: str, skills: list[str], previous_questions: list[str]) -> str:
    skills_str = ", ".join(skills) if skills else "General technical skills"
    prev_str = "\n".join([f"- {q}" for q in previous_questions]) if previous_questions else "None"
    
    prompt = f"""You are a senior technical interviewer.
Generate EXACTLY ONE technical interview question for the following setup:
Role: {role}
Difficulty: {difficulty}
Key Skills to target: {skills_str}

Avoid asking any of these previously asked questions:
{prev_str}

Requirements:
1. The question must be appropriate for the {difficulty} level.
2. Ask only the question. Do not include any introduction, explanations, or greetings.
3. Be professional and clear.

Question:"""
    
    raw_response = await call_ollama(prompt)
    return clean_think_tags(raw_response)

async def evaluate_answer(question: str, answer: str) -> dict:
    prompt = f"""You are a senior technical interviewer.
Evaluate the candidate's answer to the interview question below.

Question: {question}
Candidate's Answer: {answer}

Provide your feedback EXACTLY in the following JSON format:
{{
  "score": <integer from 1 to 10>,
  "technical_knowledge": "<evaluation of technical accuracy and depth>",
  "communication": "<evaluation of clarity and structuring>",
  "problem_solving": "<evaluation of problem-solving approach>",
  "strengths": "<key strengths of the answer>",
  "weaknesses": "<areas of improvement>",
  "improved_answer": "<a better, model answer that the candidate could have given>"
}}

Ensure that you return ONLY the JSON block and nothing else."""

    raw_response = await call_ollama(prompt)
    parsed = extract_json(raw_response)
    if parsed:
        return parsed
        
    # Fallback structure if JSON extraction failed
    cleaned = clean_think_tags(raw_response)
    return {
        "score": 5,
        "technical_knowledge": "Could not parse JSON response from LLM. Raw feedback:\n" + cleaned,
        "communication": "Could not parse JSON. Check raw output.",
        "problem_solving": "Could not parse JSON. Check raw output.",
        "strengths": "Answer successfully submitted.",
        "weaknesses": "Could not parse detailed feedback from AI model.",
        "improved_answer": "Refer to core documentation for: " + question
    }

async def generate_final_report(role: str, difficulty: str, questions_answers_evals: list[dict]) -> dict:
    qa_summary = ""
    for idx, item in enumerate(questions_answers_evals):
        qa_summary += f"""
Question {idx+1}: {item['question']}
Answer: {item['answer']}
Individual Score: {item['score']}/10
Feedback Strengths: {item['feedback_strengths']}
Feedback Weaknesses: {item['feedback_weaknesses']}
"""

    prompt = f"""You are a senior technical interviewer.
Generate a final performance report based on the following mock interview details.

Role: {role}
Difficulty: {difficulty}

Interview Questions and Answers:
{qa_summary}

Provide your final report EXACTLY in the following JSON format:
{{
  "overall_score": <float out of 10.0 representing average overall performance>,
  "technical_score": <float out of 10.0 for technical capabilities>,
  "communication_score": <float out of 10.0 for communication clarity>,
  "problem_solving_score": <float out of 10.0 for analytical reasoning>,
  "readiness_level": "<one of: Excellent, Good, Average, Needs Improvement>",
  "strength_summary": "<aggregated review of major strengths across all questions>",
  "weakness_summary": "<aggregated review of key weaknesses and gaps>",
  "recommended_topics": [<list of specific topics or technologies the candidate should study>]
}}

Ensure that you return ONLY the JSON block and nothing else."""

    raw_response = await call_ollama(prompt)
    parsed = extract_json(raw_response)
    if parsed:
        return parsed
        
    # Fallback final report
    scores = [item['score'] for item in questions_answers_evals if item.get('score') is not None]
    avg_score = sum(scores) / len(scores) if scores else 5.0
    readiness = "Average"
    if avg_score >= 8.5: readiness = "Excellent"
    elif avg_score >= 7.0: readiness = "Good"
    elif avg_score >= 5.0: readiness = "Average"
    else: readiness = "Needs Improvement"
    
    return {
        "overall_score": round(avg_score, 1),
        "technical_score": round(avg_score, 1),
        "communication_score": round(avg_score, 1),
        "problem_solving_score": round(avg_score, 1),
        "readiness_level": readiness,
        "strength_summary": "Interview completed successfully. All questions answered.",
        "weakness_summary": "Could not parse final evaluation report JSON from AI model.",
        "recommended_topics": ["Review core concepts and practices for " + role]
    }

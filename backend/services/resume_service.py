import re
import io
from pypdf import PdfReader

# Common technical skills pool for matching
SKILLS_KEYWORD_POOL = [
    # Languages
    "Python", "JavaScript", "TypeScript", "HTML", "CSS", "Java", "C++", "C#", "Go", "Rust", "Ruby", "PHP", "Swift", "Kotlin", "SQL", "NoSQL",
    # Frontend
    "React", "Angular", "Vue", "Next.js", "Svelte", "Redux", "Tailwind", "Bootstrap", "Webpack", "Vite",
    # Backend / Frameworks
    "FastAPI", "Flask", "Django", "Node.js", "Express", "Spring Boot", "ASP.NET", "Ruby on Rails", "Laravel",
    # Data Science / ML / AI
    "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "Scikit-Learn", "Pandas", "NumPy", "Keras", "NLP", "Computer Vision",
    "LLM", "Prompt Engineering", "RAG", "LangChain", "LlamaIndex", "HuggingFace", "Ollama", "DeepSeek",
    # Database
    "PostgreSQL", "MySQL", "SQLite", "MongoDB", "Redis", "Elasticsearch", "Firebase", "Cassandra", "DynamoDB",
    # DevOps / Cloud
    "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Google Cloud", "CI/CD", "Git", "GitHub", "GitLab", "Jenkins", "Terraform", "Ansible",
    # Systems / Others
    "Linux", "GraphQL", "REST API", "Microservices", "GraphQL", "WebSockets"
]

def extract_skills_from_pdf(pdf_bytes: bytes) -> list[str]:
    try:
        pdf_file = io.BytesIO(pdf_bytes)
        reader = PdfReader(pdf_file)
        
        full_text = ""
        for page in reader.pages:
            text = page.extract_text()
            if text:
                full_text += text + "\n"
        
        found_skills = set()
        for skill in SKILLS_KEYWORD_POOL:
            # Word boundary check, handling special characters like C++, C#
            escaped_skill = re.escape(skill)
            if skill in ["C++", "C#"]:
                pattern = r'(?:^|\s|/|,|:)' + escaped_skill + r'(?:$|\s|/|,|:|\.)'
            else:
                pattern = r'\b' + escaped_skill + r'\b'
                
            if re.search(pattern, full_text, re.IGNORECASE):
                found_skills.add(skill)
                
        return sorted(list(found_skills))
    except Exception as e:
        print(f"Error parsing resume PDF: {e}")
        return []

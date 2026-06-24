# AI Interview Coach

**Live Demo**: [https://frontend-sigma-seven-45.vercel.app](https://frontend-sigma-seven-45.vercel.app)

A complete production-ready AI-powered interview preparation platform. It conducts structured technical mock interviews, evaluates candidate answers in real-time, generates performance reports, tracks progression history, and exports downloadable PDF scorecard reports. Built using a local, open-source AI engine running **DeepSeek-R1** via **Ollama**.

---

## Technical Stack

*   **Frontend**: React (TypeScript) + Tailwind CSS + Lucide Icons
*   **State Management**: React Context API
*   **Data Visualization**: Recharts
*   **Backend**: FastAPI (Python 3.13)
*   **Database**: SQLite (SQLAlchemy ORM)
*   **Local AI Model**: DeepSeek-R1 (via local Ollama endpoint)
*   **Authentication**: JSON Web Tokens (JWT) + bcrypt password hashing
*   **Resume Parser**: PyPDF (heuristics skill matching)
*   **PDF Exporter**: ReportLab

---

## Features

1.  **JWT Authentication**: Secure registration, login, and profile lookup.
2.  **Interactive Setup**: Select roles (Software Engineer, Data Scientist, AI Engineer, Full Stack, Backend, Frontend, etc. or Custom Roles), difficulty (Beginner, Intermediate, Advanced), and question length (5, 10, or 15).
3.  **Resume Skill Extraction**: Drag-and-drop PDF resume uploader. PyPDF parses skills and blends relevant technical questions into the interview pool.
4.  **Stateful AI Interview Engine**: Generates exactly one question at a time.
5.  **AI Evaluation Card**: Provides real-time score out of 10, technical knowledge review, communication feedback, problem-solving checks, strengths, weaknesses, and a model reference answer after each submission.
6.  **Performance Analytics**: Graphical timelines tracking scores over time, total mock sessions, aggregate average score, high score, and percentage improvement.
7.  **Final Scorecard Summary**: Outlines user readiness levels (Excellent, Good, Average, Needs Improvement) and lists study topics.
8.  **PDF Reports**: Compile the entire scorecard log into a downloadable ReportLab PDF.

---

## Directory Structure

```
ai-interview-coach/
├── backend/
│   ├── api/
│   │   ├── __init__.py
│   │   ├── auth.py            # Registration, Login, Profile endpoints
│   │   └── interview.py       # Resume parse, Setup, Submit answer, Reports & Analytics
│   ├── database/
│   │   ├── __init__.py
│   │   └── database.py        # SQLite connections and session creation
│   ├── models/
│   │   ├── __init__.py
│   │   └── models.py          # SQLAlchemy models (User, Interview, Question, Report)
│   ├── services/
│   │   ├── __init__.py
│   │   ├── ollama_service.py  # DeepSeek-R1 prompt generation & cleanup
│   │   ├── pdf_service.py     # ReportLab PDF scorecard formatting
│   │   └── resume_service.py  # PyPDF skill extractor
│   ├── main.py                # FastAPI app config and CORS middleware
│   ├── requirements.txt       # Python backend dependencies
│   ├── scratch_test.py        # Database and imports validation script
│   └── venv/                  # Python virtual environment
└── frontend/
    ├── src/
    │   ├── components/
    │   │   └── Layout.tsx     # Shell navigation layout and Dark Mode toggle
    │   ├── context/
    │   │   └── AuthContext.tsx# Auth state manager, session restore, JWT handlers
    │   ├── pages/
    │   │   ├── Login.tsx      # Auth login interface
    │   │   ├── Register.tsx   # Auth registration interface
    │   │   ├── Dashboard.tsx  # Stats scorecard, progress graph & recent list
    │   │   ├── Setup.tsx      # Configurator, PDF dropzone, skill chips
    │   │   ├── Interview.tsx  # Active timer, question board, answer, AI feedback card
    │   │   ├── Report.tsx     # Score breakdown, summary card, full question log
    │   │   └── Analytics.tsx  # Timeline chart & complete history table
    │   ├── services/
    │   │   └── api.ts         # Axios client with JWT request interceptors
    │   ├── App.tsx            # Routes, private routes, auth route guards
    │   ├── index.css          # Tailwind CSS global styles
    │   └── main.tsx           # React bootstrap entrypoint
    ├── postcss.config.js      # PostCSS config for Tailwind CSS
    └── tailwind.config.js     # Tailwind CSS style definitions
```

---

## Installation & Setup

### 1. Local AI Model (Ollama & DeepSeek-R1)

1.  Download and install [Ollama](https://ollama.com).
2.  Start the Ollama application.
3.  Pull the DeepSeek-R1 reasoning model:
    ```bash
    ollama pull deepseek-r1
    ```
4.  Confirm Ollama is running locally at: `http://localhost:11434`

### 2. Backend Setup (FastAPI)

1.  Navigate to the `backend/` directory:
    ```bash
    cd backend
    ```
2.  Activate the virtual environment:
    *   **Windows (PowerShell)**:
        ```powershell
        .\venv\Scripts\Activate.ps1
        ```
    *   **Mac/Linux**:
        ```bash
        source venv/bin/activate
        ```
3.  Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```
4.  Run validation tests to initialize the database:
    ```bash
    python scratch_test.py
    ```
5.  Start the backend development server:
    ```bash
    uvicorn main:app --reload
    ```
    FastAPI will start running at: `http://localhost:8000`

### 3. Frontend Setup (React)

1.  Navigate to the `frontend/` directory:
    ```bash
    cd ../frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the local Vite development server:
    ```bash
    npm run dev
    ```
    The application will launch in your browser at: `http://localhost:5173`

---

## API Documentation

### Authentication Router
*   `POST /api/register`: Registers a new user. Accepts `name`, `email`, and `password`. Returns JWT token.
*   `POST /api/login`: Authenticates credentials. Accepts `email` and `password`. Returns JWT token.
*   `GET /api/profile`: Retrieves logged-in user details. Requires JWT Bearer token header.

### Interview Router
*   `POST /api/upload-resume`: Accepts a PDF file upload. Parses skills and returns them. Requires JWT token.
*   `POST /api/start-interview`: Begins a mock session. Accepts target `role`, `difficulty`, `total_questions`, and optional `skills`. Initializes interview and generates question 1.
*   `POST /api/submit-answer`: Submits a candidate answer. Evaluates using DeepSeek-R1. Returns real-time feedback, and either the next question or the final summary report.
*   `GET /api/interview-report/{id}`: Retrieves scorecards, readiness summary, and detailed questions/answers log.
*   `GET /api/interview-report/{id}/pdf`: Downloads a ReportLab formatted PDF scorecard report.
*   `GET /api/analytics`: Compiles metrics (total counts, average, highest score, improvement percent) and line graph historical data for charts.

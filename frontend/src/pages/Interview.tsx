import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import API from '../services/api';
import { 
  Timer, 
  Send, 
  ChevronRight, 
  Award, 
  AlertCircle,
  Loader2,
  HelpCircle,
  ThumbsUp,
  ThumbsDown,
  BookOpen
} from 'lucide-react';

interface QuestionData {
  id: number;
  question: string;
  question_number: number;
}

interface EvaluationData {
  score: number;
  technical_knowledge: string;
  communication: string;
  problem_solving: string;
  strengths: string;
  weaknesses: string;
  improved_answer: string;
}

const Interview: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  // Active question state
  const [question, setQuestion] = useState<QuestionData | null>(null);
  const [answer, setAnswer] = useState('');
  
  // Progress indicators
  const [questionNumber, setQuestionNumber] = useState(1);
  const [totalQuestions, setTotalQuestions] = useState(5);
  
  // Timer state
  const [seconds, setSeconds] = useState(0);
  const timerRef = useRef<any>(null);
  
  // UI Panels / Loading States
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  
  // Evaluation Card panel
  const [evaluation, setEvaluation] = useState<EvaluationData | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const [nextQuestionData, setNextQuestionData] = useState<QuestionData | null>(null);

  // Initialize and load active interview details
  useEffect(() => {
    const initializeInterview = async () => {
      // Check if setup passed us initial state
      const stateData = location.state?.initialInterviewData;
      if (stateData && stateData.interview_id.toString() === id) {
        setQuestion({
          id: stateData.question_id,
          question: stateData.question,
          question_number: stateData.question_number
        });
        setQuestionNumber(stateData.question_number);
        setTotalQuestions(stateData.total_questions);
        setLoading(false);
        startTimer();
        return;
      }

      // Refresh-safe fallback: query the current session
      try {
        const res = await API.get(`/interview-report/${id}`);
        const { interview, questions } = res.data;
        
        // If overall score is set, it's already completed
        if (interview.overall_score !== null) {
          navigate(`/report/${id}`);
          return;
        }

        // Find the last question that doesn't have an answer
        const uncompletedQ = questions.find((q: any) => q.answer === null || q.answer === "");
        if (uncompletedQ) {
          // Count answered questions to infer active number
          const answeredCount = questions.filter((q: any) => q.answer !== null).length;
          setQuestion({
            id: uncompletedQ.id,
            question: uncompletedQ.question,
            question_number: answeredCount + 1
          });
          setQuestionNumber(answeredCount + 1);
          setTotalQuestions(interview.total_questions);
        } else {
          // If all answered but overall score is missing (edge case)
          navigate(`/report/${id}`);
        }
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to retrieve mock interview details.');
      } finally {
        setLoading(false);
      }
    };

    initializeInterview();

    return () => {
      stopTimer();
    };
  }, [id]);

  // Timer logic
  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setSeconds(prev => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const formatTime = (secs: number) => {
    const mm = Math.floor(secs / 60).toString().padStart(2, '0');
    const ss = (secs % 60).toString().padStart(2, '0');
    return `${mm}:${ss}`;
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answer.trim()) return;
    
    setError('');
    setSubmitting(true);
    stopTimer(); // Pause timer during evaluation review

    try {
      const res = await API.post('/submit-answer', {
        interview_id: Number(id),
        answer: answer.trim()
      });

      const { is_completed, evaluation: evalResult, next_question } = res.data;
      
      setEvaluation(evalResult);
      setIsCompleted(is_completed);
      
      if (!is_completed && next_question) {
        setNextQuestionData({
          id: next_question.question_id,
          question: next_question.question,
          question_number: next_question.question_number
        });
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to submit answer. DeepSeek-R1 running locally might be slow or temporarily offline.');
      startTimer(); // Resume timer if submission failed
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextStep = () => {
    if (isCompleted) {
      navigate(`/report/${id}`);
    } else if (nextQuestionData) {
      // Transition to next question
      setQuestion(nextQuestionData);
      setQuestionNumber(nextQuestionData.question_number);
      setAnswer('');
      setEvaluation(null);
      setNextQuestionData(null);
      startTimer(); // Restart / resume timer
    }
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center flex-col gap-3">
        <Loader2 className="h-10 w-10 text-emerald-500 animate-spin" />
        <p className="text-slate-500 text-sm">Preparing interview sandbox...</p>
      </div>
    );
  }

  if (error && !evaluation) {
    return (
      <div className="max-w-2xl mx-auto mt-12 p-6 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-3xl text-center">
        <AlertCircle className="h-10 w-10 mx-auto mb-3" />
        <h3 className="text-lg font-bold mb-1">Interview Interrupted</h3>
        <p className="text-sm mb-4 text-slate-300">{error}</p>
        <div className="flex justify-center gap-3">
          <button 
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-rose-500 text-slate-950 font-bold rounded-xl"
          >
            Try Again
          </button>
          <button 
            onClick={() => navigate('/')}
            className="px-4 py-2 bg-slate-800 text-slate-100 font-bold rounded-xl border border-slate-700"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const progressPercentage = ((questionNumber - 1) / totalQuestions) * 100;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      
      {/* Top Header info (Counter, Timer, End button) */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <span className="text-xs font-bold text-emerald-500 dark:text-emerald-400 uppercase tracking-wider">
            Mock Session
          </span>
          <h2 className="text-lg font-extrabold">
            Question {questionNumber} of {totalQuestions}
          </h2>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-semibold">
            <Timer className="h-4 w-4 text-emerald-500" />
            <span>{formatTime(seconds)}</span>
          </div>

          <button
            onClick={() => {
              if (confirm('Are you sure you want to end this interview? Your progress so far will not generate a complete scorecard.')) {
                navigate('/');
              }
            }}
            className="px-3.5 py-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 transition-colors border border-slate-200 dark:border-slate-800 hover:border-rose-500/30 rounded-xl"
          >
            End Interview
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2 bg-slate-200 dark:bg-slate-850 rounded-full overflow-hidden">
        <div 
          className="h-full bg-gradient-to-r from-emerald-500 to-blue-500 transition-all duration-500"
          style={{ width: `${progressPercentage}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500"></div>
        <div className="flex items-start gap-4">
          <div className="p-2 bg-slate-100 dark:bg-slate-850 rounded-xl text-slate-500 mt-0.5">
            <HelpCircle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-150 leading-relaxed">
              {question?.question}
            </h3>
          </div>
        </div>
      </div>

      {/* Error state if submission fails */}
      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-2xl flex items-center gap-3">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          <p className="text-xs font-medium">{error}</p>
        </div>
      )}

      {/* Answer & Submission form / Evaluation Panel */}
      {!evaluation ? (
        <form onSubmit={handleSubmitAnswer} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
              Your Response
            </label>
            <textarea
              required
              rows={6}
              disabled={submitting}
              placeholder="Structure your answer clearly. Mention key concepts, your technical reasoning, and relevant projects..."
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              className="w-full px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all placeholder-slate-500 text-sm leading-relaxed"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !answer.trim()}
            className="w-full py-4 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold rounded-2xl shadow-lg shadow-emerald-500/10 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
          >
            {submitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                AI Evaluating Answer (may take up to 20s)...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Submit Answer
              </>
            )}
          </button>
        </form>
      ) : (
        /* Real-time AI Evaluation Card */
        <div className="space-y-6 animate-fadeIn">
          
          <div className="bg-slate-800/40 backdrop-blur-xl border border-slate-700/50 p-6 rounded-3xl shadow-xl space-y-6">
            
            {/* Scorecard Header */}
            <div className="flex items-center justify-between border-b border-slate-700/50 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-emerald-500/10 rounded-2xl text-emerald-400">
                  <Award className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-100">AI Evaluation</h3>
                  <p className="text-xs text-slate-400">Question {questionNumber} review</p>
                </div>
              </div>
              
              <div className="text-right">
                <span className="text-sm text-slate-400">Score</span>
                <p className="text-2xl font-extrabold text-emerald-400">
                  {evaluation.score}/10
                </p>
              </div>
            </div>

            {/* Metric Ratings */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800">
                <span className="text-xs font-bold text-slate-450 uppercase">Technical Knowledge</span>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">{evaluation.technical_knowledge}</p>
              </div>
              <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800">
                <span className="text-xs font-bold text-slate-450 uppercase">Communication Skills</span>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">{evaluation.communication}</p>
              </div>
              <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800">
                <span className="text-xs font-bold text-slate-450 uppercase">Problem Solving</span>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">{evaluation.problem_solving}</p>
              </div>
            </div>

            {/* Strengths & Weaknesses */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-700/50 pt-4">
              <div>
                <h4 className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 mb-2">
                  <ThumbsUp className="h-4 w-4" />
                  Key Strengths
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">{evaluation.strengths}</p>
              </div>

              <div>
                <h4 className="text-xs font-bold text-rose-450 flex items-center gap-1.5 mb-2">
                  <ThumbsDown className="h-4 w-4" />
                  Areas to Improve
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">{evaluation.weaknesses}</p>
              </div>
            </div>

            {/* Improved Sample Answer */}
            {evaluation.improved_answer && (
              <div className="border-t border-slate-700/50 pt-4 space-y-2">
                <h4 className="text-xs font-bold text-blue-400 flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4" />
                  Model Answer Reference
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/40 p-4 rounded-2xl border border-slate-800 italic">
                  "{evaluation.improved_answer}"
                </p>
              </div>
            )}

          </div>

          {/* Action to proceed */}
          <button
            onClick={handleNextStep}
            className="w-full py-4 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold rounded-2xl shadow-lg shadow-emerald-500/10 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            {isCompleted ? 'View Final Report' : 'Next Question'}
            <ChevronRight className="h-4 w-4" />
          </button>

        </div>
      )}

    </div>
  );
};

export default Interview;

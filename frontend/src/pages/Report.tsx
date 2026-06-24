import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../services/api';
import { 
  Trophy, 
  FileDown, 
  ArrowLeft, 
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Loader2,
  Award
} from 'lucide-react';

interface QuestionReport {
  id: number;
  question: string;
  answer: string;
  score: number;
  technical_knowledge: string;
  communication: string;
  problem_solving: string;
  strengths: string;
  weaknesses: string;
  improved_answer: string;
}

interface InterviewReport {
  interview: {
    id: number;
    role: string;
    difficulty: string;
    total_questions: number;
    overall_score: number;
    created_at: string;
  };
  report: {
    overall_score: number;
    technical_score: number;
    communication_score: number;
    problem_solving_score: number;
    readiness_level: string;
    strength_summary: string;
    weakness_summary: string;
    recommended_topics: string[];
  };
  questions: QuestionReport[];
}

const Report: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [data, setData] = useState<InterviewReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [expandedQuestion, setExpandedQuestion] = useState<number | null>(null);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const res = await API.get(`/interview-report/${id}`);
        setData(res.data);
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to retrieve the final interview report.');
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [id]);

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      const response = await API.get(`/interview-report/${id}/pdf`, {
        responseType: 'blob'
      });
      // Create a temporary link to download the PDF
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = `interview_report_${id}.pdf`;
      link.click();
    } catch (err) {
      alert('Failed to download PDF report. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const getReadinessColor = (level: string) => {
    switch (level) {
      case 'Excellent':
        return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
      case 'Good':
        return 'text-blue-500 bg-blue-500/10 border-blue-500/20';
      case 'Average':
        return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      case 'Needs Improvement':
        return 'text-rose-500 bg-rose-500/10 border-rose-500/20';
      default:
        return 'text-slate-500 bg-slate-500/10 border-slate-500/20';
    }
  };

  const toggleExpandQuestion = (idx: number) => {
    setExpandedQuestion(expandedQuestion === idx ? null : idx);
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center flex-col gap-3">
        <Loader2 className="h-10 w-10 text-emerald-500 animate-spin" />
        <p className="text-slate-500 text-sm">Compiling interview report...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto mt-12 p-6 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-3xl text-center">
        <AlertCircle className="h-10 w-10 mx-auto mb-3" />
        <h3 className="text-lg font-bold mb-1">Failed to Load Report</h3>
        <p className="text-sm mb-4 text-slate-350">{error}</p>
        <button 
          onClick={() => navigate('/')}
          className="px-4 py-2 bg-slate-800 border border-slate-700 text-slate-100 font-bold rounded-xl"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  if (!data) return null;
  const { interview, report, questions } = data;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      
      {/* Back navigation & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 font-semibold text-sm transition-colors mr-auto"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </button>

        <button
          onClick={handleDownloadPDF}
          disabled={downloading}
          className="flex items-center justify-center gap-2 px-5 py-3 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold rounded-xl border border-slate-700 shadow-sm transition-all disabled:opacity-50"
        >
          {downloading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Generating PDF...
            </>
          ) : (
            <>
              <FileDown className="h-5 w-5" />
              Download PDF Report
            </>
          )}
        </button>
      </div>

      {/* Main Title Block */}
      <div>
        <span className="text-xs font-bold text-emerald-500 dark:text-emerald-400 uppercase tracking-wider">
          Performance Report
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight mt-1">{interview.role}</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          Mock Interview finished on {new Date(interview.created_at).toLocaleDateString()}
        </p>
      </div>

      {/* Scorecard Hero card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Main Overall score card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm text-center flex flex-col justify-center items-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-bl-full"></div>
          <div className="p-3 bg-emerald-500/10 rounded-2xl text-emerald-500 mb-3">
            <Trophy className="h-7 w-7" />
          </div>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Overall Score</p>
          <h2 className="text-4xl font-extrabold mt-1 text-slate-800 dark:text-slate-100">
            {report.overall_score.toFixed(1)} <span className="text-xl font-normal text-slate-400">/ 10.0</span>
          </h2>
          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border mt-3 capitalize ${getReadinessColor(report.readiness_level)}`}>
            {report.readiness_level}
          </span>
        </div>

        {/* Breakdown sub-scores card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm md:col-span-2 space-y-4">
          <h3 className="font-bold text-base mb-4">Core Capability Breakdown</h3>
          
          {/* Tech score */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-650 dark:text-slate-400">Technical Knowledge</span>
              <span>{report.technical_score.toFixed(1)}/10</span>
            </div>
            <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${report.technical_score * 10}%` }} />
            </div>
          </div>

          {/* Comm score */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-655 dark:text-slate-400">Communication Skills</span>
              <span>{report.communication_score.toFixed(1)}/10</span>
            </div>
            <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 rounded-full" style={{ width: `${report.communication_score * 10}%` }} />
            </div>
          </div>

          {/* Prob solve score */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-655 dark:text-slate-400">Problem Solving Ability</span>
              <span>{report.problem_solving_score.toFixed(1)}/10</span>
            </div>
            <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${report.problem_solving_score * 10}%` }} />
            </div>
          </div>

        </div>

      </div>

      {/* Executive Feedback summaries */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-3xl shadow-sm space-y-6">
        <h2 className="text-xl font-bold border-b border-slate-200 dark:border-slate-800 pb-4">
          Executive Summary
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <h4 className="text-sm font-bold text-emerald-500 dark:text-emerald-400 flex items-center gap-1.5">
              <ThumbsUp className="h-4.5 w-4.5" />
              Strength Summary
            </h4>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {report.strength_summary}
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-bold text-rose-500 dark:text-rose-450 flex items-center gap-1.5">
              <ThumbsDown className="h-4.5 w-4.5" />
              Weakness Summary
            </h4>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {report.weakness_summary}
            </p>
          </div>
        </div>

        {/* Recommended topics to study */}
        {report.recommended_topics && report.recommended_topics.length > 0 && (
          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <h4 className="text-sm font-bold text-blue-500 dark:text-blue-400 flex items-center gap-1.5">
              <GraduationCap className="h-5 w-5" />
              Recommended Topics To Study
            </h4>
            <div className="flex flex-wrap gap-2">
              {report.recommended_topics.map((topic, idx) => (
                <span 
                  key={idx}
                  className="px-3.5 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl border border-slate-200/50 dark:border-slate-700/50"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Detailed Question Logs */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold">Detailed Question-by-Question Log</h2>
        
        <div className="space-y-3">
          {questions.map((q, idx) => {
            const isExpanded = expandedQuestion === idx;
            return (
              <div 
                key={q.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm"
              >
                {/* Header */}
                <div 
                  onClick={() => toggleExpandQuestion(idx)}
                  className="p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-850/50 transition-colors"
                >
                  <div className="flex items-center gap-3 overflow-hidden pr-2">
                    <span className="font-extrabold text-sm text-slate-400 dark:text-slate-500 flex-shrink-0">
                      Q{idx + 1}
                    </span>
                    <h4 className="font-semibold text-sm truncate text-slate-800 dark:text-slate-200">
                      {q.question}
                    </h4>
                  </div>
                  
                  <div className="flex items-center gap-4 flex-shrink-0">
                    <span className="font-bold text-xs bg-slate-100 dark:bg-slate-850 border border-slate-200/50 dark:border-slate-800 px-2.5 py-1 rounded-lg">
                      Score: {q.score.toFixed(1)}/10
                    </span>
                    {isExpanded ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                  </div>
                </div>

                {/* Content Panel (Expanded) */}
                {isExpanded && (
                  <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 space-y-4 animate-slideDown">
                    
                    {/* User Answer */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Your Answer</span>
                      <p className="text-sm text-slate-700 dark:text-slate-350 bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 rounded-2xl leading-relaxed">
                        {q.answer}
                      </p>
                    </div>

                    {/* Breakdown details */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                        <span className="text-[10px] font-bold text-slate-450 uppercase">Technical Knowledge</span>
                        <p className="text-xs text-slate-600 dark:text-slate-350 mt-1 leading-relaxed">{q.technical_knowledge}</p>
                      </div>
                      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                        <span className="text-[10px] font-bold text-slate-450 uppercase">Communication Skills</span>
                        <p className="text-xs text-slate-600 dark:text-slate-350 mt-1 leading-relaxed">{q.communication}</p>
                      </div>
                      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                        <span className="text-[10px] font-bold text-slate-450 uppercase">Problem Solving</span>
                        <p className="text-xs text-slate-600 dark:text-slate-350 mt-1 leading-relaxed">{q.problem_solving}</p>
                      </div>
                    </div>

                    {/* Strengths & Weaknesses */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 bg-emerald-500/5 rounded-2xl border border-emerald-500/10">
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <ThumbsUp className="h-3.5 w-3.5" /> Strengths
                        </span>
                        <p className="text-xs text-slate-600 dark:text-slate-350 mt-1.5 leading-relaxed">{q.strengths}</p>
                      </div>
                      <div className="p-4 bg-rose-500/5 rounded-2xl border border-rose-500/10">
                        <span className="text-[10px] font-bold text-rose-500 dark:text-rose-400 flex items-center gap-1">
                          <ThumbsDown className="h-3.5 w-3.5" /> Weaknesses
                        </span>
                        <p className="text-xs text-slate-600 dark:text-slate-350 mt-1.5 leading-relaxed">{q.weaknesses}</p>
                      </div>
                    </div>

                    {/* Model Answer */}
                    {q.improved_answer && q.improved_answer !== 'N/A' && (
                      <div className="p-4 bg-blue-500/5 rounded-2xl border border-blue-500/10">
                        <span className="text-[10px] font-bold text-blue-600 dark:text-blue-450 flex items-center gap-1">
                          <Award className="h-3.5 w-3.5" /> Better Sample Answer
                        </span>
                        <p className="text-xs text-slate-600 dark:text-slate-350 mt-1.5 leading-relaxed italic">
                          "{q.improved_answer}"
                        </p>
                      </div>
                    )}

                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};

export default Report;

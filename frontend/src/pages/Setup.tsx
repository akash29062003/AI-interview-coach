import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import { 
  Sparkles, 
  UploadCloud, 
  FileText, 
  Trash2, 
  Plus, 
  X, 
  BrainCircuit,
  Loader2,
  AlertCircle
} from 'lucide-react';

const PREDEFINED_ROLES = [
  'Software Engineer',
  'Data Scientist',
  'Machine Learning Engineer',
  'AI Engineer',
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Custom Role'
];

const Setup: React.FC = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // States
  const [selectedRole, setSelectedRole] = useState(PREDEFINED_ROLES[0]);
  const [customRole, setCustomRole] = useState('');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [questionCount, setQuestionCount] = useState(5);
  
  // Resume states
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [extractedSkills, setExtractedSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');
  
  // Global form states
  const [error, setError] = useState('');
  const [isStarting, setIsStarting] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const files = e.target.files;
    if (files && files[0]) {
      const file = files[0];
      if (file.type !== 'application/pdf') {
        setError('Only PDF resumes are supported.');
        return;
      }
      setResumeFile(file);
      await uploadResume(file);
    }
  };

  const uploadResume = async (file: File) => {
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await API.post('/upload-resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setExtractedSkills(res.data.skills || []);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to extract skills from resume.');
    } finally {
      setIsUploading(false);
    }
  };

  const removeResume = () => {
    setResumeFile(null);
    setExtractedSkills([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSkill.trim() && !extractedSkills.includes(newSkill.trim())) {
      setExtractedSkills([...extractedSkills, newSkill.trim()]);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setExtractedSkills(extractedSkills.filter(s => s !== skill));
  };

  const handleStartInterview = async () => {
    setError('');
    setIsStarting(true);
    const finalRole = selectedRole === 'Custom Role' ? customRole : selectedRole;
    
    if (!finalRole.trim()) {
      setError('Please provide a name for the custom role.');
      setIsStarting(false);
      return;
    }

    try {
      const res = await API.post('/start-interview', {
        role: finalRole,
        difficulty,
        total_questions: questionCount,
        skills: extractedSkills.length > 0 ? extractedSkills : null
      });
      
      const { interview_id } = res.data;
      navigate(`/interview/${interview_id}`, { state: { initialInterviewData: res.data } });
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to launch the interview session. Check that local Ollama is running.');
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Configure Interview</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          Tailor your mock interview session or upload a resume to target specific skills
        </p>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-2xl flex items-start gap-3">
          <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold">Configuration Error</p>
            <p className="text-xs mt-1 text-slate-350">{error}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Settings Card */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-3xl shadow-sm space-y-6">
            
            {/* Role Selection */}
            <div>
              <label className="block text-sm font-bold mb-3 text-slate-700 dark:text-slate-300">
                Target Role
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {PREDEFINED_ROLES.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setSelectedRole(role)}
                    className={`
                      px-4 py-3 rounded-2xl text-xs font-semibold border transition-all text-center
                      ${selectedRole === role 
                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400' 
                        : 'bg-transparent border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-850'
                      }
                    `}
                  >
                    {role}
                  </button>
                ))}
              </div>

              {selectedRole === 'Custom Role' && (
                <div className="mt-3">
                  <input
                    type="text"
                    required
                    placeholder="Enter custom role name (e.g. Systems Engineer)"
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-2xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all placeholder-slate-500 text-sm"
                  />
                </div>
              )}
            </div>

            {/* Difficulty Selection */}
            <div>
              <label className="block text-sm font-bold mb-3 text-slate-700 dark:text-slate-300">
                Difficulty Level
              </label>
              <div className="flex gap-3">
                {['Beginner', 'Intermediate', 'Advanced'].map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficulty(diff)}
                    className={`
                      flex-1 py-3.5 rounded-2xl text-sm font-bold border transition-all
                      ${difficulty === diff 
                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400' 
                        : 'bg-transparent border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-850'
                      }
                    `}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>

            {/* Question Count Selection */}
            <div>
              <label className="block text-sm font-bold mb-3 text-slate-700 dark:text-slate-300">
                Number of Questions
              </label>
              <div className="flex gap-3">
                {[5, 10, 15].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setQuestionCount(count)}
                    className={`
                      flex-1 py-3.5 rounded-2xl text-sm font-bold border transition-all
                      ${questionCount === count 
                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400' 
                        : 'bg-transparent border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-850'
                      }
                    `}
                  >
                    {count} Questions
                  </button>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* Sidebar: Resume Parser Card */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm space-y-5">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <BrainCircuit className="h-5 w-5 text-emerald-500" />
              Resume-Based Interview
            </h3>
            
            <p className="text-xs text-slate-550 dark:text-slate-400">
              Upload your PDF resume to dynamically extract key tech stack skills and blend them into your interview.
            </p>

            {/* Drag & Drop Area */}
            {!resumeFile ? (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 dark:border-slate-800 hover:border-emerald-500/50 rounded-2xl p-6 text-center cursor-pointer transition-colors group bg-slate-50/50 dark:bg-slate-950/20"
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange}
                  accept=".pdf" 
                  className="hidden" 
                />
                <UploadCloud className="h-8 w-8 mx-auto mb-2 text-slate-400 group-hover:text-emerald-500 transition-colors" />
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Click or drag resume PDF</p>
                <p className="text-[10px] text-slate-400 mt-1">PDF file up to 5MB</p>
              </div>
            ) : (
              <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-2xl">
                <div className="flex items-center gap-2 overflow-hidden pr-2">
                  <FileText className="h-5 w-5 text-emerald-500 flex-shrink-0" />
                  <span className="text-xs font-medium truncate text-slate-700 dark:text-slate-300">
                    {resumeFile.name}
                  </span>
                </div>
                <button 
                  onClick={removeResume}
                  className="p-1.5 hover:bg-rose-500/10 text-rose-500 rounded-lg transition-colors"
                  title="Remove resume"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Extracted Skills Area */}
            {(isUploading || extractedSkills.length > 0) && (
              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Targeted Skills
                </label>
                
                {isUploading ? (
                  <div className="flex items-center gap-2 text-slate-450 py-2">
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
                    <span className="text-xs">Extracting skills...</span>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                      {extractedSkills.map((skill) => (
                        <span 
                          key={skill}
                          className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold rounded-lg"
                        >
                          {skill}
                          <button 
                            onClick={() => handleRemoveSkill(skill)}
                            className="p-0.5 hover:bg-emerald-500/20 rounded-md text-emerald-600 dark:text-emerald-400"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>

                    {/* Add Custom Skill */}
                    <form onSubmit={handleAddSkill} className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Add skill..."
                        value={newSkill}
                        onChange={(e) => setNewSkill(e.target.value)}
                        className="flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
                      />
                      <button 
                        type="submit"
                        className="p-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 hover:bg-emerald-500/10 rounded-xl transition-all"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </form>
                  </>
                )}
              </div>
            )}

          </div>
        </div>

      </div>

      {/* Action Footer */}
      <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-slate-800">
        <button
          onClick={handleStartInterview}
          disabled={isStarting || isUploading}
          className="flex items-center justify-center gap-2.5 px-8 py-4 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold rounded-2xl shadow-xl shadow-emerald-500/15 hover:shadow-emerald-500/25 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
        >
          {isStarting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Initializing AI Engine...
            </>
          ) : (
            <>
              <Sparkles className="h-5 w-5 animate-bounce" />
              Begin Mock Interview
            </>
          )}
        </button>
      </div>

    </div>
  );
};

export default Setup;

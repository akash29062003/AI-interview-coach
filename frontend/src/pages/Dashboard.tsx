import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../services/api';
import { 
  Trophy, 
  BarChart, 
  Layers, 
  ChevronRight, 
  Plus, 
  Calendar,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface InterviewHistory {
  id: number;
  role: string;
  difficulty: string;
  score: number;
  date: string;
}

interface AnalyticsData {
  total_interviews: number;
  average_score: number;
  highest_score: number;
  improvement_percentage: number;
  history: InterviewHistory[];
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await API.get('/analytics');
        setData(res.data);
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center flex-col gap-3">
        <Loader2 className="h-10 w-10 text-emerald-500 animate-spin" />
        <p className="text-slate-500 text-sm">Loading your dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto mt-12 p-6 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-3xl text-center">
        <AlertTriangle className="h-10 w-10 mx-auto mb-3" />
        <h3 className="text-lg font-bold mb-1">Error Loading Dashboard</h3>
        <p className="text-sm mb-4">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-rose-500 text-slate-950 font-bold rounded-xl"
        >
          Retry
        </button>
      </div>
    );
  }

  const chartData = data?.history.map((item, idx) => ({
    name: `Int. ${idx + 1}`,
    score: item.score,
  })) || [];

  return (
    <div className="space-y-8">
      {/* Welcome header & CTA */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Your Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Track your mock interview metrics and readiness level
          </p>
        </div>
        <button
          onClick={() => navigate('/setup')}
          className="flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold rounded-xl shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20 transition-all active:scale-[0.98]"
        >
          <Plus className="h-5 w-5" />
          Start New Interview
        </button>
      </div>

      {/* Aggregate Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-bl-full group-hover:scale-110 transition-transform"></div>
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-emerald-500/10 rounded-2xl text-emerald-500 dark:text-emerald-400">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Interviews Taken</p>
              <h3 className="text-3xl font-extrabold mt-1">{data?.total_interviews || 0}</h3>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-bl-full group-hover:scale-110 transition-transform"></div>
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-blue-500/10 rounded-2xl text-blue-500 dark:text-blue-400">
              <BarChart className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Average Score</p>
              <h3 className="text-3xl font-extrabold mt-1">{data?.average_score ? `${data.average_score}/10` : 'N/A'}</h3>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-bl-full group-hover:scale-110 transition-transform"></div>
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-amber-500/10 rounded-2xl text-amber-500 dark:text-amber-400">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Highest Score</p>
              <h3 className="text-3xl font-extrabold mt-1">{data?.highest_score ? `${data.highest_score}/10` : 'N/A'}</h3>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Graph + Recent list */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Progress chart card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold">Score Progression</h2>
            <Link to="/analytics" className="text-emerald-500 hover:text-emerald-400 font-semibold text-sm flex items-center gap-1 transition-colors">
              Full Analytics
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="h-64 w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreColor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis domain={[0, 10]} stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgb(30, 41, 59)', 
                      borderColor: 'rgba(100, 116, 139, 0.5)',
                      borderRadius: '12px',
                      color: '#f8fafc'
                    }} 
                  />
                  <Area type="monotone" dataKey="score" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#scoreColor)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm italic">
                Start your first mock interview to view charts.
              </div>
            )}
          </div>
        </div>

        {/* Recent Interviews Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm">
          <h2 className="text-xl font-bold mb-6">Recent Mock Sessions</h2>
          <div className="space-y-4">
            {data?.history && data.history.length > 0 ? (
              data.history.slice(-4).reverse().map((intv) => (
                <div 
                  key={intv.id} 
                  onClick={() => navigate(`/report/${intv.id}`)}
                  className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-2xl cursor-pointer transition-all hover:scale-[1.01]"
                >
                  <div className="overflow-hidden pr-2">
                    <h4 className="font-semibold text-sm truncate">{intv.role}</h4>
                    <div className="flex items-center gap-2 mt-1 text-slate-500 text-xs">
                      <Calendar className="h-3 w-3" />
                      <span>{intv.date}</span>
                      <span>•</span>
                      <span className="capitalize">{intv.difficulty}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800 dark:text-slate-250 bg-slate-200 dark:bg-slate-700 px-2.5 py-1 rounded-lg text-sm">
                      {intv.score.toFixed(1)}/10
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-slate-400 text-sm italic">
                No interviews recorded yet. Click the button above to begin!
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;

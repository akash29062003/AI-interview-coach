import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import { 
  Trophy, 
  BarChart, 
  Layers, 
  TrendingUp, 
  Calendar,
  ChevronRight,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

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

const Analytics: React.FC = () => {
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
        setError(err.response?.data?.detail || 'Failed to retrieve analytics data.');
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
        <p className="text-slate-500 text-sm">Aggregating performance stats...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto mt-12 p-6 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-3xl text-center">
        <AlertTriangle className="h-10 w-10 mx-auto mb-3" />
        <h3 className="text-lg font-bold mb-1">Failed to Load Analytics</h3>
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

  const chartData = data?.history.map((item, idx) => ({
    name: `Mock ${idx + 1}`,
    score: item.score,
    date: item.date,
  })) || [];

  return (
    <div className="space-y-8 pb-12">
      {/* Title */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Performance Analytics</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          Review your progression, score trends, and comprehensive history logs
        </p>
      </div>

      {/* Aggregate Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm relative overflow-hidden group">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-500/10 rounded-2xl text-emerald-500 dark:text-emerald-400">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Mock Interviews</p>
              <h3 className="text-2xl font-extrabold mt-1">{data?.total_interviews || 0}</h3>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm relative overflow-hidden group">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-500/10 rounded-2xl text-blue-500 dark:text-blue-400">
              <BarChart className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Average Score</p>
              <h3 className="text-2xl font-extrabold mt-1">{data?.average_score ? `${data.average_score}/10` : 'N/A'}</h3>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm relative overflow-hidden group">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-amber-500/10 rounded-2xl text-amber-500 dark:text-amber-400">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Highest Score</p>
              <h3 className="text-2xl font-extrabold mt-1">{data?.highest_score ? `${data.highest_score}/10` : 'N/A'}</h3>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm relative overflow-hidden group">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-500/10 rounded-2xl text-indigo-500 dark:text-indigo-400">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Score Improvement</p>
              <h3 className={`text-2xl font-extrabold mt-1 ${data?.improvement_percentage && data.improvement_percentage > 0 ? 'text-emerald-500' : 'text-slate-800 dark:text-slate-200'}`}>
                {data?.improvement_percentage && data.improvement_percentage > 0 ? `+${data.improvement_percentage}%` : `${data?.improvement_percentage || 0.0}%`}
              </h3>
            </div>
          </div>
        </div>
      </div>

      {/* Recharts Detail Graph */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm">
        <h3 className="font-bold text-lg mb-6">Score Timeline Progression</h3>
        <div className="h-80 w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} />
                <XAxis dataKey="name" stroke="#64748b" tickLine={false} fontSize={11} />
                <YAxis domain={[0, 10]} stroke="#64748b" tickLine={false} fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgb(15, 23, 42)',
                    borderColor: 'rgba(100, 116, 139, 0.4)',
                    borderRadius: '16px',
                    color: '#f8fafc'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                <Line 
                  name="Interview Score"
                  type="monotone" 
                  dataKey="score" 
                  stroke="#10b981" 
                  strokeWidth={3}
                  activeDot={{ r: 8 }}
                  dot={{ strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-400 text-sm italic">
              No interview records found. Start practicing to generate analytics timeline!
            </div>
          )}
        </div>
      </div>

      {/* Historical List Log Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-lg">Detailed Mock Interview Log</h3>
        </div>
        
        <div className="overflow-x-auto">
          {data?.history && data.history.length > 0 ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-850/50 text-slate-555 dark:text-slate-400 border-b border-slate-200 dark:border-slate-850">
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">Date</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">Targeted Role</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">Difficulty</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">Overall Score</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {data.history.slice().reverse().map((intv) => (
                  <tr 
                    key={intv.id}
                    onClick={() => navigate(`/report/${intv.id}`)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-850/30 cursor-pointer transition-colors"
                  >
                    <td className="px-6 py-4 text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        <span>{intv.date}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-800 dark:text-slate-200">
                      {intv.role}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-655 dark:text-slate-450 capitalize">
                      {intv.difficulty}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-850 text-slate-800 dark:text-slate-200 border border-slate-200/50 dark:border-slate-700/50">
                        {intv.score.toFixed(1)} / 10
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="p-1 hover:bg-slate-150 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-200">
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="p-12 text-center text-slate-400 text-sm italic">
              No interview records available to display.
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

export default Analytics;

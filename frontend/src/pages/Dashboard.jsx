import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Activity, Clock, ShieldAlert, Globe } from 'lucide-react';

const API_BASE = 'http://localhost:3000';

function formatDuration(ms) {
  const seconds = Math.floor((ms / 1000) % 60);
  const minutes = Math.floor((ms / (1000 * 60)) % 60);
  const hours = Math.floor(ms / (1000 * 60 * 60));
  return `${hours}h ${minutes}m`;
}

export default function Dashboard() {
  const [stats, setStats] = useState({ totalBrowsingTimeMs: 0, totalUniqueSites: 0, riskyEventsCount: 0 });
  const [riskData, setRiskData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const [statsRes, riskRes] = await Promise.all([
          axios.get(`${API_BASE}/stats`),
          axios.get(`${API_BASE}/risk-analysis`)
        ]);
        setStats(statsRes.data);
        
        // Process risk data for charts
        const risks = riskRes.data;
        const levelCounts = { low: 0, medium: 0, high: 0 };
        risks.forEach(r => {
           if (levelCounts[r.risk_level] !== undefined) levelCounts[r.risk_level]++;
        });
        
        setRiskData([
          { name: 'Low Risk', value: levelCounts.low, color: '#10b981' }, // green-500
          { name: 'Medium Risk', value: levelCounts.medium, color: '#f59e0b' }, // amber-500
          { name: 'High Risk', value: levelCounts.high, color: '#ef4444' } // red-500
        ].filter(d => d.value > 0));

      } catch (err) {
        console.error("Error fetching dashboard data", err);
        setError("Failed to connect to the backend server. Ensure it is running.");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const statCards = [
    { title: 'Total Screen Time', value: formatDuration(stats.totalBrowsingTimeMs), icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50', link: '/activity' },
    { title: 'Sites Visited', value: stats.totalUniqueSites.toLocaleString(), icon: Globe, color: 'text-indigo-600', bg: 'bg-indigo-50', link: '/activity' },
    { title: 'Risky Events', value: stats.riskyEventsCount.toLocaleString(), icon: ShieldAlert, color: 'text-red-600', bg: 'bg-red-50', link: '/activity' },
  ];

  if (loading) return <div className="flex justify-center items-center h-full"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>;

  if (error) return (
    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center">
        <ShieldAlert className="w-5 h-5 mr-2 flex-shrink-0" />
        <p>{error}</p>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard Overview</h1>
        <p className="text-slate-500 mt-1">Activity summary over the last 7 days.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        {statCards.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <Link to={stat.link} key={idx} className="bg-white overflow-hidden rounded-2xl border border-slate-100 shadow-sm transition-all hover:shadow-md cursor-pointer block">
              <div className="p-6">
                <div className="flex items-center">
                  <div className={`flex-shrink-0 p-3 rounded-xl ${stat.bg}`}>
                    <Icon className={`w-6 h-6 ${stat.color}`} />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-slate-500 truncate">{stat.title}</dt>
                      <dd className="text-2xl font-semibold text-slate-900 mt-1">{stat.value}</dd>
                    </dl>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Charts Area */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
           <h3 className="text-lg font-semibold text-slate-900 mb-4">Risk Distribution</h3>
           <div className="h-64">
             {riskData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={riskData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                      {riskData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  </PieChart>
                </ResponsiveContainer>
             ) : (
                <div className="h-full flex items-center justify-center text-slate-400">No risk data available</div>
             )}
           </div>
           {riskData.length > 0 && (
             <div className="flex justify-center mt-4 space-x-6">
               {riskData.map(entry => (
                 <div key={entry.name} className="flex items-center">
                    <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: entry.color }}></span>
                    <span className="text-sm text-slate-600">{entry.name}</span>
                 </div>
               ))}
             </div>
           )}
        </div>
      </div>
    </div>
  );
}

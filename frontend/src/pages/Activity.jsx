import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { format } from 'date-fns';
import { Search, Filter, Trash2 } from 'lucide-react';
import { cn } from '../layouts/Layout';

const API_BASE = 'http://localhost:3000';

function formatDuration(ms) {
    if (!ms) return '-';
    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
}

export default function Activity() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState('all');

  const fetchActivities = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/visits`);
      setActivities(res.data);
    } catch (err) {
      console.error("Error fetching activities", err);
      setError("Failed to connect to the backend server. Ensure it is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivities();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await axios.delete(`${API_BASE}/visits/${id}`);
      fetchActivities(); // Refresh
    } catch (err) {
      alert('Failed to delete record');
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to clear ALL browsing activity? This cannot be undone.')) return;
    try {
      await axios.delete(`${API_BASE}/visits`);
      fetchActivities(); // Refresh
    } catch (err) {
      alert('Failed to clear activity');
    }
  };

  const filteredActivities = activities.filter(activity => {
      const matchesSearch = activity.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            activity.url?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesRisk = riskFilter === 'all' || 
                         (riskFilter === 'none' && (!activity.risk_level || activity.risk_level === 'low')) || 
                         activity.risk_level === riskFilter;
      return matchesSearch && matchesRisk;
  });

  const getRiskBadge = (level) => {
      if (!level) return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-50 text-slate-400 border border-slate-100">Pending</span>;
      
      switch(level) {
          case 'high': return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">High Risk</span>;
          case 'medium': return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200">Medium Risk</span>;
          case 'low': return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">Low Risk</span>;
          default: return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-50 text-slate-400 border border-slate-100">Pending</span>;
      }
  };


  const handleRowClick = (url) => {
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Browser Activity</h1>
          <p className="text-slate-500 mt-1">Detailed log of visited websites.</p>
        </div>
        <button 
          onClick={handleClearAll}
          className="px-4 py-2 bg-white border border-red-200 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors shadow-sm flex items-center"
        >
          <Trash2 className="w-4 h-4 mr-2" />
          Clear All
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col sm:flex-row gap-4 justify-between items-center">
         <div className="relative w-full sm:max-w-xs">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
                type="text"
                className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg leading-5 bg-white placeholder-slate-500 focus:outline-none focus:placeholder-slate-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition duration-150 ease-in-out"
                placeholder="Search URL or title..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
         </div>
         <div className="flex items-center space-x-2 w-full sm:w-auto">
            <Filter className="h-4 w-4 text-slate-400" />
            <select
               value={riskFilter}
               onChange={(e) => setRiskFilter(e.target.value)}
               className="block w-full pl-3 pr-10 py-2 text-base border border-slate-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-lg"
            >
               <option value="all">All Risks</option>
               <option value="high">High Risk</option>
               <option value="medium">Medium Risk</option>
               <option value="low">Low Risk</option>
               <option value="none">Safe</option>
            </select>
         </div>
      </div>

      {/* Data Table */}
      <div className="bg-white shadow-sm rounded-xl border border-slate-200 overflow-hidden">
         {loading ? (
             <div className="p-8 text-center text-slate-500 flex justify-center items-center">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mr-2"></div>
                Loading activity...
             </div>
         ) : error ? (
             <div className="p-8 text-center text-red-500 flex flex-col items-center">
                 <span className="font-semibold">{error}</span>
                 <span className="text-sm mt-2 opacity-80">Check that the Node.js backend on port 3000 is running correctly.</span>
             </div>
         ) : filteredActivities.length === 0 ? (
             <div className="p-8 text-center text-slate-500">No activity matches your filters.</div>
         ) : (
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                        <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Time</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Site</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Duration</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Risk Level</th>
                            <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Action</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200">
                        {filteredActivities.map((activity) => (
                            <tr 
                                key={activity.id} 
                                className="hover:bg-slate-50 transition-colors group cursor-pointer"
                                onClick={() => handleRowClick(activity.url)}
                            >
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                    {format(new Date(activity.start_time), 'MMM d, h:mm a')}
                                </td>
                                <td className="px-6 py-4">
                                    <div className="text-sm font-medium text-slate-900 truncate max-w-xs" title={activity.title}>{activity.title || activity.domain}</div>
                                    <div className="text-sm text-slate-500 truncate max-w-xs">{activity.url}</div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                    {formatDuration(activity.duration)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    {getRiskBadge(activity.risk_level)}
                                    {activity.reason && activity.risk_level !== 'low' && <div className="text-xs text-slate-400 mt-1 max-w-[200px] truncate" title={activity.reason}>{activity.reason}</div>}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right">
                                    <button 
                                      onClick={(e) => { e.stopPropagation(); handleDelete(activity.id); }}
                                      className="text-slate-400 hover:text-red-500 p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200"
                                      title="Delete"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
         )}
      </div>
    </div>
  );
}

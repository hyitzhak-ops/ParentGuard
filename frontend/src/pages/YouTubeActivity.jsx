import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { format } from 'date-fns';
import { Youtube, Search, AlertCircle, Trash2 } from 'lucide-react';

const API_BASE = 'http://localhost:3000';

function formatDuration(ms) {
    if (!ms) return '0s';
    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
}

export default function YouTubeActivity() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchVideos = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/youtube`);
      setVideos(res.data);
    } catch (err) {
      console.error("Error fetching YouTube activity", err);
      setError("Failed to connect to the backend server. Ensure it is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this YouTube record?')) return;
    try {
      await axios.delete(`${API_BASE}/youtube/${id}`);
      fetchVideos(); // Refresh
    } catch (err) {
      alert('Failed to delete YouTube record');
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to clear ALL YouTube history? This cannot be undone.')) return;
    try {
      await axios.delete(`${API_BASE}/youtube`);
      fetchVideos(); // Refresh
    } catch (err) {
      alert('Failed to clear YouTube history');
    }
  };

  const filteredVideos = videos.filter(video => 
      video.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      video.channel?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleVideoClick = (videoId) => {
    window.open(`https://www.youtube.com/watch?v=${videoId}`, '_blank');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Youtube className="w-8 h-8 text-red-600" />
            YouTube Tracking
          </h1>
          <p className="text-slate-500 mt-1">History of watched videos and channels.</p>
        </div>
        <button 
          onClick={handleClearAll}
          className="px-4 py-2 bg-white border border-red-200 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors shadow-sm flex items-center"
        >
          <Trash2 className="w-4 h-4 mr-2" />
          Clear All
        </button>
      </div>

       <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
         <div className="relative w-full max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
                type="text"
                className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg leading-5 bg-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500 sm:text-sm"
                placeholder="Search by video title or channel..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
         </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {loading ? (
             <div className="col-span-full p-8 text-center text-slate-500">Loading videos...</div>
      ) : error ? (
             <div className="col-span-full p-8 text-center text-red-500 flex flex-col items-center">
                 <span className="font-semibold">{error}</span>
             </div>
      ) : filteredVideos.length === 0 ? (
             <div className="col-span-full p-8 text-center text-slate-500">No YouTube activity matches your search.</div>
      ) : (
          filteredVideos.map((video) => (
              <div 
                key={video.id} 
                className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow group cursor-pointer"
                onClick={() => handleVideoClick(video.video_id)}
              >
                  <div className="relative pb-[56.25%] bg-slate-100">
                      <img 
                          src={`https://img.youtube.com/vi/${video.video_id}/mqdefault.jpg`} 
                          alt={video.title}
                          className="absolute inset-0 w-full h-full object-cover"
                          onError={(e) => { e.target.src = 'https://via.placeholder.com/320x180?text=No+Thumbnail'; }}
                      />
                      {video.risk_level && video.risk_level !== 'low' && (
                         <div className="absolute top-2 right-2 bg-red-600/90 text-white p-1.5 rounded-full shadow-sm backdrop-blur-sm flex items-center" title={`Risk: ${video.reason}`}>
                             <AlertCircle className="w-4 h-4" />
                         </div>
                      )}
                      <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs font-semibold px-2 py-1 rounded">
                          Watched: {formatDuration(video.watch_time || 0)}
                      </div>
                  </div>
                  <div className="p-4">
                      <div className="flex justify-between items-start gap-2 mb-2">
                          <h3 className="font-semibold text-slate-900 text-sm line-clamp-2 leading-tight flex-1" title={video.title}>
                              {video.title || 'Unknown Video'}
                          </h3>
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleDelete(video.id); }}
                            className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 flex-shrink-0"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                      </div>
                      <div className="flex justify-between items-center text-xs text-slate-500">
                           <span className="font-medium truncate max-w-[60%]">{video.channel || 'Unknown Channel'}</span>
                           <span>{format(new Date(video.timestamp), 'MMM d, h:mm a')}</span>
                      </div>
                  </div>
              </div>
          ))
      )}
      </div>

    </div>
  );
}

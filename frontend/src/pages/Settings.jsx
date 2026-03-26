import React, { useState } from 'react';
import axios from 'axios';
import { Download, Upload, AlertCircle, CheckCircle2 } from 'lucide-react';

const API_BASE = 'http://localhost:3000';

export default function Settings() {
  const [importMode, setImportMode] = useState('merge');
  const [importFile, setImportFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const handleExportFull = async () => {
    try {
      // Trigger download
      window.location.href = `${API_BASE}/export/full`;
    } catch (error) {
      setMessage({ type: 'error', text: 'Full export failed.' });
    }
  };

  const handleExportSettings = async () => {
    try {
      const res = await axios.post(`${API_BASE}/export/settings`);
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ParentGuard_Settings.json';
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
       setMessage({ type: 'error', text: 'Settings export failed.' });
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    if (!importFile) {
        setMessage({ type: 'error', text: 'Please select a ZIP file first.' });
        return;
    }

    const formData = new FormData();
    formData.append('file', importFile);
    formData.append('mode', importMode);

    setImporting(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await axios.post(`${API_BASE}/import`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setMessage({ type: 'success', text: res.data.message || 'Import successful!' });
      setImportFile(null);
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.error || 'Import failed.' });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="text-slate-500 mt-1">Manage your system preferences and data.</p>
      </div>

      <div className="bg-white shadow-sm rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 bg-slate-50">
           <h3 className="text-lg font-medium leading-6 text-slate-900">Data Management</h3>
           <p className="mt-1 text-sm text-slate-500">Export or import your complete local system to migrate between devices.</p>
        </div>
        
        <div className="p-6 space-y-8">
            {message.text && (
                <div className={`p-4 rounded-lg flex items-center ${message.type === 'error' ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`}>
                    {message.type === 'error' ? <AlertCircle className="w-5 h-5 mr-3" /> : <CheckCircle2 className="w-5 h-5 mr-3" />}
                    {message.text}
                </div>
            )}

            {/* Export Section */}
            <div>
               <h4 className="text-base font-semibold text-slate-900 mb-3 block">Export Data</h4>
               <div className="flex flex-col sm:flex-row gap-4">
                   <button 
                       onClick={handleExportFull}
                       className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                   >
                       <Download className="w-4 h-4 mr-2" />
                       Export Full System (ZIP)
                   </button>
                   <button 
                       onClick={handleExportSettings}
                       className="inline-flex items-center justify-center px-4 py-2 border border-slate-300 text-sm font-medium rounded-lg shadow-sm text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                   >
                       <Download className="w-4 h-4 mr-2" />
                       Export Settings Only (JSON)
                   </button>
               </div>
               <p className="mt-2 text-xs text-slate-500">Full System export includes the entire database and configurations. Suitable for multi-device sync.</p>
            </div>

            <hr className="border-slate-200" />

            {/* Import Section */}
            <form onSubmit={handleImport}>
               <h4 className="text-base font-semibold text-slate-900 mb-3 block">Import Data</h4>
               
               <div className="space-y-4">
                   <div className="flex items-center justify-center w-full">
                        <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-32 border-2 border-slate-300 border-dashed rounded-lg cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors">
                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <Upload className="w-8 h-8 mb-3 text-slate-400" />
                                <p className="mb-2 text-sm text-slate-600">
                                    <span className="font-semibold">Click to upload</span> or drag and drop
                                </p>
                                <p className="text-xs text-slate-500">ParentGuard Export ZIP only</p>
                                {importFile && <p className="mt-2 text-sm font-medium text-blue-600">{importFile.name}</p>}
                            </div>
                            <input id="dropzone-file" type="file" className="hidden" accept=".zip" onChange={(e) => setImportFile(e.target.files[0])} />
                        </label>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <span className="block text-sm font-medium text-slate-700 mb-2">Import Strategy</span>
                        <div className="space-y-3 sm:space-y-0 sm:flex sm:space-x-6">
                            <label className="flex items-center">
                                <input 
                                    type="radio" 
                                    name="importMode" 
                                    value="merge" 
                                    checked={importMode === 'merge'} 
                                    onChange={(e) => setImportMode(e.target.value)}
                                    className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-slate-300" 
                                />
                                <span className="ml-2 block text-sm text-slate-700 font-medium">Merge Data (Recommended)</span>
                            </label>
                            <label className="flex items-center">
                                <input 
                                    type="radio" 
                                    name="importMode" 
                                    value="replace" 
                                    checked={importMode === 'replace'} 
                                    onChange={(e) => setImportMode(e.target.value)}
                                    className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-slate-300" 
                                />
                                <span className="ml-2 block text-sm text-red-600 font-medium">Replace All (Destructive)</span>
                            </label>
                        </div>
                        <p className="mt-2 text-xs text-slate-500">
                            {importMode === 'merge' ? 
                                "Merging will combine imported visits and settings with your existing data safely." : 
                                "Replacing will completely overwrite the local database. Requires server restart afterwards."}
                        </p>
                    </div>

                    <button 
                       type="submit"
                       disabled={importing || !importFile}
                       className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-2 border border-transparent text-sm font-medium rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                   >
                       {importing ? (
                           <div className="flex items-center group">
                             <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                             Processing...
                           </div>
                       ) : (
                           <>
                             <CheckCircle2 className="w-4 h-4 mr-2" />
                             Import System
                           </>
                       )}
                   </button>
               </div>
            </form>

        </div>
      </div>
    </div>
  );
}

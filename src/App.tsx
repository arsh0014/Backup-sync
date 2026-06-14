import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Plus,
  Cloud,
  CheckCircle,
  Database,
  Info,
  Calendar,
  Layers,
  Sparkles,
  ArrowRight,
  HardDrive,
  Users,
  Star,
  Trash2,
  Clock,
  Activity as ActivityIcon,
  ChevronRight,
  Share2
} from 'lucide-react';
import { SidebarTab, CloudFile, UploadingFile, Activity, FileCategory } from './types';
import {
  CURRENT_USER,
  INITIAL_FILES,
  INITIAL_UPLOADS,
  INITIAL_ACTIVITIES,
  MOCK_MEMBERS
} from './data/mockFiles';

import Sidebar from './components/Sidebar';
import Header from './components/Header';
import StorageCards from './components/StorageCards';
import FileUploader from './components/FileUploader';
import UploadingPanel from './components/UploadingPanel';
import FilesTable from './components/FilesTable';

export default function App() {
  const [activeTab, setActiveTab] = useState<SidebarTab>('Dashboard');
  const [files, setFiles] = useState<CloudFile[]>(INITIAL_FILES);
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>(INITIAL_UPLOADS);
  const [activities, setActivities] = useState<Activity[]>(INITIAL_ACTIVITIES);
  
  // Dashboard & Table Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [fileTypeFilter, setFileTypeFilter] = useState<FileCategory | 'all'>('all');
  const [totalStorageMaxGB, setTotalStorageMaxGB] = useState<number>(500);

  // Layout Drawers/Modals Toggle
  const [isSidebarMobileOpen, setIsSidebarMobileOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  
  // New folder inputs
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderCategory, setNewFolderCategory] = useState<string>('Docs');

  // Custom Toast State
  const [toast, setToast] = useState<{
    id: string;
    message: string;
    type: 'success' | 'info' | 'error';
  } | null>(null);

  const triggerToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = Date.now().toString();
    setToast({ id, message, type });
  };

  // Auto Dismiss Toast
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Simulation upload files progress ticks
  useEffect(() => {
    const interval = setInterval(() => {
      setUploadingFiles((prevUploads) => {
        const hasUploading = prevUploads.some((file) => file.status === 'uploading');
        if (!hasUploading) return prevUploads;

        return prevUploads.map((file) => {
          if (file.status !== 'uploading') return file;

          const progressIncrement = Math.floor(Math.random() * 20) + 10; // +10% to +30%
          const nextProgress = Math.min(file.progress + progressIncrement, 100);
          const nextStatus = nextProgress === 100 ? 'completed' : 'uploading';

          // Side-effect: When file completes upload, immediately inject it into our CloudFiles
          if (nextStatus === 'completed' && file.status === 'uploading') {
            const sizeString = file.size;

            const categoryToFolderMap: Record<FileCategory, { folder: string; chain: string[] }> = {
              document: { folder: 'Docs > My Uploads', chain: ['Docs', 'My Uploads'] },
              image: { folder: 'Images > My Uploads', chain: ['Images', 'My Uploads'] },
              video: { folder: 'Videos > My Uploads', chain: ['Videos', 'My Uploads'] },
              audio: { folder: 'Audio > My Uploads', chain: ['Audio', 'My Uploads'] },
              other: { folder: 'Others > My Uploads', chain: ['Others', 'My Uploads'] }
            };
            const folderDest = categoryToFolderMap[file.category] || { folder: 'Others > My Uploads', chain: ['Others', 'My Uploads'] };
            
            const newCloudFile: CloudFile = {
              id: 'file-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
              name: file.name.substring(0, file.name.lastIndexOf('.')) || file.name,
              extension: file.extension,
              category: file.category,
              size: sizeString,
              sizeBytes: file.sizeBytes,
              folder: folderDest.folder,
              folderChain: folderDest.chain,
              owner: CURRENT_USER,
              members: [], // default to private initially, can be shared on click
              lastModified: new Date().toISOString().replace('T', ' ').substring(0, 16),
              isStarred: false,
              isArchived: false,
              isShared: false,
              downloadCount: 0
            };

            // Non-blocking state append for loaded files
            setTimeout(() => {
              setFiles((prevFiles) => [newCloudFile, ...prevFiles]);
              
              // Register new activity log
              const newActivity: Activity = {
                id: 'act-' + Date.now(),
                user: CURRENT_USER,
                action: 'uploaded standard asset',
                target: `${file.name}`,
                time: 'Just now',
                timestamp: new Date().toISOString(),
                type: 'upload'
              };
              setActivities((prevAct) => [newActivity, ...prevAct]);
              
              triggerToast(`Successfully uploaded ${file.name}! Added to ${folderDest.folder}`, 'success');
            }, 100);
          }

          return {
            ...file,
            progress: nextProgress,
            status: nextStatus
          };
        });
      });
    }, 1500);

    return () => clearInterval(interval);
  }, []);

  // Compute Active Stats Programmatically for Card progress distribution
  const computedStats = React.useMemo(() => {
    const stats: Record<FileCategory, { count: number; totalSizeBytes: number }> = {
      document: { count: 0, totalSizeBytes: 0 },
      image: { count: 0, totalSizeBytes: 0 },
      video: { count: 0, totalSizeBytes: 0 },
      audio: { count: 0, totalSizeBytes: 0 },
      other: { count: 0, totalSizeBytes: 0 }
    };

    files.forEach((f) => {
      if (stats[f.category]) {
        stats[f.category].count += 1;
        stats[f.category].totalSizeBytes += f.sizeBytes;
      }
    });

    return stats;
  }, [files]);

  // Compute overall totals in GB
  const totalStorageUsedGB = React.useMemo(() => {
    // Basic base storage size + calculated incremental sizes
    const baseGB = 0;
    const addedBytes = files.reduce((sum, f) => sum + f.sizeBytes, 0);
    const addedGB = addedBytes / (1024 * 1024 * 1024);
    return Math.min(baseGB + addedGB, totalStorageMaxGB - 0.1);
  }, [files, totalStorageMaxGB]);

  // Filters counts
  const starredFilesCount = files.filter((f) => f.isStarred && !f.isArchived).length;
  const archivedFilesCount = files.filter((f) => f.isArchived).length;
  const sharedFilesCount = files.filter((f) => f.isShared && !f.isArchived).length;

  // Handlers for File table operations
  const handleToggleStar = (id: string) => {
    setFiles((prevFiles) =>
      prevFiles.map((f) => {
        if (f.id === id) {
          const nextState = !f.isStarred;
          triggerToast(
            nextState ? `Starred "${f.name}.${f.extension}"` : `Removed star from "${f.name}.${f.extension}"`,
            'info'
          );

          // Add star activity log
          const newActivity: Activity = {
            id: 'act-' + Date.now(),
            user: CURRENT_USER,
            action: nextState ? 'starred the file' : 'unstarred the file',
            target: `${f.name}.${f.extension}`,
            time: 'Just now',
            timestamp: new Date().toISOString(),
            type: 'star'
          };
          setActivities((prevAct) => [newActivity, ...prevAct]);

          return { ...f, isStarred: nextState };
        }
        return f;
      })
    );
  };

  const handleToggleArchive = (id: string) => {
    setFiles((prevFiles) =>
      prevFiles.map((f) => {
        if (f.id === id) {
          const nextState = !f.isArchived;
          triggerToast(
            nextState
              ? `Archived "${f.name}.${f.extension}". View in Archived tab.`
              : `Restored "${f.name}.${f.extension}" to Dashboard.`,
            'success'
          );

          const newActivity: Activity = {
            id: 'act-' + Date.now(),
            user: CURRENT_USER,
            action: nextState ? 'archived file item' : 'restored file item',
            target: `${f.name}.${f.extension}`,
            time: 'Just now',
            timestamp: new Date().toISOString(),
            type: 'archive'
          };
          setActivities((prevAct) => [newActivity, ...prevAct]);

          return { ...f, isArchived: nextState };
        }
        return f;
      })
    );
  };

  const handleDeleteFile = (id: string) => {
    const fileToDelete = files.find((f) => f.id === id);
    if (!fileToDelete) return;

    if (confirm(`Are you sure you want to permanently delete "${fileToDelete.name}.${fileToDelete.extension}"?`)) {
      setFiles((prevFiles) => prevFiles.filter((f) => f.id !== id));
      triggerToast(`Successfully deleted ${fileToDelete.name}.${fileToDelete.extension}`, 'error');

      const newActivity: Activity = {
        id: 'act-' + Date.now(),
        user: CURRENT_USER,
        action: 'deleted file from server',
        target: `${fileToDelete.name}.${fileToDelete.extension}`,
        time: 'Just now',
        timestamp: new Date().toISOString(),
        type: 'delete'
      };
      setActivities((prevAct) => [newActivity, ...prevAct]);
    }
  };

  const handleRenameFile = (id: string, newName: string) => {
    setFiles((prevFiles) =>
      prevFiles.map((f) => {
        if (f.id === id) {
          triggerToast(`Renamed to "${newName}.${f.extension}"`, 'info');

          const newActivity: Activity = {
            id: 'act-' + Date.now(),
            user: CURRENT_USER,
            action: `renamed file from "${f.name}" to`,
            target: `${newName}.${f.extension}`,
            time: 'Just now',
            timestamp: new Date().toISOString(),
            type: 'rename'
          };
          setActivities((prevAct) => [newActivity, ...prevAct]);

          return { ...f, name: newName };
        }
        return f;
      })
    );
  };

  const handleTriggerDownload = (file: CloudFile) => {
    triggerToast(`Starting download: ${file.name}.${file.extension} (${file.size})...`, 'success');

    // Increment local download counts
    setFiles((prevFiles) =>
      prevFiles.map((f) => (f.id === file.id ? { ...f, downloadCount: f.downloadCount + 1 } : f))
    );

    const newActivity: Activity = {
      id: 'act-' + Date.now(),
      user: CURRENT_USER,
      action: 'downloaded cloud asset',
      target: `${file.name}.${file.extension}`,
      time: 'Just now',
      timestamp: new Date().toISOString(),
      type: 'download'
    };
    setActivities((prevAct) => [newActivity, ...prevAct]);
  };

  // Uploader Handlers
  const handleFilesSelected = (selectedFiles: FileList | File[]) => {
    const tempUploads: UploadingFile[] = [];

    for (let i = 0; i < selectedFiles.length; i++) {
      const fileObj = selectedFiles[i];
      const ext = fileObj.name.split('.').pop() || 'dat';
      
      // Determine categories matching our system
      let category: FileCategory = 'other';
      const lowExt = ext.toLowerCase();
      if (['xlsx', 'xls', 'csv', 'doc', 'docx', 'pdf', 'ppt', 'pptx'].includes(lowExt)) {
        category = 'document';
      } else if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(lowExt)) {
        category = 'image';
      } else if (['mp4', 'mkv', 'mov', 'avi', 'wmv'].includes(lowExt)) {
        category = 'video';
      } else if (['mp3', 'wav', 'ogg', 'aac'].includes(lowExt)) {
        category = 'audio';
      }

      // Format size readable string
      let formattedSize = '0 KB';
      if (fileObj.size > 1024 * 1024 * 1024) {
        formattedSize = (fileObj.size / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
      } else if (fileObj.size > 1024 * 1024) {
        formattedSize = (fileObj.size / (1024 * 1024)).toFixed(1) + ' MB';
      } else if (fileObj.size > 1024) {
        formattedSize = (fileObj.size / 1024).toFixed(0) + ' KB';
      }

      tempUploads.push({
        id: 'upload-' + i + '-' + Date.now(),
        name: fileObj.name,
        extension: ext,
        category: category,
        size: formattedSize,
        sizeBytes: fileObj.size || 1500000,
        progress: 0,
        status: 'uploading'
      });
    }

    setUploadingFiles((prev) => [...tempUploads, ...prev]);
    triggerToast(`Added ${selectedFiles.length} file(s) to transfer queue`, 'info');
  };

  const handleCancelUpload = (id: string) => {
    setUploadingFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, status: 'cancelled' as const } : f))
    );
    triggerToast('Upload job dismissed.', 'info');
  };

  const handleClearAllCompleted = () => {
    setUploadingFiles((prev) => prev.filter((f) => f.status === 'uploading'));
    triggerToast('Cleared all finished transfers from panel history.', 'info');
  };

  // Creating a new folder simulation
  const handleCreateNewFolder = () => {
    if (!newFolderName.trim()) return;

    triggerToast(`Created folder directory: "${newFolderCategory} > ${newFolderName.trim()}"`, 'success');
    
    // Inject a dummy file in the folder to make it clickable and appear in listings
    const placeholderFile: CloudFile = {
      id: 'folder-ph-' + Date.now(),
      name: `get_started_guide`,
      extension: 'pdf',
      category: 'document',
      size: '1.2 MB',
      sizeBytes: 1258291,
      folder: `${newFolderCategory} > ${newFolderName.trim()}`,
      folderChain: [newFolderCategory, newFolderName.trim()],
      owner: CURRENT_USER,
      members: [],
      lastModified: new Date().toISOString().replace('T', ' ').substring(0, 16),
      isStarred: false,
      isArchived: false,
      isShared: false,
      downloadCount: 0
    };

    setFiles((prev) => [placeholderFile, ...prev]);
    
    // Create activity
    const newActivity: Activity = {
      id: 'act-' + Date.now(),
      user: CURRENT_USER,
      action: 'created empty directory structure',
      target: `${newFolderCategory} > ${newFolderName.trim()}`,
      time: 'Just now',
      timestamp: new Date().toISOString(),
      type: 'rename'
    };
    setActivities((prevAct) => [newActivity, ...prevAct]);

    setNewFolderName('');
    setIsFolderModalOpen(false);
  };

  return (
    <div className="flex h-screen w-screen bg-[#EEF2F7] overflow-hidden font-sans text-slate-600 antialiased">
      
      {/* 1. Left Sidebar - Persistent on desktop, drawer on mobile */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        starredCount={starredFilesCount}
        archivedCount={archivedFilesCount}
        sharedCount={sharedFilesCount}
        isMobileOpen={isSidebarMobileOpen}
        setIsMobileOpen={setIsSidebarMobileOpen}
        onNewFolderClick={() => setIsFolderModalOpen(true)}
      />

      {/* 2. Main Content Container Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden min-w-0">
        
        {/* Top Header Controls bar */}
        <Header
          activeTab={activeTab}
          currentUser={CURRENT_USER}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onSettingsClick={() => setIsSettingsOpen(true)}
          openSideMenu={() => setIsSidebarMobileOpen(true)}
          totalStorageUsedGB={totalStorageUsedGB}
          totalStorageMaxGB={totalStorageMaxGB}
        />

        {/* Inner Scrollable Workspace Box */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">

          {/* Toast Notification Box */}
          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4.5 py-3.5 rounded-xl border shadow-xl bg-white text-xs sm:text-sm font-semibold max-w-sm"
              >
                {toast.type === 'success' && (
                  <div className="p-1 rounded-md bg-emerald-50 text-emerald-600 border border-emerald-100">
                    <CheckCircle className="w-4.5 h-4.5 fill-current text-white bg-emerald-600 rounded-full" />
                  </div>
                )}
                {toast.type === 'info' && (
                  <div className="p-1 rounded-md bg-blue-50 text-blue-600 border border-blue-100">
                    <Info className="w-4.5 h-4.5 fill-current text-white bg-blue-600 rounded-full" />
                  </div>
                )}
                {toast.type === 'error' && (
                  <div className="p-1 rounded-md bg-rose-50 text-rose-500 border border-rose-100">
                    <Trash2 className="w-4.5 h-4.5 text-rose-600" />
                  </div>
                )}
                <p className="text-slate-700 font-bold leading-normal flex-1">{toast.message}</p>
                <button
                  onClick={() => setToast(null)}
                  className="text-slate-300 hover:text-slate-500 leading-none text-base font-bold cursor-pointer p-0.5"
                >
                  &times;
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* TAB 1: DASHBOARD VIEW (Default core) */}
          {activeTab === 'Dashboard' && (
            <div className="space-y-6 motion-preset-fade duration-300">
              {/* Storage Overview Header with limit slider reference */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-800 tracking-tight flex items-center gap-2">
                    <HardDrive className="w-4.5 h-4.5 text-blue-600" /> Storage Capacity Utilization
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Your team has uploaded a program distribution of {files.length} active documents and directories.
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="text-xs text-slate-400 block font-medium">Used Space</span>
                    <span className="text-sm font-extrabold text-blue-600">
                      {totalStorageUsedGB === 0 ? '0.0 MB' : totalStorageUsedGB * 1024 < 1000 ? `${(totalStorageUsedGB * 1024).toFixed(1)} MB` : `${totalStorageUsedGB.toFixed(2)} GB`} <span className="text-slate-400 font-light text-xs">/ {totalStorageMaxGB} GB</span>
                    </span>
                  </div>
                  <div className="h-9 w-px bg-slate-100 hidden sm:block" />
                  <button
                    onClick={() => setIsSettingsOpen(true)}
                    className="px-3.5 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-100 font-semibold rounded-xl text-xs text-slate-650 transition-all flex items-center gap-1.5 cursor-pointer active:scale-[0.98]"
                  >
                    Adjust Disk Limits
                  </button>
                </div>
              </div>

              {/* PROGRAM STORAGE CARDS (5 types: Documents, Images, Videos, Audio, Others) */}
              <StorageCards
                filesStats={computedStats}
                activeFilter={fileTypeFilter}
                setActiveFilter={setFileTypeFilter}
              />

              {/* FILE UPLOAD GRID (Uploader left, Uploading history right) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-450">Ingest New Assets</h3>
                    <span className="text-[10px] text-slate-400 font-semibold">Buffered stream transfers</span>
                  </div>
                  <FileUploader onFilesSelected={handleFilesSelected} />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-450 font-bold text-slate-500">Local Transfers</h3>
                    <span className="text-[10px] text-slate-400 font-semibold text-slate-500">Real-time indicators</span>
                  </div>
                  <UploadingPanel
                    uploadingFiles={uploadingFiles}
                    onCancelUpload={handleCancelUpload}
                    onClearAllCompleted={handleClearAllCompleted}
                  />
                </div>
              </div>

              {/* MAIN CONTENT TABLE: Dashboard List View */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-450 text-slate-500">Active Directory Explorer</h3>
                  {fileTypeFilter !== 'all' && (
                    <button
                      onClick={() => setFileTypeFilter('all')}
                      className="text-[10px] font-bold text-blue-600 hover:underline"
                    >
                      Clear Category Filter
                    </button>
                  )}
                </div>
                <FilesTable
                  files={files.filter((f) => !f.isArchived)}
                  onToggleStar={handleToggleStar}
                  onToggleArchive={handleToggleArchive}
                  onDeleteFile={handleDeleteFile}
                  onRenameFile={handleRenameFile}
                  onTriggerDownload={handleTriggerDownload}
                  fileTypeFilter={fileTypeFilter}
                  setFileTypeFilter={setFileTypeFilter}
                />
              </div>
            </div>
          )}

          {/* TAB 2: MY FILES FULL VIEW */}
          {activeTab === 'My Files' && (
            <div className="space-y-4 motion-preset-fade duration-300">
              <FilesTable
                files={files.filter((f) => !f.isArchived)}
                onToggleStar={handleToggleStar}
                onToggleArchive={handleToggleArchive}
                onDeleteFile={handleDeleteFile}
                onRenameFile={handleRenameFile}
                onTriggerDownload={handleTriggerDownload}
                fileTypeFilter={fileTypeFilter}
                setFileTypeFilter={setFileTypeFilter}
              />
            </div>
          )}

          {/* TAB 3: SHARED WORKSPACE */}
          {activeTab === 'Shared' && (
            <div className="space-y-4 motion-preset-fade duration-300">
              <div className="bg-white border border-slate-100 rounded-2xl p-6">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 px-2.5 py-1 bg-blue-50 rounded-lg">Shared Workspace</span>
                <h2 className="text-lg font-bold text-slate-800 mt-4">Enterprise Collaborations</h2>
                <p className="text-xs text-slate-400 mt-1 max-w-xl">
                  You are exploring directories authorized for cross-team sharing. Files listed here feature stacked member lists and real-time collaboration access logs.
                </p>
              </div>

              <FilesTable
                files={files.filter((f) => f.isShared && !f.isArchived)}
                onToggleStar={handleToggleStar}
                onToggleArchive={handleToggleArchive}
                onDeleteFile={handleDeleteFile}
                onRenameFile={handleRenameFile}
                onTriggerDownload={handleTriggerDownload}
                fileTypeFilter={fileTypeFilter}
                setFileTypeFilter={setFileTypeFilter}
              />
            </div>
          )}

          {/* TAB 4: RECENTS */}
          {activeTab === 'Recents' && (
            <div className="space-y-4 motion-preset-fade duration-300">
              <div className="bg-gradient-to-r from-blue-50/50 to-indigo-50/20 border border-slate-100 rounded-2xl p-6">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 px-2.5 py-1 bg-indigo-50 rounded-lg">Recent Modifications</span>
                <h2 className="text-lg font-bold text-slate-800 mt-4">Files modified within past week</h2>
                <p className="text-xs text-slate-400 mt-1 max-w-xl font-medium">
                  Automatically tracking changes made since June 6th, 2026. Sort by last modified date down below.
                </p>
              </div>

              <FilesTable
                files={files.filter((f) => {
                  // Filter out files modified on or of June 6th, 2026 or later
                  const day = parseInt(f.lastModified.substring(8, 10));
                  return f.lastModified.startsWith('2026-06') && day >= 6 && !f.isArchived;
                })}
                onToggleStar={handleToggleStar}
                onToggleArchive={handleToggleArchive}
                onDeleteFile={handleDeleteFile}
                onRenameFile={handleRenameFile}
                onTriggerDownload={handleTriggerDownload}
                fileTypeFilter={fileTypeFilter}
                setFileTypeFilter={setFileTypeFilter}
              />
            </div>
          )}

          {/* TAB 5: STARRED */}
          {activeTab === 'Starred' && (
            <div className="space-y-4 motion-preset-fade duration-300">
              <div className="bg-gradient-to-r from-amber-500/5 to-transparent border border-amber-100 rounded-2xl p-6 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600 px-2.5 py-1 bg-amber-100/70 rounded-full">Core Favorites</span>
                  <h2 className="text-lg font-bold text-slate-800 mt-3">Starred Assets</h2>
                  <p className="text-xs text-slate-400 mt-1 max-w-xl">
                    Double-click directories or tap star handles to organize essential benchmarks here.
                  </p>
                </div>
                <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl hidden sm:block">
                  <Star className="w-8 h-8 text-amber-500 fill-current" />
                </div>
              </div>

              <FilesTable
                files={files.filter((f) => f.isStarred && !f.isArchived)}
                onToggleStar={handleToggleStar}
                onToggleArchive={handleToggleArchive}
                onDeleteFile={handleDeleteFile}
                onRenameFile={handleRenameFile}
                onTriggerDownload={handleTriggerDownload}
                fileTypeFilter={fileTypeFilter}
                setFileTypeFilter={setFileTypeFilter}
              />
            </div>
          )}

          {/* TAB 6: ARCHIVED */}
          {activeTab === 'Archived' && (
            <div className="space-y-4 motion-preset-fade duration-300">
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 px-2.5 py-1 bg-slate-200/50 rounded-full">Secure Cold Storage</span>
                <h2 className="text-lg font-bold text-slate-800 mt-3">Archived Records</h2>
                <p className="text-xs text-slate-400 mt-1 max-w-xl">
                  These records are excluded from standard search listings and storage dashboard grids to preserve margin negative space. Restore them on-demand via the row menu.
                </p>
              </div>

              <FilesTable
                files={files.filter((f) => f.isArchived)}
                onToggleStar={handleToggleStar}
                onToggleArchive={handleToggleArchive}
                onDeleteFile={handleDeleteFile}
                onRenameFile={handleRenameFile}
                onTriggerDownload={handleTriggerDownload}
                fileTypeFilter={fileTypeFilter}
                setFileTypeFilter={setFileTypeFilter}
              />
            </div>
          )}

          {/* TAB 7: ACTIVITY LOG FEED */}
          {activeTab === 'Activity Log' && (
            <div className="max-w-4xl mx-auto space-y-6 motion-preset-fade duration-300">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-800">Workspace Activity Log</h2>
                  <p className="text-xs text-slate-400 mt-0.5 font-medium">Real-time record auditing of operations and cloud transfers.</p>
                </div>
                <button
                  onClick={() => {
                    setActivities([]);
                    triggerToast('Activity history cleared successfully!', 'error');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-100 bg-white text-xs font-bold text-rose-500 hover:bg-rose-50 cursor-pointer"
                >
                  Clear Logs
                </button>
              </div>

              <div className="space-y-4">
                {activities.length === 0 ? (
                  <div className="bg-white border rounded-2xl p-12 text-center text-slate-400">
                    <ActivityIcon className="w-12 h-12 text-slate-200 mx-auto mb-2" />
                    <p className="font-bold">No registered logs</p>
                    <p className="text-xs text-slate-350 max-w-sm mx-auto mt-1">Actions taken on file states or metadata will automatically be recorded here.</p>
                  </div>
                ) : (
                  activities.map((act) => (
                    <div
                      key={act.id}
                      className="bg-white border border-slate-100 rounded-2xl p-4.5 flex gap-4 hover:border-slate-200 transition-all shadow-xs"
                    >
                      <img
                        src={act.user.avatar}
                        alt={act.user.name}
                        className="w-10 h-10 rounded-xl object-cover ring-2 ring-slate-100 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                          <span className="text-xs font-bold text-slate-800">
                            {act.user.name === CURRENT_USER.name ? 'You' : act.user.name}
                          </span>
                          <span className="text-[10px] text-slate-400 font-semibold">{act.time}</span>
                        </div>
                        <p className="text-slate-600 text-xs mt-1 leading-normal font-medium">
                          <span className="text-slate-400">{act.action}</span>{' '}
                          <span className="font-bold text-slate-750">{act.target}</span>
                        </p>
                        
                        {/* Status Type Badge */}
                        <div className="mt-2.5 flex items-center gap-1.5">
                          <span className={`text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-md ${
                            act.type === 'upload' 
                              ? 'bg-blue-50 text-blue-600 border border-blue-100'
                              : act.type === 'delete'
                              ? 'bg-rose-50 text-rose-600 border border-rose-100'
                              : act.type === 'share'
                              ? 'bg-purple-50 text-purple-600 border border-purple-100'
                              : 'bg-slate-50 text-slate-600 border border-slate-100'
                          }`}>
                            {act.type}
                          </span>
                          <span className="text-[10px] text-slate-350 font-light">System Audit Trace Verified</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

        </main>
      </div>

      {/* --- SETTINGS MODAL DIALOG --- */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Modal glass backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            {/* Modal main content card */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="bg-white border border-slate-100 rounded-3xl w-full max-w-lg shadow-2xl relative z-10 overflow-hidden"
            >
              {/* Header */}
              <div className="px-6 py-4.5 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-blue-600" />
                  <span className="font-extrabold text-sm text-slate-800 tracking-tight">Enterprise Server Allocations</span>
                </div>
                <button
                  onClick={() => setIsSettingsOpen(false)}
                  className="text-slate-400 hover:text-slate-600 leading-none text-xl p-1 cursor-pointer hover:bg-slate-100 rounded-lg"
                >
                  &times;
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-6">
                <div>
                  <h3 className="font-bold text-xs text-slate-450 uppercase tracking-wider mb-2 text-slate-500">Configure Storage Volume LIMITS</h3>
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4.5 space-y-3">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                      <span>Maximum Capacity Pool</span>
                      <span className="text-blue-600 font-extrabold text-sm">{totalStorageMaxGB} GB</span>
                    </div>
                    {/* Range slider */}
                    <input
                      aria-label="Adjust storage limit slider"
                      type="range"
                      min="200"
                      max="1000"
                      step="50"
                      value={totalStorageMaxGB}
                      onChange={(e) => setTotalStorageMaxGB(parseInt(e.target.value))}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600 py-1"
                    />
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold pt-1">
                      <span>200 GB (Core)</span>
                      <span>500 GB (Team)</span>
                      <span>1,000 GB (Enterprise Scale)</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2 font-medium leading-relaxed">
                    Changing the disk pool automatically updates storage allocation progress bars inside active Documents, Images, Video and Audio cards concurrently.
                  </p>
                </div>

                {/* Team Collaboration Toggles */}
                <div>
                  <h3 className="font-bold text-xs text-slate-450 uppercase tracking-wider mb-2 text-slate-500">Workspace Settings</h3>
                  <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl bg-white">
                    <div className="flex items-center justify-between p-3.5">
                      <div className="min-w-0 pr-4">
                        <span className="block text-xs font-bold text-slate-700">High Speed Ingestion</span>
                        <span className="block text-[10px] text-slate-400 mt-0.5 leading-normal">
                          Enable simultaneous streaming pipeline for multiple file transfers.
                        </span>
                      </div>
                      <input
                        aria-label="Toggle High Speed Ingestion"
                        type="checkbox"
                        defaultChecked
                        className="w-4.5 h-4.5 text-blue-600 border-slate-300 rounded-sm focus:ring-blue-500 cursor-pointer"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between p-3.5">
                      <div className="min-w-0 pr-4">
                        <span className="block text-xs font-bold text-slate-700">Automatic Trash Clean-up</span>
                        <span className="block text-[10px] text-slate-400 mt-0.5 leading-normal">
                          Move deleted file descriptors to archival storage automatically after 30 days.
                        </span>
                      </div>
                      <input
                        aria-label="Toggle Automatic Trash Clean-up"
                        type="checkbox"
                        className="w-4.5 h-4.5 text-blue-600 border-slate-300 rounded-sm focus:ring-blue-500 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4.5 bg-slate-50/50 border-t border-slate-50 flex items-center justify-end gap-2">
                <button
                  onClick={() => setIsSettingsOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Close Settings
                </button>
                <button
                  onClick={() => {
                    setIsSettingsOpen(false);
                    triggerToast(`Configuration metrics saved. ${totalStorageMaxGB}GB allocated.`, 'success');
                  }}
                  className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md cursor-pointer"
                >
                  Save allocations
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- CREATE NEW FOLDER MODAL --- */}
      <AnimatePresence>
        {isFolderModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Modal Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFolderModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            {/* Modal Card */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="bg-white border border-slate-100 rounded-3xl w-full max-w-sm shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
                <span className="font-extrabold text-sm text-slate-800">Create New Folder</span>
                <button
                  onClick={() => setIsFolderModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 leading-none text-xl p-1 cursor-pointer"
                >
                  &times;
                </button>
              </div>

              <div className="p-5 space-y-4">
                {/* Folder Directory Selector */}
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-450 mb-1.5 text-slate-500">
                    Parent Storage Section
                  </label>
                  <select
                    value={newFolderCategory}
                    onChange={(e) => setNewFolderCategory(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-100 rounded-xl p-2.5 text-xs font-bold text-slate-650 outline-none"
                  >
                    <option value="Docs">Docs (Documents)</option>
                    <option value="Images">Images (Designs & Assets)</option>
                    <option value="Videos">Videos (Marketing clips)</option>
                    <option value="Audio">Audio (Raw Media files)</option>
                    <option value="Backups">Backups (Compressed systems)</option>
                    <option value="Vectors">Vectors (Corporate assets)</option>
                  </select>
                </div>

                {/* Folder Text Name */}
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-450 mb-1.5 text-slate-500">
                    Folder Name
                  </label>
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="e.g. DesignSpecs, Finance2026, Releases"
                    className="w-full bg-slate-50 border border-slate-100 rounded-xl p-2.5 text-xs font-semibold text-slate-750 outline-none focus:border-blue-400"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreateNewFolder();
                    }}
                  />
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50/50 border-t border-slate-50 flex items-center justify-end gap-2">
                <button
                  onClick={() => setIsFolderModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateNewFolder}
                  disabled={!newFolderName.trim()}
                  className={`px-3.5 py-1.5 text-xs font-bold rounded-xl text-white shadow-xs cursor-pointer ${
                    newFolderName.trim() 
                      ? 'bg-blue-600 hover:bg-blue-700' 
                      : 'bg-slate-300 pointer-events-none'
                  }`}
                >
                  Create Folder
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

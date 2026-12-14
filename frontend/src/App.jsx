import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import Dashboard from './pages/Dashboard';
import DatasetExplorer from './pages/DatasetExplorer';
import DataAnalysis from './pages/DataAnalysis';
import ModelTraining from './pages/ModelTraining';
import ModelComparison from './pages/ModelComparison';
import SpamDetector from './pages/SpamDetector';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [datasetSummary, setDatasetSummary] = useState(null);
  const [modelsStatus, setModelsStatus] = useState(null);
  const [backendError, setBackendError] = useState('');

  const [downloadingDataset, setDownloadingDataset] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  const refreshAll = useCallback(async () => {
    setBackendError('');
    try {
      const [ds, ms] = await Promise.all([
        api.getDatasetSummary(),
        api.getModelsStatus(),
      ]);
      setDatasetSummary(ds);
      setModelsStatus(ms);
    } catch (err) {
      setBackendError(
        `Unable to reach SpamShield FastAPI backend (${err.message}). Make sure uvicorn is running on port 8000.`
      );
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleDownloadDataset = async () => {
    setDownloadingDataset(true);
    setDownloadError('');
    try {
      await api.downloadDataset();
      await refreshAll();
    } catch (err) {
      setDownloadError(err.message);
    } finally {
      setDownloadingDataset(false);
    }
  };

  const commonProps = {
    datasetSummary,
    modelsStatus,
    onDownloadDataset: handleDownloadDataset,
    downloadingDataset,
    downloadError,
    onRefreshStatus: refreshAll,
    onNavigate: setActivePage,
  };

  function renderPage() {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard {...commonProps} />;
      case 'dataset':
        return <DatasetExplorer {...commonProps} />;
      case 'analysis':
        return <DataAnalysis {...commonProps} />;
      case 'training':
        return <ModelTraining {...commonProps} />;
      case 'comparison':
        return <ModelComparison {...commonProps} />;
      case 'detector':
        return <SpamDetector {...commonProps} />;
      case 'reports':
        return <Reports {...commonProps} />;
      case 'settings':
        return <Settings {...commonProps} onRefreshAll={refreshAll} />;
      default:
        return <Dashboard {...commonProps} />;
    }
  }

  return (
    <div className="min-h-screen flex text-slate-900">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        modelStatus={modelsStatus?.overall_status}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activePage={activePage}
          datasetSummary={datasetSummary}
          modelsStatus={modelsStatus}
          onOpenMobile={() => setMobileOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {backendError && (
            <div role="alert" className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700 flex items-center justify-between gap-4">
              <span>{backendError}</span>
              <button onClick={refreshAll} className="btn-secondary text-xs py-1 px-3 shrink-0">
                Retry
              </button>
            </div>
          )}

          {renderPage()}
        </main>
      </div>
    </div>
  );
}

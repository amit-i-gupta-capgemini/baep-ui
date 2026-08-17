import { useState, useEffect, useMemo } from 'react';
import { assetService } from '../../services/assetService';
import type { Asset, CreateAssetInput } from '../../types/asset';
import AssetModal from '../../components/Assets/AssetModal';
import DeleteAssetModal from '../../components/Assets/DeleteAssetModal';
import Toast, { type ToastMessage } from '../../components/Toast/Toast';
import './AssetsPage.css';

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals state
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    asset: Asset | null;
  }>({
    isOpen: false,
    mode: 'create',
    asset: null,
  });

  const [deleteModalState, setDeleteModalState] = useState<{
    isOpen: boolean;
    asset: Asset | null;
    isDeleting: boolean;
  }>({
    isOpen: false,
    asset: null,
    isDeleting: false,
  });

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (type: 'success' | 'error' | 'info', message: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Load assets
  const loadAssets = async () => {
    try {
      setLoading(true);
      const data = await assetService.getAssets();
      setAssets(data);
    } catch {
      addToast('error', 'Failed to load assets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssets();
    const handleModeChange = () => {
      loadAssets();
    };
    window.addEventListener('baep_mode_change', handleModeChange);
    return () => window.removeEventListener('baep_mode_change', handleModeChange);
  }, []);

  // Filtered assets
  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        a.name.toLowerCase().includes(query) ||
        (a.symbol && a.symbol.toLowerCase().includes(query)) ||
        a.owner.toLowerCase().includes(query) ||
        (a.ownerEmail && a.ownerEmail.toLowerCase().includes(query)) ||
        (a.tokenAddress && a.tokenAddress.toLowerCase().includes(query)) ||
        a.type.toLowerCase().includes(query);

      const matchesType = selectedType === 'ALL' || a.type === selectedType;
      const matchesStatus = selectedStatus === 'ALL' || a.status === selectedStatus;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [assets, searchQuery, selectedType, selectedStatus]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredAssets.length / pageSize));
  const paginatedAssets = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredAssets.slice(start, start + pageSize);
  }, [filteredAssets, currentPage, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  // Summary Metrics
  const totalValuation = useMemo(() => {
    return assets.reduce((sum, a) => sum + (Number(a.amount) || 0), 0);
  }, [assets]);

  const activeAssetCount = useMemo(() => {
    return assets.filter((a) => a.status === 'Active').length;
  }, [assets]);

  // Format INR Currency
  const formatINR = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const formatShortINR = (val: number) => {
    if (val >= 10000000) {
      return `₹${(val / 10000000).toFixed(2)} Cr`;
    }
    if (val >= 100000) {
      return `₹${(val / 100000).toFixed(2)} Lakh`;
    }
    return formatINR(val);
  };

  // CRUD Handlers
  const handleOpenCreate = () => {
    setModalState({ isOpen: true, mode: 'create', asset: null });
  };

  const handleOpenEdit = (asset: Asset) => {
    setModalState({ isOpen: true, mode: 'edit', asset });
  };

  const handleCloseModal = () => {
    setModalState({ isOpen: false, mode: 'create', asset: null });
  };

  const handleSaveAsset = async (data: CreateAssetInput) => {
    if (modalState.mode === 'create') {
      const created = await assetService.createAsset(data);
      setAssets((prev) => [created, ...prev]);
      addToast('success', `Asset "${created.name}" created successfully!`);
    } else if (modalState.mode === 'edit' && modalState.asset) {
      const updated = await assetService.updateAsset(modalState.asset.id, data);
      setAssets((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      addToast('success', `Asset "${updated.name}" updated successfully!`);
    }
  };

  const handleOpenDelete = (asset: Asset) => {
    setDeleteModalState({ isOpen: true, asset, isDeleting: false });
  };

  const handleCloseDelete = () => {
    setDeleteModalState({ isOpen: false, asset: null, isDeleting: false });
  };

  const handleConfirmDelete = async () => {
    if (!deleteModalState.asset) return;
    const { id, name } = deleteModalState.asset;

    setDeleteModalState((prev) => ({ ...prev, isDeleting: true }));
    try {
      await assetService.deleteAsset(id);
      setAssets((prev) => prev.filter((a) => a.id !== id));
      addToast('success', `Asset "${name}" deleted successfully`);
      handleCloseDelete();
    } catch {
      addToast('error', `Failed to delete asset "${name}"`);
      setDeleteModalState((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    addToast('info', `${label} copied to clipboard`);
  };

  // Type styling
  const typeIcons: Record<string, { icon: React.ReactNode; bg: string; text: string }> = {
    'Real Estate': {
      bg: 'rgba(37, 99, 235, 0.12)',
      text: '#2563eb',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 21h18M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M9 9h1M9 13h1M9 17h1M14 9h1M14 13h1M14 17h1" />
        </svg>
      ),
    },
    'Digital Bond': {
      bg: 'rgba(16, 185, 129, 0.12)',
      text: '#10b981',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      ),
    },
    Commodity: {
      bg: 'rgba(245, 158, 11, 0.12)',
      text: '#f59e0b',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
          <line x1="12" y1="22.08" x2="12" y2="12" />
        </svg>
      ),
    },
    Equity: {
      bg: 'rgba(139, 92, 246, 0.12)',
      text: '#8b5cf6',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      ),
    },
    'Carbon Credit': {
      bg: 'rgba(5, 150, 105, 0.12)',
      text: '#059669',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2a9.96 9.96 0 0 0-7.07 2.93A10 10 0 0 0 2 12a10 10 0 0 0 10 10c5.52 0 10-4.48 10-10 0-1.85-.5-3.58-1.37-5.07L12 2z" />
          <path d="M12 12v6" />
          <path d="M12 12L8 8" />
        </svg>
      ),
    },
    Treasury: {
      bg: 'rgba(2, 132, 199, 0.12)',
      text: '#0284c7',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 21h18M3 10h18M5 10v11M9 10v11M15 10v11M19 10v11M12 2L2 7h20L12 2z" />
        </svg>
      ),
    },
  };

  return (
    <div className="assets-page">
      <Toast toasts={toasts} onDismiss={removeToast} />

      {/* Page Header */}
      <div className="assets-header">
        <div className="assets-header__left">
          <span className="assets-header__subtitle">Asset Registry</span>
          <div className="assets-header__title-row">
            <h1 className="assets-header__title">Assets</h1>
            <span className="assets-count-badge">{assets.length} Assets</span>
          </div>
        </div>

        <div className="assets-header__right">
          <div className="stats-pill-group">
            <div className="header-stat-pill">
              <span className="stat-pill-label">Total Value</span>
              <span className="stat-pill-val">{formatShortINR(totalValuation)}</span>
            </div>
            <div className="header-stat-pill">
              <span className="stat-pill-label">Active</span>
              <span className="stat-pill-val active-val">{activeAssetCount}</span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn--primary add-asset-btn"
            onClick={handleOpenCreate}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add Asset
          </button>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="assets-card">
        {/* Controls: Search and Filters */}
        <div className="assets-controls">
          <div className="search-input-wrap">
            <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className="search-input"
              placeholder="Search by asset name, owner, token..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          <div className="filter-group">
            <select
              className="filter-select"
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="ALL">All Types</option>
              <option value="Real Estate">Real Estate</option>
              <option value="Digital Bond">Digital Bond</option>
              <option value="Commodity">Commodity</option>
              <option value="Equity">Equity</option>
              <option value="Carbon Credit">Carbon Credit</option>
              <option value="Treasury">Treasury</option>
            </select>

            <select
              className="filter-select"
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="ALL">All Status</option>
              <option value="Active">Active</option>
              <option value="Locked">Locked</option>
              <option value="Pending">Pending</option>
              <option value="Retired">Retired</option>
            </select>
          </div>
        </div>

        {/* Table Content */}
        <div className="table-responsive">
          <table className="assets-table">
            <thead>
              <tr>
                <th>Asset Name</th>
                <th>Owner</th>
                <th>Amount (₹)</th>
                <th>Type</th>
                <th>Status</th>
                <th>Token / Contract</th>
                <th>Created</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="table-empty-cell">
                    <div className="loading-state">
                      <div className="spinner"></div>
                      <span>Loading asset registry...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedAssets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="table-empty-cell">
                    <div className="empty-state">
                      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                        <line x1="9" y1="9" x2="15" y2="15" />
                        <line x1="15" y1="9" x2="9" y2="15" />
                      </svg>
                      <p className="empty-title">No assets found</p>
                      <p className="empty-desc">
                        {searchQuery || selectedType !== 'ALL' || selectedStatus !== 'ALL'
                          ? 'Try adjusting your search query or filters.'
                          : 'Get started by tokenizing your first asset.'}
                      </p>
                      {(searchQuery || selectedType !== 'ALL' || selectedStatus !== 'ALL') && (
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={() => {
                            setSearchQuery('');
                            setSelectedType('ALL');
                            setSelectedStatus('ALL');
                          }}
                        >
                          Clear Filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedAssets.map((asset) => {
                  const typeMeta = typeIcons[asset.type] || {
                    bg: 'rgba(100, 116, 139, 0.1)',
                    text: '#64748b',
                    icon: null,
                  };

                  return (
                    <tr key={asset.id} className="assets-table-row">
                      {/* Asset Name & Icon */}
                      <td>
                        <div className="asset-name-cell">
                          <div
                            className="asset-icon-box"
                            style={{
                              background: typeMeta.bg,
                              color: typeMeta.text,
                            }}
                          >
                            {typeMeta.icon}
                          </div>
                          <div className="asset-name-info">
                            <span className="asset-name">{asset.name}</span>
                            <span className="asset-symbol-sub font-mono">
                              {asset.symbol || asset.id}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Owner */}
                      <td>
                        <div className="owner-info-cell">
                          <span className="owner-name">{asset.owner}</span>
                          {asset.ownerEmail && (
                            <span className="owner-email-sub">{asset.ownerEmail}</span>
                          )}
                        </div>
                      </td>

                      {/* Amount / Value */}
                      <td>
                        <div className="amount-cell" title={formatINR(asset.amount)}>
                          <span className="amount-primary">{formatINR(asset.amount)}</span>
                          <span className="amount-short font-mono">
                            {formatShortINR(asset.amount)}
                          </span>
                        </div>
                      </td>

                      {/* Type Badge */}
                      <td>
                        <span
                          className="type-badge"
                          style={{
                            background: typeMeta.bg,
                            color: typeMeta.text,
                          }}
                        >
                          {asset.type}
                        </span>
                      </td>

                      {/* Status Badge */}
                      <td>
                        <span
                          className={`status-badge status-badge--${asset.status.toLowerCase()}`}
                        >
                          <span className="status-dot-indicator"></span>
                          {asset.status}
                        </span>
                      </td>

                      {/* Token Address */}
                      <td>
                        {asset.tokenAddress ? (
                          <div
                            className="token-cell"
                            onClick={() => handleCopy(asset.tokenAddress!, 'Token Address')}
                            title="Click to copy token address"
                          >
                            <span className="token-addr font-mono">{asset.tokenAddress}</span>
                            <svg className="copy-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                            </svg>
                          </div>
                        ) : (
                          <span className="token-addr-none">-</span>
                        )}
                      </td>

                      {/* Created Date */}
                      <td>
                        <span className="created-date">{asset.createdDate}</span>
                      </td>

                      {/* Actions */}
                      <td className="text-right">
                        <div className="action-buttons">
                          <button
                            type="button"
                            className="action-btn action-btn--edit"
                            onClick={() => handleOpenEdit(asset)}
                            title="Edit asset"
                            aria-label={`Edit ${asset.name}`}
                          >
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            className="action-btn action-btn--delete"
                            onClick={() => handleOpenDelete(asset)}
                            title="Delete asset"
                            aria-label={`Delete ${asset.name}`}
                          >
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                              <line x1="10" y1="11" x2="10" y2="17" />
                              <line x1="14" y1="11" x2="14" y2="17" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer / Pagination */}
        {!loading && filteredAssets.length > 0 && (
          <div className="assets-pagination">
            <div className="pagination-info">
              Showing {(currentPage - 1) * pageSize + 1} to{' '}
              {Math.min(currentPage * pageSize, filteredAssets.length)} of{' '}
              {filteredAssets.length} assets
            </div>

            <div className="pagination-controls">
              <div className="page-size-selector">
                <span>Per page:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="page-size-select"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                </select>
              </div>

              <div className="page-buttons">
                <button
                  type="button"
                  className="page-btn"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  aria-label="Previous page"
                >
                  ‹
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    className={`page-btn ${currentPage === pageNum ? 'page-btn--active' : ''}`}
                    onClick={() => setCurrentPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                ))}

                <button
                  type="button"
                  className="page-btn"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  aria-label="Next page"
                >
                  ›
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <AssetModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        asset={modalState.asset}
        onClose={handleCloseModal}
        onSave={handleSaveAsset}
      />

      {/* Delete Confirmation Modal */}
      <DeleteAssetModal
        isOpen={deleteModalState.isOpen}
        asset={deleteModalState.asset}
        isDeleting={deleteModalState.isDeleting}
        onClose={handleCloseDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

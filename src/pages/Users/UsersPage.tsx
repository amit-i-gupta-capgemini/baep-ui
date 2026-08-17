import { useState, useEffect, useMemo } from 'react';
import { userService } from '../../services/userService';
import type { User, CreateUserInput } from '../../types/user';
import UserModal from '../../components/Users/UserModal';
import DeleteConfirmModal from '../../components/Users/DeleteConfirmModal';
import Toast, { type ToastMessage } from '../../components/Toast/Toast';
import './UsersPage.css';

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals state
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    user: User | null;
  }>({
    isOpen: false,
    mode: 'create',
    user: null,
  });

  const [deleteModalState, setDeleteModalState] = useState<{
    isOpen: boolean;
    user: User | null;
    isDeleting: boolean;
  }>({
    isOpen: false,
    user: null,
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

  // Load users
  const loadUsers = async () => {
    try {
      setLoading(true);
      const data = await userService.getUsers();
      setUsers(data);
    } catch {
      addToast('error', 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
    const handleModeChange = () => {
      loadUsers();
    };
    window.addEventListener('baep_mode_change', handleModeChange);
    return () => window.removeEventListener('baep_mode_change', handleModeChange);
  }, []);

  // Filtered and searched users
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        u.name.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        u.walletAddress.toLowerCase().includes(query) ||
        u.role.toLowerCase().includes(query);

      const matchesRole = selectedRole === 'ALL' || u.role === selectedRole;
      const matchesStatus = selectedStatus === 'ALL' || u.status === selectedStatus;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, selectedRole, selectedStatus]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  // Adjust page if out of bounds after filtering
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  // CRUD Handlers
  const handleOpenCreate = () => {
    setModalState({ isOpen: true, mode: 'create', user: null });
  };

  const handleOpenEdit = (user: User) => {
    setModalState({ isOpen: true, mode: 'edit', user });
  };

  const handleCloseModal = () => {
    setModalState({ isOpen: false, mode: 'create', user: null });
  };

  const handleSaveUser = async (data: CreateUserInput) => {
    if (modalState.mode === 'create') {
      const created = await userService.createUser(data);
      setUsers((prev) => [created, ...prev]);
      addToast('success', `User "${created.name}" created successfully!`);
    } else if (modalState.mode === 'edit' && modalState.user) {
      const updated = await userService.updateUser(modalState.user.id, data);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      addToast('success', `User "${updated.name}" updated successfully!`);
    }
  };

  const handleOpenDelete = (user: User) => {
    setDeleteModalState({ isOpen: true, user, isDeleting: false });
  };

  const handleCloseDelete = () => {
    setDeleteModalState({ isOpen: false, user: null, isDeleting: false });
  };

  const handleConfirmDelete = async () => {
    if (!deleteModalState.user) return;
    const { id, name } = deleteModalState.user;

    setDeleteModalState((prev) => ({ ...prev, isDeleting: true }));
    try {
      await userService.deleteUser(id);
      setUsers((prev) => prev.filter((u) => u.id !== id));
      addToast('success', `User "${name}" deleted successfully`);
      handleCloseDelete();
    } catch {
      addToast('error', `Failed to delete user "${name}"`);
      setDeleteModalState((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  const handleCopyWallet = (address: string) => {
    navigator.clipboard.writeText(address);
    addToast('info', 'Wallet address copied to clipboard');
  };

  // Helper for initials
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  const roleColors: Record<string, { bg: string; text: string }> = {
    Admin: { bg: 'rgba(37, 99, 235, 0.12)', text: '#2563eb' },
    ADMIN: { bg: 'rgba(37, 99, 235, 0.12)', text: '#2563eb' },
    Trader: { bg: 'rgba(16, 185, 129, 0.12)', text: '#10b981' },
    INVESTOR: { bg: 'rgba(16, 185, 129, 0.12)', text: '#10b981' },
    Manager: { bg: 'rgba(245, 158, 11, 0.12)', text: '#f59e0b' },
    ISSUER: { bg: 'rgba(245, 158, 11, 0.12)', text: '#f59e0b' },
    Auditor: { bg: 'rgba(139, 92, 246, 0.12)', text: '#8b5cf6' },
    VERIFIER: { bg: 'rgba(139, 92, 246, 0.12)', text: '#8b5cf6' },
  };

  return (
    <div className="users-page">
      <Toast toasts={toasts} onDismiss={removeToast} />

      {/* Page Header */}
      <div className="users-header">
        <div className="users-header__left">
          <span className="users-header__subtitle">User Management</span>
          <div className="users-header__title-row">
            <h1 className="users-header__title">Users</h1>
            <span className="users-count-badge">{users.length} Total</span>
          </div>
        </div>
        <button
          type="button"
          className="btn btn--primary add-user-btn"
          onClick={handleOpenCreate}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add User
        </button>
      </div>

      {/* Main Table Card */}
      <div className="users-card">
        {/* Controls: Search and Filters */}
        <div className="users-controls">
          <div className="search-input-wrap">
            <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className="search-input"
              placeholder="Search by name, email, wallet..."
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
              value={selectedRole}
              onChange={(e) => {
                setSelectedRole(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="ALL">All Roles</option>
              <option value="Admin">Admin</option>
              <option value="Trader">Trader</option>
              <option value="Manager">Manager</option>
              <option value="Auditor">Auditor</option>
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
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* Table Content */}
        <div className="table-responsive">
          <table className="users-table">
            <thead>
              <tr>
                <th>Avatar & Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Wallet / ID</th>
                <th>Created Date</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="table-empty-cell">
                    <div className="loading-state">
                      <div className="spinner"></div>
                      <span>Loading users from database...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="table-empty-cell">
                    <div className="empty-state">
                      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M16 16s-1.5-2-4-2-4 2-4 2" />
                        <line x1="9" y1="9" x2="9.01" y2="9" />
                        <line x1="15" y1="9" x2="15.01" y2="9" />
                      </svg>
                      <p className="empty-title">No users found</p>
                      <p className="empty-desc">
                        {searchQuery || selectedRole !== 'ALL' || selectedStatus !== 'ALL'
                          ? 'Try adjusting your search query or filters.'
                          : 'Get started by creating your first user.'}
                      </p>
                      {(searchQuery || selectedRole !== 'ALL' || selectedStatus !== 'ALL') && (
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={() => {
                            setSearchQuery('');
                            setSelectedRole('ALL');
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
                paginatedUsers.map((user) => {
                  const roleStyle = roleColors[user.role] || {
                    bg: 'rgba(100, 116, 139, 0.1)',
                    text: '#64748b',
                  };

                  return (
                    <tr key={user.id} className="users-table-row">
                      {/* Name & Avatar */}
                      <td>
                        <div className="user-profile-cell">
                          {user.avatar ? (
                            <img
                              src={user.avatar}
                              alt={user.name}
                              className="user-avatar-img"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className="user-avatar-placeholder">
                              {getInitials(user.name)}
                            </div>
                          )}
                          <div className="user-name-info">
                            <span className="user-name">{user.name}</span>
                            <span className="user-id-sub">{user.id}</span>
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td>
                        <span className="user-email">{user.email}</span>
                      </td>

                      {/* Role Badge */}
                      <td>
                        <span
                          className="role-badge"
                          style={{
                            background: roleStyle.bg,
                            color: roleStyle.text,
                          }}
                        >
                          {user.role}
                        </span>
                      </td>

                      {/* Status Badge */}
                      <td>
                        <span
                          className={`status-badge status-badge--${user.status.toLowerCase()}`}
                        >
                          <span className="status-dot-indicator"></span>
                          {user.status}
                        </span>
                      </td>

                      {/* Wallet Address */}
                      <td>
                        <div
                          className="wallet-cell"
                          onClick={() => handleCopyWallet(user.walletAddress)}
                          title="Click to copy full address"
                        >
                          <span className="wallet-address font-mono">
                            {user.walletAddress
                              ? `${user.walletAddress.slice(0, 6)}...${user.walletAddress.slice(-4)}`
                              : '-'}
                          </span>
                          <svg className="copy-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                          </svg>
                        </div>
                      </td>

                      {/* Created Date */}
                      <td>
                        <span className="created-date">{user.createdDate}</span>
                      </td>

                      {/* Actions */}
                      <td className="text-right">
                        <div className="action-buttons">
                          <button
                            type="button"
                            className="action-btn action-btn--edit"
                            onClick={() => handleOpenEdit(user)}
                            title="Edit user"
                            aria-label={`Edit ${user.name}`}
                          >
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            className="action-btn action-btn--delete"
                            onClick={() => handleOpenDelete(user)}
                            title="Delete user"
                            aria-label={`Delete ${user.name}`}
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
        {!loading && filteredUsers.length > 0 && (
          <div className="users-pagination">
            <div className="pagination-info">
              Showing {(currentPage - 1) * pageSize + 1} to{' '}
              {Math.min(currentPage * pageSize, filteredUsers.length)} of{' '}
              {filteredUsers.length} users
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
      <UserModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        user={modalState.user}
        onClose={handleCloseModal}
        onSave={handleSaveUser}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteModalState.isOpen}
        user={deleteModalState.user}
        isDeleting={deleteModalState.isDeleting}
        onClose={handleCloseDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

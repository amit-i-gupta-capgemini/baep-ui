import { useState, useEffect, useRef, useMemo } from 'react';
import type { Asset, CreateAssetInput, AssetType, AssetStatus } from '../../types/asset';
import { userService } from '../../services/userService';
import type { User } from '../../types/user';
import './AssetModal.css';

interface AssetModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  asset?: Asset | null;
  onClose: () => void;
  onSave: (data: CreateAssetInput) => Promise<void>;
}

const ASSET_TYPES: AssetType[] = [
  'Real Estate',
  'Digital Bond',
  'Commodity',
  'Equity',
  'Carbon Credit',
  'Treasury',
];

const ASSET_STATUSES: AssetStatus[] = ['Active', 'Locked', 'Pending', 'Retired'];

export default function AssetModal({
  isOpen,
  mode,
  asset,
  onClose,
  onSave,
}: AssetModalProps) {
  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [customOwnerName, setCustomOwnerName] = useState('');
  const [customOwnerEmail, setCustomOwnerEmail] = useState('');
  const [amount, setAmount] = useState<string>('');
  const [type, setType] = useState<AssetType>('Real Estate');
  const [status, setStatus] = useState<AssetStatus>('Active');
  const [description, setDescription] = useState('');

  // Owner dropdown state
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [isOwnerDropdownOpen, setIsOwnerDropdownOpen] = useState(false);
  const [ownerSearchQuery, setOwnerSearchQuery] = useState('');
  const ownerDropdownRef = useRef<HTMLDivElement>(null);
  const ownerSearchInputRef = useRef<HTMLInputElement>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    owner?: string;
    amount?: string;
  }>({});

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        ownerDropdownRef.current &&
        !ownerDropdownRef.current.contains(event.target as Node)
      ) {
        setIsOwnerDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOwnerDropdownOpen && ownerSearchInputRef.current) {
      ownerSearchInputRef.current.focus();
    }
  }, [isOwnerDropdownOpen]);

  useEffect(() => {
    if (isOpen) {
      // Load all registered users
      userService.getUsers().then((users) => {
        setAvailableUsers(users);

        if (mode === 'edit' && asset) {
          setName(asset.name);
          setSymbol(asset.symbol || '');
          setAmount(String(asset.amount));
          setType(asset.type);
          setStatus(asset.status);
          setDescription(asset.description || '');

          // Match owner with existing user list
          const matched = users.find(
            (u) =>
              u.name.toLowerCase() === asset.owner.toLowerCase() ||
              (asset.ownerEmail && u.email.toLowerCase() === asset.ownerEmail.toLowerCase())
          );
          if (matched) {
            setSelectedUser(matched);
            setCustomOwnerName('');
            setCustomOwnerEmail('');
          } else {
            setSelectedUser(null);
            setCustomOwnerName(asset.owner);
            setCustomOwnerEmail(asset.ownerEmail || '');
          }
        } else {
          setName('');
          setSymbol('');
          setSelectedUser(null);
          setCustomOwnerName('');
          setCustomOwnerEmail('');
          setAmount('');
          setType('Real Estate');
          setStatus('Active');
          setDescription('');
        }
      }).catch(() => {});

      setIsOwnerDropdownOpen(false);
      setOwnerSearchQuery('');
      setErrors({});
    }
  }, [isOpen, mode, asset]);

  // Filtered users for owner search dropdown
  const filteredUsers = useMemo(() => {
    const q = ownerSearchQuery.toLowerCase().trim();
    if (!q) return availableUsers;
    return availableUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [availableUsers, ownerSearchQuery]);

  if (!isOpen) return null;

  const currentOwnerName = selectedUser ? selectedUser.name : customOwnerName;
  const currentOwnerEmail = selectedUser ? selectedUser.email : customOwnerEmail;

  const validate = () => {
    const newErrors: { name?: string; owner?: string; amount?: string } = {};
    if (!name.trim()) {
      newErrors.name = 'Asset name is required';
    }
    if (!currentOwnerName.trim()) {
      newErrors.owner = 'Please choose an asset owner from the dropdown';
    }
    if (!amount.trim()) {
      newErrors.amount = 'Amount is required';
    } else if (isNaN(Number(amount)) || Number(amount) <= 0) {
      newErrors.amount = 'Please enter a valid positive amount';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onSave({
        name: name.trim(),
        symbol: symbol.trim() || name.slice(0, 4).toUpperCase(),
        owner: currentOwnerName.trim(),
        ownerEmail: currentOwnerEmail.trim(),
        ownerId: selectedUser?.id || asset?.ownerId,
        amount: Number(amount),
        currency: 'INR',
        type,
        status,
        description: description.trim(),
      });
      onClose();
    } catch {
      // Handled by parent
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelectUser = (user: User) => {
    setSelectedUser(user);
    setCustomOwnerName('');
    setCustomOwnerEmail('');
    setIsOwnerDropdownOpen(false);
    setOwnerSearchQuery('');
    if (errors.owner) setErrors({ ...errors, owner: undefined });
  };

  const handleClearOwner = () => {
    setSelectedUser(null);
    setCustomOwnerName('');
    setCustomOwnerEmail('');
    setIsOwnerDropdownOpen(true);
  };

  // Helper for initials
  const getInitials = (userName: string) => {
    return userName
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content asset-modal-content"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-header">
          <h2 className="modal-title">
            {mode === 'create' ? 'Create New Asset' : 'Edit Asset'}
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {/* Asset Name & Symbol */}
          <div className="form-row">
            <div className="form-group form-col-2">
              <label htmlFor="asset-name" className="form-label">
                Asset Name <span className="required-star">*</span>
              </label>
              <input
                id="asset-name"
                type="text"
                className={`form-input ${errors.name ? 'form-input--error' : ''}`}
                placeholder="e.g. Mumbai Commercial Hub REIT"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors({ ...errors, name: undefined });
                }}
                autoFocus
              />
              {errors.name && <span className="form-error-msg">{errors.name}</span>}
            </div>

            <div className="form-group form-col-1">
              <label htmlFor="asset-symbol" className="form-label">
                Symbol / Ticker
              </label>
              <input
                id="asset-symbol"
                type="text"
                className="form-input font-mono"
                placeholder="e.g. MCH-REIT"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              />
            </div>
          </div>

          {/* Owner Selection with Searchable Dropdown */}
          <div className="form-group" ref={ownerDropdownRef}>
            <div className="form-label-row">
              <label className="form-label">
                Owner <span className="required-star">*</span>
              </label>
              <span className="owner-hint-sub">Select registered user</span>
            </div>

            <div className="searchable-select-wrap">
              {/* Selected Value Box or Trigger */}
              {selectedUser || customOwnerName ? (
                <div
                  className={`selected-owner-card ${errors.owner ? 'selected-owner-card--error' : ''}`}
                  onClick={() => setIsOwnerDropdownOpen((prev) => !prev)}
                >
                  <div className="selected-owner-info">
                    {selectedUser?.avatar ? (
                      <img
                        src={selectedUser.avatar}
                        alt={selectedUser.name}
                        className="owner-avatar-img"
                      />
                    ) : (
                      <div className="owner-avatar-placeholder">
                        {getInitials(currentOwnerName || 'User')}
                      </div>
                    )}
                    <div className="owner-text-details">
                      <span className="owner-title">{currentOwnerName}</span>
                      {currentOwnerEmail && (
                        <span className="owner-email-sub">{currentOwnerEmail}</span>
                      )}
                    </div>
                  </div>

                  <div className="selected-owner-actions">
                    {selectedUser && (
                      <span className="owner-role-tag">{selectedUser.role}</span>
                    )}
                    <button
                      type="button"
                      className="owner-clear-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClearOwner();
                      }}
                      title="Clear and choose another user"
                      aria-label="Clear owner"
                    >
                      ✕
                    </button>
                    <svg className={`owner-dropdown-arrow ${isOwnerDropdownOpen ? 'owner-dropdown-arrow--open' : ''}`} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </div>
                </div>
              ) : (
                <div
                  className={`owner-select-trigger ${errors.owner ? 'owner-select-trigger--error' : ''} ${isOwnerDropdownOpen ? 'owner-select-trigger--open' : ''}`}
                  onClick={() => setIsOwnerDropdownOpen((prev) => !prev)}
                >
                  <div className="owner-trigger-placeholder">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <span>Click to search and choose an owner...</span>
                  </div>
                  <svg className={`owner-dropdown-arrow ${isOwnerDropdownOpen ? 'owner-dropdown-arrow--open' : ''}`} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </div>
              )}

              {/* Dropdown Menu with Search */}
              {isOwnerDropdownOpen && (
                <div className="owner-dropdown-menu">
                  <div className="owner-dropdown-search-box">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                      ref={ownerSearchInputRef}
                      type="text"
                      className="owner-dropdown-search-input"
                      placeholder="Search users by name, email, role..."
                      value={ownerSearchQuery}
                      onChange={(e) => setOwnerSearchQuery(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                    />
                    {ownerSearchQuery && (
                      <button
                        type="button"
                        className="owner-search-clear"
                        onClick={() => setOwnerSearchQuery('')}
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <div className="owner-dropdown-list">
                    {filteredUsers.length === 0 ? (
                      <div className="owner-empty-state">
                        <span>No users matching "{ownerSearchQuery}"</span>
                      </div>
                    ) : (
                      filteredUsers.map((u) => {
                        const isSelected = selectedUser?.id === u.id;
                        return (
                          <div
                            key={u.id}
                            className={`owner-dropdown-item ${isSelected ? 'owner-dropdown-item--selected' : ''}`}
                            onClick={() => handleSelectUser(u)}
                          >
                            <div className="owner-item-left">
                              {u.avatar ? (
                                <img src={u.avatar} alt={u.name} className="owner-item-avatar" />
                              ) : (
                                <div className="owner-item-placeholder">
                                  {getInitials(u.name)}
                                </div>
                              )}
                              <div className="owner-item-details">
                                <span className="owner-item-name">{u.name}</span>
                                <span className="owner-item-email">{u.email}</span>
                              </div>
                            </div>

                            <div className="owner-item-right">
                              <span className="owner-item-role">{u.role}</span>
                              {isSelected && (
                                <svg className="owner-item-check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
            {errors.owner && <span className="form-error-msg">{errors.owner}</span>}
          </div>

          {/* Amount (INR) & Asset Type */}
          <div className="form-row">
            <div className="form-group form-col">
              <label htmlFor="asset-amount" className="form-label">
                Amount (₹ INR) <span className="required-star">*</span>
              </label>
              <div className="amount-input-wrap">
                <span className="currency-prefix">₹</span>
                <input
                  id="asset-amount"
                  type="number"
                  min="0"
                  step="1000"
                  className={`form-input amount-input ${errors.amount ? 'form-input--error' : ''}`}
                  placeholder="e.g. 2500000"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (errors.amount) setErrors({ ...errors, amount: undefined });
                  }}
                />
              </div>
              {errors.amount && <span className="form-error-msg">{errors.amount}</span>}
            </div>

            <div className="form-group form-col">
              <label htmlFor="asset-type" className="form-label">
                Asset Type
              </label>
              <select
                id="asset-type"
                className="form-select"
                value={type}
                onChange={(e) => setType(e.target.value as AssetType)}
              >
                {ASSET_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Status */}
          <div className="form-group">
            <label className="form-label">Status</label>
            <div className="asset-status-pills">
              {ASSET_STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`status-pill-btn status-pill-btn--${st.toLowerCase()} ${status === st ? 'status-pill-btn--active' : ''}`}
                  onClick={() => setStatus(st)}
                >
                  <span className="pill-dot"></span>
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="form-group">
            <label htmlFor="asset-desc" className="form-label">
              Description / Asset Details
            </label>
            <textarea
              id="asset-desc"
              rows={2}
              className="form-input form-textarea"
              placeholder="Brief description of the tokenized asset..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Modal Actions */}
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn--primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span>Saving...</span>
              ) : mode === 'create' ? (
                'Create Asset'
              ) : (
                'Save Changes'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

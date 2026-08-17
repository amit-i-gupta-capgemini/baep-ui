import { useState, useEffect } from 'react';
import type { User, CreateUserInput, UserRole, UserStatus } from '../../types/user';
import './UserModal.css';

interface UserModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  user?: User | null;
  onClose: () => void;
  onSave: (data: CreateUserInput) => Promise<void>;
}

const ROLES: UserRole[] = ['Admin', 'Trader', 'Manager', 'Auditor'];

export default function UserModal({ isOpen, mode, user, onClose, onSave }: UserModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('Trader');
  const [status, setStatus] = useState<UserStatus>('Active');
  const [walletAddress, setWalletAddress] = useState('');
  const [avatar, setAvatar] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});

  useEffect(() => {
    if (isOpen) {
      if (mode === 'edit' && user) {
        setName(user.name);
        setEmail(user.email);
        setRole(user.role);
        setStatus(user.status);
        setWalletAddress(user.walletAddress);
        setAvatar(user.avatar || '');
      } else {
        setName('');
        setEmail('');
        setRole('Trader');
        setStatus('Active');
        setWalletAddress('');
        setAvatar('');
      }
      setErrors({});
    }
  }, [isOpen, mode, user]);

  if (!isOpen) return null;

  const validate = () => {
    const newErrors: { name?: string; email?: string } = {};
    if (!name.trim()) {
      newErrors.name = 'Full name is required';
    }
    if (!email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = 'Please enter a valid email address';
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
        name,
        email,
        role,
        status,
        walletAddress: walletAddress.trim(),
        avatar: avatar.trim(),
      });
      onClose();
    } catch {
      // Error handled by parent
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGenerateWallet = () => {
    const chars = '0123456789abcdefABCDEF';
    let addr = '0x';
    for (let i = 0; i < 30; i++) {
      addr += chars[Math.floor(Math.random() * chars.length)];
    }
    setWalletAddress(addr);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-header">
          <h2 className="modal-title">
            {mode === 'create' ? 'Add New User' : 'Edit User'}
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
          {/* Full Name */}
          <div className="form-group">
            <label htmlFor="user-name" className="form-label">
              Full Name <span className="required-star">*</span>
            </label>
            <input
              id="user-name"
              type="text"
              className={`form-input ${errors.name ? 'form-input--error' : ''}`}
              placeholder="e.g. Rahul Sharma"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors({ ...errors, name: undefined });
              }}
              autoFocus
            />
            {errors.name && <span className="form-error-msg">{errors.name}</span>}
          </div>

          {/* Email Address */}
          <div className="form-group">
            <label htmlFor="user-email" className="form-label">
              Email Address <span className="required-star">*</span>
            </label>
            <input
              id="user-email"
              type="email"
              className={`form-input ${errors.email ? 'form-input--error' : ''}`}
              placeholder="e.g. rahul@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors({ ...errors, email: undefined });
              }}
            />
            {errors.email && <span className="form-error-msg">{errors.email}</span>}
          </div>

          {/* Role & Status */}
          <div className="form-row">
            <div className="form-group form-col">
              <label htmlFor="user-role" className="form-label">
                Role
              </label>
              <select
                id="user-role"
                className="form-select"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group form-col">
              <label className="form-label">Status</label>
              <div className="status-radio-group">
                <label className={`status-radio-label ${status === 'Active' ? 'status-radio-label--active' : ''}`}>
                  <input
                    type="radio"
                    name="status"
                    value="Active"
                    checked={status === 'Active'}
                    onChange={() => setStatus('Active')}
                  />
                  <span className="status-dot status-dot--active"></span>
                  Active
                </label>
                <label className={`status-radio-label ${status === 'Inactive' ? 'status-radio-label--inactive' : ''}`}>
                  <input
                    type="radio"
                    name="status"
                    value="Inactive"
                    checked={status === 'Inactive'}
                    onChange={() => setStatus('Inactive')}
                  />
                  <span className="status-dot status-dot--inactive"></span>
                  Inactive
                </label>
              </div>
            </div>
          </div>

          {/* Wallet / National ID */}
          <div className="form-group">
            <div className="form-label-row">
              <label htmlFor="user-wallet" className="form-label">
                Wallet / National ID
              </label>
              <button
                type="button"
                className="generate-wallet-link"
                onClick={handleGenerateWallet}
              >
                Auto-generate
              </button>
            </div>
            <input
              id="user-wallet"
              type="text"
              className="form-input font-mono"
              placeholder="e.g. 0x71C85762945e..."
              value={walletAddress}
              onChange={(e) => setWalletAddress(e.target.value)}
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
                <span className="btn-spinner">Saving...</span>
              ) : mode === 'create' ? (
                'Create User'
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

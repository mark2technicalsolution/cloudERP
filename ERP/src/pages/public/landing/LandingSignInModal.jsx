import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Building2, ArrowRight, X } from 'lucide-react';

/**
 * Accessible Organization & Company Portal Finder Modal
 * Allows existing Nexmool ERP customers to seamlessly navigate to their dedicated login portal:
 * - /o/:organizationCode/login (Organization Portal)
 * - /c/:companyCode/login (Company Subsidiary Portal)
 * - /admin-login (Platform Administrator)
 */
export default function LandingSignInModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [loginMode, setLoginMode] = useState('org'); // 'org' | 'company'
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setError('');
      setTimeout(() => inputRef.current?.focus(), 80);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanCode = code.trim().toLowerCase();
    if (!cleanCode) {
      setError(`Please enter your ${loginMode === 'org' ? 'Organization' : 'Company'} code.`);
      return;
    }
    if (!/^[a-z0-9_-]+$/.test(cleanCode)) {
      setError('Code may only contain letters, numbers, hyphens, and underscores.');
      return;
    }

    onClose();
    if (loginMode === 'org') {
      navigate(`/o/${encodeURIComponent(cleanCode)}/login`);
    } else {
      navigate(`/c/${encodeURIComponent(cleanCode)}/login`);
    }
  };

  return (
    <div aria-hidden="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="relative w-full max-w-md bg-[#F6F8FA] dark:bg-[#1C1F24] rounded-2xl border border-[#CBD3DC] dark:border-[#2E343D] p-6 sm:p-8 shadow-sm text-[#344454] dark:text-[#E5E7EB] animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-lg text-[#475768] dark:text-[#9CA3AF] hover:bg-[#E2E7EC] dark:hover:bg-[#22262C] hover:text-[#344454] dark:hover:text-white transition-colors cursor-pointer"
          aria-label="Close dialog"
        >
          <X size={18} />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-[#E2E7EC] dark:bg-[#22262C] text-[#344454] dark:text-[#34B68A] border border-[#CBD3DC] dark:border-[#343A43] flex items-center justify-center shrink-0">
            <Building2 size={20} />
          </div>
          <div>
            <h3 id="modal-title" className="text-lg font-display font-bold text-[#344454] dark:text-[#F3F4F6] leading-tight">
              Find Your Sign-In Portal
            </h3>
            <p className="text-xs text-[#475768] dark:text-[#9CA3AF]">Choose your account type and enter your code</p>
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#E2E7EC] dark:bg-[#17191D] rounded-xl border border-[#CBD3DC] dark:border-[#2E343D] mb-4 text-xs">
          <button
            type="button"
            onClick={() => { setLoginMode('org'); setError(''); }}
            className={`py-2 px-3 rounded-lg transition-colors text-left cursor-pointer ${
              loginMode === 'org'
                ? 'bg-white dark:bg-[#22262C] text-[#344454] dark:text-[#F3F4F6] shadow-xs font-semibold'
                : 'text-[#475768] dark:text-[#9CA3AF] hover:text-[#344454] dark:hover:text-[#E5E7EB]'
            }`}
          >
            <div className="font-semibold">Organization Owner</div>
            <div className="text-[10px] opacity-75 font-normal">Billing &amp; all companies</div>
          </button>
          <button
            type="button"
            onClick={() => { setLoginMode('company'); setError(''); }}
            className={`py-2 px-3 rounded-lg transition-colors text-left cursor-pointer ${
              loginMode === 'company'
                ? 'bg-white dark:bg-[#22262C] text-[#344454] dark:text-[#F3F4F6] shadow-xs font-semibold'
                : 'text-[#475768] dark:text-[#9CA3AF] hover:text-[#344454] dark:hover:text-[#E5E7EB]'
            }`}
          >
            <div className="font-semibold">Company Team</div>
            <div className="text-[10px] opacity-75 font-normal">Daily ERP workspace</div>
          </button>
        </div>

        {/* Portal Finder Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#344454] dark:text-[#E5E7EB] mb-1.5">
              {loginMode === 'org' ? 'Organization Code' : 'Company Code'}
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                type="text"
                value={code}
                onChange={(e) => { setCode(e.target.value); setError(''); }}
                placeholder={loginMode === 'org' ? 'e.g. apex, mohit, corp' : 'e.g. APEX-01, HQ'}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD3DC] dark:border-[#343A43] bg-white dark:bg-[#17191D] text-sm text-[#344454] dark:text-[#E5E7EB] placeholder-[#8B9BB4] dark:placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#2D9F78]/15 focus:border-[#344454] dark:focus:border-[#2D9F78] transition-colors font-mono"
              />
            </div>
            {error && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-1.5 font-medium">{error}</p>
            )}
            <p className="text-[11px] text-[#6D7E8F] dark:text-[#9CA3AF] mt-1.5">
              Portal URL:{' '}
              <span className="font-mono text-[#344454] dark:text-[#34B68A]">
                /{loginMode === 'org' ? 'o' : 'c'}/{code ? code.trim().toLowerCase() : 'your-code'}/login
              </span>
            </p>
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-[#344454] hover:bg-[#283542] dark:bg-[#2D9F78] dark:hover:bg-[#268B68] text-white dark:text-[#0F1714] text-sm font-semibold transition-colors cursor-pointer"
          >
            <span>Continue to Sign In</span>
            <ArrowRight size={16} />
          </button>
        </form>

        {/* Modal Footer Shortcuts */}
        <div className="mt-5 pt-4 border-t border-[#CBD3DC] dark:border-[#343A43] flex items-center justify-between text-xs text-[#475768] dark:text-[#8B9BB4]">
          <Link
            to="/try-free"
            onClick={onClose}
            className="text-[#344454] dark:text-[#34B68A] font-semibold hover:underline flex items-center gap-1"
          >
            New user? Start free trial &rarr;
          </Link>
          <Link
            to="/admin-login"
            onClick={onClose}
            className="text-[#6D7E8F] dark:text-[#8B9BB4] hover:text-[#344454] dark:hover:text-white transition-colors"
          >
            Platform Admin
          </Link>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Building2,
  Briefcase,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Loader2,
  ChevronDown,
  ChevronUp,
  Coins,
  Copy,
  Check,
  ExternalLink
} from 'lucide-react';
import {
  startFreeTrial,
  createBillingCheckoutOrder,
  verifyBillingCheckout,
} from '../../api/billing/billingApi';
import { getSafeErrorMessage } from '../../utils/apiErrorHelper';
import MarkLogo from '../../components/common/MarkLogo';
import ThemeToggle from '../../components/common/ThemeToggle';
import LandingSignInModal from './landing/LandingSignInModal';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const signupSchema = yup.object().shape({
  fullName: yup
    .string()
    .trim()
    .required('Full Name is required')
    .max(255, 'Full Name must not exceed 255 characters'),
  email: yup
    .string()
    .trim()
    .required('Email is required')
    .email('Please enter a valid email address')
    .max(255, 'Email must not exceed 255 characters'),
  password: yup
    .string()
    .required('Password is required')
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password must not exceed 100 characters'),
  confirmPassword: yup
    .string()
    .required('Please confirm your password')
    .oneOf([yup.ref('password')], 'Passwords do not match'),
  organizationName: yup
    .string()
    .trim()
    .required('Organization / Business name is required')
    .max(255, 'Organization name must not exceed 255 characters'),
  companyName: yup
    .string()
    .trim()
    .required('Company name is required')
    .max(255, 'Company name must not exceed 255 characters'),
  companyCode: yup
    .string()
    .trim()
    .required('Company code is required')
    .matches(/^[A-Za-z0-9_-]+$/, 'Company code must contain only uppercase alphanumeric characters, hyphens or underscores')
    .max(100, 'Company code must not exceed 100 characters'),
  baseCurrency: yup
    .string()
    .trim()
    .required('Base currency is required')
    .max(3, 'Base currency must be 3 letters (e.g. INR)'),
  // Optional company fields
  legalName: yup.string().trim().max(255).optional(),
  gstin: yup.string().trim().max(15).optional(),
  pan: yup.string().trim().max(10).optional(),
  phone: yup
    .string()
    .trim()
    .test('phone-format', 'Phone number must contain 10 to 15 digits', (val) => {
      if (!val) return true;
      return /^[0-9]{10,15}$/.test(val);
    })
    .optional(),
  city: yup.string().trim().max(100).optional(),
  state: yup.string().trim().max(100).optional(),
  country: yup.string().trim().max(100).optional(),
});

export default function TrialSignupPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedPlan = (searchParams.get('plan') || 'TRIAL').toUpperCase();
  const isPaidPlan = ['BASIC', 'PRO', 'ENTERPRISE'].includes(requestedPlan);
  const [billingCycle, setBillingCycle] = useState(
    requestedPlan === 'ENTERPRISE' || searchParams.get('billing')?.toUpperCase() === 'ANNUAL'
      ? 'ANNUAL'
      : 'MONTHLY'
  );
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [signupSuccessData, setSignupSuccessData] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLoginUrl, setCopiedLoginUrl] = useState(false);
  const [signInModalOpen, setSignInModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(signupSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      organizationName: '',
      companyName: '',
      companyCode: '',
      baseCurrency: 'INR',
      legalName: '',
      gstin: '',
      pan: '',
      phone: '',
      city: '',
      state: '',
      country: 'India',
    },
  });

  const watchFullName = watch('fullName');
  const watchEmail = watch('email');
  const watchPassword = watch('password');
  const watchConfirmPassword = watch('confirmPassword');
  const watchOrganizationName = watch('organizationName');
  const watchCompanyName = watch('companyName');
  const watchCompanyCode = watch('companyCode');
  const watchBaseCurrency = watch('baseCurrency');

  const step1Done = Boolean(
    watchFullName?.trim() &&
    watchEmail?.trim() &&
    watchPassword?.length >= 8 &&
    watchPassword === watchConfirmPassword
  );
  const step2Done = Boolean(watchOrganizationName?.trim());
  const step3Done = Boolean(watchCompanyName?.trim() && watchCompanyCode?.trim());
  const completedSteps = [step1Done, step2Done, step3Done].filter(Boolean).length;

  // Auto-generate company code suggestion if companyCode is empty or follows previous auto-suggestion
  const handleCompanyNameChange = (e) => {
    const val = e.target.value;
    setValue('companyName', val, { shouldValidate: true });

    // Derive uppercase alphanumeric candidate
    const codeCandidate = val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    const prevCandidate = watchCompanyName?.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);

    if (!watchCompanyCode || watchCompanyCode === prevCandidate) {
      setValue('companyCode', codeCandidate, { shouldValidate: false });
    }
  };

  const onSubmit = async (formData) => {
    setServerError('');
    setIsSubmitting(true);

    try {
      const payload = {
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        organizationName: formData.organizationName.trim(),
        company: {
          companyName: formData.companyName.trim(),
          companyCode: formData.companyCode.trim().toUpperCase(),
          baseCurrency: formData.baseCurrency.trim().toUpperCase(),
          ...(formData.legalName ? { legalName: formData.legalName.trim() } : {}),
          ...(formData.gstin ? { gstin: formData.gstin.trim().toUpperCase() } : {}),
          ...(formData.pan ? { pan: formData.pan.trim().toUpperCase() } : {}),
          ...(formData.phone ? { phone: formData.phone.trim() } : {}),
          ...(formData.city ? { city: formData.city.trim() } : {}),
          ...(formData.state ? { state: formData.state.trim() } : {}),
          ...(formData.country ? { country: formData.country.trim() } : {}),
          active: true,
        },
      };

      if (!isPaidPlan) {
        const response = await startFreeTrial(payload);
        const resData = response?.data || response;
        if (resData?.organization) {
          const sub = resData.subscription;
          const orgCode = resData.organization?.organizationCode || resData.organization?.code;
          if (sub && orgCode) {
            try {
              sessionStorage.setItem(`trial_sub_${orgCode.toLowerCase()}`, JSON.stringify(sub));
            } catch (e) {}
          }
          setSignupSuccessData(resData);
        } else {
          setServerError(response?.message || 'Signup completed, but response was unexpected.');
        }
        return;
      }

      // Paid Plan Flow: Create Order on Backend (authoritative server-side amount) -> Razorpay -> Verify
      const orderRes = await createBillingCheckoutOrder({
        planCode: requestedPlan,
        billingCycle,
        signup: payload,
      });
      const orderData = orderRes?.data || orderRes;
      const scriptOk = await loadRazorpayScript();
      if (!scriptOk || !window.Razorpay) {
        setServerError('Unable to load Razorpay Checkout. Please check your network and retry.');
        return;
      }

      await new Promise((resolve, reject) => {
        const rzp = new window.Razorpay({
          key: orderData.keyId,
          amount: orderData.amountInPaise,
          currency: orderData.currency || 'INR',
          name: 'Nexmool ERP',
          description: `${orderData.planName} (${orderData.billingCycle})`,
          order_id: orderData.orderId,
          prefill: {
            name: payload.fullName,
            email: payload.email,
          },
          handler: async (rzpResponse) => {
            try {
              const verifiedRes = await verifyBillingCheckout({
                orderId: rzpResponse.razorpay_order_id || orderData.orderId,
                paymentId: rzpResponse.razorpay_payment_id,
                signature: rzpResponse.razorpay_signature,
              });
              const vData = verifiedRes?.data || verifiedRes;
              setSignupSuccessData({
                organization: {
                  id: vData.organizationId || orderData.organizationId,
                  organizationCode: vData.organizationCode || orderData.organizationCode,
                  displayName: payload.organizationName,
                },
                company: payload.company,
                subscription: {
                  status: vData.status || 'ACTIVE',
                  planCode: vData.planCode || requestedPlan,
                  currentPeriodEnd: vData.currentPeriodEnd,
                },
              });
              resolve();
            } catch (verifyErr) {
              reject(verifyErr);
            }
          },
          modal: {
            ondismiss: () => reject(new Error('Payment cancelled before completion.')),
          },
        });
        rzp.open();
      });
    } catch (err) {
      console.error('Trial signup error:', err);
      const safeMsg = getSafeErrorMessage(err, 'Failed to complete signup. Please verify your details.');
      setServerError(safeMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = (text, type = 'code') => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      if (type === 'code') {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
      } else {
        setCopiedLoginUrl(true);
        setTimeout(() => setCopiedLoginUrl(false), 2000);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#ECEFF2] dark:bg-[#17191D] text-[#344454] dark:text-[#E5E7EB] relative flex flex-col justify-between font-sans selection:bg-[#34B68A]/20 overflow-x-clip transition-colors duration-300">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 w-full border-b border-[#CBD3DC] dark:border-[#2E343D] bg-[#F6F8FA]/95 dark:bg-[#1C1F24]/95">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 sm:gap-3 group">
            <MarkLogo
              variant="auto"
              alt="Nexmool ERP"
              className="h-8 w-auto object-contain"
            />
            <div className="flex items-center gap-2.5">
              <span className="font-display font-bold text-sm sm:text-base text-[#344454] dark:text-[#F3F4F6] tracking-tight leading-none">
                Nexmool ERP
              </span>
              <span className="hidden sm:inline-block h-4 w-px bg-[#CBD3DC] dark:bg-[#343A43]" />
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-[#E2E7EC] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] text-[11px] font-semibold text-[#344454] dark:text-[#34B68A]">
                {isPaidPlan ? `${requestedPlan} Plan Setup` : '30-Day Free Trial'}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center text-xs font-medium text-[#475768] dark:text-[#9CA3AF] hover:text-[#344454] dark:hover:text-[#F3F4F6] transition-colors"
            >
              Back to Home
            </Link>
            <span className="hidden sm:inline-block h-4 w-px bg-[#CBD3DC] dark:bg-[#343A43]" />
            <ThemeToggle size="sm" />
            <span className="text-xs text-[#6D7E8F] dark:text-[#9CA3AF] hidden md:inline">
              Already have an account?
            </span>
            <button
              type="button"
              onClick={() => setSignInModalOpen(true)}
              className="inline-flex items-center justify-center px-4 h-9 rounded-lg text-xs font-semibold bg-[#344454] hover:bg-[#283542] text-white dark:bg-[#22262C] dark:hover:bg-[#292E35] dark:text-[#E5E7EB] border border-transparent dark:border-[#343A43] transition-colors cursor-pointer"
            >
              Sign In
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="relative z-10 flex-1 py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className={signupSuccessData ? 'max-w-2xl mx-auto' : 'max-w-6xl mx-auto'}>
          {signupSuccessData ? (
            /* ── Success Screen ── */
            <div className="bg-[#F6F8FA] dark:bg-[#1C1F24] border border-[#CBD3DC] dark:border-[#2E343D] shadow-sm rounded-2xl p-8 sm:p-10 animate-fade-in-up">
              <div className="text-center space-y-3 mb-7">
                <div className="w-14 h-14 rounded-2xl bg-[#2D9F78]/10 text-[#2D9F78] dark:text-[#34B68A] border border-[#2D9F78]/25 flex items-center justify-center mx-auto">
                  <CheckCircle2 size={30} />
                </div>
                <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#344454] dark:text-[#F3F4F6] tracking-tight">
                  Your Workspace is Ready!
                </h1>
                <p className="text-sm text-[#475768] dark:text-[#9CA3AF] max-w-md mx-auto leading-relaxed">
                  Your 30-day free trial has been created. Your organization and primary company are active and ready to use.
                </p>
              </div>

              {/* Account Provisioning Summary */}
              <div className="bg-[#ECEFF2] dark:bg-[#22262C] rounded-xl border border-[#CBD3DC] dark:border-[#343A43] p-5 sm:p-6 space-y-4 mb-7">
                <div className="flex items-center justify-between pb-3 border-b border-[#CBD3DC] dark:border-[#343A43] text-xs">
                  <span className="text-[#475768] dark:text-[#9CA3AF] font-medium">Trial Plan Status</span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#227D5E] dark:text-[#34B68A] bg-[#34B68A]/15 px-2.5 py-0.5 rounded-md uppercase text-[10px] tracking-wide">
 {signupSuccessData?.subscription?.status || 'TRIALING'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-[#6D7E8F] dark:text-[#9CA3AF] block font-medium mb-1">Organization</span>
                    <span className="text-[#344454] dark:text-[#F3F4F6] font-bold text-sm block">
                      {signupSuccessData?.organization?.name || 'Your Organization'}
                    </span>
                    <span className="text-[#475768] dark:text-[#9CA3AF] font-mono text-[11px]">
                      Code: {signupSuccessData?.organization?.code || '—'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[#6D7E8F] dark:text-[#9CA3AF] block font-medium mb-1">Primary Company</span>
                    <span className="text-[#344454] dark:text-[#F3F4F6] font-bold text-sm block">
                      {signupSuccessData?.company?.name || 'Your Company'}
                    </span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[#475768] dark:text-[#9CA3AF] font-mono text-[11px]">
                        Code: {signupSuccessData?.company?.code || '—'}
                      </span>
                      {signupSuccessData?.company?.code && (
                        <button
                          type="button"
                          onClick={() => handleCopy(signupSuccessData?.company?.code, 'code')}
                          title="Copy Company Code"
                          aria-label="Copy Company Code"
                          className="text-[#6D7E8F] hover:text-[#344454] dark:hover:text-white p-0.5 cursor-pointer"
                        >
                          {copiedCode ? <Check size={12} className="text-[#2D9F78]" /> : <Copy size={12} />}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {signupSuccessData?.subscription?.trialEndsAt && (
                  <div className="pt-2 border-t border-[#CBD3DC] dark:border-[#343A43] text-[11px] text-[#475768] dark:text-[#9CA3AF] flex items-center justify-between">
                    <span>Trial Expiration Date:</span>
                    <span className="font-semibold text-[#344454] dark:text-[#E5E7EB]">
                      {new Date(signupSuccessData.subscription.trialEndsAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                )}

                {signupSuccessData?.login?.url && (
                  <div className="pt-2 border-t border-[#CBD3DC] dark:border-[#343A43] text-[11px] text-[#475768] dark:text-[#9CA3AF] space-y-1">
                    <span className="block font-medium">Organization Login Portal:</span>
                    <div className="flex items-center justify-between bg-white dark:bg-[#17191D] px-3 py-2 rounded-lg border border-[#CBD3DC] dark:border-[#343A43] text-[#344454] dark:text-[#E5E7EB]">
                      <span className="font-mono text-[11px] truncate max-w-[320px]">
                        {signupSuccessData.login.url}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(signupSuccessData.login.url, 'url')}
                        aria-label="Copy Login URL"
                        className="text-[#6D7E8F] hover:text-[#344454] dark:hover:text-white p-0.5 ml-2 cursor-pointer"
                      >
                        {copiedLoginUrl ? <Check size={12} className="text-[#2D9F78]" /> : <Copy size={12} />}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    const loginUrl = signupSuccessData?.login?.url;
                    if (loginUrl) {
                      try {
                        const parsed = new URL(loginUrl.startsWith('http') ? loginUrl : `${window.location.origin}${loginUrl}`);
                        navigate(parsed.pathname + parsed.search + parsed.hash);
                        return;
                      } catch {
                        if (loginUrl.startsWith('/')) {
                          navigate(loginUrl);
                          return;
                        }
                      }
                    }
                    if (signupSuccessData?.organization?.code) {
                      navigate(`/o/${signupSuccessData.organization.code}/login`);
                      return;
                    }
                    navigate('/');
                  }}
                  className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#344454] hover:bg-[#283542] dark:bg-[#2D9F78] dark:hover:bg-[#268B68] text-white dark:text-[#0F1714] text-sm font-semibold transition-colors group cursor-pointer"
                >
                  <span>Continue to Sign In</span>
                  <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                </button>
                <p className="text-center text-xs text-[#6D7E8F] dark:text-[#9CA3AF]">
                  Sign in with your credentials to access your organization workspace and company ({signupSuccessData?.company?.code || 'primary company'}).
                </p>
              </div>
            </div>
          ) : (
            /* ── Modern 2-Column Trial Registration Layout ── */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Clear Setup Guide */}
              <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
                <div className="bg-[#F6F8FA] dark:bg-[#1C1F24] border border-[#CBD3DC] dark:border-[#2E343D] rounded-2xl p-6 space-y-5">
                  <div className="space-y-2">
                    <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#2D9F78] dark:text-[#34B68A]">
                      {isPaidPlan ? `${requestedPlan} Plan` : '30-Day Free Trial'}
                    </span>
                    <h1 className="text-2xl font-display font-bold text-[#344454] dark:text-[#F3F4F6] tracking-tight leading-snug">
                      Create your Nexmool ERP workspace
                    </h1>
                    <p className="text-xs sm:text-sm text-[#475768] dark:text-[#9CA3AF] leading-relaxed">
                      Set up your administrator account, organization umbrella, and first company in one quick step.
                    </p>
                  </div>

                  {/* 3-Step Hierarchy Guide with Live Completion State */}
                  <div className="space-y-3.5 pt-4 border-t border-[#CBD3DC] dark:border-[#2E343D]">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#475768] dark:text-[#9CA3AF]">
                      <span>Setup Progress</span>
                      <span className="font-mono text-[#2D9F78] dark:text-[#34B68A]">{completedSteps} / 3 Ready</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#E2E7EC] dark:bg-[#22262C] overflow-hidden">
                      <div
                        className="h-full bg-[#2D9F78] dark:bg-[#34B68A] transition-colors duration-300"
                        style={{ width: `${(completedSteps / 3) * 100}%` }}
                      />
                    </div>

                    <div className="flex items-start gap-3 pt-1">
                      <span className={`w-6 h-6 rounded-full border text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        step1Done
                          ? 'bg-[#2D9F78] border-[#2D9F78] text-white'
                          : 'bg-[#E2E7EC] dark:bg-[#22262C] border-[#CBD3DC] dark:border-[#343A43] text-[#344454] dark:text-[#34B68A]'
                      }`}>
                        {step1Done ? <Check size={12} /> : '1'}
                      </span>
                      <div>
                        <div className="text-xs font-semibold text-[#344454] dark:text-[#E5E7EB]">Administrator Account</div>
                        <p className="text-[11px] text-[#475768] dark:text-[#9CA3AF] leading-relaxed">Your personal owner login &amp; password.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className={`w-6 h-6 rounded-full border text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        step2Done
                          ? 'bg-[#2D9F78] border-[#2D9F78] text-white'
                          : 'bg-[#E2E7EC] dark:bg-[#22262C] border-[#CBD3DC] dark:border-[#343A43] text-[#344454] dark:text-[#34B68A]'
                      }`}>
                        {step2Done ? <Check size={12} /> : '2'}
                      </span>
                      <div>
                        <div className="text-xs font-semibold text-[#344454] dark:text-[#E5E7EB]">Organization Umbrella</div>
                        <p className="text-[11px] text-[#475768] dark:text-[#9CA3AF] leading-relaxed">Holds your billing, users, and up to 4 companies.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className={`w-6 h-6 rounded-full border text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        step3Done
                          ? 'bg-[#2D9F78] border-[#2D9F78] text-white'
                          : 'bg-[#E2E7EC] dark:bg-[#22262C] border-[#CBD3DC] dark:border-[#343A43] text-[#344454] dark:text-[#34B68A]'
                      }`}>
                        {step3Done ? <Check size={12} /> : '3'}
                      </span>
                      <div>
                        <div className="text-xs font-semibold text-[#344454] dark:text-[#E5E7EB]">Primary Company Unit</div>
                        <p className="text-[11px] text-[#475768] dark:text-[#9CA3AF] leading-relaxed">Your first operating company with its own currency &amp; GSTIN.</p>
                      </div>
                    </div>
                  </div>

                  {/* Live Workspace Preview Card */}
                  <div className="p-3.5 rounded-xl bg-[#ECEFF2] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] space-y-2.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6D7E8F] dark:text-[#9CA3AF] block">
                      Live Workspace Preview
                    </span>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#6D7E8F] dark:text-[#9CA3AF]">Organization</span>
                        <span className="font-semibold text-[#344454] dark:text-[#E5E7EB] truncate">
                          {watchOrganizationName?.trim() || 'Apex Global'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#6D7E8F] dark:text-[#9CA3AF]">Company</span>
                        <span className="font-semibold text-[#344454] dark:text-[#E5E7EB] truncate">
                          {watchCompanyName?.trim() || 'Apex India'} ({watchBaseCurrency || 'INR'})
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#CBD3DC]/70 dark:border-[#343A43]">
                        <span className="text-[#6D7E8F] dark:text-[#9CA3AF]">Login Path</span>
                        <span className="font-mono text-[11px] text-[#2D9F78] dark:text-[#34B68A] truncate">
                          /c/{watchCompanyCode ? watchCompanyCode.toLowerCase() : 'apex01'}/login
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Included Highlights */}
                  <div className="space-y-2 pt-2 border-t border-[#CBD3DC] dark:border-[#2E343D] text-xs text-[#475768] dark:text-[#9CA3AF]">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-[#2D9F78] dark:text-[#34B68A] shrink-0" />
                      <span>No credit card required</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-[#2D9F78] dark:text-[#34B68A] shrink-0" />
                      <span>All 11 ERP modules unlocked</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck size={14} className="text-[#2D9F78] dark:text-[#34B68A] shrink-0" />
                      <span>10 users per company included</span>
                    </div>
                  </div>
                </div>
              </aside>

              {/* Right Column: Registration Form */}
              <div className="lg:col-span-8 bg-[#F6F8FA] dark:bg-[#1C1F24] border border-[#CBD3DC] dark:border-[#2E343D] shadow-sm rounded-2xl p-6 sm:p-8 animate-fade-in-up">
                {serverError && (
                  <div
                    role="alert"
                    className="mb-6 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-start gap-2.5 animate-slide-up"
                  >
                    <AlertCircle size={16} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <div className="flex-1">{serverError}</div>
                  </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
                  {/* ── SECTION 1: Your Account ── */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b border-[#CBD3DC] dark:border-[#2E343D]">
                      <User size={16} className="text-[#2D9F78] dark:text-[#34B68A]" />
                      <h2 className="text-sm font-bold text-[#344454] dark:text-[#F3F4F6]">1. Administrator Account</h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Full Name */}
                      <div className="space-y-1.5">
                        <label htmlFor="signup-fullName" className="text-xs font-semibold text-[#344454] dark:text-[#E5E7EB] block">
                          Full Name <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#6D7E8F] dark:text-[#9CA3AF] pointer-events-none">
                            <User size={15} />
                          </span>
                          <input
                            id="signup-fullName"
                            type="text"
                            {...register('fullName')}
                            disabled={isSubmitting}
                            placeholder="e.g. Rahul Sharma"
                            aria-invalid={!!errors.fullName}
                            aria-describedby={errors.fullName ? 'fullName-error' : undefined}
                            className={`w-full pl-9 pr-3 py-2.5 bg-white dark:bg-[#17191D] border text-[#344454] dark:text-[#E5E7EB] ${errors.fullName ? 'border-rose-400 focus:border-rose-500' : 'border-[#CBD3DC] dark:border-[#343A43] focus:border-[#344454] dark:focus:border-[#2D9F78]'} rounded-lg text-sm placeholder:text-[#8B9BB4] dark:placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#2D9F78]/15 transition-colors`}
                          />
                        </div>
                        {errors.fullName && (
                          <p id="fullName-error" className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                            {errors.fullName.message}
                          </p>
                        )}
                      </div>

                      {/* Email */}
                      <div className="space-y-1.5">
                        <label htmlFor="signup-email" className="text-xs font-semibold text-[#344454] dark:text-[#E5E7EB] block">
                          Work Email <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#6D7E8F] dark:text-[#9CA3AF] pointer-events-none">
                            <Mail size={15} />
                          </span>
                          <input
                            id="signup-email"
                            type="email"
                            {...register('email')}
                            disabled={isSubmitting}
                            placeholder="you@company.com"
                            aria-invalid={!!errors.email}
                            aria-describedby={errors.email ? 'email-error' : undefined}
                            className={`w-full pl-9 pr-3 py-2.5 bg-white dark:bg-[#17191D] border text-[#344454] dark:text-[#E5E7EB] ${errors.email ? 'border-rose-400 focus:border-rose-500' : 'border-[#CBD3DC] dark:border-[#343A43] focus:border-[#344454] dark:focus:border-[#2D9F78]'} rounded-lg text-sm placeholder:text-[#8B9BB4] dark:placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#2D9F78]/15 transition-colors`}
                          />
                        </div>
                        {errors.email && (
                          <p id="email-error" className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                            {errors.email.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Password */}
                      <div className="space-y-1.5">
                        <label htmlFor="signup-password" className="text-xs font-semibold text-[#344454] dark:text-[#E5E7EB] block">
                          Password <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#6D7E8F] dark:text-[#9CA3AF] pointer-events-none">
                            <Lock size={15} />
                          </span>
                          <input
                            id="signup-password"
                            type={showPassword ? 'text' : 'password'}
                            {...register('password')}
                            disabled={isSubmitting}
                            placeholder="Min. 8 characters"
                            aria-invalid={!!errors.password}
                            aria-describedby={errors.password ? 'password-error' : undefined}
                            className={`w-full pl-9 pr-9 py-2.5 bg-white dark:bg-[#17191D] border text-[#344454] dark:text-[#E5E7EB] ${errors.password ? 'border-rose-400 focus:border-rose-500' : 'border-[#CBD3DC] dark:border-[#343A43] focus:border-[#344454] dark:focus:border-[#2D9F78]'} rounded-lg text-sm placeholder:text-[#8B9BB4] dark:placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#2D9F78]/15 transition-colors`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label="Toggle password visibility"
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#6D7E8F] dark:text-[#9CA3AF] hover:text-[#344454] dark:hover:text-[#E5E7EB] transition-colors cursor-pointer"
                          >
                            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>
                        {errors.password && (
                          <p id="password-error" className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                            {errors.password.message}
                          </p>
                        )}
                      </div>

                      {/* Confirm Password */}
                      <div className="space-y-1.5">
                        <label htmlFor="signup-confirmPassword" className="text-xs font-semibold text-[#344454] dark:text-[#E5E7EB] block">
                          Confirm Password <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#6D7E8F] dark:text-[#9CA3AF] pointer-events-none">
                            <Lock size={15} />
                          </span>
                          <input
                            id="signup-confirmPassword"
                            type={showConfirmPassword ? 'text' : 'password'}
                            {...register('confirmPassword')}
                            disabled={isSubmitting}
                            placeholder="Re-enter password"
                            aria-invalid={!!errors.confirmPassword}
                            aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined}
                            className={`w-full pl-9 pr-9 py-2.5 bg-white dark:bg-[#17191D] border text-[#344454] dark:text-[#E5E7EB] ${errors.confirmPassword ? 'border-rose-400 focus:border-rose-500' : 'border-[#CBD3DC] dark:border-[#343A43] focus:border-[#344454] dark:focus:border-[#2D9F78]'} rounded-lg text-sm placeholder:text-[#8B9BB4] dark:placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#2D9F78]/15 transition-colors`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            aria-label="Toggle confirm password visibility"
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#6D7E8F] dark:text-[#9CA3AF] hover:text-[#344454] dark:hover:text-[#E5E7EB] transition-colors cursor-pointer"
                          >
                            {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>
                        {errors.confirmPassword && (
                          <p id="confirmPassword-error" className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                            {errors.confirmPassword.message}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ── SECTION 2: Organization / Business ── */}
                  <div className="space-y-4 pt-2">
                    <div className="flex items-center gap-2 pb-2 border-b border-[#CBD3DC] dark:border-[#2E343D]">
                      <Building2 size={16} className="text-[#2D9F78] dark:text-[#34B68A]" />
                      <h2 className="text-sm font-bold text-[#344454] dark:text-[#F3F4F6]">2. Organization Details</h2>
                    </div>

                    {/* Organization Name */}
                    <div className="space-y-1.5">
                      <label htmlFor="signup-organizationName" className="text-xs font-semibold text-[#344454] dark:text-[#E5E7EB] block">
                        Organization / Business Group Name <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#6D7E8F] dark:text-[#9CA3AF] pointer-events-none">
                          <Building2 size={15} />
                        </span>
                        <input
                          id="signup-organizationName"
                          type="text"
                          {...register('organizationName')}
                          disabled={isSubmitting}
                          placeholder="e.g. Apex Global Enterprises"
                          aria-invalid={!!errors.organizationName}
                          aria-describedby={errors.organizationName ? 'orgName-error' : undefined}
                          className={`w-full pl-9 pr-3 py-2.5 bg-white dark:bg-[#17191D] border text-[#344454] dark:text-[#E5E7EB] ${errors.organizationName ? 'border-rose-400 focus:border-rose-500' : 'border-[#CBD3DC] dark:border-[#343A43] focus:border-[#344454] dark:focus:border-[#2D9F78]'} rounded-lg text-sm placeholder:text-[#8B9BB4] dark:placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#2D9F78]/15 transition-colors`}
                        />
                      </div>
                      {errors.organizationName ? (
                        <p id="orgName-error" className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                          {errors.organizationName.message}
                        </p>
                      ) : (
                        <p className="text-[11px] text-[#6D7E8F] dark:text-[#9CA3AF]">
                          Top-level account that holds your companies, billing, and team members.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* ── SECTION 3: First Company ── */}
                  <div className="space-y-4 pt-2">
                    <div className="flex items-center gap-2 pb-2 border-b border-[#CBD3DC] dark:border-[#2E343D]">
                      <Briefcase size={16} className="text-[#2D9F78] dark:text-[#34B68A]" />
                      <h2 className="text-sm font-bold text-[#344454] dark:text-[#F3F4F6]">3. Primary Company Unit</h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Company Name */}
                      <div className="space-y-1.5">
                        <label htmlFor="signup-companyName" className="text-xs font-semibold text-[#344454] dark:text-[#E5E7EB] block">
                          Company Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="signup-companyName"
                          type="text"
                          {...register('companyName')}
                          onChange={handleCompanyNameChange}
                          disabled={isSubmitting}
                          placeholder="e.g. Apex India Pvt Ltd"
                          aria-invalid={!!errors.companyName}
                          aria-describedby={errors.companyName ? 'compName-error' : undefined}
                          className={`w-full px-3.5 py-2.5 bg-white dark:bg-[#17191D] border text-[#344454] dark:text-[#E5E7EB] ${errors.companyName ? 'border-rose-400 focus:border-rose-500' : 'border-[#CBD3DC] dark:border-[#343A43] focus:border-[#344454] dark:focus:border-[#2D9F78]'} rounded-lg text-sm placeholder:text-[#8B9BB4] dark:placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#2D9F78]/15 transition-colors`}
                        />
                        {errors.companyName && (
                          <p id="compName-error" className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                            {errors.companyName.message}
                          </p>
                        )}
                      </div>

                      {/* Company Code */}
                      <div className="space-y-1.5">
                        <label htmlFor="signup-companyCode" className="text-xs font-semibold text-[#344454] dark:text-[#E5E7EB] block">
                          Company Code <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="signup-companyCode"
                          type="text"
                          {...register('companyCode')}
                          disabled={isSubmitting}
                          placeholder="e.g. APEX01"
                          aria-invalid={!!errors.companyCode}
                          aria-describedby={errors.companyCode ? 'compCode-error' : undefined}
                          className={`w-full px-3.5 py-2.5 bg-white dark:bg-[#17191D] font-mono uppercase border text-[#344454] dark:text-[#E5E7EB] ${errors.companyCode ? 'border-rose-400 focus:border-rose-500' : 'border-[#CBD3DC] dark:border-[#343A43] focus:border-[#344454] dark:focus:border-[#2D9F78]'} rounded-lg text-sm placeholder:text-[#8B9BB4] dark:placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#2D9F78]/15 transition-colors`}
                        />
                        {errors.companyCode ? (
                          <p id="compCode-error" className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                            {errors.companyCode.message}
                          </p>
                        ) : (
                          <p className="text-[11px] text-[#6D7E8F] dark:text-[#9CA3AF]">Short ID used for team login.</p>
                        )}
                      </div>
                    </div>

                    {/* Currency Selection */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label htmlFor="signup-baseCurrency" className="text-xs font-semibold text-[#344454] dark:text-[#E5E7EB] block">
                          Base Currency <span className="text-rose-500">*</span>
                        </label>
                        <select
                          id="signup-baseCurrency"
                          {...register('baseCurrency')}
                          disabled={isSubmitting}
                          aria-invalid={!!errors.baseCurrency}
                          className="w-full px-3.5 py-2.5 bg-white dark:bg-[#17191D] border border-[#CBD3DC] dark:border-[#343A43] rounded-lg text-sm text-[#344454] dark:text-[#E5E7EB] focus:outline-none focus:border-[#344454] dark:focus:border-[#2D9F78] focus:ring-2 focus:ring-[#2D9F78]/15 transition-colors"
                        >
                          <option value="INR">INR — Indian Rupee (₹)</option>
                          <option value="USD">USD — US Dollar ($)</option>
                          <option value="EUR">EUR — Euro (€)</option>
                          <option value="GBP">GBP — British Pound (£)</option>
                          <option value="AED">AED — UAE Dirham</option>
                          <option value="SGD">SGD — Singapore Dollar</option>
                        </select>
                        {errors.baseCurrency && (
                          <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">{errors.baseCurrency.message}</p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="signup-legalName" className="text-xs font-semibold text-[#344454] dark:text-[#E5E7EB] block">
                          Legal Business Name <span className="text-[#6D7E8F] dark:text-[#9CA3AF] font-normal">(Optional)</span>
                        </label>
                        <input
                          id="signup-legalName"
                          type="text"
                          {...register('legalName')}
                          disabled={isSubmitting}
                          placeholder="Registered legal entity name"
                          className="w-full px-3.5 py-2.5 bg-white dark:bg-[#17191D] border border-[#CBD3DC] dark:border-[#343A43] rounded-lg text-sm text-[#344454] dark:text-[#E5E7EB] placeholder:text-[#8B9BB4] dark:placeholder:text-[#6B7280] focus:outline-none focus:border-[#344454] dark:focus:border-[#2D9F78] focus:ring-2 focus:ring-[#2D9F78]/15 transition-colors"
                        />
                      </div>
                    </div>

                    {/* Optional Details Collapsible Toggle */}
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => setShowOptionalDetails(!showOptionalDetails)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475768] dark:text-[#9CA3AF] hover:text-[#344454] dark:hover:text-[#F3F4F6] transition-colors cursor-pointer"
                      >
                        {showOptionalDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        <span>{showOptionalDetails ? 'Hide' : 'Add'} Tax &amp; Location Details (Optional)</span>
                      </button>

                      {showOptionalDetails && (
                        <div className="mt-3 p-4 rounded-xl bg-[#ECEFF2] dark:bg-[#22262C] border border-[#CBD3DC] dark:border-[#343A43] space-y-3 animate-fade-in">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label htmlFor="signup-gstin" className="text-[11px] font-semibold text-[#344454] dark:text-[#E5E7EB] block">
                                GSTIN
                              </label>
                              <input
                                id="signup-gstin"
                                type="text"
                                {...register('gstin')}
                                disabled={isSubmitting}
                                placeholder="22AAAAA0000A1Z5"
                                className="w-full px-3 py-2 bg-white dark:bg-[#17191D] font-mono uppercase border border-[#CBD3DC] dark:border-[#343A43] rounded-lg text-xs text-[#344454] dark:text-[#E5E7EB] focus:outline-none focus:border-[#344454] dark:focus:border-[#2D9F78]"
                              />
                            </div>
                            <div className="space-y-1">
                              <label htmlFor="signup-pan" className="text-[11px] font-semibold text-[#344454] dark:text-[#E5E7EB] block">
                                PAN
                              </label>
                              <input
                                id="signup-pan"
                                type="text"
                                {...register('pan')}
                                disabled={isSubmitting}
                                placeholder="AAAAA0000A"
                                className="w-full px-3 py-2 bg-white dark:bg-[#17191D] font-mono uppercase border border-[#CBD3DC] dark:border-[#343A43] rounded-lg text-xs text-[#344454] dark:text-[#E5E7EB] focus:outline-none focus:border-[#344454] dark:focus:border-[#2D9F78]"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1">
                              <label htmlFor="signup-phone" className="text-[11px] font-semibold text-[#344454] dark:text-[#E5E7EB] block">
                                Phone
                              </label>
                              <input
                                id="signup-phone"
                                type="text"
                                {...register('phone')}
                                disabled={isSubmitting}
                                placeholder="10-15 digits"
                                aria-invalid={!!errors.phone}
                                className="w-full px-3 py-2 bg-white dark:bg-[#17191D] border border-[#CBD3DC] dark:border-[#343A43] rounded-lg text-xs text-[#344454] dark:text-[#E5E7EB] focus:outline-none focus:border-[#344454] dark:focus:border-[#2D9F78]"
                              />
                              {errors.phone && (
                                <p className="text-[10px] text-rose-600 dark:text-rose-400 font-medium">{errors.phone.message}</p>
                              )}
                            </div>
                            <div className="space-y-1">
                              <label htmlFor="signup-city" className="text-[11px] font-semibold text-[#344454] dark:text-[#E5E7EB] block">
                                City
                              </label>
                              <input
                                id="signup-city"
                                type="text"
                                {...register('city')}
                                disabled={isSubmitting}
                                placeholder="e.g. Mumbai"
                                className="w-full px-3 py-2 bg-white dark:bg-[#17191D] border border-[#CBD3DC] dark:border-[#343A43] rounded-lg text-xs text-[#344454] dark:text-[#E5E7EB] focus:outline-none focus:border-[#344454] dark:focus:border-[#2D9F78]"
                              />
                            </div>
                            <div className="space-y-1">
                              <label htmlFor="signup-state" className="text-[11px] font-semibold text-[#344454] dark:text-[#E5E7EB] block">
                                State
                              </label>
                              <input
                                id="signup-state"
                                type="text"
                                {...register('state')}
                                disabled={isSubmitting}
                                placeholder="e.g. Maharashtra"
                                className="w-full px-3 py-2 bg-white dark:bg-[#17191D] border border-[#CBD3DC] dark:border-[#343A43] rounded-lg text-xs text-[#344454] dark:text-[#E5E7EB] focus:outline-none focus:border-[#344454] dark:focus:border-[#2D9F78]"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Submit Action */}
                  <div className="pt-4 border-t border-[#CBD3DC] dark:border-[#2E343D] space-y-3">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#344454] hover:bg-[#283542] dark:bg-[#2D9F78] dark:hover:bg-[#268B68] text-white dark:text-[#0F1714] text-sm font-semibold disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          <span>Creating your workspace...</span>
                        </>
                      ) : (
                        <>
                          <span>
                            {isPaidPlan ? `Proceed to ${requestedPlan} Checkout (${billingCycle})` : 'Start 30-Day Free Trial'}
                          </span>
                          <ArrowRight size={16} />
                        </>
                      )}
                    </button>

                    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[#6D7E8F] dark:text-[#9CA3AF] pt-1">
                      <span className="flex items-center gap-1">
                        <ShieldCheck size={13} className="text-[#2D9F78] dark:text-[#34B68A]" /> Multi-tenant isolation
                      </span>
                      <span>&bull;</span>
                      <span>No credit card required</span>
                      <span>&bull;</span>
                      <span>Cancel anytime</span>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full border-t border-[#CBD3DC] dark:border-[#2E343D] bg-[#F6F8FA] dark:bg-[#1C1F24] py-4 text-center text-xs text-[#475768] dark:text-[#9CA3AF]">
        &copy; {new Date().getFullYear()} Nexmool ERP Platform. All rights reserved.
      </footer>

      <LandingSignInModal
        isOpen={signInModalOpen}
        onClose={() => setSignInModalOpen(false)}
      />
    </div>
  );
}

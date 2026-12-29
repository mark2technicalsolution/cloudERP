import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { KeyRound, Mail, Eye, EyeOff, ShieldAlert, ArrowRight } from 'lucide-react'

import { useAdminLoginMutation, useLazySsoGetMeQuery } from '../services/authApi'
import { setCredentials, selectIsAuthenticated, selectCurrentUser } from '../authSlice'
import { addAlert } from '../../notifications/notificationSlice'
import { extractRoleFromToken } from '../../../utils/rbac'
import { clearLegacyAuthCookies } from '../../../utils/cookieHelper'
import { clearSelectedCompany } from '../../company-management/companySlice'
import { useRoutePath } from "../../../hooks/useRoutePath";

const schema = yup.object().shape({
  username: yup.string().required('Username is required'),
  password: yup.string().required('Password is required'),
})

export default function AdminLogin() {
  const { buildPath } = useRoutePath();

  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)

  const isAuthenticated = useSelector(selectIsAuthenticated)
  const currentUser = useSelector(selectCurrentUser)

  const [adminLogin, { isLoading }] = useAdminLoginMutation()
  const [triggerSsoGetMe, { isLoading: isGetMeLoading }] = useLazySsoGetMeQuery()

  // Redirect already-authenticated users
  useEffect(() => {
    if (isAuthenticated && currentUser) {
      if (currentUser.role === 'super_admin') {
        navigate('/super-admin/dashboard', { replace: true })
      } else if (currentUser.companyCode || currentUser.companyId) {
        navigate(`/company/${currentUser.companyCode || currentUser.companyId}`, { replace: true })
      } else {
        navigate('/company-select', { replace: true })
      }
    }
  }, [isAuthenticated, currentUser, navigate])

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
  })

  const onSubmit = async (formData) => {
    try {
      // Backend expects { data: { username, password } } per SSOapi
      // authApi.js automatically wraps this in { data: credentials }
      const response = await adminLogin({
        username: formData.username,
        password: formData.password,
      }).unwrap();

      const accessToken = response?.accessToken || response?.access_token || response?.token || null;
      const refreshTokenValue = response?.refreshToken || response?.refresh_token || null;

      const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
      const secureAttr = isHttps ? '; Secure' : '';
      if (accessToken) {
        document.cookie = `ACCESS_TOKEN=${accessToken}; path=/; max-age=86400; SameSite=Lax${secureAttr}`;
        clearLegacyAuthCookies();
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('ACCESS_TOKEN', accessToken);
          try {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('access_token');
          } catch (_) { }
        }
      }
      if (refreshTokenValue) {
        document.cookie = `ACCESS_TOKEN_REFRESH=${refreshTokenValue}; path=/; max-age=604800; SameSite=Lax${secureAttr}`;
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('ACCESS_TOKEN_REFRESH', refreshTokenValue);
        }
      }

      // If mid-chain SSO
      if (response?.redirectUrl) {
        let finalRedirect = response.redirectUrl;
        if (finalRedirect.startsWith(window.location.origin)) {
          finalRedirect = finalRedirect.replace(window.location.origin, '');
        }
        finalRedirect = finalRedirect.replace(/^(\/erp)+/i, '') || '/';
        navigate(finalRedirect, { replace: true });
        return;
      }

      let finalUser = null;
      try {
        const meResult = await triggerSsoGetMe().unwrap();
        finalUser = meResult?.data || meResult;
      } catch (meErr) {
        // Fallback to credentials / response payload if /me query fails
      }

      if (!finalUser) {
        finalUser = response?.user || response?.data || { username: formData.username, email: formData.username, role: 'super_admin' };
      }

      const userRole = extractRoleFromToken(accessToken, finalUser) || finalUser.role || 'super_admin';
      const mappedPermissions = finalUser.permissions || (userRole === 'super_admin' ? ['all'] : ['dashboard']);

      const mergedUser = { ...finalUser, role: userRole };

      // Ensure no company is selected from previous logins
      dispatch(clearSelectedCompany());

      dispatch(setCredentials({
        user: mergedUser,
        permissions: mappedPermissions
      }));

      dispatch(addAlert({ type: 'success', message: `Welcome back, Super Admin!` }))
      navigate('/super-admin/dashboard', { replace: true });

    } catch (error) {
      console.error("API Admin Login failed.", error)
      dispatch(addAlert({ type: 'error', message: error?.data?.message || error.message || 'Login failed. Please check credentials.' }))
    }
  }

  const loading = isLoading || isGetMeLoading;

  return (
    <div className="bg-[#F6F8FA] dark:bg-[#1C1F24] border border-[#CBD3DC] dark:border-[#2E343D] shadow-sm rounded-2xl p-7 sm:p-9 w-full max-w-[420px] mx-auto animate-fade-in-up transition-colors duration-300">
      <div className="space-y-2 mb-7">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-400 text-[11px] font-semibold">
          <ShieldAlert size={13} />
          <span>Platform Administration</span>
        </span>
        <h2 className="text-2xl font-display font-bold text-[#344454] dark:text-[#F3F4F6] tracking-tight pt-1">
          Super Admin Sign In
        </h2>
        <p className="text-xs sm:text-sm text-[#475768] dark:text-[#9CA3AF] leading-relaxed">
          For Nexmool ERP platform administrators managing tenant organizations and subscriptions.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Username Field */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#344454] dark:text-[#E5E7EB] block">Username</label>
          <div className="relative group">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#6D7E8F] dark:text-[#9CA3AF] group-focus-within:text-[#2D9F78] dark:group-focus-within:text-[#34B68A] transition-colors pointer-events-none z-10">
              <Mail size={16} />
            </span>
            <input
              type="text"
              {...register('username')}
              placeholder="superadmin"
              className={`w-full pl-10 pr-4 py-2.5 bg-white dark:bg-[#17191D] border ${errors.username ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : 'border-[#CBD3DC] dark:border-[#343A43] focus:border-[#344454] dark:focus:border-[#2D9F78] focus:ring-[#2D9F78]/15'} rounded-lg text-sm text-[#344454] dark:text-[#E5E7EB] placeholder:text-[#8B9BB4] dark:placeholder:text-[#6B7280] focus:outline-none focus:ring-2 transition-colors`}
            />
          </div>
          {errors.username && <p className="text-[11px] text-rose-500 font-medium mt-1 animate-fade-in flex items-center gap-1.5"><ShieldAlert size={13} />{errors.username.message}</p>}
        </div>

        {/* Password Field */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#344454] dark:text-[#E5E7EB] block">Password</label>
          <div className="relative group">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#6D7E8F] dark:text-[#9CA3AF] group-focus-within:text-[#2D9F78] dark:group-focus-within:text-[#34B68A] transition-colors pointer-events-none z-10">
              <KeyRound size={16} />
            </span>
            <input
              type={showPassword ? 'text' : 'password'}
              {...register('password')}
              placeholder="Enter admin password"
              className={`w-full pl-10 pr-11 py-2.5 bg-white dark:bg-[#17191D] border ${errors.password ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : 'border-[#CBD3DC] dark:border-[#343A43] focus:border-[#344454] dark:focus:border-[#2D9F78] focus:ring-[#2D9F78]/15'} rounded-lg text-sm text-[#344454] dark:text-[#E5E7EB] placeholder:text-[#8B9BB4] dark:placeholder:text-[#6B7280] focus:outline-none focus:ring-2 transition-colors`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#6D7E8F] dark:text-[#9CA3AF] hover:text-[#344454] dark:hover:text-[#E5E7EB] transition-colors z-10 cursor-pointer"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && <p className="text-[11px] text-rose-500 font-medium mt-1 animate-fade-in flex items-center gap-1.5"><ShieldAlert size={13} />{errors.password.message}</p>}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full mt-5 flex justify-center items-center gap-2 px-4 h-11 bg-[#344454] hover:bg-[#283542] dark:bg-[#2D9F78] dark:hover:bg-[#268B68] text-white dark:text-[#0F1714] text-sm font-semibold rounded-lg transition-colors disabled:opacity-70 disabled:cursor-not-allowed group cursor-pointer"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white/40 dark:border-[#0F1714]/40 border-t-white dark:border-t-[#0F1714] rounded-full animate-spin"></div>
          ) : (
            <>
              <span>Sign In to Admin Console</span>
              <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
            </>
          )}
        </button>

        <div className="mt-5 pt-5 border-t border-[#CBD3DC] dark:border-[#2E343D] text-center">
          <Link to={buildPath('/')} className="text-xs font-medium text-[#475768] dark:text-[#9CA3AF] hover:text-[#344454] dark:hover:text-[#F3F4F6] transition-colors">
            &larr; Return to Nexmool ERP Home
          </Link>
        </div>
      </form>
    </div>
  )
}

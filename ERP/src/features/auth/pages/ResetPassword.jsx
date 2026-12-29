import React, { useState } from "react";
import { Link, useNavigate, useLocation, useSearchParams, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { KeyRound, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, AlertCircle } from "lucide-react";
import { useAppDispatch } from "../../../app/hooks";
import { addAlert } from "../../notifications/notificationSlice";
import { resetPassword } from '../../../api/sso/user';
import { useRoutePath } from "../../../hooks/useRoutePath";

const schema = yup.object().shape({
  password: yup
    .string()
    .min(8, "Password must be at least 8 characters")
    .matches(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@#$%^&+=])/,
      "Password must contain uppercase, lowercase, number, and special character (@#$%^&+=)"
    )
    .required("Password is required"),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref("password"), null], "Passwords must match")
    .required("Confirm Password is required"),
});

export default function ResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const { buildPath } = useRoutePath();
  const dispatch = useAppDispatch();
  const [showPassword, setShowPassword] = useState(false);
  const { token: paramToken } = useParams();
  const [searchParams] = useSearchParams();
  const token = (paramToken || searchParams.get("token") || "").trim();
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);

  const isSetPassword = location.pathname.includes("set-password");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
  });

  const onSubmit = async (data) => {
    setApiError(null);
    if (!token) {
      const msg = "Invalid or missing setup/reset token. Please open the link from your invitation or reset email.";
      setApiError(msg);
      dispatch(addAlert({ type: "error", message: msg }));
      return;
    }

    try {
      setLoading(true);
      const res = await resetPassword(token, data.password);
      dispatch(
        addAlert({
          type: "success",
          message: isSetPassword
            ? "Password created successfully! Please log in to your company portal."
            : "Password reset successfully! Log in with your new credentials.",
        }),
      );
      if (res?.companyCode) {
        navigate(`/c/${encodeURIComponent(res.companyCode)}/login`);
      } else {
        navigate(buildPath("/"));
      }
    } catch (error) {
      const msg = error?.response?.data?.message || "Failed to process password. The link might be expired or already used.";
      setApiError(msg);
      dispatch(
        addAlert({
          type: "error",
          message: msg,
        })
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#F6F8FA] dark:bg-[#1C1F24] border border-[#CBD3DC] dark:border-[#2E343D] shadow-sm rounded-2xl p-7 sm:p-9 w-full max-w-[420px] mx-auto animate-fade-in-up">
      <div className="space-y-2 mb-6">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#2D9F78]/10 border border-[#2D9F78]/25 text-[#2D9F78] dark:text-[#34B68A] mb-1">
          <ShieldCheck size={20} />
        </div>
        <h2 className="text-2xl font-display font-bold text-[#344454] dark:text-[#F3F4F6] tracking-tight">
          {isSetPassword ? "Activate Your Workspace Account" : "Set New Password"}
        </h2>
        <p className="text-xs sm:text-sm text-[#475768] dark:text-[#9CA3AF] leading-relaxed">
          {isSetPassword 
            ? "Create a strong password (at least 8 characters) to access your Nexmool ERP workspace." 
            : "Choose a new password for your Nexmool ERP account."}
        </p>
      </div>

      {(!token || apiError) && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 text-xs text-rose-700 dark:text-rose-300"
        >
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">
              {!token
                ? "Missing setup/reset token. Please open the full link from your email."
                : apiError}
            </p>
            <Link
              to={buildPath("/login")}
              className="inline-block text-[11px] font-semibold underline hover:no-underline"
            >
              Return to Login
            </Link>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* New Password */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#344454] dark:text-[#E5E7EB] block">
            New Password
          </label>
          <div className="relative group">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#6D7E8F] dark:text-[#9CA3AF] group-focus-within:text-[#2D9F78] dark:group-focus-within:text-[#34B68A] transition-colors pointer-events-none z-10">
              <Lock size={16} />
            </span>
            <input
              type={showPassword ? "text" : "password"}
              {...register("password")}
              placeholder="At least 8 characters"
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
          {errors.password && (
            <p className="text-[11px] text-rose-500 font-medium mt-1 animate-fade-in">
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Confirm Password */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#344454] dark:text-[#E5E7EB] block">
            Confirm Password
          </label>
          <div className="relative group">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#6D7E8F] dark:text-[#9CA3AF] group-focus-within:text-[#2D9F78] dark:group-focus-within:text-[#34B68A] transition-colors pointer-events-none z-10">
              <KeyRound size={16} />
            </span>
            <input
              type={showPassword ? "text" : "password"}
              {...register("confirmPassword")}
              placeholder="Re-enter your password"
              className={`w-full pl-10 pr-4 py-2.5 bg-white dark:bg-[#17191D] border ${errors.confirmPassword ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : 'border-[#CBD3DC] dark:border-[#343A43] focus:border-[#344454] dark:focus:border-[#2D9F78] focus:ring-[#2D9F78]/15'} rounded-lg text-sm text-[#344454] dark:text-[#E5E7EB] placeholder:text-[#8B9BB4] dark:placeholder:text-[#6B7280] focus:outline-none focus:ring-2 transition-colors`}
            />
          </div>
          {errors.confirmPassword && (
            <p className="text-[11px] text-rose-500 font-medium mt-1 animate-fade-in">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || !token}
          className="w-full mt-5 flex justify-center items-center gap-2 px-4 h-11 bg-[#344454] hover:bg-[#283542] dark:bg-[#2D9F78] dark:hover:bg-[#268B68] text-white dark:text-[#0F1714] text-sm font-semibold rounded-lg transition-colors disabled:opacity-70 disabled:cursor-not-allowed group cursor-pointer"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white/40 dark:border-[#0F1714]/40 border-t-white dark:border-t-[#0F1714] rounded-full animate-spin"></div>
          ) : (
            <>
              <span>{isSetPassword ? "Set Password & Continue" : "Reset Password"}</span>
              <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}

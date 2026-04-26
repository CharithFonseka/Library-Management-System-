import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.jsx";
import AuthLayout from "../components/AuthLayout.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";

const emailRe = /^[\w.+-]+@[\w-]+\.[\w-.]+$/;

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(user.role === "admin" ? "/admin" : "/books", { replace: true });
    }
  }, [user, navigate]);

  if (user) {
    return <LoadingSpinner size="full" message="Loading…" />;
  }

  const validate = () => {
    const e = {};
    if (!email.trim()) e.email = "Email is required";
    else if (!emailRe.test(email.trim())) e.email = "Enter a valid email";
    if (!password) e.password = "Password is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const data = await login(email.trim(), password);
      toast.success("Welcome back!");
      navigate(data.user.role === "admin" ? "/admin" : "/books", { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || "Login failed";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to browse the catalog, manage your loans, and more."
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div>
          <label className="label-text" htmlFor="login-email">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            className="input-field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={errors.email ? "true" : "false"}
            aria-describedby={errors.email ? "login-email-error" : undefined}
          />
          {errors.email && (
            <p id="login-email-error" className="mt-1.5 text-xs text-rose-600" role="alert">
              {errors.email}
            </p>
          )}
        </div>
        <div>
          <label className="label-text" htmlFor="login-password">
            Password
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={errors.password ? "true" : "false"}
            aria-describedby={errors.password ? "login-password-error" : undefined}
          />
          {errors.password && (
            <p id="login-password-error" className="mt-1.5 text-xs text-rose-600" role="alert">
              {errors.password}
            </p>
          )}
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full min-h-[44px]">
          {loading ? (
            <span className="inline-flex items-center justify-center gap-2">
              <span aria-hidden>
                <LoadingSpinner size="sm" />
              </span>
              Signing in…
            </span>
          ) : (
            "Sign in"
          )}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">
        New here?{" "}
        <Link to="/register" className="link-on-light">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.jsx";
import AuthLayout from "../components/AuthLayout.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";

const emailRe = /^[\w.+-]+@[\w-]+\.[\w-.]+$/;

export default function Register() {
  const { user, register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate("/books", { replace: true });
  }, [user, navigate]);

  if (user) {
    return <LoadingSpinner size="full" message="Redirecting…" />;
  }

  const validate = () => {
    const e = {};
    if (!name.trim()) e.name = "Name is required";
    else if (name.trim().length < 2 || name.trim().length > 50)
      e.name = "Name must be 2–50 characters";
    if (!email.trim()) e.email = "Email is required";
    else if (!emailRe.test(email.trim())) e.email = "Enter a valid email";
    if (!password) e.password = "Password is required";
    else if (password.length < 6) e.password = "Minimum 6 characters";
    if (password !== confirm) e.confirm = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await registerUser(name.trim(), email.trim(), password);
      toast.success("Account created. Welcome to the library.");
      navigate("/books", { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || "Registration failed";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Sign up with your name and email to borrow books and follow your requests."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label className="label-text" htmlFor="reg-name">
            Name
          </label>
          <input
            id="reg-name"
            className="input-field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            aria-invalid={errors.name ? "true" : "false"}
            aria-describedby={errors.name ? "reg-name-error" : undefined}
          />
          {errors.name && (
            <p id="reg-name-error" className="mt-1.5 text-xs text-rose-600" role="alert">
              {errors.name}
            </p>
          )}
        </div>
        <div>
          <label className="label-text" htmlFor="reg-email">
            Email
          </label>
          <input
            id="reg-email"
            type="email"
            className="input-field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            aria-invalid={errors.email ? "true" : "false"}
            aria-describedby={errors.email ? "reg-email-error" : undefined}
          />
          {errors.email && (
            <p id="reg-email-error" className="mt-1.5 text-xs text-rose-600" role="alert">
              {errors.email}
            </p>
          )}
        </div>
        <div>
          <label className="label-text" htmlFor="reg-password">
            Password
          </label>
          <input
            id="reg-password"
            type="password"
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            aria-invalid={errors.password ? "true" : "false"}
            aria-describedby={errors.password ? "reg-password-error" : undefined}
          />
          {errors.password && (
            <p id="reg-password-error" className="mt-1.5 text-xs text-rose-600" role="alert">
              {errors.password}
            </p>
          )}
        </div>
        <div>
          <label className="label-text" htmlFor="reg-confirm">
            Confirm password
          </label>
          <input
            id="reg-confirm"
            type="password"
            className="input-field"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            aria-invalid={errors.confirm ? "true" : "false"}
            aria-describedby={errors.confirm ? "reg-confirm-error" : undefined}
          />
          {errors.confirm && (
            <p id="reg-confirm-error" className="mt-1.5 text-xs text-rose-600" role="alert">
              {errors.confirm}
            </p>
          )}
        </div>
        <button type="submit" disabled={loading} className="btn-primary mt-2 w-full min-h-[44px]">
          {loading ? (
            <span className="inline-flex items-center justify-center gap-2">
              <span aria-hidden>
                <LoadingSpinner size="sm" />
              </span>
              Creating account…
            </span>
          ) : (
            "Create account"
          )}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account? <Link to="/login" className="link-on-light">Sign in</Link>
      </p>
    </AuthLayout>
  );
}

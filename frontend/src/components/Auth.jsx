import React, { useState, useContext } from "react";
import { AppContext } from "../context/AppContext";

export const Auth = () => {
  const { login, register } = useContext(AppContext);
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const userVal = username.trim();
    const passVal = password.trim();
    const nameVal = fullName.trim();

    if (!userVal || !passVal || (!isLogin && !nameVal)) {
      setError("Please fill in all fields.");
      setLoading(false);
      return;
    }

    if (passVal.length < 4) {
      setError("Password must be at least 4 characters.");
      setLoading(false);
      return;
    }

    try {
      let result;
      if (isLogin) {
        result = await login(userVal, passVal);
      } else {
        result = await register(userVal, passVal, nameVal);
      }

      if (!result.success) {
        setError(result.message || "An error occurred.");
      }
    } catch (err) {
      setError("Could not establish connection with server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card glass-panel">
        <div className="auth-header">
          <div className="logo-container">
            <div className="logo-icon">TN</div>
            <div className="logo-text">TaskNexus</div>
          </div>
          <h2>{isLogin ? "Welcome Back" : "Create Account"}</h2>
          <p>
            {isLogin
              ? "Access your cooperative workspace"
              : "Register to coordinate tasks in real-time"}
          </p>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="form-group">
              <label htmlFor="fullName">Full Name</label>
              <input
                id="fullName"
                type="text"
                className="input-field"
                placeholder="John Doe"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={loading}
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              className="input-field"
              placeholder="johndoe"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              autoComplete="username"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="input-field"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              autoComplete="current-password"
            />
          </div>

          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? "Processing..." : isLogin ? "Sign In" : "Register"}
          </button>
        </form>

        <div className="auth-footer">
          {isLogin ? (
            <>
              Don't have an account?{" "}
              <span onClick={() => { setIsLogin(false); setError(""); }}>
                Sign Up
              </span>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <span onClick={() => { setIsLogin(true); setError(""); }}>
                Sign In
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

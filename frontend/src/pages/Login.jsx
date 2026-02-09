import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

const Login = ({ setIsAuthenticated, setUser }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!email || !password) {
      setError("Please fill in all fields");
      setLoading(false);
      return;
    }

    try {
      const res = await axios.post(
        "https://chatgpt-clone-backend-apwa.onrender.com/api/auth/login",
        { email, password },
        { withCredentials: true },
      );

      setUser(res?.data?.user?._id);
      setIsAuthenticated(true);
      navigate("/chat");
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`min-h-screen flex ${darkMode ? "bg-gray-900" : "bg-white"}`}
    >
      {/* Left Side - Brand */}
      <div
        className={`hidden lg:flex lg:w-1/2 flex-col justify-center items-center ${
          darkMode
            ? "bg-linear-to-br from-gray-900 to-gray-800"
            : "bg-linear-to-br from-gray-100 to-gray-200"
        }`}
      >
        <div className="text-center px-8">
          <div
            className={`text-6xl mb-6 ${darkMode ? "text-emerald-500" : "text-emerald-600"}`}
          >
            💭
          </div>
          <h1
            className={`text-4xl font-bold mb-4 ${darkMode ? "text-white" : "text-black"}`}
          >
            Chat Assistant
          </h1>
          <p
            className={`text-lg ${darkMode ? "text-gray-400" : "text-gray-600"}`}
          >
            Your intelligent conversation partner
          </p>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div
        className={`w-full lg:w-1/2 flex flex-col justify-center items-center px-6 py-8 sm:px-12 ${
          darkMode ? "bg-gray-900" : "bg-white"
        }`}
      >
        {/* Theme Toggle */}
        <button
          onClick={() => setDarkMode(!darkMode)}
          className={`absolute right-5 top-5 mb-8 px-3 py-2.5 rounded-full text-sm font-medium transition ${
            darkMode
              ? "bg-gray-800 hover:bg-gray-700 text-white"
              : "bg-gray-200 hover:bg-gray-300 text-black"
          }`}
        >
          {darkMode ? "☀️" : "🌙"}
        </button>

        <div className="w-full max-w-md">
          <div className="mb-8">
            <h2
              className={`text-3xl font-bold mb-2 ${darkMode ? "text-white" : "text-black"}`}
            >
              Welcome Back
            </h2>
            <p className={`${darkMode ? "text-gray-400" : "text-gray-600"}`}>
              Sign in to your account to continue
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {/* Error Message */}
            {error && (
              <div
                className={`p-3 rounded-lg text-sm border ${
                  darkMode
                    ? "bg-red-900/20 text-red-400 border-red-700/50"
                    : "bg-red-100 text-red-700 border-red-300"
                }`}
              >
                {error}
              </div>
            )}

            {/* Email Field */}
            <div>
              <label
                className={`block text-sm font-medium mb-2 ${darkMode ? "text-white" : "text-black"}`}
              >
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={`w-full px-4 py-2 rounded-lg border transition focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                  darkMode
                    ? "bg-gray-800 border-gray-700 text-white placeholder-gray-500"
                    : "bg-gray-100 border-gray-300 text-black placeholder-gray-400"
                }`}
              />
            </div>

            {/* Password Field */}
            <div>
              <label
                className={`block text-sm font-medium mb-2 ${darkMode ? "text-white" : "text-black"}`}
              >
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full px-4 py-2 rounded-lg border transition focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                    darkMode
                      ? "bg-gray-800 border-gray-700 text-white placeholder-gray-500"
                      : "bg-gray-100 border-gray-300 text-black placeholder-gray-400"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`absolute right-3 top-1/2 transform -translate-y-1/2 text-lg ${
                    darkMode
                      ? "text-gray-400 hover:text-gray-300"
                      : "text-gray-600 hover:text-gray-700"
                  }`}
                >
                  {showPassword ? "👁️" : "👁️‍🗨️"}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between text-sm">
              <label
                className={`flex items-center ${darkMode ? "text-gray-400" : "text-gray-600"}`}
              >
                <input type="checkbox" className="mr-2 w-4 h-4 rounded" />
                Remember me
              </label>
              <a
                href="#"
                className={`transition ${
                  darkMode
                    ? "text-emerald-500 hover:text-emerald-400"
                    : "text-emerald-600 hover:text-emerald-700"
                }`}
              >
                Forgot password?
              </a>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-2 rounded-lg font-semibold transition ${
                loading
                  ? "opacity-50 cursor-not-allowed bg-emerald-600"
                  : "bg-emerald-600 hover:bg-emerald-700 active:scale-95"
              } text-white`}
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          {/* Sign Up Link */}
          <div
            className={`mt-6 text-center text-sm ${darkMode ? "text-gray-400" : "text-gray-600"}`}
          >
            Don't have an account?{" "}
            <Link
              to="/register"
              className={`font-semibold transition ${
                darkMode
                  ? "text-emerald-500 hover:text-emerald-400"
                  : "text-emerald-600 hover:text-emerald-700"
              }`}
            >
              Sign up
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;

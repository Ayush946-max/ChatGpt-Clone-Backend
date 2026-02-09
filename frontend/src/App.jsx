import { useState, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ChatApp from "./ChatApp";
import axios from "axios";

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState("");

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await axios.get(
          "https://chatgpt-clone-backend-apwa.onrender.com/api/auth/current-user",
          { withCredentials: true },
        );

        setUser(res.data.user._id);
        setIsAuthenticated(true);
      } catch (error) {
        setIsAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const handleLogout = async () => {
    setIsAuthenticated(false); 
    setUser("");

    try {
      await axios.post(
        "https://chatgpt-clone-backend-apwa.onrender.com/api/auth/logout",
        { user },
        { withCredentials: true },
      );
    } catch (err) {
      console.error("Logout failed", err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-stone-900">
        <div className="text-center">
          <div className="text-4xl mb-4 text-emerald-500">💭</div>
          <p className="text-white">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          isAuthenticated ? (
            <Navigate to="/chat" />
          ) : (
            <Login setIsAuthenticated={setIsAuthenticated} setUser={setUser} />
          )
        }
      />
      <Route
        path="/register"
        element={isAuthenticated ? <Navigate to="/chat" /> : <Register />}
      />
      <Route
        path="/chat"
        element={
          isAuthenticated ? (
            <ChatApp onLogout={handleLogout} />
          ) : (
            <Navigate to="/login" />
          )
        }
      />
      <Route
        path="/"
        element={<Navigate to={isAuthenticated ? "/chat" : "/login"} />}
      />
    </Routes>
  );
}

export default App;

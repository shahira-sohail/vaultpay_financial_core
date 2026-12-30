import { useEffect, useState } from "react";
import { AuthContext } from "./AuthContextValue";
import api from "../services/api";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(
    () => Boolean(sessionStorage.getItem("vaultpay_token"))
  );

  useEffect(() => {
    const token = sessionStorage.getItem("vaultpay_token");

    if (!token) return;

    let active = true;

    api.get("/auth/me")
      .then(({ data }) => {
        if (active) setUser(data.data);
      })
      .catch(() => {
        if (active) {
          sessionStorage.removeItem("vaultpay_token");
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", {
      email,
      password,
    });

    sessionStorage.setItem("vaultpay_token", data.data.accessToken);
    setUser(data.data.user);

    return data.data.user;
  };

  const logout = () => {
    sessionStorage.removeItem("vaultpay_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
import React, { useState } from "react";
import { Lock, LogIn, ShieldCheck, User } from "lucide-react";
import {
  convexApi,
  convexClient,
  isConvexConfigured,
} from "../lib/convexClient";

export interface AdminSession {
  token: string;
  username: string;
  displayName: string;
}

interface LoginPageProps {
  onLoginSuccess: (session: AdminSession) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isConvexConfigured && convexClient) {
        const res = (await convexClient.mutation(convexApi.auth.loginAdmin, {
          username,
          password,
        })) as AdminSession;
        localStorage.setItem("bd_admin_token", res.token);
        onLoginSuccess(res);
      } else {
        if (
          username.trim().toLowerCase() === "admin" &&
          password === "Bajrang@2026"
        ) {
          const localSession: AdminSession = {
            token: "local-admin-session",
            username: "admin",
            displayName: "Khand Admin",
          };
          localStorage.setItem("bd_admin_token", localSession.token);
          onLoginSuccess(localSession);
        } else {
          throw new Error("Invalid username or password.");
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Login failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto mt-10 max-w-md px-4">
      <div className="overflow-hidden rounded-2xl border border-stone-300 bg-white shadow-xl">
        <div className="bg-gradient-to-r from-[#c81e1e] to-[#991b1b] px-6 py-5 text-center text-white">
          <img
            src="/logo.jpeg"
            alt="Bajrang Dal Logo"
            className="mx-auto h-16 w-16 rounded-full bg-white p-1 object-contain shadow"
          />
          <h2 className="mt-2.5 text-lg font-extrabold tracking-wide">
            बजरंग दल — कार्यालय लॉगिन
          </h2>
          <p className="text-xs text-orange-100">
            Admin Login to View &amp; Edit Saved Form Records
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-stone-700">
              Username / यूज़रनेम
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg border border-stone-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#c81e1e] focus:ring-2 focus:ring-red-100"
                placeholder="admin"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-stone-700">
              Password / पासवर्ड
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-stone-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#c81e1e] focus:ring-2 focus:ring-red-100"
                placeholder="Enter password"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#c81e1e] py-2.5 text-sm font-bold text-white hover:bg-[#b91c1c] disabled:opacity-50 cursor-pointer"
          >
            <LogIn className="h-4 w-4" />
            <span>{loading ? "Signing in..." : "Login to Dashboard"}</span>
          </button>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
            <div className="flex items-center gap-1.5 font-bold">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-700" />
              <span>Default Admin Credentials (First Login)</span>
            </div>
            <div className="mt-0.5 text-amber-800">
              Username: <code className="font-bold">admin</code> &bull; Password:{" "}
              <code className="font-bold">Bajrang@2026</code>
              <br />
              You can change the password anytime inside the Dashboard.
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

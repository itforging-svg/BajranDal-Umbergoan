import React, { useCallback, useEffect, useState } from "react";
import {
  Edit3,
  KeyRound,
  LogOut,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import {
  convexApi,
  convexClient,
  isConvexConfigured,
} from "../lib/convexClient";
import { AdminSession } from "./LoginPage";

export interface SavedMemberInfoRecord {
  _id: string;
  districtUnit: string;
  name: string;
  photoUrl: string | null;
  currentAddressLine1: string;
  currentAddressLine2: string;
  currentCity: string;
  currentDistrict: string;
  currentState: string;
  currentPincode: string;
  permanentCity: string;
  permanentDistrict: string;
  permanentState: string;
  permanentPincode: string;
  mobile1: string;
  mobile2: string;
  email: string;
  birthDate: string;
  age: string;
  gender: string;
  bloodGroup: string;
  maritalStatus: string;
  religion: string;
  aadhaarNo: string;
  qualification: string;
  profession: string;
  workAddress: string;
  vhpTenure: string;
  vhpPosition: string;
  vhpArea: string;
  vhpTraining: string;
  reference: string;
  otherInfo: string;
  createdAt: number;
  updatedAt?: number;
}

export interface SavedMembershipAppRecord {
  _id: string;
  applicationId: string;
  applicationDate: string;
  membershipType: string;
  khandUnit: string;
  fullName: string;
  birthDate: string;
  age: string;
  gender: "" | "Male" | "Female" | "Other";
  bloodGroup: string;
  maritalStatus: "" | "Unmarried" | "Married";
  religion: string;
  language: string;
  photoUrl: string | null;
  mobileNumber: string;
  whatsappNumber: string;
  email: string;
  currentAddress: string;
  permanentAddress: string;
  qualification: string;
  profession: string;
  designationWorkPlace: string;
  officeAddress: string;
  aadhaarNumber: string;
  aadhaarFrontUrl: string | null;
  aadhaarBackUrl: string | null;
  otherIdUrl: string | null;
  referenceName: string;
  referenceMobile: string;
  declarationDate: string;
  membershipStatus: "" | "Approved" | "Rejected" | "Pending";
  membershipId: string;
  verifiedBy: string;
  remarks: string;
  createdAt: number;
  updatedAt?: number;
}

interface DashboardProps {
  session: AdminSession;
  onLogout: () => void;
  onEditForm1: (record: SavedMemberInfoRecord) => void;
  onEditForm2: (record: SavedMembershipAppRecord) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  session,
  onLogout,
  onEditForm1,
  onEditForm2,
}) => {
  const [form1List, setForm1List] = useState<SavedMemberInfoRecord[]>([]);
  const [form2List, setForm2List] = useState<SavedMembershipAppRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"all" | "form1" | "form2">("all");

  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [currPw, setCurrPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (isConvexConfigured && convexClient) {
        const [f1, f2] = await Promise.all([
          convexClient.query(convexApi.submissions.listMemberInfoForms, {
            token: session.token,
          }),
          convexClient.query(convexApi.submissions.listMembershipApplications, {
            token: session.token,
          }),
        ]);
        setForm1List(f1 as SavedMemberInfoRecord[]);
        setForm2List(f2 as SavedMembershipAppRecord[]);
      } else {
        const local1 = JSON.parse(
          localStorage.getItem("bd_member_info_forms") || "[]",
        );
        const local2 = JSON.parse(
          localStorage.getItem("bd_membership_apps") || "[]",
        );
        setForm1List(local1);
        setForm2List(local2);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load records.";
      if (
        msg.toLowerCase().includes("session expired") ||
        msg.toLowerCase().includes("unauthorized")
      ) {
        onLogout();
        return;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [session.token, onLogout]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const handleDeleteForm1 = async (id: string, name: string) => {
    if (!window.confirm(`Delete Form 1 record for "${name}"?`)) return;
    try {
      if (isConvexConfigured && convexClient) {
        await convexClient.mutation(
          convexApi.submissions.deleteMemberInfoForm,
          { token: session.token, id },
        );
      }
      setForm1List((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const handleDeleteForm2 = async (id: string, name: string) => {
    if (!window.confirm(`Delete Form 2 record for "${name}"?`)) return;
    try {
      if (isConvexConfigured && convexClient) {
        await convexClient.mutation(
          convexApi.submissions.deleteMembershipApplication,
          { token: session.token, id },
        );
      }
      setForm2List((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (!convexClient) return;
    try {
      const res = (await convexClient.mutation(
        convexApi.auth.changeAdminPassword,
        {
          token: session.token,
          currentPassword: currPw,
          newPassword: newPw,
        },
      )) as { ok: boolean; error?: string };

      if (!res.ok) {
        setPwMsg(res.error || "Current password is incorrect.");
        return;
      }

      setPwMsg("Password updated successfully!");
      setCurrPw("");
      setNewPw("");
      setTimeout(() => setPwModalOpen(false), 1200);
    } catch (err) {
      setPwMsg(err instanceof Error ? err.message : "Failed to update.");
    }
  };

  const q = search.trim().toLowerCase();
  const filtered1 = form1List.filter((r) => {
    if (!q) return true;
    return [r.name, r.mobile1, r.mobile2, r.currentCity, r.currentDistrict]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  const filtered2 = form2List.filter((r) => {
    if (!q) return true;
    return [
      r.fullName,
      r.mobileNumber,
      r.whatsappNumber,
      r.applicationId,
      r.membershipId,
      r.khandUnit,
    ]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  const approvedCount = form2List.filter(
    (r) => r.membershipStatus === "Approved",
  ).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      {/* Dashboard Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-300 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-[#c81e1e]">
            <UserCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-stone-900">
              Saved Forms Dashboard ({session.displayName})
            </h2>
            <p className="text-xs text-stone-500">
              View, edit, print A4 PDF, or manage all submitted records
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadRecords}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-100 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          {isConvexConfigured && (
            <button
              type="button"
              onClick={() => {
                setPwMsg(null);
                setPwModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-100 cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Change Password
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-stone-800 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-stone-300 bg-white p-4 shadow-sm">
          <div className="text-xs font-bold text-stone-500">
            Form 1 (परिचय प्रपत्र)
          </div>
          <div className="mt-1 text-2xl font-extrabold text-stone-900">
            {form1List.length}
          </div>
        </div>
        <div className="rounded-xl border border-stone-300 bg-white p-4 shadow-sm">
          <div className="text-xs font-bold text-stone-500">
            Form 2 (सदस्यता आवेदन)
          </div>
          <div className="mt-1 text-2xl font-extrabold text-[#c81e1e]">
            {form2List.length}
          </div>
        </div>
        <div className="rounded-xl border border-stone-300 bg-white p-4 shadow-sm">
          <div className="text-xs font-bold text-stone-500">
            Approved Memberships
          </div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-700">
            {approvedCount}
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl border border-stone-300 bg-white p-1">
          {(
            [
              ["all", `All (${form1List.length + form2List.length})`],
              ["form1", `Form 1 (${form1List.length})`],
              ["form2", `Form 2 (${form2List.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                tab === key
                  ? "bg-stone-900 text-white"
                  : "text-stone-700 hover:bg-stone-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, mobile, ID, city..."
            className="w-full rounded-xl border border-stone-300 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-stone-500"
          />
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Records List */}
      <div className="mt-4 space-y-6">
        {(tab === "all" || tab === "form1") && (
          <section className="rounded-2xl border border-stone-300 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-stone-200 bg-stone-50 px-4 py-2.5 text-xs font-extrabold text-stone-800">
              Form 1 — सदस्य - कार्यकर्ता परिचय प्रपत्र ({filtered1.length})
            </div>
            {filtered1.length === 0 ? (
              <div className="p-6 text-center text-xs text-stone-500">
                {loading ? "Loading..." : "No Form 1 records found."}
              </div>
            ) : (
              <div className="divide-y divide-stone-200">
                {filtered1.map((rec) => (
                  <div
                    key={rec._id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-stone-50"
                  >
                    <div className="flex items-center gap-3">
                      {rec.photoUrl ? (
                        <img
                          src={rec.photoUrl}
                          alt={rec.name}
                          className="h-12 w-10 rounded border border-stone-300 object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-10 items-center justify-center rounded border border-dashed border-stone-300 bg-stone-100 text-[10px] text-stone-400">
                          No Photo
                        </div>
                      )}
                      <div>
                        <div className="text-sm font-bold text-stone-900">
                          {rec.name || "(Unnamed)"}
                        </div>
                        <div className="text-xs text-stone-600">
                          Mobile: {rec.mobile1 || "-"} &bull;{" "}
                          {rec.currentCity || rec.currentDistrict || "No City"}
                        </div>
                        <div className="text-[11px] text-stone-400">
                          Saved:{" "}
                          {new Date(rec.createdAt).toLocaleString("en-IN")}
                          {rec.updatedAt
                            ? ` • Edited: ${new Date(rec.updatedAt).toLocaleString("en-IN")}`
                            : ""}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEditForm1(rec)}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit / Print PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteForm1(rec._id, rec.name)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {(tab === "all" || tab === "form2") && (
          <section className="rounded-2xl border border-stone-300 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-stone-200 bg-red-50 px-4 py-2.5 text-xs font-extrabold text-[#991b1b]">
              Form 2 — सदस्यता आवेदन पत्र ({filtered2.length})
            </div>
            {filtered2.length === 0 ? (
              <div className="p-6 text-center text-xs text-stone-500">
                {loading ? "Loading..." : "No Form 2 records found."}
              </div>
            ) : (
              <div className="divide-y divide-stone-200">
                {filtered2.map((rec) => (
                  <div
                    key={rec._id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-stone-50"
                  >
                    <div className="flex items-center gap-3">
                      {rec.photoUrl ? (
                        <img
                          src={rec.photoUrl}
                          alt={rec.fullName}
                          className="h-12 w-10 rounded border border-stone-300 object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-10 items-center justify-center rounded border border-dashed border-stone-300 bg-stone-100 text-[10px] text-stone-400">
                          No Photo
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-stone-900">
                            {rec.fullName || "(Unnamed)"}
                          </span>
                          {rec.membershipStatus && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                rec.membershipStatus === "Approved"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : rec.membershipStatus === "Rejected"
                                    ? "bg-red-100 text-red-800"
                                    : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {rec.membershipStatus}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-stone-600">
                          App ID: {rec.applicationId || "-"} &bull; Mobile:{" "}
                          {rec.mobileNumber || "-"} &bull; {rec.khandUnit}
                        </div>
                        <div className="text-[11px] text-stone-400">
                          Saved:{" "}
                          {new Date(rec.createdAt).toLocaleString("en-IN")}
                          {rec.updatedAt
                            ? ` • Edited: ${new Date(rec.updatedAt).toLocaleString("en-IN")}`
                            : ""}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEditForm2(rec)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#c81e1e] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#b91c1c] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit / Print PDF
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteForm2(rec._id, rec.fullName)
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Change Password Modal */}
      {pwModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
              <h3 className="text-sm font-extrabold text-stone-900">
                Change Admin Password
              </h3>
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                className="rounded p-1 text-stone-500 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
              {pwMsg && (
                <div className="rounded bg-amber-50 p-2 text-xs font-medium text-amber-900">
                  {pwMsg}
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currPw}
                  onChange={(e) => setCurrPw(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">
                  New Password (min 6 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-stone-900 py-2 text-xs font-bold text-white hover:bg-stone-800 cursor-pointer"
              >
                Update Password
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

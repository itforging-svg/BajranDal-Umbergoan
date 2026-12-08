import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileText,
  LayoutDashboard,
  Printer,
  RotateCcw,
  Save,
  Send,
  X,
} from "lucide-react";
import {
  INITIAL_MEMBER_INFO_DATA,
  MemberInfoFormA4,
  MemberInfoFormData,
} from "./components/MemberInfoFormA4";
import {
  INITIAL_MEMBERSHIP_APP_DATA,
  MembershipAppFormA4,
  MembershipAppFormData,
} from "./components/MembershipAppFormA4";
import { AdminSession, LoginPage } from "./components/LoginPage";
import {
  Dashboard,
  SavedMemberInfoRecord,
  SavedMembershipAppRecord,
} from "./components/Dashboard";
import {
  convexApi,
  convexClient,
  isConvexConfigured,
  uploadDataUrlToConvex,
} from "./lib/convexClient";
import { downloadElementAsA4Pdf } from "./lib/pdfExport";

type ActiveView = "member-info" | "membership-app" | "dashboard";
const INACTIVITY_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

function isValidMobile(val: string): boolean {
  return val.replace(/\D/g, "").length >= 10;
}

function isValidEmail(val: string): boolean {
  if (!val.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
}

function isValidAadhaar(val: string): boolean {
  const digits = val.replace(/\D/g, "");
  if (!digits) return true;
  return digits.length === 12;
}

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>("member-info");
  const [memberInfo, setMemberInfo] = useState<MemberInfoFormData>(
    INITIAL_MEMBER_INFO_DATA,
  );
  const [membershipApp, setMembershipApp] = useState<MembershipAppFormData>(
    INITIAL_MEMBERSHIP_APP_DATA,
  );

  // Saved/Edit record IDs (when Admin is editing or just submitted)
  const [editingForm1Id, setEditingForm1Id] = useState<string | null>(null);
  const [editingForm2Id, setEditingForm2Id] = useState<string | null>(null);

  // Non-admin submission confirmation flags
  const [submittedForm1, setSubmittedForm1] = useState(false);
  const [submittedForm2, setSubmittedForm2] = useState(false);

  // Admin auth session
  const [session, setSession] = useState<AdminSession | null>(null);

  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "info" | "error";
    text: string;
  } | null>(null);
  const [previewScale, setPreviewScale] = useState(1);

  const sheetRef = useRef<HTMLDivElement | null>(null);

  // Restore saved admin session token on mount
  useEffect(() => {
    const token = localStorage.getItem("bd_admin_token");
    if (!token) return;

    const lastActiveRaw = localStorage.getItem("bd_last_activity");
    if (
      lastActiveRaw &&
      Date.now() - Number(lastActiveRaw) > INACTIVITY_TIMEOUT_MS
    ) {
      localStorage.removeItem("bd_admin_token");
      localStorage.removeItem("bd_last_activity");
      return;
    }

    if (isConvexConfigured && convexClient) {
      convexClient
        .query(convexApi.auth.verifySession, { token })
        .then((res) => {
          if (res) {
            localStorage.setItem("bd_last_activity", String(Date.now()));
            setSession({
              token,
              username: res.username,
              displayName: res.displayName,
            });
          } else {
            localStorage.removeItem("bd_admin_token");
            localStorage.removeItem("bd_last_activity");
          }
        })
        .catch(() => {
          localStorage.removeItem("bd_admin_token");
          localStorage.removeItem("bd_last_activity");
        });
    } else if (token === "local-admin-session") {
      localStorage.setItem("bd_last_activity", String(Date.now()));
      setSession({
        token,
        username: "admin",
        displayName: "Khand Admin",
      });
    }
  }, []);

  // Auto-logout after 5 minutes of inactivity
  useEffect(() => {
    if (!session) return;

    let lastActivity = Date.now();
    let lastServerTouch = Date.now();
    localStorage.setItem("bd_last_activity", String(lastActivity));

    const recordActivity = () => {
      const now = Date.now();
      lastActivity = now;
      localStorage.setItem("bd_last_activity", String(now));

      if (
        now - lastServerTouch > 60_000 &&
        isConvexConfigured &&
        convexClient
      ) {
        lastServerTouch = now;
        convexClient
          .mutation(convexApi.auth.touchSession, { token: session.token })
          .catch(() => {});
      }
    };

    const events = [
      "mousemove",
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
      "click",
    ] as const;
    events.forEach((evt) =>
      window.addEventListener(evt, recordActivity, { passive: true }),
    );

    const interval = window.setInterval(() => {
      if (Date.now() - lastActivity >= INACTIVITY_TIMEOUT_MS) {
        const token = session.token;
        localStorage.removeItem("bd_admin_token");
        localStorage.removeItem("bd_last_activity");
        setSession(null);
        if (token && isConvexConfigured && convexClient) {
          convexClient
            .mutation(convexApi.auth.logoutAdmin, { token })
            .catch(() => {});
        }
        showStatus(
          "info",
          "Auto-logged out after 5 minutes of inactivity. Please log in again.",
        );
      }
    }, 10_000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, recordActivity));
      window.clearInterval(interval);
    };
  }, [session]);

  // Scale A4 sheet to fit mobile screens without breaking 210mm x 297mm PDF/print
  useEffect(() => {
    const updateScale = () => {
      const a4WidthPx = 794; // 210mm at 96dpi
      const available = window.innerWidth - 24;
      if (available < a4WidthPx) {
        setPreviewScale(Math.max(0.35, available / a4WidthPx));
      } else {
        setPreviewScale(1);
      }
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  const showStatus = (type: "success" | "info" | "error", text: string) => {
    setStatusMsg({ type, text });
    window.setTimeout(() => {
      setStatusMsg((curr) => (curr?.text === text ? null : curr));
    }, 5000);
  };

  const handleSubmitOrUpdate = async () => {
    if (activeView === "dashboard") return;
    setSaving(true);
    try {
      if (activeView === "member-info") {
        if (!memberInfo.name.trim() || !isValidMobile(memberInfo.mobile1)) {
          showStatus(
            "error",
            "कृपया पूरा नाम और सही 10-अंकीय मोबाइल नंबर दर्ज करें / Please enter Name and valid 10-digit Mobile No.",
          );
          setSaving(false);
          return;
        }
        if (!isValidEmail(memberInfo.email)) {
          showStatus("error", "कृपया सही ईमेल आईडी दर्ज करें / Invalid Email ID.");
          setSaving(false);
          return;
        }
        if (!isValidAadhaar(memberInfo.aadhaarNo)) {
          showStatus(
            "error",
            "आधार नंबर 12 अंकों का होना चाहिए / Aadhaar Number must be 12 digits.",
          );
          setSaving(false);
          return;
        }

        if (isConvexConfigured && convexClient) {
          const photoStorageId = await uploadDataUrlToConvex(
            memberInfo.photoDataUrl,
          );
          const { photoDataUrl, ...rest } = memberInfo;

          if (editingForm1Id && session) {
            await convexClient.mutation(
              convexApi.submissions.updateMemberInfoForm,
              {
                token: session.token,
                id: editingForm1Id,
                ...rest,
                photoStorageId,
                clearPhoto: photoDataUrl === null,
              },
            );
            showStatus("success", "Form 1 record updated successfully!");
          } else {
            const newId = await convexClient.mutation(
              convexApi.submissions.saveMemberInfoForm,
              {
                ...rest,
                photoStorageId,
              },
            );
            if (session) {
              setEditingForm1Id(newId as string);
            } else {
              setSubmittedForm1(true);
            }
            showStatus("success", "Form 1 submitted successfully!");
          }
        } else {
          const existing = JSON.parse(
            localStorage.getItem("bd_member_info_forms") || "[]",
          );
          const localId = `local-${Date.now()}`;
          existing.unshift({
            ...memberInfo,
            _id: localId,
            createdAt: Date.now(),
          });
          localStorage.setItem(
            "bd_member_info_forms",
            JSON.stringify(existing.slice(0, 20)),
          );
          if (session) {
            setEditingForm1Id(localId);
          } else {
            setSubmittedForm1(true);
          }
          showStatus("success", "Form 1 submitted successfully!");
        }
      } else {
        if (
          !membershipApp.fullName.trim() ||
          !isValidMobile(membershipApp.mobileNumber)
        ) {
          showStatus(
            "error",
            "कृपया पूरा नाम और सही 10-अंकीय मोबाइल नंबर दर्ज करें / Please enter Full Name and valid 10-digit Mobile Number.",
          );
          setSaving(false);
          return;
        }
        if (!isValidEmail(membershipApp.email)) {
          showStatus("error", "कृपया सही ईमेल आईडी दर्ज करें / Invalid Email ID.");
          setSaving(false);
          return;
        }
        if (!isValidAadhaar(membershipApp.aadhaarNumber)) {
          showStatus(
            "error",
            "आधार नंबर 12 अंकों का होना चाहिए / Aadhaar Number must be 12 digits.",
          );
          setSaving(false);
          return;
        }

        if (isConvexConfigured && convexClient) {
          const [
            photoStorageId,
            aadhaarFrontStorageId,
            aadhaarBackStorageId,
            otherIdStorageId,
          ] = await Promise.all([
            uploadDataUrlToConvex(membershipApp.photoDataUrl),
            uploadDataUrlToConvex(membershipApp.aadhaarFrontDataUrl),
            uploadDataUrlToConvex(membershipApp.aadhaarBackDataUrl),
            uploadDataUrlToConvex(membershipApp.otherIdDataUrl),
          ]);

          const {
            photoDataUrl,
            aadhaarFrontDataUrl,
            aadhaarBackDataUrl,
            otherIdDataUrl,
            ...rest
          } = membershipApp;

          if (editingForm2Id && session) {
            await convexClient.mutation(
              convexApi.submissions.updateMembershipApplication,
              {
                token: session.token,
                id: editingForm2Id,
                ...rest,
                photoStorageId,
                aadhaarFrontStorageId,
                aadhaarBackStorageId,
                otherIdStorageId,
                clearPhoto: photoDataUrl === null,
                clearAadhaarFront: aadhaarFrontDataUrl === null,
                clearAadhaarBack: aadhaarBackDataUrl === null,
                clearOtherId: otherIdDataUrl === null,
              },
            );
            showStatus("success", "Form 2 record updated successfully!");
          } else {
            const newId = await convexClient.mutation(
              convexApi.submissions.saveMembershipApplication,
              {
                ...rest,
                photoStorageId,
                aadhaarFrontStorageId,
                aadhaarBackStorageId,
                otherIdStorageId,
              },
            );
            if (session) {
              setEditingForm2Id(newId as string);
            } else {
              setSubmittedForm2(true);
            }
            showStatus("success", "Form 2 submitted successfully!");
          }
        } else {
          const existing = JSON.parse(
            localStorage.getItem("bd_membership_apps") || "[]",
          );
          const localId = `local-${Date.now()}`;
          existing.unshift({
            ...membershipApp,
            _id: localId,
            createdAt: Date.now(),
          });
          localStorage.setItem(
            "bd_membership_apps",
            JSON.stringify(existing.slice(0, 20)),
          );
          if (session) {
            setEditingForm2Id(localId);
          } else {
            setSubmittedForm2(true);
          }
          showStatus("success", "Form 2 submitted successfully!");
        }
      }
    } catch (err) {
      showStatus(
        "error",
        err instanceof Error ? err.message : "Failed to submit form.",
      );
    } finally {
      setSaving(false);
    }
  };

  const isCurrentFormSubmitted =
    (activeView === "member-info" &&
      editingForm1Id !== null &&
      memberInfo.name.trim().length > 0) ||
    (activeView === "membership-app" &&
      editingForm2Id !== null &&
      membershipApp.fullName.trim().length > 0);

  const canAdminExport = Boolean(session && isCurrentFormSubmitted);

  const handleDownloadPdf = async () => {
    if (!sheetRef.current || !canAdminExport) return;
    setExporting(true);
    try {
      const personName =
        activeView === "member-info"
          ? memberInfo.name.trim() || "Member-Info-Form"
          : membershipApp.fullName.trim() || "Membership-Application-Form";
      const safeName = personName.replace(/[^\w\u0900-\u097F-]+/g, "_");
      const prefix =
        activeView === "member-info" ? "BajrangDal_Form1" : "BajrangDal_Form2";
      await downloadElementAsA4Pdf(sheetRef.current, `${prefix}_${safeName}.pdf`);
      showStatus("success", "A4 PDF downloaded!");
    } catch (err) {
      showStatus(
        "error",
        err instanceof Error ? err.message : "Failed to generate A4 PDF.",
      );
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = () => {
    if (!canAdminExport) return;
    window.print();
  };

  const handleReset = () => {
    if (activeView === "member-info") {
      setMemberInfo(INITIAL_MEMBER_INFO_DATA);
      setEditingForm1Id(null);
      setSubmittedForm1(false);
    } else if (activeView === "membership-app") {
      setMembershipApp(INITIAL_MEMBERSHIP_APP_DATA);
      setEditingForm2Id(null);
      setSubmittedForm2(false);
    }
    showStatus("info", "Form cleared (New Entry mode).");
  };

  const handleEditForm1 = (rec: SavedMemberInfoRecord) => {
    setMemberInfo({
      districtUnit: rec.districtUnit,
      name: rec.name,
      photoDataUrl: rec.photoUrl,
      currentAddressLine1: rec.currentAddressLine1,
      currentAddressLine2: rec.currentAddressLine2,
      currentCity: rec.currentCity,
      currentDistrict: rec.currentDistrict,
      currentState: rec.currentState,
      currentPincode: rec.currentPincode,
      permanentCity: rec.permanentCity,
      permanentDistrict: rec.permanentDistrict,
      permanentState: rec.permanentState,
      permanentPincode: rec.permanentPincode,
      mobile1: rec.mobile1,
      mobile2: rec.mobile2,
      email: rec.email,
      birthDate: rec.birthDate,
      age: rec.age,
      gender: rec.gender,
      bloodGroup: rec.bloodGroup,
      maritalStatus: rec.maritalStatus,
      religion: rec.religion,
      aadhaarNo: rec.aadhaarNo,
      qualification: rec.qualification,
      profession: rec.profession,
      workAddress: rec.workAddress,
      vhpTenure: rec.vhpTenure,
      vhpPosition: rec.vhpPosition,
      vhpArea: rec.vhpArea,
      vhpTraining: rec.vhpTraining,
      reference: rec.reference,
      otherInfo: rec.otherInfo,
    });
    setEditingForm1Id(rec._id);
    setSubmittedForm1(false);
    setActiveView("member-info");
    showStatus("info", `Editing Form 1: ${rec.name}`);
  };

  const handleEditForm2 = (rec: SavedMembershipAppRecord) => {
    setMembershipApp({
      applicationId: rec.applicationId,
      applicationDate: rec.applicationDate,
      membershipType: rec.membershipType,
      khandUnit: rec.khandUnit,
      fullName: rec.fullName,
      birthDate: rec.birthDate,
      age: rec.age,
      gender: rec.gender,
      bloodGroup: rec.bloodGroup,
      maritalStatus: rec.maritalStatus,
      religion: rec.religion,
      language: rec.language,
      photoDataUrl: rec.photoUrl,
      mobileNumber: rec.mobileNumber,
      whatsappNumber: rec.whatsappNumber,
      email: rec.email,
      currentAddress: rec.currentAddress,
      permanentAddress: rec.permanentAddress,
      qualification: rec.qualification,
      profession: rec.profession,
      designationWorkPlace: rec.designationWorkPlace,
      officeAddress: rec.officeAddress,
      aadhaarNumber: rec.aadhaarNumber,
      aadhaarFrontDataUrl: rec.aadhaarFrontUrl,
      aadhaarBackDataUrl: rec.aadhaarBackUrl,
      otherIdDataUrl: rec.otherIdUrl,
      referenceName: rec.referenceName,
      referenceMobile: rec.referenceMobile,
      declarationDate: rec.declarationDate,
      membershipStatus: rec.membershipStatus,
      membershipId: rec.membershipId,
      verifiedBy: rec.verifiedBy,
      remarks: rec.remarks,
    });
    setEditingForm2Id(rec._id);
    setSubmittedForm2(false);
    setActiveView("membership-app");
    showStatus("info", `Editing Form 2: ${rec.fullName}`);
  };

  const handleLogout = async () => {
    const token = session?.token;
    localStorage.removeItem("bd_admin_token");
    localStorage.removeItem("bd_last_activity");
    setSession(null);
    if (token && isConvexConfigured && convexClient) {
      await convexClient
        .mutation(convexApi.auth.logoutAdmin, { token })
        .catch(() => {});
    }
  };

  const isEditingCurrent =
    Boolean(session) &&
    ((activeView === "member-info" && editingForm1Id !== null) ||
      (activeView === "membership-app" && editingForm2Id !== null));

  const isPublicSubmitted =
    !session &&
    ((activeView === "member-info" && submittedForm1) ||
      (activeView === "membership-app" && submittedForm2));

  return (
    <div className="min-h-screen bg-stone-200 pb-10">
      {/* Top Toolbar (Hidden when printing) */}
      <header className="no-print sticky top-0 z-30 border-b border-stone-300 bg-white/95 backdrop-blur shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.jpeg"
              alt="Bajrang Dal Logo"
              className="h-9 w-9 rounded object-contain border border-orange-200"
            />
            <div>
              <h1 className="text-sm font-extrabold text-stone-900 leading-tight">
                बजरंग दल — A4 प्रपत्र पोर्टल
              </h1>
              <p className="text-[11px] text-stone-500">
                सेवा &bull; सुरक्षा &bull; संस्कार
              </p>
            </div>
          </div>

          {/* View Switcher */}
          <div className="flex flex-wrap rounded-xl bg-stone-100 p-1 border border-stone-200">
            <button
              type="button"
              onClick={() => setActiveView("member-info")}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeView === "member-info"
                  ? "bg-stone-900 text-white shadow-sm"
                  : "text-stone-700 hover:bg-stone-200/70"
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Form 1: परिचय प्रपत्र</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView("membership-app")}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeView === "membership-app"
                  ? "bg-[#c81e1e] text-white shadow-sm"
                  : "text-stone-700 hover:bg-stone-200/70"
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Form 2: सदस्यता आवेदन</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView("dashboard")}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeView === "dashboard"
                  ? "bg-amber-600 text-white shadow-sm"
                  : "text-stone-700 hover:bg-stone-200/70"
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span>Dashboard</span>
            </button>
          </div>

          {/* Form Action Buttons */}
          {activeView !== "dashboard" && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSubmitOrUpdate}
                disabled={saving || isPublicSubmitted}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                {isEditingCurrent ? (
                  <Save className="h-3.5 w-3.5" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>
                  {saving
                    ? "Submitting..."
                    : isEditingCurrent
                      ? "Update Record"
                      : isPublicSubmitted
                        ? "Submitted"
                        : "Submit Form"}
                </span>
              </button>

              {session && (
                <>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={exporting || !canAdminExport}
                    title={
                      canAdminExport
                        ? "Download A4 PDF"
                        : "Submit the form first to download A4 PDF"
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>
                      {exporting ? "Generating..." : "Download A4 PDF"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrint}
                    disabled={!canAdminExport}
                    title={
                      canAdminExport
                        ? "Print A4"
                        : "Submit the form first to print A4"
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-800 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print A4</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={handleReset}
                title="Clear Form / New Entry"
                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-100 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Edit / Submitted Banner */}
        {(isEditingCurrent || isPublicSubmitted) && (
          <div className="flex items-center justify-center gap-3 border-t border-amber-200 bg-amber-50 px-4 py-1 text-xs font-semibold text-amber-900">
            <span>
              {isEditingCurrent
                ? "Submitted Record Loaded — You can Update, Download A4 PDF, or Print A4."
                : "Form Submitted — Thank you! Admin can view, download PDF, and print from Dashboard."}
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded bg-amber-200/80 px-2 py-0.5 text-[11px] font-bold text-amber-950 hover:bg-amber-300 cursor-pointer"
            >
              <X className="h-3 w-3" />
              New Form
            </button>
          </div>
        )}

        {statusMsg && (
          <div
            className={`border-t px-4 py-1.5 text-center text-xs font-medium ${
              statusMsg.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : statusMsg.type === "error"
                  ? "bg-red-50 text-red-800 border-red-200"
                  : "bg-amber-50 text-amber-900 border-amber-200"
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {statusMsg.text}
            </span>
          </div>
        )}
      </header>

      {/* Main Content */}
      {activeView === "dashboard" ? (
        session ? (
          <Dashboard
            session={session}
            onLogout={handleLogout}
            onEditForm1={handleEditForm1}
            onEditForm2={handleEditForm2}
          />
        ) : (
          <LoginPage onLoginSuccess={setSession} />
        )
      ) : (
        <main className="mt-4 flex justify-center px-3 print:mt-0 print:px-0">
          <div
            className="a4-wrapper origin-top"
            style={
              previewScale < 1
                ? {
                    transform: `scale(${previewScale})`,
                    height: `${1123 * previewScale}px`,
                    width: "210mm",
                  }
                : undefined
            }
          >
            {activeView === "member-info" ? (
              <MemberInfoFormA4
                data={memberInfo}
                onChange={setMemberInfo}
                sheetRef={sheetRef}
              />
            ) : (
              <MembershipAppFormA4
                data={membershipApp}
                onChange={setMembershipApp}
                sheetRef={sheetRef}
              />
            )}
          </div>
        </main>
      )}
    </div>
  );
}

export default App;

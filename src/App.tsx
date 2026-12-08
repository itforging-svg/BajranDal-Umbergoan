import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Database,
  Download,
  FileText,
  LayoutDashboard,
  Printer,
  RotateCcw,
  Save,
  Sparkles,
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

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>("member-info");
  const [memberInfo, setMemberInfo] = useState<MemberInfoFormData>(
    INITIAL_MEMBER_INFO_DATA,
  );
  const [membershipApp, setMembershipApp] = useState<MembershipAppFormData>(
    INITIAL_MEMBERSHIP_APP_DATA,
  );

  // Edit mode tracking
  const [editingForm1Id, setEditingForm1Id] = useState<string | null>(null);
  const [editingForm2Id, setEditingForm2Id] = useState<string | null>(null);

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

    if (isConvexConfigured && convexClient) {
      convexClient
        .query(convexApi.auth.verifySession, { token })
        .then((res) => {
          if (res) {
            setSession({
              token,
              username: res.username,
              displayName: res.displayName,
            });
          } else {
            localStorage.removeItem("bd_admin_token");
          }
        })
        .catch(() => {
          localStorage.removeItem("bd_admin_token");
        });
    } else if (token === "local-admin-session") {
      setSession({
        token,
        username: "admin",
        displayName: "Khand Admin",
      });
    }
  }, []);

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

  const handleSave = async () => {
    if (activeView === "dashboard") return;
    setSaving(true);
    try {
      if (activeView === "member-info") {
        if (!memberInfo.name.trim()) {
          showStatus(
            "error",
            "कृपया नाम दर्ज करें / Please enter Name before saving.",
          );
          setSaving(false);
          return;
        }

        if (isConvexConfigured && convexClient) {
          const photoStorageId = await uploadDataUrlToConvex(
            memberInfo.photoDataUrl,
          );
          const { photoDataUrl, ...rest } = memberInfo;

          if (editingForm1Id) {
            await convexClient.mutation(
              convexApi.submissions.updateMemberInfoForm,
              {
                id: editingForm1Id,
                ...rest,
                photoStorageId,
                clearPhoto: photoDataUrl === null,
              },
            );
            showStatus("success", "Form 1 record updated in Convex DB!");
          } else {
            const newId = await convexClient.mutation(
              convexApi.submissions.saveMemberInfoForm,
              {
                ...rest,
                photoStorageId,
              },
            );
            setEditingForm1Id(newId as string);
            showStatus("success", "Form 1 saved to Convex DB!");
          }
        } else {
          const existing = JSON.parse(
            localStorage.getItem("bd_member_info_forms") || "[]",
          );
          existing.unshift({
            ...memberInfo,
            _id: `local-${Date.now()}`,
            createdAt: Date.now(),
          });
          localStorage.setItem(
            "bd_member_info_forms",
            JSON.stringify(existing.slice(0, 20)),
          );
          showStatus(
            "info",
            "Saved locally. Set VITE_CONVEX_URL to sync to Convex DB.",
          );
        }
      } else {
        if (!membershipApp.fullName.trim()) {
          showStatus(
            "error",
            "कृपया पूरा नाम दर्ज करें / Please enter Full Name before saving.",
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

          if (editingForm2Id) {
            await convexClient.mutation(
              convexApi.submissions.updateMembershipApplication,
              {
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
            showStatus("success", "Form 2 record updated in Convex DB!");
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
            setEditingForm2Id(newId as string);
            showStatus("success", "Form 2 saved to Convex DB!");
          }
        } else {
          const existing = JSON.parse(
            localStorage.getItem("bd_membership_apps") || "[]",
          );
          existing.unshift({
            ...membershipApp,
            _id: `local-${Date.now()}`,
            createdAt: Date.now(),
          });
          localStorage.setItem(
            "bd_membership_apps",
            JSON.stringify(existing.slice(0, 20)),
          );
          showStatus(
            "info",
            "Saved locally. Set VITE_CONVEX_URL to sync to Convex DB.",
          );
        }
      }
    } catch (err) {
      showStatus(
        "error",
        err instanceof Error ? err.message : "Failed to save form.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!sheetRef.current) return;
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

  const handleReset = () => {
    if (activeView === "member-info") {
      setMemberInfo(INITIAL_MEMBER_INFO_DATA);
      setEditingForm1Id(null);
    } else if (activeView === "membership-app") {
      setMembershipApp(INITIAL_MEMBERSHIP_APP_DATA);
      setEditingForm2Id(null);
    }
    showStatus("info", "Form cleared (New Entry mode).");
  };

  const handleFillMock = () => {
    if (activeView === "member-info") {
      setMemberInfo({
        ...INITIAL_MEMBER_INFO_DATA,
        name: "राजेश भाई पटेल",
        currentAddressLine1: "12, शिव शक्ति सोसायटी, स्टेशन रोड",
        currentAddressLine2: "हनुमान मंदिर के पास",
        currentCity: "उमरगांव",
        currentDistrict: "वलसाड",
        currentState: "गुजरात",
        currentPincode: "396170",
        permanentCity: "उमरगांव",
        permanentDistrict: "वलसाड",
        permanentState: "गुजरात",
        permanentPincode: "396170",
        mobile1: "9876543210",
        mobile2: "9825012345",
        email: "rajesh.patel@example.com",
        birthDate: "1996-05-14",
        age: "30",
        gender: "पुरुष / Male",
        bloodGroup: "B+",
        maritalStatus: "विवाहित / Married",
        religion: "हिन्दू",
        aadhaarNo: "4512 8934 6721",
        qualification: "B.Com (स्नातक)",
        profession: "व्यापार / Business",
        workAddress: "प्रमुख मार्केट, जी.आई.डी.सी. रोड, उमरगांव",
        vhpTenure: "4 वर्ष",
        vhpPosition: "प्रखंड सह-संयोजक",
        vhpArea: "उमरगांव प्रखंड, वलसाड जिला",
        vhpTraining: "प्रारंभिक वर्ग पूर्ण",
        reference: "महेश भाई सोलंकी",
        otherInfo: "रक्तदान एवं गौ-रक्षा सेवा कार्य में सक्रिय।",
      });
      showStatus("info", "Mock data filled in Form 1.");
    } else if (activeView === "membership-app") {
      setMembershipApp({
        ...INITIAL_MEMBERSHIP_APP_DATA,
        applicationId: "BD-2026-0101",
        applicationDate: "2026-12-08",
        membershipType: "सक्रिय सदस्य / Active",
        fullName: "अमित कुमार शर्मा",
        birthDate: "1999-08-22",
        age: "27",
        gender: "Male",
        bloodGroup: "O+",
        maritalStatus: "Unmarried",
        religion: "हिन्दू / Hindu",
        language: "हिंदी / गुजराती",
        mobileNumber: "9898123456",
        whatsappNumber: "9898123456",
        email: "amit.sharma@example.com",
        currentAddress:
          "45, गोकुल नगर, संजान रोड, उमरगांव, जिला वलसाड, गुजरात - 396170",
        permanentAddress:
          "45, गोकुल नगर, संजान रोड, उमरगांव, जिला वलसाड, गुजरात - 396170",
        qualification: "B.Tech / स्नातक",
        profession: "इंजीनियर / Private Job",
        designationWorkPlace: "Production Supervisor, GIDC Umargaon",
        officeAddress: "Plot 214, GIDC Phase 2, Umargaon",
        aadhaarNumber: "548712369845",
        referenceName: "सुरेश भाई देसाई",
        referenceMobile: "9825112233",
        declarationDate: "2026-12-08",
        membershipStatus: "Approved",
        membershipId: "BD-UMG-2026-001",
        verifiedBy: "प्रखंड संयोजक",
        remarks: "सक्रिय कार्यकर्ता एवं नियमित संपर्क।",
      });
      showStatus("info", "Mock data filled in Form 2.");
    }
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
    setActiveView("membership-app");
    showStatus("info", `Editing Form 2: ${rec.fullName}`);
  };

  const handleLogout = async () => {
    const token = session?.token;
    localStorage.removeItem("bd_admin_token");
    setSession(null);
    if (token && isConvexConfigured && convexClient) {
      await convexClient
        .mutation(convexApi.auth.logoutAdmin, { token })
        .catch(() => {});
    }
  };

  const isEditingCurrent =
    (activeView === "member-info" && editingForm1Id !== null) ||
    (activeView === "membership-app" && editingForm2Id !== null);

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
              <div className="flex items-center gap-1.5 text-[11px] text-stone-500">
                <Database className="h-3 w-3" />
                <span>
                  {isConvexConfigured
                    ? "Convex DB Connected"
                    : "Local Mode (Connect Convex via .env.local)"}
                </span>
              </div>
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
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>
                  {saving
                    ? "Saving..."
                    : isEditingCurrent
                      ? "Update Record"
                      : "Save to DB"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{exporting ? "Generating..." : "Download A4 PDF"}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-800 hover:bg-stone-100 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print A4</span>
              </button>

              <button
                type="button"
                onClick={handleFillMock}
                title="Fill Mock Data"
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Fill Mock</span>
              </button>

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

        {/* Edit Mode Banner */}
        {isEditingCurrent && (
          <div className="flex items-center justify-center gap-3 border-t border-amber-200 bg-amber-50 px-4 py-1 text-xs font-semibold text-amber-900">
            <span>
              Editing Saved Record — Click &quot;Update Record&quot; to save changes in Convex DB.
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

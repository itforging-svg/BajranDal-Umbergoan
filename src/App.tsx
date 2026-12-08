import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Database,
  Download,
  FileText,
  Printer,
  RotateCcw,
  Save,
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
import {
  convexApi,
  convexClient,
  isConvexConfigured,
  uploadDataUrlToConvex,
} from "./lib/convexClient";
import { downloadElementAsA4Pdf } from "./lib/pdfExport";

type ActiveForm = "member-info" | "membership-app";

export function App() {
  const [activeForm, setActiveForm] = useState<ActiveForm>("member-info");
  const [memberInfo, setMemberInfo] = useState<MemberInfoFormData>(
    INITIAL_MEMBER_INFO_DATA,
  );
  const [membershipApp, setMembershipApp] = useState<MembershipAppFormData>(
    INITIAL_MEMBERSHIP_APP_DATA,
  );

  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "info" | "error";
    text: string;
  } | null>(null);
  const [previewScale, setPreviewScale] = useState(1);

  const sheetRef = useRef<HTMLDivElement | null>(null);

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
    setSaving(true);
    try {
      if (activeForm === "member-info") {
        if (!memberInfo.name.trim()) {
          showStatus("error", "कृपया नाम दर्ज करें / Please enter Name before saving.");
          setSaving(false);
          return;
        }

        if (isConvexConfigured && convexClient) {
          const photoStorageId = await uploadDataUrlToConvex(
            memberInfo.photoDataUrl,
          );
          const { photoDataUrl: _unused, ...rest } = memberInfo;
          await convexClient.mutation(convexApi.submissions.saveMemberInfoForm, {
            ...rest,
            photoStorageId,
          });
          showStatus("success", "Form 1 saved to Convex DB successfully!");
        } else {
          const existing = JSON.parse(
            localStorage.getItem("bd_member_info_forms") || "[]",
          );
          existing.unshift({ ...memberInfo, savedAt: new Date().toISOString() });
          localStorage.setItem(
            "bd_member_info_forms",
            JSON.stringify(existing.slice(0, 20)),
          );
          showStatus(
            "info",
            "Saved locally. Set VITE_CONVEX_URL (run `npx convex dev`) to sync to Convex DB.",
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
            photoDataUrl: _p,
            aadhaarFrontDataUrl: _f,
            aadhaarBackDataUrl: _b,
            otherIdDataUrl: _o,
            ...rest
          } = membershipApp;

          await convexClient.mutation(
            convexApi.submissions.saveMembershipApplication,
            {
              ...rest,
              photoStorageId,
              aadhaarFrontStorageId,
              aadhaarBackStorageId,
              otherIdStorageId,
            },
          );
          showStatus("success", "Form 2 saved to Convex DB successfully!");
        } else {
          const existing = JSON.parse(
            localStorage.getItem("bd_membership_apps") || "[]",
          );
          existing.unshift({
            ...membershipApp,
            savedAt: new Date().toISOString(),
          });
          localStorage.setItem(
            "bd_membership_apps",
            JSON.stringify(existing.slice(0, 20)),
          );
          showStatus(
            "info",
            "Saved locally. Set VITE_CONVEX_URL (run `npx convex dev`) to sync to Convex DB.",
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
        activeForm === "member-info"
          ? memberInfo.name.trim() || "Member-Info-Form"
          : membershipApp.fullName.trim() || "Membership-Application-Form";
      const safeName = personName.replace(/[^\w\u0900-\u097F-]+/g, "_");
      const prefix =
        activeForm === "member-info" ? "BajrangDal_Form1" : "BajrangDal_Form2";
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
    if (activeForm === "member-info") {
      setMemberInfo(INITIAL_MEMBER_INFO_DATA);
    } else {
      setMembershipApp(INITIAL_MEMBERSHIP_APP_DATA);
    }
    showStatus("info", "Form cleared.");
  };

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

          {/* Form Switcher */}
          <div className="flex rounded-xl bg-stone-100 p-1 border border-stone-200">
            <button
              type="button"
              onClick={() => setActiveForm("member-info")}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeForm === "member-info"
                  ? "bg-stone-900 text-white shadow-sm"
                  : "text-stone-700 hover:bg-stone-200/70"
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Form 1: परिचय प्रपत्र</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveForm("membership-app")}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeForm === "membership-app"
                  ? "bg-[#c81e1e] text-white shadow-sm"
                  : "text-stone-700 hover:bg-stone-200/70"
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Form 2: सदस्यता आवेदन</span>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? "Saving..." : "Save"}</span>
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
              onClick={handleReset}
              title="Clear Form"
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-100 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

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

      {/* A4 Sheet Preview Container */}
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
          {activeForm === "member-info" ? (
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
    </div>
  );
}

export default App;

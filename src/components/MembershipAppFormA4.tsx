import React, { useRef } from "react";
import { PhotoField } from "./PhotoField";

export interface MembershipAppFormData {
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
  photoDataUrl: string | null;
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
  aadhaarFrontDataUrl: string | null;
  aadhaarBackDataUrl: string | null;
  otherIdDataUrl: string | null;
  referenceName: string;
  referenceMobile: string;
  declarationDate: string;
  membershipStatus: "" | "Approved" | "Rejected" | "Pending";
  membershipId: string;
  verifiedBy: string;
  remarks: string;
}

export const INITIAL_MEMBERSHIP_APP_DATA: MembershipAppFormData = {
  applicationId: "",
  applicationDate: new Date().toISOString().slice(0, 10),
  membershipType: "",
  khandUnit: "उमरगांव, खंड टीम",
  fullName: "",
  birthDate: "",
  age: "",
  gender: "",
  bloodGroup: "",
  maritalStatus: "",
  religion: "",
  language: "",
  photoDataUrl: null,
  mobileNumber: "",
  whatsappNumber: "",
  email: "",
  currentAddress: "",
  permanentAddress: "",
  qualification: "",
  profession: "",
  designationWorkPlace: "",
  officeAddress: "",
  aadhaarNumber: "",
  aadhaarFrontDataUrl: null,
  aadhaarBackDataUrl: null,
  otherIdDataUrl: null,
  referenceName: "",
  referenceMobile: "",
  declarationDate: new Date().toISOString().slice(0, 10),
  membershipStatus: "",
  membershipId: "",
  verifiedBy: "",
  remarks: "",
};

interface Props {
  data: MembershipAppFormData;
  onChange: (next: MembershipAppFormData) => void;
  sheetRef: React.RefObject<HTMLDivElement | null>;
}

export const MembershipAppFormA4: React.FC<Props> = ({
  data,
  onChange,
  sheetRef,
}) => {
  const set = <K extends keyof MembershipAppFormData>(
    key: K,
    value: MembershipAppFormData[K],
  ) => {
    onChange({ ...data, [key]: value });
  };

  const handleDobChange = (val: string) => {
    let computedAge = data.age;
    if (val) {
      const dob = new Date(val);
      if (!Number.isNaN(dob.getTime())) {
        const today = new Date();
        let years = today.getFullYear() - dob.getFullYear();
        const m = today.getMonth() - dob.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
          years--;
        }
        if (years >= 0 && years < 120) {
          computedAge = String(years);
        }
      }
    }
    onChange({ ...data, birthDate: val, age: computedAge });
  };

  const aadhaarRefs = useRef<Array<HTMLInputElement | null>>([]);

  const aadhaarDigits = data.aadhaarNumber
    .replace(/\D/g, "")
    .slice(0, 12)
    .padEnd(12, " ");

  const handleAadhaarDigit = (index: number, char: string) => {
    const clean = char.replace(/\D/g, "").slice(-1);
    const arr = data.aadhaarNumber.replace(/\D/g, "").slice(0, 12).split("");
    while (arr.length < 12) arr.push("");
    arr[index] = clean;
    set("aadhaarNumber", arr.join(""));
    if (clean && index < 11) {
      aadhaarRefs.current[index + 1]?.focus();
    }
  };

  const handleAadhaarKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !aadhaarDigits[index]?.trim() && index > 0) {
      aadhaarRefs.current[index - 1]?.focus();
    }
  };

  const handleAadhaarPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 12);
    if (!pasted) return;
    e.preventDefault();
    set("aadhaarNumber", pasted);
    const nextIdx = Math.min(11, pasted.length);
    aadhaarRefs.current[nextIdx]?.focus();
  };

  return (
    <div
      ref={sheetRef}
      className="a4-sheet mx-auto bg-white p-[5mm] text-stone-900 shadow-xl"
    >
      {/* Outer Saffron-Red Frame */}
      <div className="relative flex h-full flex-col justify-between border-2 border-[#d12b20] p-[4mm]">
        {/* Faint Watermark */}
        <img
          src="/logo.jpeg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[145mm] w-[145mm] -translate-x-1/2 -translate-y-1/2 object-contain opacity-[0.06]"
        />

        <div className="relative z-10 flex flex-col gap-1.5">
          {/* Header */}
          <div className="grid grid-cols-[95px_1fr_175px] items-start gap-2">
            <div className="flex items-center justify-center pt-0.5">
              <img
                src="/logo.jpeg"
                alt="Bajrang Dal Logo"
                className="h-[24mm] w-[24mm] object-contain"
              />
            </div>

            <div className="text-center leading-tight">
              <div className="text-[32px] font-extrabold tracking-wide text-[#d12b20] leading-none">
                बजरंग दल
              </div>
              <div className="mt-1 text-[13px] font-extrabold text-[#b91c1c]">
                सेवा &bull; सुरक्षा &bull; संस्कार
              </div>
              <div className="mt-0.5 flex items-center justify-center gap-1.5 text-[12px] font-bold text-stone-800">
                <span className="text-[#d12b20]">&laquo;&laquo;</span>
                <input
                  type="text"
                  value={data.khandUnit}
                  onChange={(e) => set("khandUnit", e.target.value)}
                  className="form-input w-40 text-center font-bold text-stone-800"
                  aria-label="Khand Unit"
                />
                <span className="text-[#d12b20]">&raquo;&raquo;</span>
              </div>
              <div className="mt-1 inline-block rounded-full bg-[#131c3f] px-4 py-0.5 text-[11px] font-bold tracking-wide text-white">
                सदस्यता आवेदन पत्र / MEMBERSHIP APPLICATION FORM
              </div>
            </div>

            {/* Top-Right Application Meta Box */}
            <div className="rounded border border-stone-400 bg-white/90 px-2 py-1 text-[9.5px] leading-tight">
              <div className="border-b border-stone-300 pb-0.5">
                <div className="font-bold text-stone-700">
                  आवेदन क्रमांक (ID) / Application ID :
                </div>
                <input
                  type="text"
                  value={data.applicationId}
                  onChange={(e) => set("applicationId", e.target.value)}
                  placeholder="BD-2026-____"
                  className="form-input text-[10px] font-semibold"
                />
              </div>
              <div className="border-b border-stone-300 py-0.5">
                <div className="font-bold text-stone-700">
                  आवेदन दिनांक / Date of Application :
                </div>
                <input
                  type="date"
                  value={data.applicationDate}
                  onChange={(e) => set("applicationDate", e.target.value)}
                  className="form-input text-[10px]"
                />
              </div>
              <div className="pt-0.5">
                <div className="font-bold text-stone-700">
                  सदस्यता श्रेणी / Membership Type :
                </div>
                <input
                  type="text"
                  value={data.membershipType}
                  onChange={(e) => set("membershipType", e.target.value)}
                  placeholder="सामान्य / सक्रिय"
                  className="form-input text-[10px]"
                />
              </div>
            </div>
          </div>

          {/* 1. PERSONAL DETAILS */}
          <div>
            <div className="inline-block rounded-t bg-[#c81e1e] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
              1. व्यक्तिगत विवरण / PERSONAL DETAILS
            </div>
            <div className="grid grid-cols-[1fr_92px] gap-2 border border-stone-400 bg-white/80 p-1.5">
              <div className="grid grid-cols-2 border border-stone-300 text-[10px]">
                {/* Row 1 */}
                <div className="border-b border-r border-stone-300 px-1.5 py-1 flex flex-col">
                  <span className="font-bold text-stone-700">
                    पूरा नाम (जैसा पहचान पत्र में है) / Full Name (As in ID Proof) :
                  </span>
                  <input
                    type="text"
                    value={data.fullName}
                    onChange={(e) => set("fullName", e.target.value)}
                    className="form-input text-[11px] font-semibold"
                  />
                </div>
                <div className="border-b border-stone-300 px-1.5 py-1 flex items-center gap-1.5">
                  <span className="font-bold text-stone-700 whitespace-nowrap">
                    जन्म तिथि / Date of Birth :
                  </span>
                  <input
                    type="date"
                    value={data.birthDate}
                    onChange={(e) => handleDobChange(e.target.value)}
                    className="form-input text-[10.5px]"
                  />
                </div>

                {/* Row 2 */}
                <div className="border-b border-r border-stone-300 px-1.5 py-1 flex items-center gap-1.5">
                  <span className="font-bold text-stone-700 whitespace-nowrap">
                    आयु / Age :
                  </span>
                  <input
                    type="text"
                    value={data.age}
                    onChange={(e) => set("age", e.target.value)}
                    className="form-input w-12 border-b border-stone-400 text-center text-[10.5px]"
                  />
                  <span className="text-stone-600">वर्ष / Years</span>
                </div>
                <div className="border-b border-stone-300 px-1.5 py-1 flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-stone-700">
                    लिंग / Gender :
                  </span>
                  {(
                    [
                      ["Male", "पुरुष / Male"],
                      ["Female", "महिला / Female"],
                      ["Other", "अन्य / Other"],
                    ] as const
                  ).map(([val, lbl]) => (
                    <label
                      key={val}
                      className="inline-flex items-center gap-1 cursor-pointer text-[9.5px]"
                    >
                      <input
                        type="checkbox"
                        checked={data.gender === val}
                        onChange={() =>
                          set("gender", data.gender === val ? "" : val)
                        }
                        className="h-3 w-3 accent-[#c81e1e]"
                      />
                      <span>{lbl}</span>
                    </label>
                  ))}
                </div>

                {/* Row 3 */}
                <div className="border-b border-r border-stone-300 px-1.5 py-1 flex items-center gap-1.5">
                  <span className="font-bold text-stone-700 whitespace-nowrap">
                    रक्त समूह / Blood Group :
                  </span>
                  <select
                    value={data.bloodGroup}
                    onChange={(e) => set("bloodGroup", e.target.value)}
                    className="form-input text-[10.5px]"
                  >
                    <option value="">-- Select --</option>
                    {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map(
                      (bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ),
                    )}
                  </select>
                </div>
                <div className="border-b border-stone-300 px-1.5 py-1 flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-stone-700">
                    वैवाहिक स्थिति / Marital Status :
                  </span>
                  {(
                    [
                      ["Unmarried", "अविवाहित / Unmarried"],
                      ["Married", "विवाहित / Married"],
                    ] as const
                  ).map(([val, lbl]) => (
                    <label
                      key={val}
                      className="inline-flex items-center gap-1 cursor-pointer text-[9.5px]"
                    >
                      <input
                        type="checkbox"
                        checked={data.maritalStatus === val}
                        onChange={() =>
                          set(
                            "maritalStatus",
                            data.maritalStatus === val ? "" : val,
                          )
                        }
                        className="h-3 w-3 accent-[#c81e1e]"
                      />
                      <span>{lbl}</span>
                    </label>
                  ))}
                </div>

                {/* Row 4 */}
                <div className="border-r border-stone-300 px-1.5 py-1 flex items-center gap-1.5">
                  <span className="font-bold text-stone-700 whitespace-nowrap">
                    धर्म / Religion :
                  </span>
                  <input
                    type="text"
                    value={data.religion}
                    onChange={(e) => set("religion", e.target.value)}
                    placeholder="हिन्दू / Hindu"
                    className="form-input text-[10.5px]"
                  />
                </div>
                <div className="px-1.5 py-1 flex items-center gap-1.5">
                  <span className="font-bold text-stone-700 whitespace-nowrap">
                    भाषा / Language :
                  </span>
                  <input
                    type="text"
                    value={data.language}
                    onChange={(e) => set("language", e.target.value)}
                    placeholder="हिंदी / गुजराती"
                    className="form-input text-[10.5px]"
                  />
                </div>
              </div>

              {/* Passport Size Photo */}
              <div className="border border-stone-400">
                <PhotoField
                  value={data.photoDataUrl}
                  onChange={(val) => set("photoDataUrl", val)}
                  labelHi="पासपोर्ट साइज फोटो"
                  labelEn="Passport Size Photo"
                  defaultFacing="user"
                  className="h-full min-h-[112px] w-full"
                />
              </div>
            </div>
          </div>

          {/* 2. CONTACT DETAILS */}
          <div>
            <div className="inline-block rounded-t bg-[#c81e1e] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
              2. संपर्क विवरण / CONTACT DETAILS
            </div>
            <div className="border border-stone-400 bg-white/80 text-[10px]">
              <div className="grid grid-cols-2 border-b border-stone-300">
                <div className="border-r border-stone-300 px-2 py-1 flex items-center gap-1.5">
                  <span className="font-bold text-stone-700 whitespace-nowrap">
                    मोबाइल नंबर / Mobile Number :
                  </span>
                  <input
                    type="tel"
                    value={data.mobileNumber}
                    onChange={(e) => set("mobileNumber", e.target.value)}
                    className="form-input text-[10.5px]"
                  />
                </div>
                <div className="px-2 py-1 flex items-center gap-1.5">
                  <span className="font-bold text-stone-700 whitespace-nowrap">
                    व्हाट्सएप नंबर / WhatsApp Number :
                  </span>
                  <input
                    type="tel"
                    value={data.whatsappNumber}
                    onChange={(e) => set("whatsappNumber", e.target.value)}
                    className="form-input text-[10.5px]"
                  />
                </div>
              </div>

              <div className="border-b border-stone-300 px-2 py-1 flex items-center gap-1.5">
                <span className="font-bold text-stone-700 whitespace-nowrap">
                  ईमेल आईडी / Email ID :
                </span>
                <input
                  type="email"
                  value={data.email}
                  onChange={(e) => set("email", e.target.value)}
                  className="form-input text-[10.5px]"
                />
              </div>

              <div className="border-b border-stone-300 px-2 py-1">
                <span className="font-bold text-stone-700">
                  वर्तमान पता / Current Address :
                </span>
                <textarea
                  rows={2}
                  value={data.currentAddress}
                  onChange={(e) => set("currentAddress", e.target.value)}
                  className="form-input mt-0.5 resize-none text-[10.5px] leading-snug"
                />
              </div>

              <div className="px-2 py-1">
                <span className="font-bold text-stone-700">
                  स्थायी पता / Permanent Address :
                </span>
                <textarea
                  rows={2}
                  value={data.permanentAddress}
                  onChange={(e) => set("permanentAddress", e.target.value)}
                  className="form-input mt-0.5 resize-none text-[10.5px] leading-snug"
                />
              </div>
            </div>
          </div>

          {/* 3. EDUCATION & PROFESSIONAL DETAILS */}
          <div>
            <div className="inline-block rounded-t bg-[#c81e1e] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
              3. शैक्षणिक एवं व्यावसायिक विवरण / EDUCATION &amp; PROFESSIONAL DETAILS
            </div>
            <div className="grid grid-cols-2 border border-stone-400 bg-white/80 text-[10px]">
              <div className="border-b border-r border-stone-300 px-2 py-1 flex items-center gap-1.5">
                <span className="font-bold text-stone-700 whitespace-nowrap">
                  शैक्षणिक योग्यता / Educational Qualification :
                </span>
                <input
                  type="text"
                  value={data.qualification}
                  onChange={(e) => set("qualification", e.target.value)}
                  className="form-input text-[10.5px]"
                />
              </div>
              <div className="border-b border-stone-300 px-2 py-1 flex items-center gap-1.5">
                <span className="font-bold text-stone-700 whitespace-nowrap">
                  व्यवसाय / Profession :
                </span>
                <input
                  type="text"
                  value={data.profession}
                  onChange={(e) => set("profession", e.target.value)}
                  className="form-input text-[10.5px]"
                />
              </div>
              <div className="border-r border-stone-300 px-2 py-1 flex items-center gap-1.5">
                <span className="font-bold text-stone-700 whitespace-nowrap">
                  पद / कार्यस्थल / Designation / Work Place :
                </span>
                <input
                  type="text"
                  value={data.designationWorkPlace}
                  onChange={(e) => set("designationWorkPlace", e.target.value)}
                  className="form-input text-[10.5px]"
                />
              </div>
              <div className="px-2 py-1 flex items-center gap-1.5">
                <span className="font-bold text-stone-700 whitespace-nowrap">
                  कार्यालय / व्यवसाय का पता / Office Address :
                </span>
                <input
                  type="text"
                  value={data.officeAddress}
                  onChange={(e) => set("officeAddress", e.target.value)}
                  className="form-input text-[10.5px]"
                />
              </div>
            </div>
          </div>

          {/* 4. ID PROOF (AADHAAR CARD) */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-block rounded-t bg-[#c81e1e] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                4. पहचान विवरण (आधार कार्ड) / ID PROOF (AADHAAR CARD)
              </div>
              <div className="flex items-center gap-1.5 text-[10px]">
                <span className="font-bold text-stone-800">
                  आधार नंबर / Aadhaar Number :
                </span>
                <div className="flex items-center">
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        aadhaarRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={aadhaarDigits[idx] === " " ? "" : aadhaarDigits[idx]}
                      onChange={(e) => handleAadhaarDigit(idx, e.target.value)}
                      onKeyDown={(e) => handleAadhaarKeyDown(idx, e)}
                      onPaste={handleAadhaarPaste}
                      className={`h-5 w-4 border border-stone-500 text-center text-[10px] font-bold outline-none focus:bg-amber-50 ${
                        idx === 3 || idx === 7 ? "mr-1" : ""
                      }`}
                      aria-label={`Aadhaar digit ${idx + 1}`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 border border-stone-400 bg-white/80 p-1.5">
              <div className="rounded border border-dashed border-stone-400">
                <PhotoField
                  value={data.aadhaarFrontDataUrl}
                  onChange={(val) => set("aadhaarFrontDataUrl", val)}
                  labelHi="आधार कार्ड - फ्रंट साइड"
                  labelEn="Aadhaar Card - Front Side"
                  defaultFacing="environment"
                  compact
                  className="h-[22mm] w-full"
                />
              </div>
              <div className="rounded border border-dashed border-stone-400">
                <PhotoField
                  value={data.aadhaarBackDataUrl}
                  onChange={(val) => set("aadhaarBackDataUrl", val)}
                  labelHi="आधार कार्ड - बैक साइड"
                  labelEn="Aadhaar Card - Back Side"
                  defaultFacing="environment"
                  compact
                  className="h-[22mm] w-full"
                />
              </div>
              <div className="rounded border border-dashed border-stone-400">
                <PhotoField
                  value={data.otherIdDataUrl}
                  onChange={(val) => set("otherIdDataUrl", val)}
                  labelHi="अन्य पहचान (यदि कोई)"
                  labelEn="Other ID Proof (If Any)"
                  defaultFacing="environment"
                  compact
                  className="h-[22mm] w-full"
                />
              </div>
            </div>
          </div>

          {/* 5. REFERENCE DETAILS */}
          <div>
            <div className="inline-block rounded-t bg-[#c81e1e] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
              5. रेफरेंस (सुझावक) विवरण / REFERENCE DETAILS
            </div>
            <div className="grid grid-cols-2 border border-stone-400 bg-white/80 text-[10px]">
              <div className="border-r border-stone-300 px-2 py-1 flex items-center gap-1.5">
                <span className="font-bold text-stone-700 whitespace-nowrap">
                  रेफरेंस पर्सन का नाम / Reference Person Name :
                </span>
                <input
                  type="text"
                  value={data.referenceName}
                  onChange={(e) => set("referenceName", e.target.value)}
                  className="form-input text-[10.5px]"
                />
              </div>
              <div className="px-2 py-1 flex items-center gap-1.5">
                <span className="font-bold text-stone-700 whitespace-nowrap">
                  रेफरेंस पर्सन मोबाइल नंबर / Reference Mobile No. :
                </span>
                <input
                  type="tel"
                  value={data.referenceMobile}
                  onChange={(e) => set("referenceMobile", e.target.value)}
                  className="form-input text-[10.5px]"
                />
              </div>
            </div>
          </div>

          {/* DECLARATION */}
          <div>
            <div className="inline-block rounded-t bg-[#c81e1e] px-2.5 py-0.5 text-[10px] font-bold text-white">
              घोषणा / DECLARATION
            </div>
            <div className="border border-stone-400 bg-white/80 px-2.5 py-1 text-center text-[9px] leading-snug text-stone-800">
              <p className="font-medium">
                मैं घोषणा करता/करती हूँ कि उपर्युक्त सभी जानकारी सत्य एवं सही है। यदि प्रदान की गई कोई भी जानकारी गलत पाई जाती है, तो मेरी सदस्यता किसी भी समय रद्द की जा सकती है।
              </p>
              <p className="mt-0.5 text-stone-700">
                I hereby declare that all the information provided above is true and correct to the best of my knowledge. If any information provided is found to be false, my membership can be cancelled at any time.
              </p>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[10px] font-bold text-stone-800">
              <div className="flex items-center gap-1.5">
                <span>दिनांक / Date :</span>
                <input
                  type="date"
                  value={data.declarationDate}
                  onChange={(e) => set("declarationDate", e.target.value)}
                  className="form-input w-32 border-b border-stone-500 text-[10px]"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span>आवेदक के हस्ताक्षर / Signature of Applicant :</span>
                <span className="inline-block w-44 border-b border-stone-600" />
              </div>
            </div>
          </div>
        </div>

        {/* FOR OFFICE USE ONLY */}
        <div className="relative z-10 mt-1 border-t-2 border-[#c81e1e] pt-1">
          <div className="-mt-3.5 mb-1 text-center">
            <span className="inline-block rounded bg-[#c81e1e] px-3 py-0.5 text-[10px] font-bold text-white">
              केवल कार्यालय उपयोग हेतु / FOR OFFICE USE ONLY
            </span>
          </div>
          <div className="grid grid-cols-[1.5fr_1fr] gap-y-1 text-[9.5px]">
            <div className="flex items-center gap-2">
              <span className="font-bold text-stone-800">
                सदस्यता स्थिति / Membership Status :
              </span>
              {(
                [
                  ["Approved", "स्वीकृत / Approved"],
                  ["Rejected", "अस्वीकृत / Rejected"],
                  ["Pending", "लंबित / Pending"],
                ] as const
              ).map(([val, lbl]) => (
                <label
                  key={val}
                  className="inline-flex items-center gap-1 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={data.membershipStatus === val}
                    onChange={() =>
                      set(
                        "membershipStatus",
                        data.membershipStatus === val ? "" : val,
                      )
                    }
                    className="h-3 w-3 accent-[#c81e1e]"
                  />
                  <span>{lbl}</span>
                </label>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-stone-800 whitespace-nowrap">
                सदस्यता ID / Membership ID :
              </span>
              <input
                type="text"
                value={data.membershipId}
                onChange={(e) => set("membershipId", e.target.value)}
                className="form-input border-b border-stone-500 text-[9.5px]"
              />
            </div>

            <div className="flex items-center gap-1.5 pr-3">
              <span className="font-bold text-stone-800 whitespace-nowrap">
                सत्यापित द्वारा / Verified By :
              </span>
              <input
                type="text"
                value={data.verifiedBy}
                onChange={(e) => set("verifiedBy", e.target.value)}
                className="form-input border-b border-stone-500 text-[9.5px]"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-stone-800 whitespace-nowrap">
                टिप्पणी / Remarks :
              </span>
              <input
                type="text"
                value={data.remarks}
                onChange={(e) => set("remarks", e.target.value)}
                className="form-input border-b border-stone-500 text-[9.5px]"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <div className="border-t border-stone-600 px-6 pt-0.5 text-[10px] font-bold text-stone-800">
              अधिकृत हस्ताक्षर एवं मुहर / Authorized Signature &amp; Seal
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

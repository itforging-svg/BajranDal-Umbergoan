import React from "react";
import { PhotoField } from "./PhotoField";

export interface MemberInfoFormData {
  districtUnit: string;
  name: string;
  photoDataUrl: string | null;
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
}

export const INITIAL_MEMBER_INFO_DATA: MemberInfoFormData = {
  districtUnit: "वलसाड जिला, दक्षिण गुजरात प्रांत",
  name: "",
  photoDataUrl: null,
  currentAddressLine1: "",
  currentAddressLine2: "",
  currentCity: "",
  currentDistrict: "",
  currentState: "",
  currentPincode: "",
  permanentCity: "",
  permanentDistrict: "",
  permanentState: "",
  permanentPincode: "",
  mobile1: "",
  mobile2: "",
  email: "",
  birthDate: "",
  age: "",
  gender: "",
  bloodGroup: "",
  maritalStatus: "",
  religion: "",
  aadhaarNo: "",
  qualification: "",
  profession: "",
  workAddress: "",
  vhpTenure: "",
  vhpPosition: "",
  vhpArea: "",
  vhpTraining: "",
  reference: "",
  otherInfo: "",
};

interface Props {
  data: MemberInfoFormData;
  onChange: (next: MemberInfoFormData) => void;
  sheetRef: React.RefObject<HTMLDivElement | null>;
}

export const MemberInfoFormA4: React.FC<Props> = ({
  data,
  onChange,
  sheetRef,
}) => {
  const set = <K extends keyof MemberInfoFormData>(
    key: K,
    value: MemberInfoFormData[K],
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

  return (
    <div
      ref={sheetRef}
      className="a4-sheet mx-auto flex flex-col justify-between bg-white px-[10mm] py-[8mm] text-black shadow-xl"
    >
      <div className="border-[1.5px] border-black">
        {/* Header */}
        <div className="grid grid-cols-[72px_1fr_72px] items-center border-b-[1.5px] border-black px-3 py-2">
          <div className="flex items-center justify-center">
            <img
              src="/form_preview_logo.jpeg"
              alt="Vishwa Hindu Parishad Logo"
              className="h-14 w-16 object-contain"
            />
          </div>
          <div className="text-center leading-tight">
            <div className="text-[22px] font-extrabold tracking-wide text-black">
              विश्व हिन्दू परिषद
            </div>
            <div className="text-[13px] font-bold text-black">(बजरंग दल)</div>
            <input
              type="text"
              value={data.districtUnit}
              onChange={(e) => set("districtUnit", e.target.value)}
              className="form-input mt-0.5 text-center text-[12px] font-semibold"
              aria-label="District Unit"
            />
          </div>
          <div className="flex items-center justify-center">
            <img
              src="/form_preview_logo.jpeg"
              alt="Vishwa Hindu Parishad Logo"
              className="h-14 w-16 object-contain"
            />
          </div>
        </div>

        {/* Form Title */}
        <div className="border-b-[1.5px] border-black bg-stone-50 py-1 text-center text-[13.5px] font-bold">
          सदस्य - कार्यकर्ता परिचय प्रपत्र / Member Information Form
        </div>

        {/* Name + Current Address + Photo */}
        <div className="grid grid-cols-[135px_1fr_118px] border-b border-black">
          {/* Row 1: Name */}
          <div className="flex items-center justify-center border-b border-r border-black px-2 py-2 text-center text-[11px] font-bold">
            नाम / Name
          </div>
          <div className="border-b border-r border-black px-2 py-1.5 flex items-center">
            <input
              type="text"
              value={data.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="पूरा नाम लिखें / Enter Full Name"
              className="form-input text-[12px] font-medium"
            />
          </div>
          {/* Photo Box spanning Name + Current Address */}
          <div className="row-span-2 flex flex-col">
            <PhotoField
              value={data.photoDataUrl}
              onChange={(val) => set("photoDataUrl", val)}
              labelHi="फ़ोटो"
              labelEn="Photo"
              defaultFacing="user"
              className="h-full min-h-[136px] w-full"
            />
          </div>

          {/* Row 2: Current Address */}
          <div className="flex flex-col items-center justify-center border-r border-black px-2 py-2 text-center text-[11px] font-bold leading-snug">
            <span>वर्तमान पता</span>
            <span>Current Address</span>
          </div>
          <div className="border-r border-black flex flex-col">
            <div className="border-b border-black px-2 py-1">
              <input
                type="text"
                value={data.currentAddressLine1}
                onChange={(e) => set("currentAddressLine1", e.target.value)}
                placeholder="मकान नं., सोसायटी / गली / House No., Street"
                className="form-input text-[11px]"
              />
            </div>
            <div className="border-b border-black px-2 py-1">
              <input
                type="text"
                value={data.currentAddressLine2}
                onChange={(e) => set("currentAddressLine2", e.target.value)}
                placeholder="क्षेत्र / लैंडमार्क / Area / Landmark"
                className="form-input text-[11px]"
              />
            </div>
            <div className="grid grid-cols-4 border-b border-black bg-stone-50 text-center text-[9.5px] font-bold">
              <div className="border-r border-black py-0.5 px-1">
                नगर/गांव/City/Village
              </div>
              <div className="border-r border-black py-0.5 px-1">
                तालुका/ज़िला/District
              </div>
              <div className="border-r border-black py-0.5 px-1">
                राज्य / State
              </div>
              <div className="py-0.5 px-1">पिनकोड / Pincode</div>
            </div>
            <div className="grid grid-cols-4 flex-1">
              <input
                type="text"
                value={data.currentCity}
                onChange={(e) => set("currentCity", e.target.value)}
                className="form-input border-r border-black px-1.5 py-1 text-center text-[11px]"
              />
              <input
                type="text"
                value={data.currentDistrict}
                onChange={(e) => set("currentDistrict", e.target.value)}
                className="form-input border-r border-black px-1.5 py-1 text-center text-[11px]"
              />
              <input
                type="text"
                value={data.currentState}
                onChange={(e) => set("currentState", e.target.value)}
                className="form-input border-r border-black px-1.5 py-1 text-center text-[11px]"
              />
              <input
                type="text"
                value={data.currentPincode}
                onChange={(e) => set("currentPincode", e.target.value)}
                className="form-input px-1.5 py-1 text-center text-[11px]"
              />
            </div>
          </div>
        </div>

        {/* Permanent Address */}
        <div className="grid grid-cols-[135px_1fr] border-b border-black">
          <div className="flex flex-col items-center justify-center border-r border-black px-2 py-2 text-center text-[11px] font-bold leading-snug">
            <span>स्थायी पता</span>
            <span>Permanent Address</span>
          </div>
          <div className="flex flex-col">
            <div className="grid grid-cols-4 border-b border-black bg-stone-50 text-center text-[9.5px] font-bold">
              <div className="border-r border-black py-0.5 px-1">
                नगर/गांव/City/Village
              </div>
              <div className="border-r border-black py-0.5 px-1">
                तालुका / District
              </div>
              <div className="border-r border-black py-0.5 px-1">
                राज्य / State
              </div>
              <div className="py-0.5 px-1">पिनकोड / Pincode</div>
            </div>
            <div className="grid grid-cols-4">
              <input
                type="text"
                value={data.permanentCity}
                onChange={(e) => set("permanentCity", e.target.value)}
                className="form-input border-r border-black px-1.5 py-1.5 text-center text-[11px]"
              />
              <input
                type="text"
                value={data.permanentDistrict}
                onChange={(e) => set("permanentDistrict", e.target.value)}
                className="form-input border-r border-black px-1.5 py-1.5 text-center text-[11px]"
              />
              <input
                type="text"
                value={data.permanentState}
                onChange={(e) => set("permanentState", e.target.value)}
                className="form-input border-r border-black px-1.5 py-1.5 text-center text-[11px]"
              />
              <input
                type="text"
                value={data.permanentPincode}
                onChange={(e) => set("permanentPincode", e.target.value)}
                className="form-input px-1.5 py-1.5 text-center text-[11px]"
              />
            </div>
          </div>
        </div>

        {/* Mobile No. */}
        <div className="grid grid-cols-[135px_1fr] border-b border-black">
          <div className="flex items-center justify-center border-r border-black px-2 py-1.5 text-center text-[11px] font-bold">
            दूरध्वनी क्र. / Mobile No.
          </div>
          <div className="grid grid-cols-2">
            <div className="flex items-center gap-1 border-r border-black px-2 py-1">
              <span className="text-[9px] font-bold whitespace-nowrap">
                WTSP NO. 1)
              </span>
              <input
                type="tel"
                value={data.mobile1}
                onChange={(e) => set("mobile1", e.target.value)}
                className="form-input text-[11px]"
              />
            </div>
            <div className="flex items-center gap-1 px-2 py-1">
              <span className="text-[10px] font-bold">2)</span>
              <input
                type="tel"
                value={data.mobile2}
                onChange={(e) => set("mobile2", e.target.value)}
                className="form-input text-[11px]"
              />
            </div>
          </div>
        </div>

        {/* Email ID */}
        <div className="grid grid-cols-[135px_1fr] border-b border-black">
          <div className="flex items-center justify-center border-r border-black px-2 py-1.5 text-center text-[11px] font-bold">
            ई-मेल आई.डी / Email ID
          </div>
          <div className="px-2 py-1">
            <input
              type="email"
              value={data.email}
              onChange={(e) => set("email", e.target.value)}
              className="form-input text-[11px]"
            />
          </div>
        </div>

        {/* Personal Information */}
        <div className="grid grid-cols-[135px_1fr] border-b border-black">
          <div className="flex flex-col items-center justify-center border-r border-black px-2 py-2 text-center text-[11px] font-bold leading-snug">
            <span>अन्य निजी जानकारी</span>
            <span>Personal Information</span>
          </div>
          <div className="flex flex-col">
            {/* Row 1: Birth Date & Age */}
            <div className="grid grid-cols-[120px_1fr_110px_1fr] border-b border-black">
              <div className="flex items-center justify-center border-r border-black bg-stone-50 px-1 py-1 text-center text-[10px] font-bold">
                जन्म तिथि / Birth Date
              </div>
              <input
                type="date"
                value={data.birthDate}
                onChange={(e) => handleDobChange(e.target.value)}
                className="form-input border-r border-black px-1.5 py-1 text-[11px]"
              />
              <div className="flex items-center justify-center border-r border-black bg-stone-50 px-1 py-1 text-center text-[10px] font-bold">
                आयु / Age
              </div>
              <input
                type="text"
                value={data.age}
                onChange={(e) => set("age", e.target.value)}
                className="form-input px-2 py-1 text-[11px]"
              />
            </div>

            {/* Row 2: Gender & Blood Group */}
            <div className="grid grid-cols-[120px_1fr_110px_1fr] border-b border-black">
              <div className="flex items-center justify-center border-r border-black bg-stone-50 px-1 py-1 text-center text-[10px] font-bold">
                लिंग / Gender
              </div>
              <select
                value={data.gender}
                onChange={(e) => set("gender", e.target.value)}
                className="form-input border-r border-black px-1.5 py-1 text-[11px]"
              >
                <option value="">-- चुनें / Select --</option>
                <option value="पुरुष / Male">पुरुष / Male</option>
                <option value="महिला / Female">महिला / Female</option>
                <option value="अन्य / Other">अन्य / Other</option>
              </select>
              <div className="flex items-center justify-center border-r border-black bg-stone-50 px-1 py-1 text-center text-[10px] font-bold">
                ब्लड ग्रुप / Blood Group
              </div>
              <select
                value={data.bloodGroup}
                onChange={(e) => set("bloodGroup", e.target.value)}
                className="form-input px-1.5 py-1 text-[11px]"
              >
                <option value="">-- Select --</option>
                {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            {/* Row 3: Marital Status & Religion */}
            <div className="grid grid-cols-[120px_1fr_110px_1fr] border-b border-black">
              <div className="flex items-center justify-center border-r border-black bg-stone-50 px-1 py-1 text-center text-[10px] font-bold leading-tight">
                वैवाहिक स्थिति / Marital Status
              </div>
              <select
                value={data.maritalStatus}
                onChange={(e) => set("maritalStatus", e.target.value)}
                className="form-input border-r border-black px-1.5 py-1 text-[11px]"
              >
                <option value="">-- चुनें / Select --</option>
                <option value="अविवाहित / Unmarried">अविवाहित / Unmarried</option>
                <option value="विवाहित / Married">विवाहित / Married</option>
              </select>
              <div className="flex items-center justify-center border-r border-black bg-stone-50 px-1 py-1 text-center text-[10px] font-bold">
                धर्म / Religion
              </div>
              <input
                type="text"
                value={data.religion}
                onChange={(e) => set("religion", e.target.value)}
                placeholder="हिन्दू / Hindu"
                className="form-input px-2 py-1 text-[11px]"
              />
            </div>

            {/* Row 4: Aadhaar Card No */}
            <div className="grid grid-cols-[200px_1fr]">
              <div className="flex items-center justify-center border-r border-black bg-stone-50 px-2 py-1.5 text-center text-[10.5px] font-bold">
                आधार कार्ड क्र. / Aadhaar Card No.
              </div>
              <input
                type="text"
                maxLength={14}
                value={data.aadhaarNo}
                onChange={(e) => set("aadhaarNo", e.target.value)}
                placeholder="XXXX XXXX XXXX"
                className="form-input px-2 py-1 text-[11px] tracking-wider"
              />
            </div>
          </div>
        </div>

        {/* Qualification, Profession, Work Address */}
        <div className="grid grid-cols-[135px_1fr] border-b border-black">
          <div className="flex items-center justify-center border-r border-black px-2 py-1.5 text-center text-[11px] font-bold">
            शिक्षा / Qualification
          </div>
          <input
            type="text"
            value={data.qualification}
            onChange={(e) => set("qualification", e.target.value)}
            className="form-input px-2 py-1.5 text-[11px]"
          />
        </div>

        <div className="grid grid-cols-[135px_1fr] border-b border-black">
          <div className="flex items-center justify-center border-r border-black px-2 py-1.5 text-center text-[11px] font-bold">
            व्यवसाय / Profession
          </div>
          <input
            type="text"
            value={data.profession}
            onChange={(e) => set("profession", e.target.value)}
            className="form-input px-2 py-1.5 text-[11px]"
          />
        </div>

        <div className="grid grid-cols-[135px_1fr] border-b border-black">
          <div className="flex items-center justify-center border-r border-black px-2 py-1.5 text-center text-[11px] font-bold">
            पता / Address
          </div>
          <input
            type="text"
            value={data.workAddress}
            onChange={(e) => set("workAddress", e.target.value)}
            placeholder="कार्यालय / व्यवसाय का पता (Office / Business Address)"
            className="form-input px-2 py-1.5 text-[11px]"
          />
        </div>

        {/* VHP Related Information */}
        <div className="grid grid-cols-[135px_1fr] border-b border-black">
          <div className="flex flex-col items-center justify-center border-r border-black px-2 py-2 text-center text-[11px] font-bold leading-snug">
            <span>वि.हि.प से जुड़ी जानकारी</span>
            <span>VHP Related Information</span>
          </div>
          <div className="flex flex-col">
            <div className="grid grid-cols-4 border-b border-black bg-stone-50 text-center text-[9.5px] font-bold leading-tight">
              <div className="border-r border-black p-1">
                संगठन में कालावधि
                <br />
                Organization Tenure
              </div>
              <div className="border-r border-black p-1">
                जवाबदारी / पद
                <br />
                Position
              </div>
              <div className="border-r border-black p-1">
                प्रखंड / ज़िला / प्रान्त
                <br />
                Village/City/District
              </div>
              <div className="p-1">
                प्रशिक्षण
                <br />
                Training
              </div>
            </div>
            <div className="grid grid-cols-4">
              <input
                type="text"
                value={data.vhpTenure}
                onChange={(e) => set("vhpTenure", e.target.value)}
                className="form-input border-r border-black px-1.5 py-2 text-center text-[11px]"
              />
              <input
                type="text"
                value={data.vhpPosition}
                onChange={(e) => set("vhpPosition", e.target.value)}
                className="form-input border-r border-black px-1.5 py-2 text-center text-[11px]"
              />
              <input
                type="text"
                value={data.vhpArea}
                onChange={(e) => set("vhpArea", e.target.value)}
                className="form-input border-r border-black px-1.5 py-2 text-center text-[11px]"
              />
              <input
                type="text"
                value={data.vhpTraining}
                onChange={(e) => set("vhpTraining", e.target.value)}
                className="form-input px-1.5 py-2 text-center text-[11px]"
              />
            </div>
          </div>
        </div>

        {/* Reference */}
        <div className="grid grid-cols-[135px_1fr] border-b border-black">
          <div className="flex items-center justify-center border-r border-black px-2 py-2 text-center text-[11px] font-bold">
            मार्गदर्शक / Reference
          </div>
          <input
            type="text"
            value={data.reference}
            onChange={(e) => set("reference", e.target.value)}
            className="form-input px-2 py-2 text-[11px]"
          />
        </div>

        {/* Other Information */}
        <div className="grid grid-cols-[135px_1fr]">
          <div className="flex flex-col items-center justify-center border-r border-black px-2 py-2 text-center text-[11px] font-bold leading-snug">
            <span>अन्य जानकारी</span>
            <span>Other Information</span>
          </div>
          <textarea
            rows={2}
            value={data.otherInfo}
            onChange={(e) => set("otherInfo", e.target.value)}
            className="form-input resize-none px-2 py-1.5 text-[11px]"
          />
        </div>
      </div>

      {/* Footer Disclaimer + Signatories */}
      <div className="pt-2 text-center">
        <p className="text-[10px] font-semibold leading-snug text-black">
          यह फॉर्म केवल संपर्क और जानकारी के लिए है। इसे किसी भी अन्य उद्देश्य के लिए उपयोग न करें।
        </p>
        <p className="text-[9.5px] leading-snug text-stone-800">
          This form is only for contact and information. Do not use this form for any other purposes.
        </p>

        <div className="mt-7 grid grid-cols-3 px-6 text-[13px] font-extrabold text-black">
          <div className="text-left">प्रखंड अध्यक्ष</div>
          <div className="text-center">प्रखंड मंत्री</div>
          <div className="text-right">प्रखंड संयोजक</div>
        </div>
      </div>
    </div>
  );
};

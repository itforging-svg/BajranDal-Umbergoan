import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const memberInfoFields = {
  districtUnit: v.string(),
  name: v.string(),
  photoStorageId: v.optional(v.id("_storage")),
  currentAddressLine1: v.string(),
  currentAddressLine2: v.string(),
  currentCity: v.string(),
  currentDistrict: v.string(),
  currentState: v.string(),
  currentPincode: v.string(),
  permanentCity: v.string(),
  permanentDistrict: v.string(),
  permanentState: v.string(),
  permanentPincode: v.string(),
  mobile1: v.string(),
  mobile2: v.string(),
  email: v.string(),
  birthDate: v.string(),
  age: v.string(),
  gender: v.string(),
  bloodGroup: v.string(),
  maritalStatus: v.string(),
  religion: v.string(),
  aadhaarNo: v.string(),
  qualification: v.string(),
  profession: v.string(),
  workAddress: v.string(),
  vhpTenure: v.string(),
  vhpPosition: v.string(),
  vhpArea: v.string(),
  vhpTraining: v.string(),
  reference: v.string(),
  otherInfo: v.string(),
};

const membershipAppFields = {
  applicationId: v.string(),
  applicationDate: v.string(),
  membershipType: v.string(),
  khandUnit: v.string(),
  fullName: v.string(),
  birthDate: v.string(),
  age: v.string(),
  gender: v.string(),
  bloodGroup: v.string(),
  maritalStatus: v.string(),
  religion: v.string(),
  language: v.string(),
  photoStorageId: v.optional(v.id("_storage")),
  mobileNumber: v.string(),
  whatsappNumber: v.string(),
  email: v.string(),
  currentAddress: v.string(),
  permanentAddress: v.string(),
  qualification: v.string(),
  profession: v.string(),
  designationWorkPlace: v.string(),
  officeAddress: v.string(),
  aadhaarNumber: v.string(),
  aadhaarFrontStorageId: v.optional(v.id("_storage")),
  aadhaarBackStorageId: v.optional(v.id("_storage")),
  otherIdStorageId: v.optional(v.id("_storage")),
  referenceName: v.string(),
  referenceMobile: v.string(),
  declarationDate: v.string(),
  membershipStatus: v.string(),
  membershipId: v.string(),
  verifiedBy: v.string(),
  remarks: v.string(),
};

export const saveMemberInfoForm = mutation({
  args: memberInfoFields,
  handler: async (ctx, args) => {
    return await ctx.db.insert("memberInfoForms", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

export const updateMemberInfoForm = mutation({
  args: {
    id: v.id("memberInfoForms"),
    clearPhoto: v.optional(v.boolean()),
    ...memberInfoFields,
  },
  handler: async (ctx, { id, clearPhoto, ...fields }) => {
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Record not found.");

    const nextPhotoId = clearPhoto
      ? undefined
      : (fields.photoStorageId ?? existing.photoStorageId);

    await ctx.db.patch(id, {
      ...fields,
      photoStorageId: nextPhotoId,
      updatedAt: Date.now(),
    });
    return id;
  },
});

export const deleteMemberInfoForm = mutation({
  args: { id: v.id("memberInfoForms") },
  handler: async (ctx, { id }) => {
    await ctx.db.delete(id);
  },
});

export const listMemberInfoForms = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("memberInfoForms")
      .withIndex("by_createdAt")
      .order("desc")
      .take(100);

    return await Promise.all(
      rows.map(async (row) => ({
        ...row,
        photoUrl: row.photoStorageId
          ? await ctx.storage.getUrl(row.photoStorageId)
          : null,
      })),
    );
  },
});

export const saveMembershipApplication = mutation({
  args: membershipAppFields,
  handler: async (ctx, args) => {
    return await ctx.db.insert("membershipApplications", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

export const updateMembershipApplication = mutation({
  args: {
    id: v.id("membershipApplications"),
    clearPhoto: v.optional(v.boolean()),
    clearAadhaarFront: v.optional(v.boolean()),
    clearAadhaarBack: v.optional(v.boolean()),
    clearOtherId: v.optional(v.boolean()),
    ...membershipAppFields,
  },
  handler: async (
    ctx,
    {
      id,
      clearPhoto,
      clearAadhaarFront,
      clearAadhaarBack,
      clearOtherId,
      ...fields
    },
  ) => {
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Record not found.");

    await ctx.db.patch(id, {
      ...fields,
      photoStorageId: clearPhoto
        ? undefined
        : (fields.photoStorageId ?? existing.photoStorageId),
      aadhaarFrontStorageId: clearAadhaarFront
        ? undefined
        : (fields.aadhaarFrontStorageId ?? existing.aadhaarFrontStorageId),
      aadhaarBackStorageId: clearAadhaarBack
        ? undefined
        : (fields.aadhaarBackStorageId ?? existing.aadhaarBackStorageId),
      otherIdStorageId: clearOtherId
        ? undefined
        : (fields.otherIdStorageId ?? existing.otherIdStorageId),
      updatedAt: Date.now(),
    });
    return id;
  },
});

export const deleteMembershipApplication = mutation({
  args: { id: v.id("membershipApplications") },
  handler: async (ctx, { id }) => {
    await ctx.db.delete(id);
  },
});

export const listMembershipApplications = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("membershipApplications")
      .withIndex("by_createdAt")
      .order("desc")
      .take(100);

    return await Promise.all(
      rows.map(async (row) => ({
        ...row,
        photoUrl: row.photoStorageId
          ? await ctx.storage.getUrl(row.photoStorageId)
          : null,
        aadhaarFrontUrl: row.aadhaarFrontStorageId
          ? await ctx.storage.getUrl(row.aadhaarFrontStorageId)
          : null,
        aadhaarBackUrl: row.aadhaarBackStorageId
          ? await ctx.storage.getUrl(row.aadhaarBackStorageId)
          : null,
        otherIdUrl: row.otherIdStorageId
          ? await ctx.storage.getUrl(row.otherIdStorageId)
          : null,
      })),
    );
  },
});

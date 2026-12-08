import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./lib/session";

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
    if (!args.name.trim() || !args.mobile1.trim()) {
      throw new Error("Name and Mobile No. are required.");
    }
    return await ctx.db.insert("memberInfoForms", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

export const updateMemberInfoForm = mutation({
  args: {
    token: v.string(),
    id: v.id("memberInfoForms"),
    clearPhoto: v.optional(v.boolean()),
    ...memberInfoFields,
  },
  handler: async (ctx, { token, id, clearPhoto, ...fields }) => {
    await requireAdmin(ctx, token);
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Record not found.");

    const nextPhotoId = clearPhoto
      ? undefined
      : (fields.photoStorageId ?? existing.photoStorageId);

    if (
      existing.photoStorageId &&
      existing.photoStorageId !== nextPhotoId
    ) {
      await ctx.storage.delete(existing.photoStorageId);
    }

    await ctx.db.patch(id, {
      ...fields,
      photoStorageId: nextPhotoId,
      updatedAt: Date.now(),
    });
    return id;
  },
});

export const deleteMemberInfoForm = mutation({
  args: { token: v.string(), id: v.id("memberInfoForms") },
  handler: async (ctx, { token, id }) => {
    await requireAdmin(ctx, token);
    const existing = await ctx.db.get(id);
    if (!existing) return;
    if (existing.photoStorageId) {
      await ctx.storage.delete(existing.photoStorageId);
    }
    await ctx.db.delete(id);
  },
});

export const listMemberInfoForms = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireAdmin(ctx, token);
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
    if (!args.fullName.trim() || !args.mobileNumber.trim()) {
      throw new Error("Full Name and Mobile Number are required.");
    }
    return await ctx.db.insert("membershipApplications", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

export const updateMembershipApplication = mutation({
  args: {
    token: v.string(),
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
      token,
      id,
      clearPhoto,
      clearAadhaarFront,
      clearAadhaarBack,
      clearOtherId,
      ...fields
    },
  ) => {
    await requireAdmin(ctx, token);
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Record not found.");

    const nextPhotoId = clearPhoto
      ? undefined
      : (fields.photoStorageId ?? existing.photoStorageId);
    const nextFrontId = clearAadhaarFront
      ? undefined
      : (fields.aadhaarFrontStorageId ?? existing.aadhaarFrontStorageId);
    const nextBackId = clearAadhaarBack
      ? undefined
      : (fields.aadhaarBackStorageId ?? existing.aadhaarBackStorageId);
    const nextOtherId = clearOtherId
      ? undefined
      : (fields.otherIdStorageId ?? existing.otherIdStorageId);

    const toDelete = [
      [existing.photoStorageId, nextPhotoId],
      [existing.aadhaarFrontStorageId, nextFrontId],
      [existing.aadhaarBackStorageId, nextBackId],
      [existing.otherIdStorageId, nextOtherId],
    ] as const;

    for (const [oldId, newId] of toDelete) {
      if (oldId && oldId !== newId) {
        await ctx.storage.delete(oldId);
      }
    }

    await ctx.db.patch(id, {
      ...fields,
      photoStorageId: nextPhotoId,
      aadhaarFrontStorageId: nextFrontId,
      aadhaarBackStorageId: nextBackId,
      otherIdStorageId: nextOtherId,
      updatedAt: Date.now(),
    });
    return id;
  },
});

export const deleteMembershipApplication = mutation({
  args: { token: v.string(), id: v.id("membershipApplications") },
  handler: async (ctx, { token, id }) => {
    await requireAdmin(ctx, token);
    const existing = await ctx.db.get(id);
    if (!existing) return;
    const ids = [
      existing.photoStorageId,
      existing.aadhaarFrontStorageId,
      existing.aadhaarBackStorageId,
      existing.otherIdStorageId,
    ];
    for (const storageId of ids) {
      if (storageId) {
        await ctx.storage.delete(storageId);
      }
    }
    await ctx.db.delete(id);
  },
});

export const listMembershipApplications = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireAdmin(ctx, token);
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

import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { SupportedCurrency, SupportedLanguage } from "@/types/finance";
import type { TaxpayerCategory } from "@/services/bd-tax-preview";

export type UserRole = "user" | "pro" | "admin";
export type AuthProviderType = "credentials" | "google";

export interface UserPreferences {
  currency: SupportedCurrency;
  language: SupportedLanguage;
  financialYearStart: 7 | 1;
  taxpayerCategory: TaxpayerCategory;
}

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  passwordHash?: string;
  image?: string;
  provider: AuthProviderType;
  role: UserRole;
  emailVerified: Date | null;
  preferences: UserPreferences;
  encryptedTin?: string;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      select: false,
    },
    image: {
      type: String,
      trim: true,
    },
    provider: {
      type: String,
      enum: ["credentials", "google"],
      default: "credentials",
    },
    role: {
      type: String,
      enum: ["user", "pro", "admin"],
      default: "user",
    },
    emailVerified: {
      type: Date,
      default: null,
    },
    preferences: {
      currency: {
        type: String,
        enum: ["BDT", "USD"],
        default: "BDT",
      },
      language: {
        type: String,
        enum: ["en", "bn"],
        default: "en",
      },
      financialYearStart: {
        type: Number,
        enum: [7, 1],
        default: 7,
      },
      taxpayerCategory: {
        type: String,
        enum: [
          "general",
          "woman_senior",
          "disabled_third_gender",
          "freedom_fighter",
        ],
        default: "general",
      },
    },
    encryptedTin: {
      type: String,
      select: false,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

export const UserModel: Model<IUser> =
  (mongoose.models.User as Model<IUser>) ||
  mongoose.model<IUser>("User", userSchema);

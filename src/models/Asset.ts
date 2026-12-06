import mongoose, { Schema, type Document, type Model } from "mongoose";

export type ManualAssetCategory =
  | "gold"
  | "real_estate"
  | "bank_deposit"
  | "other";

export interface IAsset extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  category: ManualAssetCategory;
  name: string;
  currentValue: number;
  purchaseValue: number;
  acquisitionDate?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const assetSchema = new Schema<IAsset>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    category: {
      type: String,
      enum: ["gold", "real_estate", "bank_deposit", "other"],
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    currentValue: {
      type: Number,
      required: true,
      min: 0,
    },
    purchaseValue: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    acquisitionDate: {
      type: Date,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
    },
  },
  {
    timestamps: true,
  }
);

assetSchema.index({ userId: 1, category: 1 });

export const AssetModel: Model<IAsset> =
  (mongoose.models.Asset as Model<IAsset>) ||
  mongoose.model<IAsset>("Asset", assetSchema);

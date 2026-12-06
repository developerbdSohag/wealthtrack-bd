import mongoose, { Schema, type Document, type Model } from "mongoose";

export type AuthTokenType = "email_verification" | "password_reset";

export interface IAuthToken extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  email: string;
  type: AuthTokenType;
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
}

const authTokenSchema = new Schema<IAuthToken>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["email_verification", "password_reset"],
      required: true,
    },
    tokenHash: {
      type: String,
      required: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

authTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
authTokenSchema.index({ email: 1, type: 1 });

export const AuthTokenModel: Model<IAuthToken> =
  (mongoose.models.AuthToken as Model<IAuthToken>) ||
  mongoose.model<IAuthToken>("AuthToken", authTokenSchema);

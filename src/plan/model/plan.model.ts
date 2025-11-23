//plan

import mongoose from "mongoose";

interface Iplan {
  userId: mongoose.ObjectId;
  plan_name: "gold" | "silver" | "premium" | "platinum";
  payment_ss: string;
  status: "pending" | "approved" | "rejected";
  adminComment?: string;
}

const planSchema = new mongoose.Schema<Iplan>(
  {
    userId: {
      type: mongoose.Schema.ObjectId,
      ref: "UserModel",
      required: true,
    },
    plan_name: {
      type: String,
      required: true,
      enum: ["gold", "silver", "premium", "platinum"],
    },
    payment_ss: {
      type: String,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    adminComment: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

export const planmodel = mongoose.model<Iplan>("plan", planSchema);
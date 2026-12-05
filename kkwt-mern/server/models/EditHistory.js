import mongoose from "mongoose";

const editHistorySchema = new mongoose.Schema(
  {
    adminName: { type: String, default: "Admin" },
    action: {
      type: String,
      enum: ["CREATED", "UPDATED", "RESTOCKED", "DELETED"],
      required: true,
    },
    productName: { type: String, required: true },
    details: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model("EditHistory", editHistorySchema);
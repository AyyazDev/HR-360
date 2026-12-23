import mongoose from "mongoose";

const ref = { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true };

const schema = new mongoose.Schema(
  {
    from: ref,
    to: ref,
    text: { type: String, default: "", maxlength: [2000, "Message is too long (2000 characters max)"] },
    readAt: Date,
    editedAt: Date,
    deletedAt: Date,
  },
  { timestamps: true }
);
schema.index({ from: 1, to: 1, createdAt: -1 });
schema.index({ to: 1, readAt: 1 });

export default mongoose.model("ChatMessage", schema);

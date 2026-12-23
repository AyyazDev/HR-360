import mongoose from "mongoose";

const connectDatabase = async () => {
  if (!process.env.MONGO_URL) {
    throw new Error("MONGO_URL is not defined. Check your environment variables.");
  }
  mongoose.set("strictQuery", false);
  await mongoose.connect(process.env.MONGO_URL, { serverSelectionTimeoutMS: 8000 });
  console.log("MongoDB connected");
};

export default connectDatabase;

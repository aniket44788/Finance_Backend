import mongoose from "mongoose";

const db = async (req, res) => {
  await mongoose.connect(process.env.DB_URL);
  console.log("database is connected");
};

export default db;

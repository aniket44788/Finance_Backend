import dotenv from "dotenv";
dotenv.config();
import express from "express";
import db from "./config/db.js";
import userRouter from "./Routes/userRoute.js";
import cors from "cors";
import transactionRouter from "./Routes/transactionRoute.js";

const port = process.env.PORT;
db();
const app = express();
app.use(
  cors({
    origin: "*", // your frontend URL
    credentials: true,
  }),
);

app.use(express.json()); // JSON body
app.use(express.urlencoded({ extended: true })); // form-urlencoded

app.use("/user", userRouter);

app.use("/transaction", transactionRouter);

app.get("/", (req, res) => {
  res.send("Server is running live");
});

app.listen(port, () => {
  console.log("Server is live ");
});

import express from "express";
import userAuth from "../Middlewares/userAuth.js";
import { categorySummary, getTransactions, monthlyReport } from "../Controllers/transactionController.js";

const transactionRouter = express.Router();

transactionRouter.get("/", userAuth, getTransactions);


transactionRouter.get("/" , userAuth, getTransactions)

transactionRouter.get("/category-summary", userAuth, categorySummary);

transactionRouter.get("/monthly", userAuth, monthlyReport);

export default transactionRouter;

import express from "express";
import {
  register,
  login,
  addMoney,
  spendMoney,
  getUserProfile,
} from "../Controllers/userController.js";
import userAuth from "../Middlewares/userAuth.js";

const userRouter = express.Router();

userRouter.post("/register", register);
userRouter.post("/login", login);

userRouter.post("/add-money", userAuth, addMoney);

userRouter.post("/spend-money", userAuth, spendMoney);

userRouter.get("/profile" , userAuth , getUserProfile)

export default userRouter;


import {
  ownerOnly,
  getAccount,
  updateAccount,
  updatePassword,
} from "../controllers/AccountController.js";
import { accountLimit } from "../middlewares/rateLimit.js";
import { loginLimit, enquiryLimit } from "../middlewares/rateLimit.js";
import { objectId, bodyObject } from "../utils/requestValidation.js";
import express from "express";
import {
  clientEnquiry,
  deleteUser,
  getUsers,
  handleBlock,
  myDetails,
  userLogin,
  userLogout,
  userRegistration,
} from "../controllers/UserController.js";
import { authenticate, validateUser } from "../middlewares/authentication.js";
const router = express.Router();
router.param("id", (_req, _res, next, value) => {
  objectId(value, "id");
  next();
});

router.get("/users/me", authenticate, myDetails);
router.post(
  "/users/register",
  authenticate,
  bodyObject,
  validateUser,
  userRegistration,
);
router.post("/users/login", loginLimit, bodyObject, userLogin);
router.post("/users/logout", userLogout);
router.post("/users/client-enquiry", enquiryLimit, bodyObject, clientEnquiry);
router.get("/users", authenticate, getUsers);
router.get("/users/account", authenticate, ownerOnly, getAccount);
router.patch(
  "/users/account",
  authenticate,
  ownerOnly,
  accountLimit,
  bodyObject,
  updateAccount,
);
router.patch(
  "/users/account/password",
  authenticate,
  ownerOnly,
  accountLimit,
  bodyObject,
  updatePassword,
);
router.patch("/users/:id", authenticate, bodyObject, handleBlock);
router.delete("/users/:id", authenticate, deleteUser);

export default router;

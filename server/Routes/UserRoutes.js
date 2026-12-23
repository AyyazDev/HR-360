import { renameEverywhere } from "../utils/rename.js";
import crypto from "crypto";
import express from "express";
import asyncHandler from "express-async-handler";
import { protect, admin } from "../Middleware/AuthMiddleware.js";
import generateToken from "../utils/generateToken.js";
import { requireText, checkRole, checkEmail, checkPassword, fail, escapeRegex } from "../utils/validate.js";
import { mailReady, sendMail } from "../utils/mail.js";
import { isDemo } from "../utils/demo.js";
import User from "../Models/UserModel.js";
import { employeeByEmail } from "../utils/hr.js";

const userRouter = express.Router();

const publicUser = (user) => ({
  _id: user._id,
  role: user.role,
  name: user.name,
  email: user.email,
  isAdmin: user.role === "Admin",
});

const profileView = async (id, role) => {
  const user = await User.findById(id).select("-password");
  user.role = role; // differs from the stored one only for the testing account
  const employee = await employeeByEmail(user.email);
  return {
    ...publicUser(user),
    phone: user.phone || "",
    avatar: user.avatar || employee?.image || "",
    ownAvatar: Boolean(user.avatar),
    createdAt: user.createdAt,
    employee: employee && { dept: employee.dept, designation: employee.designation, joinDate: employee.joinDate },
  };
};

// Verified with Google when RECAPTCHA_SECRET is set in the environment.
const checkCaptcha = async (res, token) => {
  const secret = process.env.RECAPTCHA_SECRET;
  if (!secret) return;
  if (typeof token !== "string" || !token) fail(res, "Please tick the reCAPTCHA box first.");
  const reply = await fetch("https://www.google.com/recaptcha/api/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token }),
  });
  const result = await reply.json();
  if (!result.success) {
    process.stderr.write(`reCAPTCHA failed: ${result["error-codes"]}\n`);
    fail(res, "reCAPTCHA check failed. Please tick the box again.");
  }
};

// LOGIN
userRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { role, email, password, captcha } = req.body || {};
    requireText(res, { Role: role, Email: email, Password: password });
    await checkCaptcha(res, captcha);

    // the shared testing account signs in as whichever role was picked
    const demo = isDemo(email);
    if (demo) checkRole(res, role);
    const user = await User.findOne(demo ? { email: email.trim().toLowerCase() } : { role, email });
    if (!user || !(await user.matchPassword(password))) {
      fail(res, "Invalid email, password or role", 401);
    }
    if (demo) user.role = role;
    else if ((await employeeByEmail(user.email))?.status === "Inactive") {
      fail(res, "This account is inactive. Please contact your HR admin.", 403);
    }
    res.json({ ...publicUser(user), avatar: user.avatar || "", token: generateToken(user._id, demo ? role : undefined) });
  })
);

// FORGOT PASSWORD: a 6-digit code by email, valid for 5 minutes.
const CODE_MINUTES = 5;
const hashCode = (code) => crypto.createHash("sha256").update(`${code}.${process.env.JWT_SECRET}`).digest("hex");
const byEmail = (email) => ({ email: new RegExp(`^${escapeRegex(email.trim())}$`, "i") });

userRouter.post(
  "/forgot-password",
  asyncHandler(async (req, res) => {
    const { email, captcha } = req.body || {};
    requireText(res, { Email: email });
    checkEmail(res, email.trim());
    await checkCaptcha(res, captcha);
    if (!mailReady()) fail(res, "Email sending is not set up yet. Please ask your HR admin.", 503);

    if (isDemo(email)) fail(res, "This is the testing account. Its password cannot be changed.");
    const user = await User.findOne(byEmail(email)).select("+resetExpires +resetCount +resetWindow");
    if (!user) fail(res, "This email is not registered.", 404);

    const now = Date.now();
    // one code a minute, five an hour
    if (user.resetExpires && user.resetExpires - now > (CODE_MINUTES - 1) * 60000) fail(res, "A code was just sent. Please wait a minute before asking again.", 429);
    const sameHour = user.resetWindow && now - user.resetWindow < 3600000;
    if (sameHour && user.resetCount >= 5) fail(res, "Too many codes requested. Please try again in an hour.", 429);

    const code = String(crypto.randomInt(100000, 1000000));
    await User.updateOne(
      { _id: user._id },
      {
        resetCode: hashCode(code),
        resetExpires: new Date(now + CODE_MINUTES * 60000),
        resetTries: 0,
        resetCount: sameHour ? user.resetCount + 1 : 1,
        resetWindow: sameHour ? user.resetWindow : new Date(now),
      }
    );
    try {
      await sendMail({
        to: user.email,
        subject: "Your HR 360 password reset code",
        text: `Hello ${user.name},\n\nYour code is ${code}. It expires in ${CODE_MINUTES} minutes.\n\nIf you did not ask for this, ignore this email.`,
      });
    } catch (error) {
      await User.updateOne({ _id: user._id }, { $unset: { resetCode: 1, resetExpires: 1 } });
      process.stderr.write(`Mail failed: ${error.message}\n`);
      fail(res, "The email could not be sent. Please try again later.", 502);
    }
    res.json({ message: "A code has been sent to your email." });
  })
);

userRouter.post(
  "/reset-password",
  asyncHandler(async (req, res) => {
    const { email, code, password } = req.body || {};
    requireText(res, { Email: email, Code: code, Password: password });
    checkPassword(res, password);

    // counting the try in the same step stops parallel guessing
    const user = await User.findOneAndUpdate(
      { ...byEmail(email), resetExpires: { $gt: new Date() }, resetTries: { $lt: 5 } },
      { $inc: { resetTries: 1 } },
      { returnDocument: "after" }
    ).select("+resetCode");
    const wrong = "The code is wrong or has expired. Please ask for a new one.";
    if (!user || user.resetCode !== hashCode(code.trim())) fail(res, wrong);

    user.password = password;
    user.resetCode = undefined;
    user.resetExpires = undefined;
    await user.save();
    res.json({ message: "Password changed. You can sign in now." });
  })
);

// CREATE ACCOUNT (admins only)
userRouter.post(
  "/",
  protect,
  admin,
  asyncHandler(async (req, res) => {
    const { role, name, email, password, phone } = req.body || {};
    requireText(res, { Role: role, Name: name, Email: email, Password: password });
    checkRole(res, role);
    checkEmail(res, email);
    checkPassword(res, password);

    if (await User.findOne({ email })) fail(res, "A user with this email already exists");

    const user = await User.create({ role, name, email, password, phone: typeof phone === "string" ? phone : "" });
    res.status(201).json(publicUser(user));
  })
);

userRouter.get(
  "/profile",
  protect,
  asyncHandler(async (req, res) => res.json(await profileView(req.user._id, req.user.role)))
);

// Users change their own name, phone, photo and password. Role and email are
// managed by the admin (email links the login to the employee record).
userRouter.put(
  "/profile",
  protect,
  asyncHandler(async (req, res) => {
    const { name, phone, avatar, currentPassword, password } = req.body || {};
    const user = await User.findById(req.user._id);
    if (isDemo(user.email)) fail(res, "The testing account profile cannot be changed.", 403);

    const oldName = user.name;
    if (name !== undefined) {
      requireText(res, { Name: name });
      if (name.length > 40) fail(res, "Name is too long");
      user.name = name.trim();
    }
    if (phone !== undefined) {
      if (typeof phone !== "string" || !/^[0-9+\- ]{0,20}$/.test(phone)) fail(res, "Phone number is not valid");
      user.phone = phone;
    }
    if (avatar !== undefined) {
      const ok = avatar === "" || (typeof avatar === "string" && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(avatar));
      if (!ok || avatar.length > 150000) fail(res, "Please choose a smaller JPG or PNG photo");
      user.avatar = avatar;
    }
    if (password) {
      checkPassword(res, password);
      if (typeof currentPassword !== "string" || !(await user.matchPassword(currentPassword)))
        fail(res, "Your current password is not correct");
      user.password = password;
    }
    await user.save();
    if (oldName !== user.name) await renameEverywhere(user._id, oldName, user.name);
    res.json(await profileView(user._id, req.user.role));
  })
);

userRouter.get(
  "/",
  protect,
  admin,
  asyncHandler(async (req, res) => {
    res.json(await User.find({}).select("-password"));
  })
);

// Remove a client's login. Staff logins are removed together with their record in People.
userRouter.delete(
  "/:id",
  protect,
  admin,
  asyncHandler(async (req, res) => {
    if (isDemo(req.user.email)) fail(res, "The testing account cannot delete accounts.", 403);
    const user = await User.findOneAndDelete({ _id: req.params.id, role: "Client" });
    if (!user) fail(res, "Client not found", 404);
    res.json({ message: "Client removed" });
  })
);

export default userRouter;

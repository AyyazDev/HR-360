// Private one-to-one chat. Every query is limited to the signed-in user, so
// nobody can read or change a conversation they are not part of.
import express from "express";
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import { protect } from "../Middleware/AuthMiddleware.js";
import ChatMessage from "../Models/ChatModel.js";
import User from "../Models/UserModel.js";
import Employee from "../Models/EmployeeModel.js";
import { fail } from "../utils/validate.js";

const chatRoute = express.Router();
const PAGE = 50;
const ONLINE_MS = 40 * 1000;

chatRoute.use(
  protect,
  asyncHandler(async (req, res, next) => {
    // updateOne skips the password hook and does not touch other fields.
    await User.updateOne({ _id: req.user._id }, { lastSeen: new Date() }, { timestamps: false });
    next();
  })
);

const textFrom = (req, res) => {
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!text) fail(res, "Message cannot be empty");
  return text;
};

const otherUser = async (req, res) => {
  const { userId } = req.params;
  const user =
    mongoose.isValidObjectId(userId) && userId !== String(req.user._id) && (await User.findById(userId));
  if (!user) fail(res, "User not found", 404);
  return user;
};

const view = (m) => ({
  _id: m._id,
  from: m.from,
  to: m.to,
  text: m.deletedAt ? "" : m.text,
  createdAt: m.createdAt,
  readAt: m.readAt,
  editedAt: m.editedAt,
  deleted: Boolean(m.deletedAt),
});

chatRoute.get(
  "/unread",
  asyncHandler(async (req, res) => {
    res.json({
      count: await ChatMessage.countDocuments({ to: req.user._id, readAt: null, deletedAt: null }),
    });
  })
);

chatRoute.get(
  "/avatars",
  asyncHandler(async (req, res) => {
    // their own uploaded photo, otherwise the one on their record in People
    const [users, employees] = await Promise.all([
      User.find({}).select("email avatar").lean(),
      Employee.find({ image: { $nin: [null, ""] } }).select("email image").lean(),
    ]);
    const images = new Map(employees.map((e) => [e.email.trim().toLowerCase(), e.image]));
    res.json(
      users
        .map((u) => ({ _id: u._id, avatar: u.avatar || images.get(u.email.trim().toLowerCase()) }))
        .filter((u) => u.avatar)
    );
  })
);

chatRoute.get(
  "/contacts",
  asyncHandler(async (req, res) => {
    const me = req.user._id;
    const [users, threads] = await Promise.all([
      User.find({ _id: { $ne: me } }).select("name role lastSeen").lean(),
      ChatMessage.aggregate([
        { $match: { $or: [{ from: me }, { to: me }] } },
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: { $cond: [{ $eq: ["$from", me] }, "$to", "$from"] },
            last: { $first: "$$ROOT" },
            unread: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$to", me] },
                      { $not: ["$readAt"] },
                      { $not: ["$deletedAt"] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
    ]);
    const byUser = new Map(threads.map((t) => [String(t._id), t]));
    const contacts = users.map((u) => {
      const thread = byUser.get(String(u._id));
      return {
        _id: u._id,
        name: u.name,
        role: u.role,
        online: Boolean(u.lastSeen && Date.now() - u.lastSeen.getTime() < ONLINE_MS),
        lastSeen: u.lastSeen,
        unread: thread ? thread.unread : 0,
        last: thread ? view(thread.last) : null,
      };
    });
    // newest conversation first, then everyone else by name
    const time = (c) => (c.last ? new Date(c.last.createdAt).getTime() : 0);
    contacts.sort((a, b) => time(b) - time(a) || a.name.localeCompare(b.name));
    res.json(contacts);
  })
);

chatRoute.get(
  "/:userId",
  asyncHandler(async (req, res) => {
    const other = await otherUser(req, res);
    const me = req.user._id;
    await ChatMessage.updateMany({ from: other._id, to: me, readAt: null }, { readAt: new Date() });

    const filter = { $or: [{ from: me, to: other._id }, { from: other._id, to: me }] };
    const before = new Date(req.query.before || "");
    if (!Number.isNaN(before.getTime())) filter.createdAt = { $lt: before };

    const found = await ChatMessage.find(filter).sort({ createdAt: -1 }).limit(PAGE + 1);
    res.json({ messages: found.slice(0, PAGE).reverse().map(view), hasMore: found.length > PAGE });
  })
);

chatRoute.post(
  "/:userId",
  asyncHandler(async (req, res) => {
    const other = await otherUser(req, res);
    const message = await ChatMessage.create({ from: req.user._id, to: other._id, text: textFrom(req, res) });
    res.status(201).json(view(message));
  })
);

// Only the sender can edit or delete a message.
const ownMessage = async (req, res) => {
  const message =
    mongoose.isValidObjectId(req.params.id) &&
    (await ChatMessage.findOne({ _id: req.params.id, from: req.user._id, deletedAt: null }));
  if (!message) fail(res, "Message not found", 404);
  return message;
};

chatRoute.put(
  "/messages/:id",
  asyncHandler(async (req, res) => {
    const message = await ownMessage(req, res);
    message.text = textFrom(req, res);
    message.editedAt = new Date();
    res.json(view(await message.save()));
  })
);

chatRoute.delete(
  "/messages/:id",
  asyncHandler(async (req, res) => {
    const message = await ownMessage(req, res);
    message.text = "";
    message.deletedAt = new Date();
    res.json(view(await message.save()));
  })
);

export default chatRoute;

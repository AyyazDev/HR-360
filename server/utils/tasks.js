export const visibleTo = (user) =>
  user.role === "Admin" ? {} : { $or: [{ createdBy: user._id }, { assignee: user._id }] };

// Older tasks used "Complete" / "Incomplete".
export const statusOf = (value = "") => {
  if (["todo", "progress", "review", "done"].includes(value)) return value;
  return /^complete/i.test(value) ? "done" : "todo";
};

// Some old tasks stored dates as DD-MM-YYYY.
export const dateOf = (value = "") => {
  const old = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value);
  return old ? `${old[3]}-${old[2]}-${old[1]}` : value;
};

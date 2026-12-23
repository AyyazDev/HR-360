export const ROLES = ["Admin", "Employee", "Client"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD = /^(?=.*[0-9])(?=.*[^A-Za-z0-9]).{6,20}$/;

export const fail = (res, message, status = 400) => {
  res.status(status);
  throw new Error(message);
};

// Strings only: this also blocks query objects such as { "$ne": null }.
export const requireText = (res, fields) => {
  for (const [name, value] of Object.entries(fields)) {
    if (typeof value !== "string" || !value.trim()) fail(res, `${name} is required`);
  }
};

export const checkRole = (res, role) => {
  if (!ROLES.includes(role)) fail(res, "Role must be Admin, Employee or Client");
};

export const checkEmail = (res, email) => {
  if (!EMAIL.test(email)) fail(res, "Please enter a valid email address");
};

export const checkPassword = (res, password) => {
  if (typeof password !== "string" || !PASSWORD.test(password))
    fail(res, "Password must be 6-20 characters with at least one number and one special character");
};

// Copy only the fields that were actually sent (0 is a valid value).
export const assignSent = (doc, body, keys) => {
  for (const key of keys) {
    if (body[key] !== undefined && body[key] !== null && body[key] !== "") doc[key] = body[key];
  }
};

export const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

import jwt from "jsonwebtoken";

// role is only set for the testing account
const generateToken = (id, role) => {
  return jwt.sign(role ? { id, role } : { id }, process.env.JWT_SECRET, {
    expiresIn: "30d",
  });
};

export default generateToken;
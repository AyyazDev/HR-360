import React from "react";

const initials = (name = "") => name.trim().slice(0, 2).toUpperCase();

const Avatar = ({ name, src, small }) => (
  <span className={`chat-avatar${small ? " avatar-sm" : ""}`}>
    {src ? <img src={src} alt="" /> : initials(name)}
  </span>
);

export default Avatar;

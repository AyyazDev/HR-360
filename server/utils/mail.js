// Sends email through Gmail (free). Needs MAIL_USER and MAIL_PASS
// (a Google "app password", not the normal account password).
import nodemailer from "nodemailer";

export const mailReady = () => Boolean(process.env.MAIL_USER && process.env.MAIL_PASS);

export const sendMail = ({ to, subject, text }) =>
  nodemailer
    .createTransport({
      service: "gmail",
      auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
    })
    .sendMail({ from: `HR 360 <${process.env.MAIL_USER}>`, to, subject, text });

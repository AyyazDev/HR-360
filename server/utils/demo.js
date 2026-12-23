// One public testing account that can sign in as any of the three roles.
// It is a single user; the role picked at login is carried in its token.
export const DEMO_EMAIL = "demo@hr360.demo";
export const DEMO_PASSWORD = "Demo@12345"; // shown on the login page on purpose
export const isDemo = (email = "") => email.trim().toLowerCase() === DEMO_EMAIL;

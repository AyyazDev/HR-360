import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import { errorText } from "../api";
import Page from "../components/layout/Page";
import Avatar from "../components/common/Avatar";
import { USER_LOGIN_SUCCESS } from "../Redux/Constants/UserContants";

// Crop to a square and shrink, so the photo stays small in the database.
const shrink = (file) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 240;
      canvas.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 240, 240);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => reject(new Error("That file is not a readable picture"));
    img.src = URL.createObjectURL(file);
  });

const emptyPassword = { currentPassword: "", password: "", confirm: "" };

const Profile = () => {
  const dispatch = useDispatch();
  const userInfo = useSelector((state) => state.userLogin.userInfo);
  const [profile, setProfile] = useState(null);
  const [pass, setPass] = useState(emptyPassword);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    axios
      .get("/api/users/profile")
      .then((r) => setProfile(r.data))
      .catch((e) => setNotice(["danger", errorText(e)]));
  }, []);

  const save = async (changes, message) => {
    setBusy(true);
    try {
      const { data } = await axios.put("/api/users/profile", changes);
      setProfile(data);
      const next = { ...userInfo, name: data.name, avatar: data.avatar };
      localStorage.setItem("userInfo", JSON.stringify(next));
      dispatch({ type: USER_LOGIN_SUCCESS, payload: next });
      setNotice(["success", message]);
      setBusy(false);
      return true;
    } catch (e) {
      setNotice(["danger", errorText(e)]);
      setBusy(false);
      return false;
    }
  };

  const pickPhoto = async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    try {
      await save({ avatar: await shrink(file) }, "Profile photo updated.");
    } catch (e) {
      setNotice(["danger", e.message]);
    }
  };

  const saveDetails = (event) => {
    event.preventDefault();
    save({ name: profile.name, phone: profile.phone }, "Profile saved.");
  };

  const changePassword = async (event) => {
    event.preventDefault();
    if (pass.password !== pass.confirm) return setNotice(["danger", "The new passwords do not match."]);
    if (await save({ currentPassword: pass.currentPassword, password: pass.password }, "Password changed.")) setPass(emptyPassword);
  };

  const passwordField = (key, label) => (
    <label className="form-label">
      {label}
      <input type="password" className="form-control" required autoComplete="new-password" value={pass[key]} onChange={(e) => setPass({ ...pass, [key]: e.target.value })} />
    </label>
  );

  return (
    <Page>
      <section className="content-main form-page">
        <h2 className="content-title">My Profile</h2>
        {notice && <div className={`alert alert-${notice[0]}`}>{notice[1]}</div>}
        {!profile && !notice && <p className="empty-note">Loading...</p>}
        {profile && (
          <>
            <div className="card card-body profile-head">
              <span className="profile-photo">
                <Avatar name={profile.name} src={profile.avatar} />
              </span>
              <div>
                <h4>{profile.name}</h4>
                <p>
                  {profile.role} · {profile.email}
                </p>
                {profile.employee && (
                  <p>
                    {profile.employee.designation || "—"}, {profile.employee.dept}
                    {profile.employee.joinDate ? ` · Joined ${profile.employee.joinDate}` : ""}
                  </p>
                )}
                <div className="toolbar">
                  <label className="btn btn-outline-success">
                    <i className="fas fa-camera"></i> Change photo
                    <input type="file" accept="image/png,image/jpeg" hidden disabled={busy} onChange={pickPhoto} />
                  </label>
                  {profile.ownAvatar && (
                    <button type="button" className="btn btn-outline-danger" disabled={busy} onClick={() => save({ avatar: "" }, "Photo removed.")}>
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
            <form className="card card-body form-grid" onSubmit={saveDetails}>
              <label className="form-label">
                Name
                <input className="form-control" required maxLength="40" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
              </label>
              <label className="form-label">
                Phone
                <input className="form-control" type="tel" maxLength="20" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
              </label>
              <label className="form-label">
                Email (ask the admin to change it)
                <input className="form-control" value={profile.email} disabled />
              </label>
              <div className="toolbar end">
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  Save details
                </button>
              </div>
            </form>
            <form className="card card-body form-grid" onSubmit={changePassword}>
              {passwordField("currentPassword", "Current password")}
              {passwordField("password", "New password")}
              {passwordField("confirm", "Repeat new password")}
              <div className="toolbar end">
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  Change password
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </Page>
  );
};

export default Profile;

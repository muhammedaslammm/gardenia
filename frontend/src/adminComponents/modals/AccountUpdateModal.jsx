import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, EyeSlash, Spinner, X } from "phosphor-react";
import { toast } from "sonner";
import { apiRequest } from "../../utils/api";

const config = {
  name: [
    "Update Name",
    "Change the name associated with your account.",
    "Save Changes",
  ],
  email: [
    "Update Email Address",
    "Change the email address used to sign in.",
    "Update Email",
  ],
  password: [
    "Change Password",
    "Update the password used to access your account.",
    "Change Password",
  ],
};
const guidance = {
  name: "Your updated name will appear in the admin panel and on future activity records. Existing booking and payment records will retain the name originally recorded.",
  email:
    "Your new email address will be used for future sign-ins. Enter your current password to authorize this change.",
  password:
    "Choose a unique password with at least 8 characters. After saving, you will need to sign in again using your new password.",
};
const inputClass =
  "w-full min-w-0 bg-white text-sm border border-neutral-300 outline-none focus:border-green-900 p-2.5 disabled:opacity-60";
function Field({ id, label, secret = false, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="space-y-1">
      <label htmlFor={id}>{label}</label>
      <div className="relative">
        <input
          {...props}
          id={id}
          type={secret ? (visible ? "text" : "password") : props.type || "text"}
          className={`${inputClass} ${secret ? "pr-11" : ""}`}
        />
        {secret && (
          <button
            type="button"
            disabled={props.disabled}
            aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
            aria-pressed={visible}
            onClick={() => setVisible((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-600 cursor-pointer"
          >
            {visible ? <EyeSlash size={20} /> : <Eye size={20} />}
          </button>
        )}
      </div>
    </div>
  );
}
export default function AccountUpdateModal({
  mode,
  account,
  onClose,
  onSaved,
}) {
  const [value, setValue] = useState(
    mode === "name"
      ? account.username || ""
      : mode === "email"
        ? account.email
        : "",
  );
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const dialog = useRef(null);
  const [title, description, action] = config[mode];
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.querySelector("input")?.focus();
    return () => previous?.focus();
  }, []);
  const close = () => {
    if (!pending.current) onClose();
  };
  const handleKey = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
    if (event.key === "Tab") {
      const elements = [
        ...dialog.current.querySelectorAll(
          "button:not(:disabled), input:not(:disabled)",
        ),
      ];
      const index = elements.indexOf(document.activeElement);
      if (!elements.length) {
        event.preventDefault();
        return;
      }
      if (
        index === -1 ||
        (event.shiftKey && index === 0) ||
        (!event.shiftKey && index === elements.length - 1)
      ) {
        event.preventDefault();
        elements[event.shiftKey ? elements.length - 1 : 0].focus();
      }
    }
  };
  const normalized =
    mode === "email" ? value.trim().toLowerCase() : value.trim();
  const unchanged =
    mode === "name"
      ? normalized === account.username
      : mode === "email"
        ? normalized === account.email
        : false;
  const change = (setter) => (event) => {
    setter(event.target.value);
    setError("");
  };
  const submit = async (event) => {
    event.preventDefault();
    if (pending.current || unchanged) return;
    if (mode === "name" && (normalized.length < 2 || normalized.length > 50))
      return setError("Name must be between 2 and 50 characters.");
    if (
      mode === "email" &&
      (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) ||
        normalized.length > 254)
    )
      return setError("Enter a valid email address.");
    if (mode !== "name" && !currentPassword)
      return setError("Enter your current password.");
    if (mode === "password") {
      if (
        newPassword.length < 8 ||
        new TextEncoder().encode(newPassword).length > 72
      )
        return setError(
          "Use at least 8 characters and at most 72 UTF-8 bytes.",
        );
      if (newPassword !== confirmPassword)
        return setError("New passwords do not match.");
      if (newPassword === currentPassword)
        return setError("Choose a different password.");
    }
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      if (mode === "password") {
        const result = await apiRequest("/api/users/account/password", {
          method: "PATCH",
          body: { currentPassword, newPassword },
        });
        toast.success(
          result.message || "Password updated. Please log in again.",
        );
        window.dispatchEvent(new Event("gardenia:session-invalid"));
      } else {
        const result = await apiRequest("/api/users/account", {
          method: "PATCH",
          body: {
            username: mode === "name" ? normalized : account.username,
            email: mode === "email" ? normalized : account.email,
            ...(mode === "email" ? { currentPassword } : {}),
          },
        });
        if (!result.user || typeof result.user.email !== "string")
          throw new Error(
            "Unexpected response. Reload to check your saved account details.",
          );
        onSaved(result);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };
  return createPortal(
    <div className="fixed inset-0 z-[200] bg-black/30 flex items-center justify-center p-4">
      <form
        ref={dialog}
        onSubmit={submit}
        onKeyDown={handleKey}
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-modal-title"
        className="w-[40rem] max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white py-4 px-6 mb-[2rem] font--inter-tight"
      >
        <header className="mb-6">
          <div className="flex justify-between items-center gap-3">
            <h2
              id="account-modal-title"
              className="text-[1.4rem] font-semibold font--inter-tight"
            >
              {title}
            </h2>
            <button
              type="button"
              aria-label="Close"
              disabled={saving}
              onClick={close}
              className="text-red-700 cursor-pointer disabled:opacity-50"
            >
              <X size={22} />
            </button>
          </div>
          <p className="mt-1">{description}</p>
        </header>
        <div className="space-y-6 min-w-0">
          {mode === "name" && (
            <Field
              id="account-name"
              label="Name"
              autoComplete="name"
              required
              maxLength={50}
              value={value}
              onChange={change(setValue)}
              disabled={saving}
            />
          )}
          {mode === "email" && (
            <Field
              id="account-email"
              label="New email address"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={value}
              onChange={change(setValue)}
              disabled={saving}
            />
          )}
          {mode !== "name" && (
            <Field
              id="account-current-password"
              label="Current password"
              secret
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={change(setCurrentPassword)}
              disabled={saving}
            />
          )}
          {mode === "password" && (
            <>
              <Field
                id="account-new-password"
                label="New password"
                secret
                autoComplete="new-password"
                required
                minLength={8}
                value={newPassword}
                onChange={change(setNewPassword)}
                disabled={saving}
              />
              <Field
                id="account-confirm-password"
                label="Confirm new password"
                secret
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={change(setConfirmPassword)}
                disabled={saving}
              />
            </>
          )}
          <div className="border border-neutral-200 bg-neutral-50 p-3 text-sm text-neutral-700">
            {guidance[mode]}
          </div>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
        </div>
        <footer className="flex gap-3 mt-6">
          <button
            type="button"
            disabled={saving}
            onClick={close}
            className="border border-neutral-400 px-4 py-2 cursor-pointer disabled:opacity-80"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={
              saving ||
              unchanged ||
              (mode !== "name" && !currentPassword) ||
              (mode === "password" && (!newPassword || !confirmPassword))
            }
            className="flex-1 bg-green-900 text-white font-semibold py-2 hover:bg-green-800 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-80 flex justify-center items-center gap-2"
          >
            {saving ? (
              <>
                <Spinner className="animate-spin" size={20} /> Saving...
              </>
            ) : (
              action
            )}
          </button>
        </footer>
      </form>
    </div>,
    document.body,
  );
}

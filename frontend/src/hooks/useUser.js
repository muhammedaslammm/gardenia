import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext";
import { toast } from "sonner";

export const useUser = () => {
  const [userData, setUserData] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [buttonText, setButtonText] = useState("Log In");
  const [buttonState, setButtonState] = useState("idle");
  const [logoutStat, setLogoutStat] = useState(false);

  const { userLogin, userLogout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleInput = (event) => {
    const { name, value } = event.target;

    setUserData((prevData) => ({
      ...prevData,
      [name]: value,
    }));

    setErrors((prevErrors) => ({
      ...prevErrors,
      [name]: "",
      login_error: "",
    }));

    setButtonText("Log In");
  };

  const submitCredentials = async (event) => {
    event?.preventDefault();

    if (buttonState === "loading") return;

    const validationErrors = {};
    const email = userData.email.trim();
    const password = userData.password;

    if (!email) {
      validationErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      validationErrors.email = "Invalid email";
    }

    if (!password.trim()) {
      validationErrors.password = "Password is required";
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setButtonState("loading");

    const result = await userLogin({
      email,
      password,
    });

    setButtonState("idle");

    if (!result.success) {
      setErrors({
        login_error: result.message,
      });
      setButtonText("Try Again");
      return;
    }

    navigate("/admin/events");
  };

  const handleLogout = async () => {
    setLogoutStat(true);

    try {
      const logoutResult = await userLogout();

      if (logoutResult) {
        localStorage.removeItem("selected_date");
        navigate("/admin-login");
      } else {
        toast.error("Logging out failed. Please try again.");
      }
    } catch (error) {
      console.error("Logout failed:", error);
      toast.error("Logging out failed. Please try again.");
    } finally {
      setLogoutStat(false);
    }
  };

  return {
    userData,
    handleInput,
    submitCredentials,
    handleLogout,
    buttonText,
    logoutStat,
    buttonState,
    errors,
  };
};

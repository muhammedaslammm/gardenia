import { apiRequest } from "../../utils/api";
import { useForm } from "react-hook-form";
import InputLabel from "../InputLabel";
import { useContext, useRef, useState } from "react";
import { AuthContext } from "../../contexts/AuthContext";
import { Spinner, X } from "phosphor-react";
import { toast } from "sonner";

const StaffModal = ({ refetch, open }) => {
  const {
    register,
    formState: { errors },
    handleSubmit,
    reset,
  } = useForm({
    defaultValues: {
      username: "",
      email: "",
      password: "",
      confirm_password: "",
      role: "",
    },
  });

  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const { user } = useContext(AuthContext);

  const submitForm = async (values) => {
    if (busy.current) return;
    busy.current = true;
    delete values.confirm_password;
    try {
      setLoading(true);
      const result = await apiRequest(`/api/users/register`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(values),
      });
      toast.success(result.message);
      reset();
      refetch();
      open(false);
    } catch (error) {
      toast.error(error.message);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };

  const getElements = () => {
    switch (user?.role) {
      case "owner":
        return ["supervisor", "staff"];
      case "supervisor":
        return ["staff"];
      default:
        return [];
    }
  };

  return (
    <div className="w-[40rem] max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white py-4 px-6 mb-[2rem] font--inter-tight">
      <div className="flex justify-between items-center">
        <div className="font--dm-serif-display font-medium text-[1.6rem]">
          Add New Staff
        </div>
        <button type="button" aria-label="Close" disabled={loading} onClick={() => { if (!busy.current) open(false); }}>
          <X className="w-[1.3rem] h-[1.3rem] text-red-700 cursor-pointer" />
        </button>
      </div>
      <div className="space-y-6">
      <div>Create a staff account and assign its role.</div>
      <form
        onSubmit={handleSubmit(submitForm)}
        className="flex flex-col gap-6"
      >
        <fieldset disabled={loading} className="min-w-0 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <InputLabel title="Username" error={errors?.username?.message} />
          <input
            type="text"
            placeholder="Eg : Rony"
            className="w-full bg-white text-sm border border-neutral-300 outline-none focus:border-green-900 focus:ring-1 focus:ring-green-900 p-2.5"
            {...register("username", { required: "Required" })}
          />
        </div>
        <div className="space-y-1">
          <InputLabel title="Email" error={errors?.email?.message} />
          <input
            type="email"
            placeholder="Eg : rony02@gmail.com"
            className="w-full bg-white text-sm border border-neutral-300 outline-none focus:border-green-900 focus:ring-1 focus:ring-green-900 p-2.5"
            {...register("email", {
              required: "Required",
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: "Invalid Email",
              },
            })}
          />
        </div>
        <div className="space-y-1">
          <InputLabel title="Password" error={errors?.password?.message} />
          <input
            type="password"
            placeholder="******"
            className="w-full bg-white text-sm border border-neutral-300 outline-none focus:border-green-900 focus:ring-1 focus:ring-green-900 p-2.5"
            {...register("password", {
              required: "Required",
              minLength: { value: 6, message: "Minimum 6 characters" },
            })}
          />
        </div>
        <div className="space-y-1">
          <InputLabel
            title="Confirm Password"
            error={errors?.confirm_password?.message}
          />
          <input
            type="password"
            placeholder="******"
            className="w-full bg-white text-sm border border-neutral-300 outline-none focus:border-green-900 focus:ring-1 focus:ring-green-900 p-2.5"
            {...register("confirm_password", {
              required: "Required",
              validate: (value, formValues) =>
                value === formValues.password || "Password not match",
            })}
          />
        </div>
        </div>
        <div className="space-y-2">
          <InputLabel title="User Role" error={errors?.role?.message} />
          <div className="flex flex-wrap items-center gap-6">
            {getElements().map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="radio"
                  className="accent-green-900"
                  name="role"
                  id={item}
                  value={item}
                  {...register("role", { required: "Required" })}
                />
                <label htmlFor={item} className="capitalize">
                  {item}
                </label>
              </div>
            ))}
          </div>
        </div>

        </fieldset>
        <div className="flex gap-3 mt-2">
        <button type="button" disabled={loading} className="border border-neutral-400 px-4 py-2 cursor-pointer disabled:opacity-80" onClick={() => { if (!busy.current) open(false); }}>Cancel</button>
        <button
          type="submit"
          className={`flex-1 bg-green-900 hover:bg-green-800 transition-colors text-white font-semibold py-2 ${loading ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
          disabled={loading}
        >
          {loading ? (
            <div className="flex items-center justify-center gap-1">
              Submitting{" "}
              <Spinner className="w-[1.2rem] h-[1.2rem] animate-spin" />
            </div>
          ) : (
            "Create User"
          )}
        </button>
        </div>
      </form>
      </div>
    </div>
  );
};

export default StaffModal;

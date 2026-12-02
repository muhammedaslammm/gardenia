import { image6 } from "../utils/images";
import { Link } from "react-router-dom";
import { useUser } from "../hooks/useUser";
import { Spinner } from "phosphor-react";

const Login = () => {
  const {
    userData,
    handleInput,
    submitCredentials,
    buttonText,
    buttonState,
    errors,
  } = useUser();

  const isLoading = buttonState === "loading";

  return (
    <section className="relative">
      <Link
        to="/"
        className="absolute top-0 left-[4%] sm:left-[6.5%] md:left-[50%] md:-translate-x-[50%] lg:left-[5%] lg:-translate-x-0 z-[100] bg-green-900 pb-4 pt-[1rem] rounded-b-[1.5rem] flex items-center justify-center"
      >
        <img
          src="/logo/gardenia-logo-2.png"
          alt="Gardenia Convention Center Logo"
          className="w-[7rem] sm:w-[7.5rem] md:w-[8.5rem] lg:translate-x-0 h-[2rem] lg:w-[8.5rem] lg:h-[3rem] object-cover"
        />
      </Link>

      <div className="lg:h-screen flex flex-col lg:flex-row">
        {/* Left */}
        <div className="lg:w-4/6 h-[10rem] sm:h-[12rem] lg:h-full relative">
          <img
            src={image6}
            alt="Gardenia Convention Center at night"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/30"></div>
        </div>

        {/* Right */}
        <div className="relative lg:w-2/6">
          <div className="w-[90%] sm:w-[80%] md:w-[65%] lg:w-[80%] flex flex-col gap-4 lg:gap-8 mx-auto my-[1rem] sm:my-[2rem] md:my-[2.5rem] lg:my-[8rem]">
            <div>
              <div className="font--dm-serif-display text-[1.3rem] lg:text-[1.6rem]">
                Log-in to Admin Panel
              </div>

              <div className="font--marriweather text-[.9rem] md:text-[1rem] leading-[1.4rem] md:leading-normal">
                Enter your credentials below to use the admin panel of Gardenia
                Convention Center.
              </div>
            </div>

            <form
              onSubmit={submitCredentials}
              className="flex flex-col gap-4 text-[.9rem] md:text-[1rem]"
            >
              {/* Email */}
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="email">Email</label>

                  {errors.email && (
                    <span id="email-error" className="text-red-800 text-xs">
                      {errors.email}
                    </span>
                  )}
                </div>

                <input
                  id="email"
                  className="border border-neutral-400/70 p-2 rounded-[.3rem] w-full placeholder:!text-neutral-500"
                  type="email"
                  name="email"
                  placeholder="sample@example.com"
                  value={userData.email}
                  onChange={handleInput}
                  autoComplete="username"
                  required
                  disabled={isLoading}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "email-error" : undefined}
                />
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="password">Password</label>

                  {errors.password && (
                    <span id="password-error" className="text-red-800 text-xs">
                      {errors.password}
                    </span>
                  )}
                </div>

                <input
                  id="password"
                  className="border border-neutral-400/70 p-2 rounded-[.3rem] w-full placeholder:!text-neutral-500"
                  type="password"
                  name="password"
                  placeholder="Enter your password"
                  value={userData.password}
                  onChange={handleInput}
                  autoComplete="current-password"
                  required
                  disabled={isLoading}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? "password-error" : undefined
                  }
                />
              </div>

              {/* Login error */}
              {errors.login_error && (
                <p
                  className="text-red-800 text-sm"
                  role="alert"
                  aria-live="polite"
                >
                  {errors.login_error}
                </p>
              )}

              {/* Submit */}
              <button
                type="submit"
                className="bg-[#0f592e] text-white font-semibold rounded-[.3rem] w-full p-2 mt-[1rem] hover:-translate-y-[.1rem] active:translate-y-0 transition flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Spinner className="animate-spin w-5 h-5 mr-2" />
                    Logging in...
                  </>
                ) : (
                  buttonText
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Login;

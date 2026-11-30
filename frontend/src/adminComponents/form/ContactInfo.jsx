import InputLabel from "../InputLabel";

const ContactInfo = ({ register, errors }) => {
  return (
    <section className="grid grid-cols-1 md:grid-cols-[1fr_3fr] gap-4 md:gap-8 py-6 border-b border-neutral-300">
      <div><h2 className="text-lg font-medium">Contact Information</h2><p className="text-sm text-neutral-600 mt-1">Details of the person responsible for the booking.</p></div>
      <div className="space-y-4 min-w-0">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="min-w-0">
          <InputLabel title="Booker Name" error={errors.booker_name} />
          <input
            type="text"
            className={`w-full min-w-0 border border-neutral-300 bg-white p-2.5 text-sm outline-none focus:border-green-900`}
            placeholder="Person booked the event"
            name="booker_name"
            {...register("booker_name", { required: true })}
          />
        </div>
        <div className="flex-1">
          <InputLabel title="Address" error={errors.address} />
          <input
            type="text"
            className={`w-full min-w-0 border border-neutral-300 bg-white p-2.5 text-sm outline-none focus:border-green-900`}
            placeholder="Address of Booker"
            name="address"
            {...register("address", { required: true })}
          />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="min-w-0">
          <InputLabel title="Phone Number 1" error={errors.phone_number_1} />
          <input
            type="tel"
            className={`w-full min-w-0 border border-neutral-300 bg-white p-2.5 text-sm outline-none focus:border-green-900`}
            placeholder="+91 "
            name="phone_number_1"
            {...register("phone_number_1", {
              required: true,
              pattern: {
                value: /^[0-9]{10}$/,
              },
            })}
          />
        </div>
        <div className="min-w-0">
          <InputLabel title="Phone Number 2" error={errors.phone_number_2} />
          <input
            type="tel"
            className={`w-full min-w-0 border border-neutral-300 bg-white p-2.5 text-sm outline-none focus:border-green-900`}
            placeholder="+91"
            name="phone_number_2"
            {...register("phone_number_2", {
              vallidate: (v) =>
                !v || /^[0-9]{10}$/.test(v) || "Require 10 digits",
            })}
          />
        </div>
      </div>
      </div>
    </section>
  );
};

export default ContactInfo;

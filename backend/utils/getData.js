import { initialPayment } from "./money.js";
const getData = (client_data, staff) => {
  let {
    date,
    booking_number,
    stage,
    event,
    event_name,
    start_time,
    end_time,
    before_buffer_minutes = 120,
    after_buffer_minutes = 120,
    booker_name,
    address,
    phone_number_1,
    phone_number_2,
    total_amount,
    payment_type,
    payment_mode,
    paid_amount,
    remaining_amount,
  } = client_data;

  let event_data = {
    booking_number,
    date,
    stage,
    event,
    start_time: new Date(start_time),
    end_time: new Date(end_time),
    before_buffer_minutes: Number(before_buffer_minutes),
    after_buffer_minutes: Number(after_buffer_minutes),
    event_name,
    contact_details: {
      booker_name,
      address,
      phone_number_1,
      phone_number_2,
    },
    payment: initialPayment(client_data, staff.username),
    timeline: [{ username: staff.username, date: new Date() }],
  };

  return event_data;
};

export default getData;

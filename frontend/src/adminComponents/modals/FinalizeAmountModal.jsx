import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import PaymentInfo from "../form/PaymentInfo";
import { apiRequest } from "../../utils/api";
export default function FinalizeAmountModal({eventId, handleMode, refetch}) {
  const {register, watch, handleSubmit, formState:{errors}} = useForm({defaultValues:{total_amount:"",paid_amount:"",payment_type:"",payment_mode:""}});
  const busy = useRef(false);
  const [loading,setLoading] = useState(false);
  const submit = async values => {
    if (busy.current) return;
    if (!Number(values.paid_amount)) { values.payment_type=""; values.payment_mode=""; }
    if (!window.confirm("Finalize this amount permanently? It cannot be edited later.")) return;
    busy.current=true; setLoading(true);
    try { await apiRequest(`/api/events/${eventId}/finalize-amount`,{method:"POST",body:values}); toast.success("Amount finalized"); handleMode(null); refetch(); }
    catch(e){toast.error(e.message);} finally {busy.current=false;setLoading(false);}
  };
  return <div className="w-[40rem] max-w-full bg-white p-6 space-y-4"><h2 className="text-xl font-medium">Finalize event amount</h2><form onSubmit={handleSubmit(submit)} className="space-y-4"><PaymentInfo register={register} watch={watch} errors={errors} required/><p>Once finalized, the agreed amount cannot be changed.</p><button disabled={loading} className="bg-black text-white p-2" type="submit">{loading?"Saving...":"Finalize amount"}</button><button type="button" disabled={loading} onClick={()=>handleMode(null)} className="ml-4">Close</button></form></div>;
}

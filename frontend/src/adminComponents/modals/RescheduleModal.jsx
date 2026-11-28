import { Spinner, X } from 'phosphor-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import ModalLabel from './ModalLabel';
import { apiRequest } from '../../utils/api';

const indiaDate = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
const time = value => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' }).format(new Date(value));

export default function RescheduleModal({ event, handleMode, refetch }) {
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [blocks, setBlocks] = useState(null);
  const busy = useRef(false);
  const submit = async e => {
    e.preventDefault();
    if (busy.current) return;
    if (!date || date === event.date || date < indiaDate()) { setError('Select a different date that is today or later.'); return; }
    busy.current = true;
    setLoading(true);
    setError('');
    try {
      const result = await apiRequest(`/api/events/${event._id}/reschedule`, { method: 'PATCH', body: { date, original_date: event.date, confirmed_blocks: blocks?.map(b => b._id) ?? [] } });
      toast.success(result.message);
      handleMode(null);
      await refetch();
    } catch (err) {
      if (err.code === 'BLOCK_REMOVAL_CONFIRMATION_REQUIRED') setBlocks(err.data.blocksToRemove);
      else { setBlocks(null); setError(err.message); }
    } finally { busy.current = false; setLoading(false); }
  };
  return (
    <div className="w-[40rem] max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white py-4 px-6 mb-[2rem] font--inter-tight">
      <div className="flex justify-between items-center">
        <div className="text-[1.6rem] font-medium font--dm-serif-display">Reschedule Event</div>
        <button type="button" aria-label="Close" disabled={loading} onClick={() => handleMode(null)}><X className="w-[1.3rem] h-[1.3rem] text-red-700 cursor-pointer" /></button>
      </div>
      <div className="space-y-6">
        <div>Select a new date. Existing event timings, venue and payment details will remain unchanged.</div>
        <form className="flex flex-col gap-6" onSubmit={submit}>
          <div className="space-y-1">
            <ModalLabel title="New Event Date" />
            <input aria-label="New Event Date" type="date" required min={indiaDate()} value={date} disabled={loading} className="modal--input w-full" onChange={e => { setDate(e.target.value); setBlocks(null); setError(''); }} />
          </div>
          {error && <div role="alert" className="text-red-700">{error}</div>}
          {blocks && <div className="border border-amber-400 bg-amber-50 p-3 space-y-2" role="alert">
            <div className="font-medium">Incompatible blocks</div>
            {blocks.map(b => <div key={b._id}>{b.stage.replaceAll('_', ' ')}: {b.requester_name || 'Unnamed requester'} ({time(b.start_time)} – {time(b.end_time)})</div>)}
            <div>These blocks will be permanently deleted if you continue.</div>
          </div>}
          <div className="flex gap-3 mt-8">
            <button type="button" disabled={loading} className="border border-neutral-400 px-4 py-2" onClick={() => handleMode(null)}>Cancel</button>
            <button type="submit" disabled={loading} className="flex-1 bg-green-900 text-white font-semibold py-2 hover:bg-green-800 disabled:opacity-80">{loading ? <span className="flex justify-center items-center gap-2"><Spinner className="animate-spin" /> Rescheduling...</span> : blocks ? 'Remove blocks and reschedule' : 'Reschedule'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

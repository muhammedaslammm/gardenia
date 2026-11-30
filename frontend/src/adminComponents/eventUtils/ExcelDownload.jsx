import { useState } from "react";
import { createPortal } from "react-dom";
import ExcelModal from "../modals/ExcelModal";
import { ArrowSquareOut } from "phosphor-react";

const ExcelDownload = () => {
  const [box, setBox] = useState(false);
  return (
    <div className="">
      <button
        className="text-sm border border-neutral-300 bg-white px-3 py-2 text-green-900 hover:bg-green-50 transition-colors cursor-pointer flex items-center gap-2 "
        onClick={() => setBox(true)}
      >
        Generate Report <ArrowSquareOut />
      </button>
      {box &&
        createPortal(
          <div className="fixed inset-0 bg-black/30 flex justify-center items-center z-100">
            <ExcelModal open={setBox} />
          </div>,
          document.getElementById("modal--event"),
        )}
    </div>
  );
};

export default ExcelDownload;

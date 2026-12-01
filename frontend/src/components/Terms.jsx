import terms from "../data/terms";

const Terms = () => {
  return (
    <section className="bg-[#fefefe] px-4 pt-18 sm:pt-[5.5rem] lg:pt-[6rem] pb-10 md:pb-14 font--marriweather min-h-dvh">
      <div className="max-w-5xl mx-auto space-y-6 md:space-y-8">
        <div className="space-y-3 text-center">
          <h1 className="font--dm-serif-display text-2xl md:text-3xl text-green-950 capitalize">
            {terms.title}
          </h1>
          <p className="text-base md:text-[1.1rem] leading-relaxed text-neutral-700">
            Please review our terms and policy before proceeding with your
            booking.
          </p>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 shadow-sm p-5 md:p-8 lg:p-10">
          <ol className="list-decimal pl-6 md:pl-8 space-y-4 md:space-y-5 paragraph--section text-neutral-800 marker:font-medium marker:text-[#0f592e]">
            {terms.terms.map((term) => (
              <li key={term.note} className="pl-1 md:pl-2">
                {term.note}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};

export default Terms;

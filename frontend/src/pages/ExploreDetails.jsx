import { useState } from "react";
import { Image } from "phosphor-react";
import { Link, useParams } from "react-router-dom";
import explore from "../data/explore";
import TermsBanner from "../components/TermsBanner.jsx";

const DetailImage = ({ src, alt, className, banner = false }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed)
    return (
      <div
        className={`${className} flex flex-col items-center justify-center gap-2 border border-[#d6dfd5] bg-[#f5f7f4] text-[#526655] font--inter-tight`}
      >
        <Image
          aria-hidden="true"
          weight="light"
          className={
            banner ? "w-12 h-12 text-[#738575]" : "w-9 h-9 text-[#738575]"
          }
        />
        <span className="text-sm sm:text-base">Image not available</span>
      </div>
    );
  return (
    <div className={`${className} relative`}>
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-bottom"
      />
      {banner && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent z-10 pointer-events-none" />
      )}
    </div>
  );
};

const ExploreDetails = () => {
  const { slug } = useParams();
  const facility = explore.find(
    (item) => item.slug === slug && item.hasDetails,
  );
  if (!facility)
    return (
      <main className="min-h-screen pt-32 w-[90%] mx-auto space-y-4">
        <h1 className="heading--section">Facility not found</h1>
        <Link to="/" className="text-green-900 underline">
          Back to home
        </Link>
      </main>
    );
  const {
    name: cardName,
    detailsName,
    main_description,
    short_description,
    inner_image,
    images,
    features,
  } = facility;
  const name = detailsName || cardName;
  const gallery = [images?.image1, images?.image2, images?.image3];
  return (
    <main className="min-h-screen pt-[4.8rem] sm:pt-[5.5rem] lg:pt-[7.5rem] w-[90%] xl:w-[85%] mx-auto space-y-8">
      <div className="space-y-4 md:space-y-8">
        <div className="flex flex-col lg:flex-row items-start lg:items-baseline-start  lg:justify-between">
          <h1 className="text-[1.4rem] lg:text-[2rem] lg:leading-[2.3rem] xl:text-[2.7rem] text-[#0f592e] uppercase font-semibold font--marriweather">
            {name}
          </h1>
          <p className="hidden md:block w-full lg:max-w-[50rem] paragraph--section">
            {main_description}
          </p>
          <p className="md:hidden text-[1rem] sm:text-[1.05rem]">
            {short_description}
          </p>
        </div>
        <DetailImage
          key={`${slug}-banner-${inner_image}`}
          src={inner_image}
          alt={name}
          banner
          className="w-full h-[17rem] sm:h-[20rem] md:h-[28rem] mx-auto"
        />
      </div>
      <div className="my-[3rem] flex flex-col md:flex-row justify-between space-y-4">
        <div className="w-2/12 text-[1.1rem] xl:text-[1.4rem] text-[#0f592e] font-semibold leading-[1.5rem] md:leading-[1.6rem] font-marriweather uppercase">
          Our Offerings
        </div>
        <div className="w-full md:w-9/12 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 self-end gap-3">
          {features?.map(({ icon: Icon, ...f }) => (
            <div
              key={f.id}
              className={`${f.class} border border-neutral-400 text-[#081e10]  relative min-h-32 rounded-[.0rem]`}
            >
              <div className=" flex flex-col gap-1 items-center justify-center h-full ">
                {f.value ? (
                  <div className="text-[1.2rem] sm:text-[1.4rem] font--inter-tight font-medium">
                    {f.value}
                  </div>
                ) : (
                  <Icon className="w-7 sm:w-8 h-7 sm:h-8" weight="regular" />
                )}
                <div className="font--inter-tight sm:text-[1.1rem] lg:text-[1.2rem] text-center font-medium">
                  {f.title}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="my-[3rem] flex flex-col md:flex-row justify-between space-y-4">
        <div className="w-2/12 text-[1.1rem] xl:text-[1.4rem] text-[#0f592e] font-semibold font-marriweather uppercase">
          Images
        </div>
        <div className="w-full md:w-9/12 grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5">
          {gallery.map((image, index) => (
            <DetailImage
              key={`${slug}-${index}-${image}`}
              src={image}
              alt={`${name} image ${index + 1}`}
              className={`h-[15rem] sm:h-[18rem] md:h-[20rem] w-full ${index === 2 ? "lg:col-span-2" : ""}`}
            />
          ))}
        </div>
      </div>
      <TermsBanner />
    </main>
  );
};

export default ExploreDetails;

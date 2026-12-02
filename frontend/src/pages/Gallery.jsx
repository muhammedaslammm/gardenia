import { useEffect, useState } from "react";
import { buildGallerySlides } from "../utils/galleryUtils";
import { CaretLeft, CaretRight, X } from "phosphor-react";

const Gallery = () => {
  const [gallery, setGallery] = useState(null);
  const [error, setError] = useState(false);
  const [selectedSlideIndex, setSelectedSlideIndex] = useState(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;
  const IMAGE_URL = import.meta.env.VITE_CLOUDINARY_IMAGE_URL;

  const slides = buildGallerySlides(gallery || [], IMAGE_URL);
  const slideLookup = new Map();

  slides.forEach((slide, index) => {
    slideLookup.set(`${slide.folderIndex}-${slide.imageIndex}`, index);
  });

  const currentSlide = slides[selectedSlideIndex] || null;

  useEffect(() => {
    const getGallery = async () => {
      try {
        const response = await fetch(`${BACKEND_URL}/api/client/gallery`, {
          method: "GET",
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message);
        setGallery(result.folders);
      } catch (error) {
        setError(true);
      }
    };

    getGallery();
  }, [BACKEND_URL]);

  useEffect(() => {
    if (!isPreviewOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsPreviewOpen(false);
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        setSelectedSlideIndex((current) => {
          if (current === null) return 0;
          return (current + 1) % slides.length;
        });
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setSelectedSlideIndex((current) => {
          if (current === null) return slides.length - 1;
          return (current - 1 + slides.length) % slides.length;
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPreviewOpen, slides.length]);

  const openPreview = (index) => {
    setSelectedSlideIndex(index);
    setIsPreviewOpen(true);
  };

  const closePreview = () => {
    setIsPreviewOpen(false);
  };

  const showNextSlide = () => {
    setSelectedSlideIndex((current) => {
      if (current === null) return 0;
      return (current + 1) % slides.length;
    });
  };

  const showPreviousSlide = () => {
    setSelectedSlideIndex((current) => {
      if (current === null) return slides.length - 1;
      return (current - 1 + slides.length) % slides.length;
    });
  };

  return (
    <main className="bg-[#fefefe] px-4 pt-18 sm:pt-[5.5rem] lg:pt-[6rem] pb-10 md:pb-14 font--inter-tight min-h-dvh">
      <div className="max-w-7xl mx-auto flex flex-col gap-6 md:gap-8">
        <header className="space-y-3 text-center">
          <h1 className="font--dm-serif-display text-2xl md:text-3xl text-green-950">
            Our Gallery
          </h1>
          <p className="font--marriweather text-base md:text-[1.1rem] text-neutral-700 leading-relaxed">
            Explore our venues and discover the spaces behind memorable
            occasions.
          </p>
        </header>
        {error && (
          <div
            role="alert"
            className="border border-neutral-200 rounded-xl p-5 md:p-8 text-center text-neutral-600"
          >
            Unable to load the gallery. Please refresh the page to try again.
          </div>
        )}
        {!error && gallery === null && (
          <div className="w-full grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="animation--container w-full aspect-[4/3] rounded-lg overflow-hidden"
              >
                <div className="animation--mask animation--loading__effect"></div>
              </div>
            ))}
          </div>
        )}

        {gallery && gallery.length === 0 && (
          <div className="bg-white border border-neutral-200 rounded-xl p-5 md:p-8 shadow-sm text-center space-y-2">
            <h2 className="font--dm-serif-display text-xl md:text-2xl text-green-950">
              No Photos Yet
            </h2>
            <p className="font--marriweather text-base md:text-[1.1rem] text-neutral-700 leading-relaxed">
              Please check back soon to explore our gallery.
            </p>
          </div>
        )}

        {gallery && gallery.length > 0 && (
          <div className="flex flex-col gap-8 md:gap-12">
            {gallery.map((folder, folderIndex) => (
              <section
                key={folder._id}
                className="flex flex-col gap-3 md:gap-4"
              >
                <h2 className="font--dm-serif-display text-xl md:text-2xl text-green-950 text-center break-words">
                  {folder.folder_name}
                </h2>
                <div className="columns-2 sm:columns-2 md:columns-3 xl:columns-4 gap-3 md:gap-4">
                  {folder.images.map((obj, imageIndex) => {
                    const slideIndex = slideLookup.get(
                      `${folderIndex}-${imageIndex}`,
                    );

                    return (
                      <button
                        type="button"
                        key={obj._id || `${folder._id}-${imageIndex}`}
                        onClick={() => openPreview(slideIndex)}
                        className="mb-3 md:mb-4 block break-inside-avoid w-full cursor-zoom-in overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-green-800"
                      >
                        <img
                          src={`${IMAGE_URL}/${obj.public_id}`}
                          alt={`${folder.folder_name} image ${imageIndex + 1}`}
                          className="w-full h-auto object-cover transition duration-300 hover:scale-[1.03]"
                          loading="lazy"
                        />
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {isPreviewOpen && currentSlide && (
        <div className="fixed inset-0 z-500 flex items-center justify-center bg-black/85 backdrop-blur-sm p-2">
          <button
            type="button"
            onClick={closePreview}
            className="absolute right-4 top-4 z-10 cursor-pointer"
            aria-label="Close preview"
          >
            <X
              className="w-[1.2rem] h-[1.2rem] sm:w-[1.3rem] sm:h-[1.3rem] lg:w-[1.5rem] lg:h-[1.5rem] text-neutral-400 hover:text-white transition-colors"
              weight="bold"
            />
          </button>
          <div className="relative flex w-full max-w-6xl flex-col overflow-hidden">
            <div className="relative flex items-center justify-center p-3 sm:p-6">
              <button
                type="button"
                onClick={showPreviousSlide}
                aria-label="Previous image"
                className="absolute left-1 sm:left-4 cursor-pointer text-white bg-black/50 rounded-full p-2 hover:bg-black/75 transition-colors z-10"
              >
                <CaretLeft className="w-[1.8rem] h-[1.8rem] sm:w-[2.1rem] sm:h-[2.1rem] lg:w-[2.5rem] lg:h-[2.5rem]" />
              </button>
              <img
                src={currentSlide.src}
                alt={currentSlide.alt}
                className="max-h-[82dvh] max-w-3xl w-full object-contain"
              />
              <button
                type="button"
                onClick={showNextSlide}
                aria-label="Next image"
                className="absolute right-1 sm:right-4 cursor-pointer text-white bg-black/50 rounded-full p-2 hover:bg-black/75 transition-colors z-10"
              >
                <CaretRight className="w-[1.8rem] h-[1.8rem] sm:w-[2.1rem] sm:h-[2.1rem] lg:w-[2.5rem] lg:h-[2.5rem]" />
              </button>
            </div>
            <p className="text-center text-white/80 text-sm" aria-live="polite">
              {selectedSlideIndex + 1} / {slides.length}
            </p>
          </div>
        </div>
      )}
    </main>
  );
};

export default Gallery;

import { useParams } from "react-router-dom";
import convention_spaces from "../data/spaces";
import convention_facilities from "../data/facilities";
import highlights from "../data/highlight";

const facilityDetails = convention_facilities
  .filter((f) => f.slug)
  .map((f) => ({
    ...f,
    name: f.slug === "ac-suite-room" ? "AC Suite Room" : f.name,
    main_description: f.short_description,
    inner_image: null,
    images: {},
    features: [
      {
        id: 1,
        title: f.highlight,
        icon: highlights.find((h) => h.slug === f.slug).icon,
        class: "",
      },
    ],
  }));

const useData = () => {
  const { slug } = useParams();
  const getExploreDetails = () =>
    [...convention_spaces, ...facilityDetails].find(
      (facility) => facility.slug === slug,
    );
  return { getExploreDetails };
};

export default useData;

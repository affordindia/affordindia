import React, { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAppData } from "../../context/AppDataContext.jsx";
import { useKeenSlider } from "keen-slider/react";
import "keen-slider/keen-slider.min.css";

// Improved Keen-slider autoplay plugin with better cleanup
function Autoplay({ interval = 3000, pauseOnHover = true } = {}) {
    return (slider) => {
        let timeout;
        let mouseOver = false;
        let isDestroyed = false;

        function clearNextTimeout() {
            if (timeout) {
                clearTimeout(timeout);
                timeout = null;
            }
        }

        function nextTimeout() {
            clearNextTimeout();
            if (isDestroyed || (mouseOver && pauseOnHover)) return;

            timeout = setTimeout(() => {
                if (
                    !isDestroyed &&
                    slider &&
                    typeof slider.next === "function"
                ) {
                    slider.next();
                }
            }, interval);
        }

        function handleMouseOver() {
            mouseOver = true;
            clearNextTimeout();
        }

        function handleMouseOut() {
            mouseOver = false;
            nextTimeout();
        }

        function handleDragStarted() {
            clearNextTimeout();
        }

        function handleAnimationEnded() {
            // Only restart timeout if not hovering and not destroyed
            if (!isDestroyed && !mouseOver) {
                clearNextTimeout();
                nextTimeout();
            }
        }

        function handleUpdated() {
            nextTimeout();
        }

        // Initialize autoplay
        slider.on("created", () => {
            if (isDestroyed) return;

            const container = slider.container;
            if (container) {
                container.addEventListener("mouseover", handleMouseOver);
                container.addEventListener("mouseout", handleMouseOut);
            }

            // Start autoplay after a reasonable delay
            setTimeout(() => {
                if (!isDestroyed) {
                    nextTimeout();
                }
            }, 300);
        });

        // Handle updates more carefully to avoid conflicts
        slider.on("updated", () => {
            if (!isDestroyed && !mouseOver) {
                // Clear any existing timeout first
                clearNextTimeout();
                // Only restart if not hovering
                setTimeout(() => {
                    if (!isDestroyed && !mouseOver) {
                        nextTimeout();
                    }
                }, 150);
            }
        });

        slider.on("dragStarted", handleDragStarted);
        slider.on("animationEnded", handleAnimationEnded);

        // Cleanup function
        slider.on("destroyed", () => {
            isDestroyed = true;
            clearNextTimeout();

            const container = slider.container;
            if (container) {
                container.removeEventListener("mouseover", handleMouseOver);
                container.removeEventListener("mouseout", handleMouseOut);
            }
        });

        // Return cleanup function for manual cleanup
        return () => {
            isDestroyed = true;
            clearNextTimeout();
        };
    };
}

// Desktop + mobile images for one banner. Each falls back to the other if missing.
const BannerImages = ({ banner }) => {
    const desktopSrc = banner.image || banner.mobileImage;
    const mobileSrc = banner.mobileImage || banner.image;
    const alt = banner.title || "Banner";

    if (!desktopSrc) {
        return (
            <div className="w-full flex items-center justify-center text-gray-400 bg-gray-200">
                No Image
            </div>
        );
    }

    return (
        <>
            <img
                src={desktopSrc}
                alt={alt}
                className="w-full object-cover hidden md:block"
            />
            <img
                src={mobileSrc}
                alt={alt}
                className="w-full object-cover block md:hidden"
            />
        </>
    );
};

// The slider is only mounted once banners are loaded. keen-slider's React hook
// captures its options and plugins on the first render only, so mounting it
// before data arrives would create the slider without the autoplay plugin.
const BannerSlider = ({ banners }) => {
    const [currentSlide, setCurrentSlide] = useState(0);
    const hasMultiple = banners.length > 1;

    const [plugins] = useState(() =>
        hasMultiple ? [Autoplay({ interval: 3500, pauseOnHover: true })] : []
    );
    const [sliderConfig] = useState(() => ({
        loop: hasMultiple,
        slides: { perView: 1 },
        slideChanged(slider) {
            setCurrentSlide(slider.track.details.rel);
        },
    }));

    const [sliderRef, instanceRef] = useKeenSlider(sliderConfig, plugins);

    const goTo = useCallback(
        (idx) => {
            instanceRef.current?.moveToIdx(idx);
        },
        [instanceRef]
    );

    return (
        <div className="relative w-full">
            <div
                ref={sliderRef}
                className="keen-slider rounded-none overflow-hidden w-full"
            >
                {banners.map((banner) => (
                    <div
                        key={banner._id}
                        className="keen-slider__slide flex bg-gray-100 w-full"
                    >
                        {banner.link ? (
                            <Link
                                to={banner.link}
                                style={{ width: "100%", display: "block" }}
                            >
                                <BannerImages banner={banner} />
                            </Link>
                        ) : (
                            <BannerImages banner={banner} />
                        )}
                    </div>
                ))}
            </div>
            {hasMultiple && (
                <div className="hidden md:flex justify-center gap-2 my-3">
                    {banners.map((_, idx) => (
                        <button
                            key={`dot-${idx}`}
                            onClick={() => goTo(idx)}
                            className={`w-2.5 h-2.5 rounded-full border border-gray-400 transition-all duration-200 focus:outline-none ${
                                currentSlide === idx
                                    ? "bg-[#B76E79] scale-110 shadow"
                                    : "bg-gray-200"
                            }`}
                            aria-label={`Go to slide ${idx + 1}`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

const Banners = ({ material = "all" }) => {
    const { getBannersByMaterial, loading } = useAppData();
    const banners = getBannersByMaterial(material);
    const isReady = Array.isArray(banners) && banners.length > 0 && !loading;

    // Remount the slider (fresh hook) whenever the set of banners changes.
    const sliderKey = isReady
        ? `${material}-${banners.map((b) => b._id).join("-")}`
        : "";

    return (
        <section className="relative w-full">
            {isReady && <BannerSlider key={sliderKey} banners={banners} />}
        </section>
    );
};

export default Banners;

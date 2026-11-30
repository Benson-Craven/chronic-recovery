"use client"

import { useReducedMotion } from "framer-motion"
import { testimonials } from "@/app/lib/testimonials"
import Testimonial from "../Testimonial"

export default function TestimonialsCarousel({
    variant,
}: {
    variant: "cream" | "green"
}) {
    const reducedMotion = useReducedMotion()

    return (
        <div className="mt-10">
            <div
                className="mx-auto max-w-6xl overflow-hidden"
                style={{
                    maskImage:
                        "linear-gradient(to right, transparent, black 8%, black 92%, transparent)",
                    WebkitMaskImage:
                        "linear-gradient(to right, transparent, black 8%, black 92%, transparent)",
                }}
            >
                <div
                    className="overflow-hidden"
                    role="region"
                    aria-roledescription="carousel"
                    aria-label="Client testimonials"
                    aria-live="off"
                >
                    {reducedMotion ? (
                        <div className="grid gap-6 md:grid-cols-2">
                            {testimonials.map((testimonial) => (
                                <Testimonial
                                    key={testimonial.id}
                                    testimonial={testimonial}
                                    variant={variant}
                                    excerpt
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="testimonial-scroll-track flex w-max py-2">
                            {[0, 1].map((copy) => (
                                <div
                                    key={copy}
                                    className="flex shrink-0 gap-6 pr-6"
                                    aria-hidden={copy === 1}
                                >
                                    {testimonials.map((testimonial) => (
                                        <div
                                            key={`${copy}-${testimonial.id}`}
                                            className="w-[min(72vw,48rem)] shrink-0"
                                        >
                                            <Testimonial
                                                testimonial={testimonial}
                                                variant={variant}
                                                excerpt
                                            />
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

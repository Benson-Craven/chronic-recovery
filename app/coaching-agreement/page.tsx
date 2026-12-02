import PageHero from "../components/sections/PageHero"

const sections = [
    {
        number: "01",
        heading: "Nature of Coaching & Medical Disclaimer",
        points: [
            {
                lead: "Educational and Supportive Focus:",
                text: "Neuroplastic symptoms recovery coaching provides education, mindset support, and practical tools to help the Client understand and unlearn chronic mind-body symptoms.",
            },
            {
                lead: "Not Medical or Psychological Care:",
                text: "The Coach is not a licensed physician, therapist, psychologist, or healthcare provider. Coaching is not a substitute for medical diagnosis, treatment, or mental health therapy.",
            },
            {
                lead: "Medical Clearance:",
                text: "The Client confirms that they have had their symptoms evaluated by a qualified medical professional to rule out structural, acute, or underlying medical conditions before beginning coaching. The Client agrees to continue working with their healthcare providers regarding any medical treatments or medications.",
            },
        ],
    },
    {
        number: "02",
        heading: "Coach & Client Responsibilities",
        points: [
            {
                lead: "The Coach agrees to:",
                text: "Provide a supportive, non-judgmental space; share evidence-based mind-body education and tools; and maintain strict confidentiality.",
            },
            {
                lead: "The Client agrees to:",
                text: "Take full responsibility for their own physical, mental, and emotional well-being; engage openly in the process; and make their own decisions regarding their health and lifestyle.",
            },
            {
                lead: "No Guarantees:",
                text: "Recovery from neuroplastic symptoms is a personal process that varies for every individual. While coaching is designed to support recovery, the Coach cannot guarantee specific outcomes or timelines.",
            },
        ],
    },
    {
        number: "03",
        heading: "Fees & Refunds",
        points: [
            {
                lead: "Payment:",
                text: "Coaching fees are listed on the booking page and are due at the time of booking unless otherwise agreed in writing.",
            },
        ],
    },
    {
        number: "04",
        heading: "Confidentiality",
        points: [
            {
                text: "All information shared during coaching sessions is strictly confidential. The Coach will not disclose the Client’s identity or session details to any third party without the Client’s explicit written consent, except where disclosure is required by law (such as imminent risk of harm to self or others).",
            },
        ],
    },
    {
        number: "05",
        heading: "Limitation of Liability",
        points: [
            {
                text: "The Client participates in coaching voluntarily and assumes full responsibility for their actions and choices during and after sessions. To the fullest extent permitted by law, the Coach is not liable for any direct or indirect damages, health changes, or outcomes resulting from the Client's participation in coaching.",
            },
        ],
    },
]

export default function CoachingAgreementPage() {
    return (
        <div className="min-h-screen bg-[#F7F4EF]">
            <PageHero
                eyebrow="Coaching agreement"
                description="Please read this agreement before submitting the coaching form."
            >
                Coaching
                <br />
                <em>agreement</em>
            </PageHero>

            <section className="w-full bg-[#F7F4EF] px-6 py-20 md:py-28">
                <div className="mx-auto max-w-3xl">
                    <p className="mb-8 font-satoshi text-base font-light leading-relaxed text-light-body md:text-lg">
                        This Coaching Agreement (“Agreement”) is entered into
                        between Chronic Pain Recovery (“Coach”) and the
                        individual registering for coaching services (“Client”).
                        By submitting the coaching form on this website, the
                        Client agrees to the terms outlined below.
                    </p>

                    <div className="h-px w-full bg-[rgba(30,58,32,0.12)]" />

                    {sections.map((section) => (
                        <section
                            key={section.number}
                            className="border-b border-[rgba(30,58,32,0.12)] py-10"
                        >
                            <div className="flex items-start gap-6">
                                <span className="mt-1 shrink-0 font-satoshi text-xs font-light tabular-nums text-light-supporting">
                                    {section.number}
                                </span>
                                <div className="flex flex-col gap-5">
                                    <h2 className="font-satoshi text-base font-medium text-[#1E3A20] md:text-lg">
                                        {section.heading}
                                    </h2>
                                    <ul className="space-y-4">
                                        {section.points.map((point) => (
                                            <li
                                                key={point.text}
                                                className="font-satoshi text-base font-light leading-relaxed text-light-body md:text-lg"
                                            >
                                                {"lead" in point &&
                                                    point.lead && (
                                                        <strong className="font-medium text-[#1E3A20]">
                                                            {point.lead}{" "}
                                                        </strong>
                                                    )}
                                                {point.text}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </section>
                    ))}

                    <div className="mt-10 rounded-lg border border-[rgba(30,58,32,0.15)] bg-white/40 p-6">
                        <h2 className="mb-3 font-satoshi text-base font-medium text-[#1E3A20] md:text-lg">
                            Client Acknowledgment
                        </h2>
                        <p className="font-satoshi text-base font-light leading-relaxed text-light-body md:text-lg">
                            By checking the agreement box, the Client confirms
                            they have read, understood, and agreed to the terms
                            of this Coaching Agreement.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    )
}

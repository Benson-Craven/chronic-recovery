import type { Metadata } from "next"
import Breadcrumbs from "../components/Breadcrumbs"
import { BreadcrumbJsonLd, createPageMetadata } from "../lib/seo"

export const metadata: Metadata = createPageMetadata({
    title: "Coaching Agreement | Chronic Pain Recovery",
    description:
        "Read the coaching agreement for Chronic Pain Recovery coaching services.",
    path: "/coaching-agreement",
})

export default function CoachingAgreementLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const breadcrumbs = [
        { name: "Home", path: "/" },
        { name: "Coaching Agreement", path: "/coaching-agreement" },
    ]

    return (
        <>
            <BreadcrumbJsonLd
                id="coaching-agreement-breadcrumb-schema"
                items={breadcrumbs}
            />
            <Breadcrumbs items={breadcrumbs} />
            {children}
        </>
    )
}

import TestimonialsCarousel from "./TestimonialsCarousel"
import { HomepageSuccessStoriesLink } from "../SuccessStoriesActions"
import { Section, Container } from "../ui/Layout"
import { Heading, Text } from "../ui/Typography"

export default function TestimonialsSection({
    variant = "cream",
}: {
    variant?: "cream" | "green"
}) {
    return (
        <Section id="client-stories" variant={variant}>
            <Container size="wide">
                <Heading className="mb-6">Real stories from clients</Heading>
                <Text
                    className={
                        variant === "green" ? "text-dark-body" : undefined
                    }
                >
                    A few words from people I&apos;ve worked with.
                </Text>
                <TestimonialsCarousel variant={variant} />
                <div className="mt-10">
                    <HomepageSuccessStoriesLink />
                </div>
            </Container>
        </Section>
    )
}

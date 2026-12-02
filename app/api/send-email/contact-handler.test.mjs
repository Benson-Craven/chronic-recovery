import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import ts from "typescript"

const source = readFileSync(
    new URL("./contact-handler.ts", import.meta.url),
    "utf8",
)
const compiled = ts.transpileModule(source, {
    compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
    },
}).outputText
const moduleUrl =
    "data:text/javascript;base64," + Buffer.from(compiled).toString("base64")
const { createContactHandler } = await import(moduleUrl)

const VALID_SUBMISSION = {
    name: "Jane Doe",
    email: "jane@example.com",
    phone: "+353 87 123 4567",
    message: "I would like to arrange a consultation.",
    coachingAgreement: true,
    website: "",
    turnstileToken: "valid-token",
    source: "contact_page",
}

function contactRequest(overrides = {}, headers = {}) {
    return new Request("http://localhost/api/send-email", {
        method: "POST",
        headers: { "content-type": "application/json", ...headers },
        body: JSON.stringify({ ...VALID_SUBMISSION, ...overrides }),
    })
}

function handlerWith({
    env = {},
    fetch = async () => {
        throw new Error("unexpected fetch")
    },
} = {}) {
    return createContactHandler({
        env: {
            NEXT_PUBLIC_TURNSTILE_ENABLED: "true",
            TURNSTILE_HOSTNAMES: "chronicpainrecovery.ie",
            ...env,
        },
        fetch,
        logRejection: () => {},
    })
}

function handlerWithTurnstileUnset({
    env = {},
    fetch = async () => {
        throw new Error("unexpected fetch")
    },
} = {}) {
    return createContactHandler({
        env,
        fetch,
        logRejection: () => {},
    })
}

test("malformed JSON is rejected before external services are called", async () => {
    const handler = handlerWith()
    const response = await handler(
        new Request("http://localhost/api/send-email", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: "not json",
        }),
    )

    assert.equal(response.status, 400)
    assert.deepEqual(await response.json(), {
        success: false,
        error: "INVALID_SUBMISSION",
    })
})

test("a filled honeypot receives fake success without external calls", async () => {
    const response = await handlerWithTurnstileUnset()(
        contactRequest({ website: "https://spam.example" }),
    )

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { success: true })
})

test("Turnstile defaults off and a valid enquiry is delivered without verification", async () => {
    const fetchCalls = []
    const handler = handlerWithTurnstileUnset({
        env: {
            BREVO_API_KEY: "test-brevo-key",
            EMAIL_TO: "practice@example.com",
        },
        fetch: async (...args) => {
            fetchCalls.push(args)
            return new Response(null, { status: 201 })
        },
    })
    const response = await handler(
        contactRequest({ turnstileToken: undefined }),
    )

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { success: true })
    assert.equal(fetchCalls.length, 1)
    assert.equal(fetchCalls[0][0], "https://api.brevo.com/v3/smtp/email")
})

test("invalid contact fields remain rejected while Turnstile is off", async () => {
    const response = await handlerWithTurnstileUnset()(
        contactRequest({
            name: "J",
            turnstileToken: undefined,
        }),
    )

    assert.equal(response.status, 400)
    assert.deepEqual(await response.json(), {
        success: false,
        error: "INVALID_SUBMISSION",
    })
})

test("the coaching agreement must be confirmed before external services are called", async () => {
    for (const [label, override] of [
        ["unchecked", { coachingAgreement: false }],
        ["missing", { coachingAgreement: undefined }],
    ]) {
        const fetchCalls = []
        const response = await handlerWithTurnstileUnset({
            fetch: async (...args) => {
                fetchCalls.push(args)
                return new Response(null, { status: 201 })
            },
        })(contactRequest(override))

        assert.equal(response.status, 400, label)
        assert.deepEqual(
            await response.json(),
            {
                success: false,
                error: "COACHING_AGREEMENT_REQUIRED",
            },
            label,
        )
        assert.equal(fetchCalls.length, 0, label)
    }
})

test("a valid enquiry without a Turnstile token is rejected as unverified", async () => {
    const response = await handlerWith()(contactRequest({ turnstileToken: "" }))

    assert.equal(response.status, 403)
    assert.deepEqual(await response.json(), {
        success: false,
        error: "VERIFICATION_FAILED",
    })
})

test("missing Turnstile configuration fails closed before delivery", async () => {
    for (const [label, env] of [
        ["missing secret", { TURNSTILE_SECRET_KEY: "obsolete-secret" }],
        [
            "missing hostname allowlist",
            {
                TURNSTILE_SECRET: "test-secret",
                TURNSTILE_HOSTNAMES: undefined,
            },
        ],
    ]) {
        const response = await handlerWith({ env })(
            contactRequest({ turnstileToken: "valid-looking-token" }),
        )

        assert.equal(response.status, 503, label)
        assert.deepEqual(
            await response.json(),
            {
                success: false,
                error: "VERIFICATION_UNAVAILABLE",
            },
            label,
        )
    }
})

test("the prescribed Turnstile secret and hostname configuration verifies an enquiry", async () => {
    let fetchCalls = 0
    const handler = handlerWith({
        env: {
            TURNSTILE_SECRET: "test-secret",
            TURNSTILE_HOSTNAMES: "chronicpainrecovery.ie",
            BREVO_API_KEY: "test-brevo-key",
            EMAIL_TO: "practice@example.com",
        },
        fetch: async () => {
            fetchCalls += 1
            if (fetchCalls === 1) {
                return Response.json({
                    success: true,
                    action: "contact_page",
                    hostname: "chronicpainrecovery.ie",
                })
            }

            return new Response(null, { status: 201 })
        },
    })
    const response = await handler(contactRequest())

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { success: true })
    assert.equal(fetchCalls, 2)
})

test("an invalid Turnstile token is rejected before delivery", async () => {
    const handler = handlerWith({
        env: { TURNSTILE_SECRET: "test-secret" },
        fetch: async () =>
            Response.json({
                success: false,
                "error-codes": ["invalid-input-response"],
            }),
    })
    const response = await handler(contactRequest())

    assert.equal(response.status, 403)
    assert.deepEqual(await response.json(), {
        success: false,
        error: "VERIFICATION_FAILED",
    })
})

test("a replayed Turnstile token is rejected before delivery", async () => {
    const fetchCalls = []
    const handler = handlerWith({
        env: { TURNSTILE_SECRET: "test-secret" },
        fetch: async (...args) => {
            fetchCalls.push(args)
            return Response.json({
                success: false,
                "error-codes": ["timeout-or-duplicate"],
            })
        },
    })
    const response = await handler(
        contactRequest({
            turnstileToken: "expired-or-reused-token",
            source: "contact_modal",
        }),
    )

    assert.equal(response.status, 403)
    assert.deepEqual(await response.json(), {
        success: false,
        error: "VERIFICATION_FAILED",
    })
    assert.equal(fetchCalls.length, 1)
    assert.equal(
        fetchCalls[0][0],
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    )
})

test("an oversized Turnstile token is rejected before external services are called", async () => {
    const response = await handlerWith()(
        contactRequest({ turnstileToken: "x".repeat(2049) }),
    )

    assert.equal(response.status, 403)
    assert.deepEqual(await response.json(), {
        success: false,
        error: "VERIFICATION_FAILED",
    })
})

test("a verified enquiry from each form is delivered once with its source", async () => {
    for (const formSource of ["contact_page", "contact_modal"]) {
        const fetchCalls = []
        const handler = handlerWith({
            env: {
                TURNSTILE_SECRET: "test-secret",
                BREVO_API_KEY: "test-brevo-key",
                EMAIL_TO: "practice@example.com",
            },
            fetch: async (url, init) => {
                fetchCalls.push([url, init])
                if (
                    url ===
                    "https://challenges.cloudflare.com/turnstile/v0/siteverify"
                ) {
                    return Response.json({
                        success: true,
                        action: formSource,
                        hostname: "chronicpainrecovery.ie",
                    })
                }

                return new Response(null, { status: 201 })
            },
        })
        const response = await handler(
            contactRequest({
                name: "  Jane Doe  ",
                email: " jane@example.com ",
                phone: " +353 87 123 4567 ",
                message: " I would like to arrange a consultation. ",
                source: formSource,
            }),
        )

        assert.equal(response.status, 200, formSource)
        assert.deepEqual(await response.json(), { success: true }, formSource)
        assert.equal(fetchCalls.length, 2, formSource)

        const verificationBody = fetchCalls[0][1].body
        assert.equal(
            verificationBody.get("response"),
            "valid-token",
            formSource,
        )
        assert.equal(verificationBody.has("remoteip"), false, formSource)

        assert.equal(
            fetchCalls[1][0],
            "https://api.brevo.com/v3/smtp/email",
            formSource,
        )
        const email = JSON.parse(fetchCalls[1][1].body)
        const sourceLabel =
            formSource === "contact_page" ? "Contact page" : "Contact modal"
        assert.equal(email.subject, "New enquiry from Jane Doe", formSource)
        assert.deepEqual(email.tags, ["contact_form", formSource], formSource)
        assert.match(
            email.htmlContent,
            new RegExp("<strong>Source:</strong> " + sourceLabel),
            formSource,
        )
        assert.match(
            email.htmlContent,
            /<strong>Coaching Agreement:<\/strong> Confirmed/,
            formSource,
        )
        assert.match(email.textContent, /Coaching Agreement: Confirmed/)
    }
})

test("the available visitor IP is forwarded to Turnstile verification", async () => {
    const fetchCalls = []
    const handler = handlerWith({
        env: {
            TURNSTILE_SECRET: "test-secret",
            BREVO_API_KEY: "test-brevo-key",
            EMAIL_TO: "practice@example.com",
        },
        fetch: async (url, init) => {
            fetchCalls.push([url, init])
            if (
                url ===
                "https://challenges.cloudflare.com/turnstile/v0/siteverify"
            ) {
                return Response.json({
                    success: true,
                    action: "contact_page",
                    hostname: "chronicpainrecovery.ie",
                })
            }

            return new Response(null, { status: 201 })
        },
    })
    const response = await handler(
        contactRequest({}, { "x-forwarded-for": "203.0.113.8, 10.0.0.1" }),
    )

    assert.equal(response.status, 200)
    assert.equal(fetchCalls[0][1].body.get("remoteip"), "203.0.113.8")
})

test("invalid and oversized contact fields are rejected before verification", async () => {
    const invalidFields = [
        ["short name", { name: "J" }],
        ["long name", { name: "J".repeat(101) }],
        ["invalid email", { email: "not-an-email" }],
        ["long email", { email: "a".repeat(243) + "@example.com" }],
        ["short phone", { phone: "123456" }],
        ["long phone", { phone: "1".repeat(51) }],
        ["short message", { message: "123456789" }],
        ["long message", { message: "m".repeat(501) }],
        ["invalid honeypot type", { website: 123 }],
        ["invalid source", { source: "homepage" }],
    ]
    const handler = handlerWith({
        env: { TURNSTILE_SECRET: "test-secret" },
    })

    for (const [label, override] of invalidFields) {
        const response = await handler(contactRequest(override))

        assert.equal(response.status, 400, label)
        assert.deepEqual(
            await response.json(),
            { success: false, error: "INVALID_SUBMISSION" },
            label,
        )
    }
})

test("a Turnstile action mismatch is rejected before delivery", async () => {
    const handler = handlerWith({
        env: { TURNSTILE_SECRET: "test-secret" },
        fetch: async () =>
            Response.json({
                success: true,
                action: "contact_modal",
            }),
    })
    const response = await handler(contactRequest())

    assert.equal(response.status, 403)
    assert.deepEqual(await response.json(), {
        success: false,
        error: "VERIFICATION_FAILED",
    })
})

test("a Turnstile hostname outside the configured allowlist is rejected before delivery", async () => {
    const handler = handlerWith({
        env: { TURNSTILE_SECRET: "test-secret" },
        fetch: async () =>
            Response.json({
                success: true,
                action: "contact_page",
                hostname: "attacker.example",
            }),
    })
    const response = await handler(contactRequest())

    assert.equal(response.status, 403)
    assert.deepEqual(await response.json(), {
        success: false,
        error: "VERIFICATION_FAILED",
    })
})

test("a Cloudflare failure returns verification unavailable", async () => {
    const handler = handlerWith({
        env: { TURNSTILE_SECRET: "test-secret" },
        fetch: async () => {
            throw new Error("Cloudflare unavailable")
        },
    })
    const response = await handler(contactRequest({ source: "contact_modal" }))

    assert.equal(response.status, 503)
    assert.deepEqual(await response.json(), {
        success: false,
        error: "VERIFICATION_UNAVAILABLE",
    })
})

test("a Brevo failure returns delivery failed after successful verification", async () => {
    let fetchCalls = 0
    const handler = handlerWith({
        env: {
            TURNSTILE_SECRET: "test-secret",
            BREVO_API_KEY: "test-brevo-key",
            EMAIL_TO: "practice@example.com",
        },
        fetch: async () => {
            fetchCalls += 1
            if (fetchCalls === 1) {
                return Response.json({
                    success: true,
                    action: "contact_modal",
                    hostname: "chronicpainrecovery.ie",
                })
            }
            return new Response(null, { status: 500 })
        },
    })
    const response = await handler(contactRequest({ source: "contact_modal" }))

    assert.equal(response.status, 502)
    assert.deepEqual(await response.json(), {
        success: false,
        error: "DELIVERY_FAILED",
    })
    assert.equal(fetchCalls, 2)
})

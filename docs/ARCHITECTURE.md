# Architecture & data boundaries

```mermaid
flowchart LR
 U[Guest or signed-in browser] --> P[Cloudflare Pages / React]
 P --> L[Local document extraction and speech synthesis]
 P --> B[Browser speech-recognition service]
 P -->|Explicit processing consent| W[Cloudflare API Worker]
 W --> G[Groq]
 W --> O[OpenRouter]
 W --> M[Gemini]
 P --> F[Firebase Authentication]
```

```mermaid
flowchart LR
 Input[Image / text / transcript] --> Original[Original content in browser memory]
 Original --> Consent[Explicit external-processing consent]
 Consent --> Transform[Capability-selected provider]
 Transform --> Output[Separate transformed result]
 Output --> Read[Read / simplify / translate / export]
```

```mermaid
flowchart TD
 Request --> Configured[Configured providers in order]
 Configured --> Capability{Required model configured?}
 Capability -->|yes| Catalogue[Verify live model catalogue]
 Catalogue --> Call[Timeout-bounded request]
 Call --> Valid{Valid output?}
 Valid -->|yes| Return
 Valid -->|no| Circuit[Circuit breaker after repeated failures]
 Circuit --> Next[Try next capable provider]
 Capability -->|no| Next
 Next --> Exhausted[Accessible error when exhausted]
```

```mermaid
sequenceDiagram
 Browser->>Firebase: Email/password or Google sign-in
 Firebase-->>Browser: Auth session
 Browser->>Firebase: Verify email / reset password / delete own account
 Note over Browser,Firebase: Worker verifies Firebase JWT and scoped admin/demoManager claims before management actions
```

```mermaid
stateDiagram-v2
 [*] --> Selected: User selects local file
 Selected --> Memory: Browser reads content
 Memory --> Provider: Consent and explicit processing action
 Provider --> Result: Provider returns output
 Memory --> Cleared: Reload or close tab
 Result --> Cleared: Reload or close tab
 Cleared --> [*]
```

No persistent upload storage, server-side sessions, content logs or privileged administrative actions. Third-party retention policies still apply. Local filenames and AI outputs are treated as plain data; React escapes displayed content. Static HTML audit parses inert markup; it never mounts supplied HTML.


The browser text bridge uses explicit active-tab access and a single-use, destination-tab-bound transfer through extension session storage. It sends plain text to the Aurora browser workspace; external AI processing still requires the ordinary consent and personal-key flow. Built service-worker precaching includes initial code/styles, while APIs, uploads and private cloud records remain outside its cache.

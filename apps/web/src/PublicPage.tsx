import { Link } from "react-router-dom";
const pages: Record<string, { title: string; sections: [string, string][] }> = {
  features: {
    title: "Tools for different ways of accessing information",
    sections: [
      [
        "Vision and Screen Assist",
        "Describe a permissioned image or selected shared screen with configured AI providers. Descriptions can be wrong; verify important information.",
      ],
      [
        "Reader",
        "Extract PDF, DOCX, TXT and Markdown locally. Image-only PDF pages use English OCR. Use device speech, section controls and optional local reading resume.",
      ],
      [
        "Captions and Media",
        "Use supported browser speech recognition or configured audio transcription. Edit transcripts and timed captions and export plain text or subtitles.",
      ],
      [
        "Understanding and languages",
        "Simplify, summarise and translate through configured AI providers. Speech-language availability depends on installed device voices.",
      ],
      [
        "Private workspace",
        "Guests can access core tools. Signed-in users may explicitly save text and preferences; optional history records tool names and times.",
      ],
    ],
  },
  "how-it-works": {
    title: "Choose your way to access content",
    sections: [
      [
        "1. Enter as a guest",
        "Choose a tool immediately, or use the optional quick setup to adjust presentation.",
      ],
      [
        "2. Provide only what you want processed",
        "Paste text, open a local document, choose an image or explicitly select a screen-sharing source. Camera and microphone access require user action and permission.",
      ],
      [
        "3. Choose a transformation",
        "Read locally or consent to configured provider processing. Use shared result controls to move text between reading, simplification and translation.",
      ],
      [
        "4. Keep control",
        "Stop playback or sharing, cancel processing, export results, or explicitly save text. Saved records can be deleted from your private library.",
      ],
    ],
  },
  about: {
    title: "About Aurora Access",
    sections: [
      [
        "Accessible Everything",
        "Aurora Access is an Aurora Software Labs project for TC3 — Accessible Everything. Its purpose is to make images, documents and spoken information available in more useful formats.",
      ],
      [
        "Organisation",
        "Aurora Software Labs. Founder and CTO: Adriel Deniz. This implementation is being prepared for review; no adoption statistics, certifications or user-study results are claimed.",
      ],
      [
        "Assistive support",
        "The application supports access to information. It does not replace professional accessibility services, emergency assistance or human judgment.",
      ],
    ],
  },
  privacy: {
    title: "Privacy and data handling",
    sections: [
      [
        "Local processing",
        "Document extraction, English OCR and speech synthesis use your device. Downloading engine assets and browser services may require internet. Browser speech recognition may send audio to its vendor.",
      ],
      [
        "AI requests",
        "Personal AI content uses your own session-provided provider keys. The login-screen demo uses only owner-configured keys for fixed synthetic samples. After explicit consent, content is sent through the API to the selected Groq, OpenRouter or Gemini service. Their retention and processing terms apply. Aurora does not promise zero third-party retention.",
      ],
      [
        "Storage and deletion",
        "Direct requests use memory. Optional queued media requires separate consent to temporarily store an encrypted transcription credential. Media and credentials expire after 30 minutes, and credentials are removed from job records on completion/cancellation; results expire 30 minutes after completion; provider requests already started may continue after cancellation. Preferences are stored locally. Optional reading resume stores that document on the device. Signed-in saved text and metadata history remain until deleted.",
      ],
      [
        "Feedback and accounts",
        "Feedback is visible to authorised administrators and can be deleted by its owner. Firebase manages account authentication. Account deletion first removes saved content, history, feedback and the preference profile; recent sign-in may be required.",
      ],
      [
        "Operational information",
        "Approximate request/error/rate-limit/token counts and administrative configuration records contain no uploaded content. Cloud infrastructure providers may process ordinary network metadata under their own policies. No advertising trackers are intentionally enabled.",
      ],
    ],
  },
  terms: {
    title: "Terms of use — review draft",
    sections: [
      [
        "Permission to process",
        "Use content you have permission to process. Obtain consent before capturing another person’s speech or sharing private screen content.",
      ],
      [
        "Accuracy and availability",
        "AI output, captions, OCR and translations may be inaccurate. Browser and provider availability varies. Do not use descriptions for traffic, medication, emergencies or other safety-critical decisions.",
      ],
      [
        "Service stage",
        "This is a review build. No guarantee of uninterrupted service, universal app compatibility or complete accessibility compliance is made. Limits may change to prevent abuse.",
      ],
      [
        "Acceptable use",
        "Do not attempt to access another user’s information, bypass access restrictions, expose credentials or misuse the processing services. These draft terms require organisational review before a public production release.",
      ],
    ],
  },
  accessibility: {
    title: "Accessibility statement",
    sections: [
      [
        "Our target",
        "The design targets WCAG 2.2 Level AA through semantic controls, keyboard navigation, visible focus, status announcements, text resizing, contrast themes and reduced motion. Full compliance has not been established.",
      ],
      [
        "Current evidence",
        "Live checks have covered guest navigation, preference presets, local scanned-PDF extraction, synthetic media generation and selected axe findings. This does not replace a full keyboard, screen-reader, zoom and device review.",
      ],
      [
        "Known limitations",
        "Speech and screen capture depend on browser capabilities. Native Windows app text depends on the target app’s accessibility interface. Sanitized HTML audits do not recreate original website styling or behaviour.",
      ],
      [
        "Report a barrier",
        "Use the feedback form or the project issue tracker. Include the affected workflow and browser without sharing private documents, passwords or personal medical information.",
      ],
    ],
  },
  faq: {
    title: "Frequently asked questions",
    sections: [
      [
        "Do I need an account?",
        "No. Guest access is available for core tools. Cloud saving and feedback require sign-in.",
      ],
      [
        "Do I have to upload screenshots?",
        "No. Screen Assist can use a selected shared window or display. The Windows companion reads supported application accessibility text directly.",
      ],
      [
        "What needs AI keys?",
        "Descriptions, provider-based simplification, translation and transcription need server-side provider configuration. Local extraction, OCR, installed speech voices and static HTML review do not use AI provider keys.",
      ],
      [
        "Does it work in every application?",
        "No universal compatibility is promised. Browser screen sharing is permission-limited, and native reading depends on the other app exposing accessible text.",
      ],
      [
        "Is my content saved automatically?",
        "Direct content is not saved to a private library automatically. Background media has temporary retention. Cloud saving, history and local document resume have explicit controls.",
      ],
    ],
  },
};
export default function PublicPage({ page }: { page: string }) {
  const item = pages[page];
  return (
    <>
      <h1>{item.title}</h1>
      <section className="panel prose">
        {item.sections.map(([title, text]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </section>
        ))}
        <div className="actions">
          <Link className="button" to="/">
            Open the workspace
          </Link>
          <Link className="button" to="/feedback">
            Share feedback
          </Link>
          <Link className="button" to="/status">
            Check service status
          </Link>
        </div>
      </section>
    </>
  );
}

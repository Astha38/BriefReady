export const SAMPLE_MESSAGES = [
  {
    id: "ecommerce",
    label: "E-Commerce Storefront",
    project_name: "Artisan Roasters Storefront",
    category: "E-Commerce",
    message:
      "Hi! We need an e-commerce website for our specialty coffee brand. Customers should be able to browse products by roast level, add items to a cart, and purchase them online. We also want a simple admin dashboard so our team can update stock and prices. We're hoping to launch within 6 weeks and our budget is around $6,000. Design should feel warm and editorial, similar to boutique food brands.",
  },
  {
    id: "saas-conflict",
    label: "SaaS Portal (Conflicting Timeline)",
    project_name: "PulseMetrics Client Portal",
    category: "SaaS",
    message:
      "We want to build a B2B analytics portal where agency clients log in with their work email to view monthly campaign reports and export PDFs. Please make sure the MVP is live in 2 weeks for our investor demo. Also our operations team expects a full launch in Q4 over a 3-month schedule. Budget is $10,000, though we might only have $4,000 approved for phase one. No mobile app needed right now, web only.",
  },
  {
    id: "clinic-app",
    label: "Clinic Booking MVP",
    category: "Web App",
    message:
      "Looking for a patient appointment booking web app for our dental clinic. Patients need to pick a dentist, choose an available time slot, and receive reminders before their visit. Staff should see the daily calendar and mark appointments completed. We want it fast and reliable, and it should connect to our existing patient records somehow.",
  },
];

export const SAMPLE_PREVIEW_RESULT = {
  id: "sample-preview",
  created_at: new Date().toISOString(),
  project_name: "Artisan Roasters Storefront",
  requirements: [
    {
      requirement: "Online product catalog with roast-level filtering",
      category: "functional",
      status: "confirmed",
      evidence: "browse products by roast level",
      explanation: "Client explicitly requested browsing products filtered by roast level.",
      confidence: "high",
      evidence_verified: true,
    },
    {
      requirement: "Shopping cart and online checkout",
      category: "functional",
      status: "confirmed",
      evidence: "add items to a cart, and purchase them online",
      explanation: "Client explicitly stated cart and online purchasing capabilities.",
      confidence: "high",
      evidence_verified: true,
    },
    {
      requirement: "Admin dashboard for inventory and pricing updates",
      category: "user_role",
      status: "confirmed",
      evidence: "simple admin dashboard so our team can update stock and prices",
      explanation: "Internal team needs admin access to manage stock and prices.",
      confidence: "high",
      evidence_verified: true,
    },
    {
      requirement: "6-week target launch timeline",
      category: "timeline",
      status: "confirmed",
      evidence: "launch within 6 weeks",
      explanation: "Client provided a 6-week launch target.",
      confidence: "high",
      evidence_verified: true,
    },
    {
      requirement: "Approximate $6,000 budget",
      category: "budget",
      status: "confirmed",
      evidence: "budget is around $6,000",
      explanation: "Client stated an approximate budget of $6,000.",
      confidence: "medium",
      evidence_verified: true,
    },
    {
      requirement: "Warm editorial visual design direction",
      category: "design",
      status: "unclear",
      evidence: "feel warm and editorial, similar to boutique food brands",
      explanation: "Direction is subjective; brand guidelines, fonts, and reference links are needed.",
      confidence: "medium",
      evidence_verified: true,
    },
    {
      requirement: "Payment gateway provider",
      category: "integration",
      status: "missing",
      evidence: null,
      explanation: "Online purchasing is requested, but no payment processor (e.g., Stripe, Razorpay, Shopify Payments) was specified.",
      confidence: "high",
      evidence_verified: false,
    },
    {
      requirement: "Shipping rates and fulfillment rules",
      category: "functional",
      status: "missing",
      evidence: null,
      explanation: "No details provided on shipping zones, tax calculation, or carrier integrations.",
      confidence: "high",
      evidence_verified: false,
    },
  ],
  project_brief: {
    project_overview:
      "The client wants a specialty coffee e-commerce website featuring roast-level browsing, cart and online checkout, and an admin dashboard for stock and price management, targeting a 6-week launch on an approximate $6,000 budget.",
    objectives: [],
    functional_requirements: [
      "Online product catalog with roast-level filtering",
      "Shopping cart and online checkout",
      "Admin dashboard for inventory and pricing updates",
    ],
    deliverables: [],
    technical_constraints: [],
    deadline_and_budget: [
      "6-week target launch timeline",
      "Approximate $6,000 budget",
    ],
    unresolved_requirements: [
      "Warm editorial visual design direction — Direction is subjective; brand guidelines, fonts, and reference links are needed.",
    ],
    to_be_confirmed: [
      "Payment gateway provider — Online purchasing is requested, but no payment processor (e.g., Stripe, Razorpay, Shopify Payments) was specified.",
      "Shipping rates and fulfillment rules — No details provided on shipping zones, tax calculation, or carrier integrations.",
    ],
  },
  clarification_questions: [
    {
      question: "Which payment gateway (e.g., Stripe, PayPal, Shopify Payments) would you like to use for online checkout?",
      priority: "high",
      related_requirement: "Payment gateway provider",
    },
    {
      question: "How should shipping rates and taxes be calculated at checkout (flat rate, weight-based, or live carrier rates)?",
      priority: "high",
      related_requirement: "Shipping rates and fulfillment rules",
    },
    {
      question: "Do you have existing brand assets (logo, color palette, typography) and 2-3 reference websites for the warm editorial style?",
      priority: "low",
      related_requirement: "Warm editorial visual design direction",
    },
  ],
  warnings: [],
};

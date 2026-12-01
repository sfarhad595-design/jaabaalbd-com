# সহজ গাইড: `.claude` ফোল্ডারে কী আছে, কী কাজে লাগে

এই ফোল্ডারের জিনিসগুলো **আপনার ওয়েবসাইটের অংশ না**। jaabaalbd.com-এর ভিজিটররা এগুলো দেখবে না।
এগুলো শুধু **Claude-এর জন্য নির্দেশনা**, যাতে Claude আপনার কাজগুলো আরও দক্ষভাবে করতে পারে।

---

## ১. কোন ফোল্ডারে কী আছে

| ফোল্ডার | কী | সহজ উদাহরণ |
|---|---|---|
| `agents/` (৪২৩টি) | **বিশেষজ্ঞ সহকারী।** প্রতিটা একেকটা কাজের "এক্সপার্ট"। Claude দরকার হলে নিজে থেকেই এদের ডেকে কাজ ভাগ করে দেয়। | `seo-specialist` = SEO এক্সপার্ট, `security-auditor` = নিরাপত্তা পরীক্ষক |
| `skills/` (৯২৭টি) | **কাজের রেসিপি।** কোনো নির্দিষ্ট কাজ ধাপে ধাপে কীভাবে করতে হয় তার নির্দেশনা, কিছু ক্ষেত্রে সাথে স্ক্রিপ্টও। কাজ মিললে Claude নিজেই ব্যবহার করে। | `seo-audit`, `frontend-design`, `copywriting` |
| `commands/` (৩৪৮টি) | **শর্টকাট বাটন।** চ্যাটে `/` দিয়ে নাম লিখলে চালু হয়। | `/generate-tests`, `/security-hardening` |
| `library/` | hooks, MCP, settings-এর টেমপ্লেট। **বন্ধ রাখা আছে**, চালু করা নেই। | দরকার হলে একটা একটা করে চালু করা যাবে |
| `agents-support/` | কিছু agent-এর সহায়ক স্ক্রিপ্ট | আপনাকে কিছু করতে হবে না |
| `install-report.json` | কী কী ইনস্টল হয়েছে আর কোনগুলোর নাম বদলানো হয়েছে, তার তালিকা | শুধু রেকর্ড |

**আপনাকে কিছু মুখস্থ রাখতে হবে না।** সাধারণ ভাষায় (বাংলায়ও চলবে) কাজটা বললেই Claude ঠিক agent বা skill বেছে নেবে।
নির্দিষ্ট কোনোটা চাইলে নাম ধরে বলতে পারেন, যেমন: "seo-audit skill দিয়ে আমার সাইট চেক করো"।

---

## ২. এগুলো কি আলাদা ব্রাউজার ওপেন করে?

**না, আপনার কম্পিউটার বা মোবাইলে কোনো ব্রাউজার উইন্ডো খুলবে না।**

- বেশিরভাগ agent, skill আর command শুধু লেখা নির্দেশনা। এগুলো কোনো প্রোগ্রাম চালায় না।
- প্রায় ৫০টার মতো skill/agent (যেমন `playwright`, `webapp-testing`, `screenshot`, `browser-automation`) ওয়েবসাইট পরীক্ষা করার জন্য একটা **অদৃশ্য (headless) ব্রাউজার** চালায়।
  এটা চলে Claude-এর ক্লাউড মেশিনের ভেতরে, স্ক্রিনে কিছু দেখা যায় না। কাজ শেষে শুধু ফলাফল বা স্ক্রিনশট দেখায়।
- এগুলো আপনার Chrome, আপনার লগইন করা অ্যাকাউন্ট বা পাসওয়ার্ড ব্যবহার করে না।
- MCP আর hooks বন্ধ আছে, তাই নিজে থেকে কোনো বাইরের সার্ভিসে সংযোগও করে না।

---

## ৩. আপনার কাজে কোথায় লাগবে (সংক্ষেপে)

| কাজ | যা কাজে লাগবে |
|---|---|
| **ওয়েবসাইট বানানো** | `frontend-developer`, `nextjs-developer`, `frontend-design`, `ui-designer` |
| **সাইট সুন্দর ও মোবাইল-বান্ধব করা** | `web-design-guidelines`, `tailwind-patterns`, `ui-ux-designer` |
| **গুগলে র‍্যাংক করানো (SEO)** | `seo-specialist`, `seo-audit`, `schema-markup`, `programmatic-seo` |
| **সাইট দ্রুত করা** | `web-vitals-optimizer`, `core-web-vitals`, `performance-engineer` |
| **লেখা ও মার্কেটিং কনটেন্ট** | `copywriting`, `content-marketer`, `social-content`, `email-sequence` |
| **দোকান / পেমেন্ট** | `shopify-expert`, `wordpress-master`, `payment-integration`, `stripe-integration` |
| **নিরাপত্তা পরীক্ষা** | `security-auditor`, `api-security-audit`, `security-best-practices` |
| **সাইট টেস্ট করা (অদৃশ্য ব্রাউজারে)** | `webapp-testing`, `playwright-skill`, `screenshot` |
| **সাইট অনলাইনে চালু করা** | `vercel-deploy`, `netlify-deploy`, `cloudflare-deploy`, `deployment-engineer` |
| **গবেষণা ও ব্যবসার পরিকল্পনা** | `market-researcher`, `competitive-analyst`, `product-strategist` |
| **ডকুমেন্ট বানানো** | `pdf`, `docx`, `xlsx`, `pptx` |

বাকিগুলোর বেশিরভাগ বিশেষ ক্ষেত্রের জন্য (বিজ্ঞান গবেষণা, গেম ডেভেলপমেন্ট, Azure ইত্যাদি)। আপনার এখনকার কাজে এগুলো লাগবে না, তবে থাকলে কোনো ক্ষতিও নেই।

---

## ৪. মনে রাখার মতো একটা কথা

এতগুলো একসাথে থাকায় Claude মাঝে মাঝে একটু ধীর হতে পারে, বা ভুল skill বেছে নিতে পারে।
সেরকম হলে Claude-কে বলুন: "যেগুলো আমার কাজে লাগে না, সেগুলো সরিয়ে দাও"।

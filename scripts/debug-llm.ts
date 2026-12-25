export async function callModelForDebug(title: string, category: string, sourceText: string) {
  const { default: ZAI } = await import("z-ai-web-dev-sdk");
  const zai = await ZAI.create();
  const user = [
    `<product_name>${title}</product_name>`,
    `<category>${category}</category>`,
    `<supplier_data>\n${sourceText.slice(0, 6000)}\n</supplier_data>`,
    "Respond with a single JSON object only. No markdown, no prose, no code fences.",
  ].join("\n");
  const completion = await zai.chat.completions.create({
    messages: [
      {
        role: "system",
        content:
          "You write product pages for an Indian shopping-guide website. Output ONE valid JSON object and NOTHING else - no markdown fences, no explanations. Keys: hook (20-140 chars), descriptionMd (markdown, 200+ words, 600+ chars), benefits (exactly 3 short strings), pros (3-5), cons (2-4), whoFor (2-4), whoShouldSkip (1-3), faq (3-5 objects with q,a), seoTitle (<=60 chars), seoDescription (70-155 chars), imageAlt (10-125 chars). Use ONLY facts from the supplier data. No medical/best/guaranteed claims. Never say you tested it.",
      },
      { role: "user", content: user },
    ],
    thinking: { type: "disabled" },
  });
  return completion.choices[0]?.message?.content ?? "";
}

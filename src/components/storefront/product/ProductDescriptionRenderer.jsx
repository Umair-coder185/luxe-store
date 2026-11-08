import React from "react";

function formatInlineMarkdown(text) {
  if (!text) return null;
  // Handle **bold** and *italic*
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={index} className="font-semibold text-neutral-950">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={index} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}

export default function ProductDescriptionRenderer({ content, productName }) {
  if (!content || !content.trim()) return null;

  const lines = content.split("\n");
  const blocks = [];
  let keyIndex = 0;
  let paragraphCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) continue;

    // Markdown Headings (#, ##, ###, ####) -> Clean H2 Heading
    if (/^#{1,4}\s+/.test(trimmed)) {
      const title = trimmed.replace(/^#{1,4}\s+/, "").replace(/:$/, "");
      blocks.push(
        <h2
          key={keyIndex++}
          className="text-[14px] md:text-[15px] font-sans font-semibold text-neutral-950 tracking-[0.02em] pt-2"
        >
          {formatInlineMarkdown(title)}
        </h2>
      );
      continue;
    }

    // Pro Tip / Please note -> Clean text paragraph like Screenshot 2 ("Please note this is a pre-loved item...")
    if (
      trimmed.startsWith("✨ Pro Tip:") ||
      trimmed.startsWith("Pro Tip:") ||
      trimmed.startsWith("💼 Please note:") ||
      trimmed.startsWith("Please note:") ||
      trimmed.startsWith("Note:")
    ) {
      const cleaned = trimmed
        .replace(/^✨\s*/, "")
        .replace(/^💼\s*/, "");
      blocks.push(
        <p
          key={keyIndex++}
          className="text-[14px] md:text-[15px] font-sans font-normal text-neutral-900 leading-[1.7]"
        >
          {formatInlineMarkdown(cleaned)}
        </p>
      );
      continue;
    }

    // Bullet points or emoji lines -> Clean Trading In Style line or subtle bullet
    const bulletMatch = trimmed.match(/^([✅🧵🎯🌿🌟✨•\-*▪◆✔✓])\s*(.*)$/);
    if (bulletMatch && bulletMatch[2]) {
      const itemText = bulletMatch[2].trim();
      blocks.push(
        <p
          key={keyIndex++}
          className="text-[14px] md:text-[15px] font-sans font-normal text-neutral-900 leading-[1.7]"
        >
          {formatInlineMarkdown(itemText)}
        </p>
      );
      continue;
    }

    // Normal paragraph (make editorial narrative paragraph italic if wrapped in quotes or if it's the descriptive story paragraph)
    paragraphCount++;
    const isItalicStory =
      (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("“") && trimmed.endsWith("”")) ||
      trimmed.includes(" – ") ||
      trimmed.includes(" — ") ||
      (paragraphCount === 1 && trimmed.length > 90) ||
      (paragraphCount === 2 && trimmed.length > 90);

    blocks.push(
      <p
        key={keyIndex++}
        className={`text-[14px] md:text-[15px] font-sans font-normal text-neutral-900 leading-[1.75] ${
          isItalicStory ? "italic" : ""
        }`}
      >
        {formatInlineMarkdown(trimmed)}
      </p>
    );
  }

  return (
    <div className="space-y-4 text-left product-description-body">
      {productName && !content.toLowerCase().startsWith(productName.toLowerCase().slice(0, 15)) && (
        <p className="text-[14px] md:text-[15px] font-sans font-normal text-neutral-900 leading-[1.7]">
          {productName}.
        </p>
      )}
      {blocks}
    </div>
  );
}

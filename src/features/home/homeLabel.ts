// Only the label shown on the landing page is formatted. Keep original strings for lookups, links and details.
export function homeLabel(text: string): string {
  return text.replace(/[○◦·•‧⋅∙・･ㆍ➜➝➞➟➠➡➤➔»›«‹\u2190-\u21ff\u27f0-\u27ff\u2900-\u297f\u2b05-\u2b0d]\ufe0f?/gu, ' ')
    .replace(/[ \t]{2,}/g, ' ').trim().replace(/[.。]+$/u,'')
}

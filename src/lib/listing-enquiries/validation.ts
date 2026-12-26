const MIN_MESSAGE = 12;
const MAX_MESSAGE = 2000;

export function normalizeEnquiryMessage(raw: string): string | null {
  const message = raw.replace(/\s+/g, " ").trim();
  if (message.length < MIN_MESSAGE || message.length > MAX_MESSAGE) return null;
  return message;
}

export function enquiryMessageError(raw: string): string | null {
  const message = raw.replace(/\s+/g, " ").trim();
  if (message.length < MIN_MESSAGE) {
    return `Please write at least ${MIN_MESSAGE} characters so the seller understands your question.`;
  }
  if (message.length > MAX_MESSAGE) {
    return `Message is too long (max ${MAX_MESSAGE} characters).`;
  }
  return null;
}

export function normalizeSellerResponse(raw: string): string | null {
  const text = raw.replace(/\s+/g, " ").trim();
  if (text.length < 4 || text.length > 2000) return null;
  return text;
}
export const REPORT_HIDE_THRESHOLD = 3;
export function isContentHidden(uniqueReports: number) { return uniqueReports >= REPORT_HIDE_THRESHOLD; }
export function contentSafetyError(text: string): string | null {
  if (/(^|[^0-9])(\+91[ .-]?)?[6-9]([ .-]?[0-9]){9}([^0-9]|$)/.test(text) || /@\s*(cuchd|cumail)\s*\.\s*in/i.test(text)) return "Remove personal phone numbers and CU email addresses before posting";
  if (/(^|[^a-z])(nigger|nigga|faggot|chink|rape you|kill yourself|go kill yourself|i will kill you|i will rape you|teri maa ki chut|madarchod|bhenchod|behenchod)([^a-z]|$)/i.test(text)) return "Harassment and hateful content are not allowed";
  return null;
}
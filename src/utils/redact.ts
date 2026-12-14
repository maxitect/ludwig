/**
 * Removes from free text what can identify a person or repeat what they typed: email addresses, the parameters of a
 * failed query (which carry answers and addresses), Postgres's `Key (column)=(value)`, URL query strings and
 * password-reset tokens (both bearer secrets) and IPv4 addresses.
 */
export function redact(text: string) {
  return text
    .replace(/\bparams: [\s\S]*/g, "params: [redacted]")
    .replace(/(Key \([^)]*\)=)\([^)]*\)/g, "$1([redacted])")
    .replace(/[\w.+-]+(?:@|%40)[\w-]+(?:\.[\w-]+)*\.[A-Za-z]{2,}/g, "[email]")
    .replace(/(\/reset-password\/)[^/?\s"']+/g, "$1[token]")
    .replace(/(\/[\w\-./[\]]*)\?[^\s"']+/g, "$1")
    .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, "[ip]");
}

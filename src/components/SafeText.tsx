import { Fragment } from 'react';
import { tokenizeSafeInlineText } from '../services/githubSync';

interface SafeTextProps {
  text: string;
}

/**
 * Renders untrusted text from GitHub Releases or community notices safely using
 * React text nodes and verified `https://` links only (zero HTML injection).
 */
export function SafeText({ text }: SafeTextProps) {
  const tokens = tokenizeSafeInlineText(text);
  return (
    <>
      {tokens.map((token, idx) =>
        token.type === 'link' ? (
          <a
            key={idx}
            href={token.href}
            target="_blank"
            rel="noopener noreferrer"
            className="czn-inline-link"
          >
            {token.label}
          </a>
        ) : (
          <Fragment key={idx}>{token.text}</Fragment>
        )
      )}
    </>
  );
}

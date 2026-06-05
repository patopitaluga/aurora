function normalizeText(text) {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function isQuoteInComment(quote, commentBody) {
  if (!quote?.trim() || !commentBody) {
    return false;
  }

  const normalizedQuote = normalizeText(quote);
  const normalizedBody = normalizeText(commentBody);

  if (normalizedBody.includes(normalizedQuote)) {
    return true;
  }

  // Allow minor punctuation differences when the core phrase still matches.
  const compactQuote = normalizedQuote.replace(/[^\w\s]/g, '');
  const compactBody = normalizedBody.replace(/[^\w\s]/g, '');
  return compactBody.includes(compactQuote);
}

export function validateSongMentions(songs, comments) {
  const valid = [];
  const rejected = [];

  for (const song of songs) {
    const comment = comments[song.commentIndex - 1];
    const reasons = [];

    if (!comment) {
      reasons.push(`comment ${song.commentIndex} does not exist`);
    } else if (!isQuoteInComment(song.quote, comment.body)) {
      reasons.push('quote not found verbatim in comment');
    }

    if (reasons.length > 0) {
      rejected.push({ song, reasons });
      continue;
    }

    valid.push(song);
  }

  return { valid, rejected };
}

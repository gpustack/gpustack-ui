const matchSegment = (segment: string, pattern: string): boolean => {
  if (segment === '') {
    return pattern === '';
  }

  let s = 0;
  let p = 0;
  let starIndex = -1;
  let matchIndex = 0;

  while (s < segment.length) {
    if (
      p < pattern.length &&
      (pattern[p] === '?' || pattern[p] === segment[s])
    ) {
      s += 1;
      p += 1;
    } else if (p < pattern.length && pattern[p] === '*') {
      starIndex = p;
      matchIndex = s;
      p += 1;
    } else if (starIndex !== -1) {
      p = starIndex + 1;
      matchIndex += 1;
      s = matchIndex;
    } else {
      return false;
    }
  }

  while (p < pattern.length && pattern[p] === '*') {
    p += 1;
  }

  return p === pattern.length;
};

/**
 * Matches a model file path against a glob pattern (`*`, `?`, `**`).
 * `*` and `?` stay within a single path segment; `**` spans zero or more
 * segments. All other characters are compared literally.
 */
export const matchFilePath = (filePath: string, pattern: string): boolean => {
  if (!pattern) {
    return filePath === '';
  }
  if (!filePath) {
    return false;
  }

  const fileSegments = filePath.split('/');
  const patternSegments = pattern.split('/');

  let f = 0;
  let p = 0;
  let globStarIndex = -1;
  let matchIndex = 0;

  while (f < fileSegments.length) {
    if (p < patternSegments.length && patternSegments[p] === '**') {
      globStarIndex = p;
      matchIndex = f;
      p += 1;
    } else if (
      p < patternSegments.length &&
      matchSegment(fileSegments[f], patternSegments[p])
    ) {
      f += 1;
      p += 1;
    } else if (globStarIndex !== -1) {
      p = globStarIndex + 1;
      matchIndex += 1;
      f = matchIndex;
    } else {
      return false;
    }
  }

  while (p < patternSegments.length && patternSegments[p] === '**') {
    p += 1;
  }

  return p === patternSegments.length;
};

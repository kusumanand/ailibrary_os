/**
 * External Book Metadata Lookup Service
 * Single Responsibility: Fetch bibliographic book metadata from public providers (Google Books & Open Library).
 * NOTE: This service queries ONLY public external APIs and NEVER accesses tenant-specific catalog databases.
 */

export async function lookupExternalBook(query) {
  if (!query || typeof query !== 'string' || !query.trim()) {
    return null;
  }

  const trimmed = query.trim();
  const cleanIsbn = trimmed.replace(/[-\s]/g, '');
  const isLikelyIsbn = /^\d{9}[\dXx]$|^\d{13}$/.test(cleanIsbn);

  // 1. Primary: Google Books API
  try {
    const qParam = isLikelyIsbn ? `isbn:${cleanIsbn}` : encodeURIComponent(trimmed);
    const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${qParam}&maxResults=1`, {
      headers: { 'Accept': 'application/json' }
    });

    if (response.ok) {
      const data = await response.json();
      if (data.items && data.items.length > 0) {
        const info = data.items[0].volumeInfo || {};
        const isbn13 = info.industryIdentifiers?.find(i => i.type === 'ISBN_13')?.identifier;
        const isbn10 = info.industryIdentifiers?.find(i => i.type === 'ISBN_10')?.identifier;
        let publishedYear = '';
        if (info.publishedDate) {
          const match = info.publishedDate.match(/\b(19|20)\d{2}\b/);
          if (match) publishedYear = parseInt(match[0], 10);
        }

        return {
          source: 'Google Books',
          isbn: isLikelyIsbn ? cleanIsbn : (isbn13 || isbn10 || trimmed),
          title: info.title || '',
          subtitle: info.subtitle || '',
          author: (info.authors || []).join(', '),
          publisher: info.publisher || '',
          publishYear: publishedYear || '',
          edition: '',
          language: info.language === 'en' ? 'English' : (info.language || 'English'),
          category: (info.categories && info.categories[0]) ? info.categories[0].split('/')[0].trim() : '',
          subject: (info.categories || []).join(', '),
          pages: info.pageCount ? String(info.pageCount) : '',
          description: info.description || '',
          thumbnail: info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null
        };
      }
    }
  } catch (err) {
    console.warn('Google Books external lookup warning:', err);
  }

  // 2. Secondary Fallback: Open Library API
  try {
    const olQuery = isLikelyIsbn
      ? `bibkeys=ISBN:${cleanIsbn}&format=json&jscmd=data`
      : `title=${encodeURIComponent(trimmed)}&format=json&jscmd=data`;

    const olRes = await fetch(`https://openlibrary.org/api/books?${olQuery}`, {
      headers: { 'Accept': 'application/json' }
    });

    if (olRes.ok) {
      const olData = await olRes.json();
      const firstKey = isLikelyIsbn ? `ISBN:${cleanIsbn}` : Object.keys(olData)[0];
      const bookData = firstKey ? olData[firstKey] : null;

      if (bookData && bookData.title) {
        let publishedYear = '';
        if (bookData.publish_date) {
          const match = bookData.publish_date.match(/\b(19|20)\d{2}\b/);
          if (match) publishedYear = parseInt(match[0], 10);
        }

        const authorList = (bookData.authors || []).map(a => a.name).filter(Boolean);
        const publisherList = (bookData.publishers || []).map(p => p.name).filter(Boolean);
        const subjectList = (bookData.subjects || []).map(s => s.name).filter(Boolean);

        return {
          source: 'Open Library',
          isbn: isLikelyIsbn ? cleanIsbn : (bookData.identifiers?.isbn_13?.[0] || bookData.identifiers?.isbn_10?.[0] || trimmed),
          title: bookData.title || '',
          subtitle: bookData.subtitle || '',
          author: authorList.join(', '),
          publisher: publisherList.join(', '),
          publishYear: publishedYear || '',
          edition: bookData.edition_name || '',
          language: 'English',
          category: subjectList[0] || '',
          subject: subjectList.slice(0, 3).join(', '),
          pages: bookData.number_of_pages ? String(bookData.number_of_pages) : '',
          description: typeof bookData.notes === 'string' ? bookData.notes : (bookData.description?.value || bookData.description || ''),
          thumbnail: bookData.cover?.medium || bookData.cover?.small || null
        };
      }
    }
  } catch (err) {
    console.warn('Open Library external lookup warning:', err);
  }

  return null;
}

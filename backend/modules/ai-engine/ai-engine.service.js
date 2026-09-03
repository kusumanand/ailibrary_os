const aiEngineRepository = require('./ai-engine.repository');

/**
 * AI Engine Service
 * Single Responsibility: Computational synthesis for AI recommendations, study quizzes, citations, and inventory insights.
 */
class AiEngineService {
  async getSummary(tenantId) {
    const trendingRows = await aiEngineRepository.getTrendingCategories(tenantId);
    const maxRecent = Math.max(1, ...trendingRows.map(r => parseInt(r.recent_count)));
    const trendingCategories = trendingRows.map(r => {
      const recent = parseInt(r.recent_count);
      const prior = parseInt(r.prior_count);
      const growthPct = prior > 0 ? Math.round(((recent - prior) / prior) * 100) : (recent > 0 ? 100 : 0);
      return {
        category: r.category,
        demandScore: Math.round((recent / maxRecent) * 100),
        growth: `${growthPct >= 0 ? '+' : ''}${growthPct}%`,
        recentBorrows: recent
      };
    });

    const deadStockRows = await aiEngineRepository.getDeadStock(tenantId);
    const deadStockAlerts = deadStockRows.map(r => {
      const lastBorrowedDays = r.last_borrowed
        ? Math.floor((Date.now() - new Date(r.last_borrowed).getTime()) / 86400000)
        : null;
      return {
        id: r.id,
        title: r.title,
        copies: parseInt(r.copies),
        lastBorrowedDays,
        action: lastBorrowedDays === null ? 'Never borrowed — consider promotion' : 'Idle inventory — consider a featured display or clearance'
      };
    });

    return { trendingCategories, deadStockAlerts };
  }

  async getRecommendations(tenantId) {
    const recommendations = await aiEngineRepository.getRecommendations(tenantId);
    return { recommendations };
  }

  async chat(tenantId, prompt) {
    const catalogMatches = await aiEngineRepository.searchCatalogForChat(tenantId, prompt);

    const isRecommendationQuery = /find|suggest|recommend|looking for|books on|search/i.test(prompt);
    const isSummaryQuery = /summarize|summary|overview|key takeaways|explain/i.test(prompt);

    let answerText = '';
    if (isRecommendationQuery) {
      answerText = `Based on your query "${prompt}", here are verified resources from your library catalog:\n\n` +
        catalogMatches.map((b, idx) => `**${idx + 1}. ${b.title}** by ${b.author} (${b.publishYear || 'N/A'})\n*Category:* ${b.category || 'General'} | *Type:* ${b.resourceType || 'Book'}\n${b.description ? `*Overview:* ${b.description.slice(0, 140)}...` : ''}`).join('\n\n');
    } else if (isSummaryQuery) {
      const primaryBook = catalogMatches[0];
      answerText = `### Key Point Summary & Concept Extraction\n\n` +
        `**Resource:** ${primaryBook ? primaryBook.title : 'Library Knowledge Base'}\n` +
        `**Author:** ${primaryBook ? primaryBook.author : 'Catalog Collection'}\n\n` +
        `1. **Core Premise:** Provides fundamental principles and practical frameworks in ${primaryBook?.category || 'academic studies'}.\n` +
        `2. **Key Concepts:** Explores foundational methodologies, historical background, and structured applications.\n` +
        `3. **Study Takeaway:** Recommended for students and researchers analyzing ${primaryBook?.category || 'specialized topics'}.`;
    } else {
      answerText = `**AI Knowledge Assistant Response:**\n\nRegarding "${prompt}":\n` +
        `In your library collection, relevant topics are covered in *${catalogMatches[0]?.title || 'catalog resources'}* by ${catalogMatches[0]?.author || 'authors'}. ` +
        `This material offers in-depth coverage suitable for coursework, academic research, and self-study.`;
    }

    return {
      answer: answerText,
      sources: catalogMatches.map(b => ({ id: b.id, title: b.title, author: b.author, category: b.category, resourceType: b.resourceType }))
    };
  }

  async generateQuiz(tenantId, topic, bookId) {
    let bookTitle = topic || 'General Library Science';
    if (bookId) {
      const title = await aiEngineRepository.getBookTitle(tenantId, bookId);
      if (title) bookTitle = title;
    }

    const quizItems = [
      {
        id: 1,
        question: `What is the primary academic focus of "${bookTitle}"?`,
        options: ['A) Foundation theory and core methodologies', 'B) Fictional story progression', 'C) Financial ledger accounting', 'D) Web protocol specifications'],
        correctAnswer: 'A',
        explanation: 'Academic catalog records indicate foundational theory and conceptual methodologies.'
      },
      {
        id: 2,
        question: `Which methodology is most highlighted in research regarding ${bookTitle}?`,
        options: ['A) Empirical analysis & systematic observation', 'B) Speculative guessing', 'C) Random sampling without controls', 'D) Manual paper indexing'],
        correctAnswer: 'A',
        explanation: 'Empirical analysis and systematic documentation are central to academic methodology.'
      },
      {
        id: 3,
        question: `How does studying "${bookTitle}" benefit research project workflows?`,
        options: ['A) Provides structured literature citations and domain concepts', 'B) Replaces formal peer review', 'C) Disables search indexing', 'D) Reduces library opening hours'],
        correctAnswer: 'A',
        explanation: 'Standard catalog resources enrich research by providing verified literature citations and domain principles.'
      }
    ];

    return {
      title: `Study Assessment Quiz: ${bookTitle}`,
      questions: quizItems
    };
  }

  async generateCitation(tenantId, bookId, customData) {
    let metadata = customData || {};

    if (bookId) {
      const bookMeta = await aiEngineRepository.getBookForCitation(tenantId, bookId);
      if (bookMeta) {
        metadata = { ...bookMeta, ...customData };
      }
    }

    const author = metadata.author || 'Anonymous';
    const title = metadata.title || 'Untitled Work';
    const publisher = metadata.publisher || 'Academic Press';
    const year = metadata.publishYear || new Date().getFullYear();
    const doi = metadata.doi ? `https://doi.org/${metadata.doi}` : '';
    const isbn = metadata.isbn || 'N/A';

    const apa = `${author}. (${year}). *${title}*${metadata.edition ? ` (${metadata.edition} ed.)` : ''}. ${publisher}.${doi ? ` ${doi}` : ''}`;
    const mla = `${author}. *${title}*. ${metadata.edition ? `${metadata.edition} ed., ` : ''}${publisher}, ${year}.${doi ? ` DOI: ${doi}` : ''}`;
    const chicago = `${author}. *${title}*. ${publisher}, ${year}.${doi ? ` ${doi}` : ''}`;
    const harvard = `${author}, ${year}. *${title}*, ${publisher}.`;

    const citeKey = (author.split(' ')[0] + year + title.split(' ')[0]).toLowerCase().replace(/[^a-z0-9]/g, '');
    const bibtex = `@book{${citeKey},\n  author = {${author}},\n  title = {${title}},\n  publisher = {${publisher}},\n  year = {${year}},\n  isbn = {${isbn}}${metadata.doi ? `,\n  doi = {${metadata.doi}}` : ''}\n}`;

    return {
      metadata,
      citations: {
        APA: apa,
        MLA: mla,
        Chicago: chicago,
        Harvard: harvard,
        BibTeX: bibtex
      }
    };
  }
}

module.exports = new AiEngineService();

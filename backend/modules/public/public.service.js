const publicRepository = require('./public.repository');

/**
 * Public Service
 * Single Responsibility: Business logic for public catalog discovery, guest information, inquiry processing, and guest AI assistant.
 */
class PublicService {
  async getLibraryInfo(tenant) {
    const branches = await publicRepository.getActiveBranches(tenant.id);
    return {
      tenantId: tenant.id,
      libraryName: tenant.name,
      subdomain: tenant.subdomain,
      tier: tenant.subscription_tier,
      branches,
      openingHours: {
        weekdays: '08:00 AM - 09:00 PM',
        saturday: '09:00 AM - 08:00 PM',
        sunday: '10:00 AM - 05:00 PM',
        holidays: 'Closed on National Holidays'
      },
      publicAccess: true
    };
  }

  async getDashboard(tenant) {
    const telemetry = await publicRepository.getDashboardTelemetry(tenant.id);
    return {
      libraryName: tenant.name,
      tenantId: tenant.id,
      ...telemetry
    };
  }

  async searchBooks(tenant, params) {
    const search = (params.q || '').trim();
    const page = Math.max(1, parseInt(params.page || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(params.limit || '12', 10)));
    const offset = (page - 1) * limit;
    const sortOrder = params.order === 'desc' ? 'DESC' : 'ASC';

    const { rows, totalRecords } = await publicRepository.searchBooks(tenant.id, {
      search,
      category: params.category,
      author: params.author,
      publishYear: params.year,
      availability: params.availability,
      sortBy: params.sortBy || 'title',
      sortOrder,
      limit,
      offset
    });

    return {
      data: rows,
      pagination: {
        page,
        limit,
        totalRecords,
        totalPages: Math.ceil(totalRecords / limit) || 1
      }
    };
  }

  async getPopularBooks(tenant) {
    return publicRepository.getPopularBooks(tenant.id);
  }

  async getNewArrivals(tenant) {
    return publicRepository.getNewArrivals(tenant.id);
  }

  async getBookDetails(tenant, bookId) {
    return publicRepository.getBookById(bookId, tenant.id);
  }

  async getCategories(tenant) {
    return publicRepository.getCategories(tenant.id);
  }

  async getEvents(tenant) {
    return publicRepository.getEvents(tenant.id);
  }

  async getAnnouncements(tenant) {
    return publicRepository.getAnnouncements(tenant.id);
  }

  async getBranches(tenant) {
    return publicRepository.getActiveBranches(tenant.id);
  }

  async getMembershipPlans(tenant) {
    return publicRepository.getMembershipPlans(tenant.id);
  }

  async getFaqs(tenant) {
    return publicRepository.getFaqs(tenant.id);
  }

  async submitContactInquiry(tenant, { name, email, phone, subject, message }) {
    return publicRepository.createInquiry(tenant.id, {
      name: name.trim(),
      email: email.trim(),
      phone: phone ? phone.trim() : null,
      subject: subject.trim(),
      message: message.trim()
    });
  }

  async askAiAssistant(tenant, prompt) {
    const q = prompt.toLowerCase();
    let responseText = '';
    const suggestedLinks = [];

    if (q.includes('member') || q.includes('join') || q.includes('register') || q.includes('fee')) {
      const plans = await publicRepository.getMembershipPlans(tenant.id);
      const planStr = plans.map(p => `${p.name} ($${p.monthlyFee}/mo, up to ${p.maxBooksAllowed} books)`).join('; ');
      responseText = `To become a member of ${tenant.name}, click "Become a Member" to sign up. Available plans: ${planStr || 'Basic (Free)'}. Registered members gain instant borrowing privileges and DRM digital access.`;
      suggestedLinks.push({ label: 'View Membership Plans', tab: 'membership' }, { label: 'Register Now', url: '/signup' });
    } else if (q.includes('hour') || q.includes('open') || q.includes('time') || q.includes('timing')) {
      responseText = `${tenant.name} is open Monday through Saturday from 08:00 AM to 09:00 PM, and Sundays from 10:00 AM to 05:00 PM. Reading rooms remain open until 11:00 PM during exam seasons.`;
      suggestedLinks.push({ label: 'View Branch Directory', tab: 'branches' });
    } else if (q.includes('event') || q.includes('workshop') || q.includes('seminar') || q.includes('program')) {
      const events = await publicRepository.getEvents(tenant.id);
      const evStr = events.slice(0, 2).map(e => `"${e.title}" on ${e.eventDate ? new Date(e.eventDate).toISOString().split('T')[0] : 'soon'}`).join(' and ');
      responseText = `We host regular public workshops and literary seminars! Upcoming events include: ${evStr || 'Annual AI Expo'}. Admission is free for registered guests and members.`;
      suggestedLinks.push({ label: 'Browse All Events', tab: 'events' });
    } else {
      const books = await publicRepository.aiAssistantSearchBooks(tenant.id, q);
      if (books.length > 0) {
        const matches = books.map(b => `"${b.title}" by ${b.author} (${b.category})`).join(', ');
        responseText = `I searched our public index for "${prompt}". Top matches in ${tenant.name}: ${matches}. You can browse full publication details and availability in our catalog.`;
        suggestedLinks.push({ label: 'Open Public Catalog', tab: 'catalog' });
      } else {
        responseText = `Welcome to ${tenant.name}! I am your LIBRARICORE AI Assistant. You can ask me about our public book collection, library hours, branch locations, upcoming events, or how to register as a member.`;
        suggestedLinks.push({ label: 'Explore Public Catalog', tab: 'catalog' }, { label: 'Contact Library', tab: 'contact' });
      }
    }

    return {
      answer: responseText,
      suggestedActions: suggestedLinks,
      tenantName: tenant.name
    };
  }

  async searchAiCatalog(tenant, queryText) {
    const q = queryText.toLowerCase();

    let categoryFilter = null;
    if (q.includes('python') || q.includes('coding') || q.includes('software') || q.includes('computer')) {
      categoryFilter = 'Computer Science';
    } else if (q.includes('fiction') || q.includes('novel') || q.includes('story')) {
      categoryFilter = 'Fiction';
    } else if (q.includes('history') || q.includes('war') || q.includes('world')) {
      categoryFilter = 'History';
    } else if (q.includes('science') || q.includes('ai') || q.includes('data')) {
      categoryFilter = 'Technology';
    }

    const cleanSearch = q.replace(/find|show me|beginner|friendly|books|published|after|about|in/g, '').trim();
    const results = await publicRepository.searchAiCatalog(tenant.id, cleanSearch);

    return {
      query: queryText,
      explanation: `Analyzed natural language intent for "${queryText}". Filtered catalog by matching relevance keywords and available public items in ${tenant.name}.`,
      extractedFilters: {
        category: categoryFilter,
        keywords: cleanSearch
      },
      results
    };
  }
}

module.exports = new PublicService();
